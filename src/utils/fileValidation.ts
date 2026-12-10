/**
 * Client-side file validation engine with real magic-byte inspection.
 * Prevents extension spoofing and enforces per-file size and batch limits.
 */

export type SupportedFileType = 'png' | 'jpeg' | 'webp' | 'pdf' | 'docx' | 'xlsx' | 'xls' | 'csv';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const MAX_BATCH_FILES = 20;

export interface FileTypeMeta {
  id: SupportedFileType;
  label: string;
  extensions: string[];
  mimeTypes: string[];
}

export const FILE_TYPE_META: Record<SupportedFileType, FileTypeMeta> = {
  png: {
    id: 'png',
    label: 'PNG Image',
    extensions: ['.png'],
    mimeTypes: ['image/png'],
  },
  jpeg: {
    id: 'jpeg',
    label: 'JPEG Image',
    extensions: ['.jpg', '.jpeg'],
    mimeTypes: ['image/jpeg'],
  },
  webp: {
    id: 'webp',
    label: 'WebP Image',
    extensions: ['.webp'],
    mimeTypes: ['image/webp'],
  },
  pdf: {
    id: 'pdf',
    label: 'PDF Document',
    extensions: ['.pdf'],
    mimeTypes: ['application/pdf'],
  },
  docx: {
    id: 'docx',
    label: 'Word Document (.docx)',
    extensions: ['.docx'],
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
    ],
  },
  xlsx: {
    id: 'xlsx',
    label: 'Excel Workbook (.xlsx)',
    extensions: ['.xlsx'],
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/zip',
    ],
  },
  xls: {
    id: 'xls',
    label: 'Excel 97–2003 (.xls)',
    extensions: ['.xls'],
    mimeTypes: ['application/vnd.ms-excel'],
  },
  csv: {
    id: 'csv',
    label: 'CSV Spreadsheet (.csv)',
    extensions: ['.csv'],
    mimeTypes: ['text/csv', 'application/csv', 'text/plain'],
  },
};

export interface ValidatedFileEntry {
  id: string;
  file: File;
  name: string;
  size: number;
  detectedType: SupportedFileType;
  previewUrl?: string;
}

export interface FileValidationResult {
  valid: boolean;
  detectedType: SupportedFileType | null;
  error?: string;
}

/**
 * Inspect leading file bytes against canonical binary file signatures.
 */
export function detectFileMagicType(bytes: Uint8Array): SupportedFileType | null {
  if (!bytes || bytes.length < 3) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return 'webp';
  }

  // PDF: %PDF- (25 50 44 46 2D)
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return 'pdf';
  }

  // DOCX / XLSX OOXML ZIP container: PK\x03\x04 (50 4B 03 04)
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return 'docx';
  }

  // Legacy XLS CFBF container: D0 CF 11 E0 A1 B1 1A E1
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  ) {
    return 'xls';
  }

  return null;
}

function isLikelyPlainTextCsv(bytes: Uint8Array, fileName: string): boolean {
  if (!fileName.toLowerCase().endsWith('.csv')) return false;
  if (!bytes || bytes.length === 0) return false;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0x00) return false; // binary file
    if (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) return false;
  }
  return true;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatAllowedTypesLabel(allowedTypes: SupportedFileType[]): string {
  return allowedTypes.map((t) => FILE_TYPE_META[t].label).join(', ');
}

export function buildAcceptString(allowedTypes: SupportedFileType[]): string {
  const parts = new Set<string>();
  for (const t of allowedTypes) {
    const meta = FILE_TYPE_META[t];
    for (const ext of meta.extensions) parts.add(ext);
    for (const mime of meta.mimeTypes) parts.add(mime);
  }
  return Array.from(parts).join(',');
}

/**
 * Pure validation helper for size, extension alignment, and real magic-byte match.
 */
export function validateFileBuffer(
  fileName: string,
  fileSize: number,
  headerBytes: Uint8Array,
  allowedTypes: SupportedFileType[],
  maxFileSizeBytes: number = MAX_FILE_SIZE_BYTES
): FileValidationResult {
  const safeName = (fileName || 'file').trim();
  if (fileSize <= 0) {
    return {
      valid: false,
      detectedType: null,
      error: `"${safeName}" is empty (0 bytes) and cannot be processed.`,
    };
  }

  if (fileSize > maxFileSizeBytes) {
    return {
      valid: false,
      detectedType: null,
      error: `"${safeName}" (${formatFileSize(fileSize)}) exceeds the ${formatFileSize(maxFileSizeBytes)} per-file limit.`,
    };
  }

  let detected = detectFileMagicType(headerBytes);
  const lowerName = safeName.toLowerCase();

  // OOXML containers share PK\x03\x04 between .docx and .xlsx
  if (detected === 'docx' && allowedTypes.includes('xlsx')) {
    if (!allowedTypes.includes('docx') || lowerName.endsWith('.xlsx')) {
      detected = 'xlsx';
    }
  }

  // Plain text CSV fallback when allowed
  if (!detected && allowedTypes.includes('csv') && isLikelyPlainTextCsv(headerBytes, lowerName)) {
    detected = 'csv';
  }

  if (!detected) {
    return {
      valid: false,
      detectedType: null,
      error: `"${safeName}" does not match a valid ${formatAllowedTypesLabel(allowedTypes)} file signature.`,
    };
  }

  if (!allowedTypes.includes(detected)) {
    return {
      valid: false,
      detectedType: detected,
      error: `"${safeName}" was detected as ${FILE_TYPE_META[detected].label}, which is not supported by this tool. Allowed formats: ${formatAllowedTypesLabel(allowedTypes)}.`,
    };
  }

  // Additional safeguard for .docx/.xlsx vs arbitrary .zip archive
  if (detected === 'docx' && lowerName.includes('.') && !lowerName.endsWith('.docx')) {
    return {
      valid: false,
      detectedType: detected,
      error: `"${safeName}" must use the .docx file extension for Word documents.`,
    };
  }
  if (detected === 'xlsx' && lowerName.includes('.') && !lowerName.endsWith('.xlsx')) {
    return {
      valid: false,
      detectedType: detected,
      error: `"${safeName}" must use the .xlsx file extension for Excel workbooks.`,
    };
  }

  return {
    valid: true,
    detectedType: detected,
  };
}

export async function readFileHeaderBytes(blob: Blob, maxBytes = 64): Promise<Uint8Array> {
  const slice = blob.slice(0, maxBytes);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Validate a batch of browser File objects asynchronously using magic bytes.
 */
export async function validateFilesBatch(
  incomingFiles: File[],
  allowedTypes: SupportedFileType[],
  options?: {
    maxFileSizeBytes?: number;
    maxFiles?: number;
    existingCount?: number;
  }
): Promise<{ accepted: ValidatedFileEntry[]; errors: string[] }> {
  const maxFileSizeBytes = options?.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES;
  const maxFiles = options?.maxFiles ?? MAX_BATCH_FILES;
  const existingCount = Math.max(0, options?.existingCount ?? 0);

  const accepted: ValidatedFileEntry[] = [];
  const errors: string[] = [];

  if (!incomingFiles || incomingFiles.length === 0) {
    return { accepted, errors };
  }

  const remainingSlots = Math.max(0, maxFiles - existingCount);
  if (remainingSlots === 0) {
    errors.push(`Maximum batch limit reached (${maxFiles} files). Remove a file before adding more.`);
    return { accepted, errors };
  }

  const filesToInspect = incomingFiles.slice(0, remainingSlots);
  if (incomingFiles.length > remainingSlots) {
    errors.push(
      `Only the first ${remainingSlots} file(s) were checked because each batch supports up to ${maxFiles} files.`
    );
  }

  for (let i = 0; i < filesToInspect.length; i++) {
    const file = filesToInspect[i];
    try {
      const headerBytes = await readFileHeaderBytes(file, 64);
      const check = validateFileBuffer(
        file.name,
        file.size,
        headerBytes,
        allowedTypes,
        maxFileSizeBytes
      );

      if (!check.valid || !check.detectedType) {
        if (check.error) errors.push(check.error);
        continue;
      }

      const isImage =
        check.detectedType === 'png' ||
        check.detectedType === 'jpeg' ||
        check.detectedType === 'webp';

      let previewUrl: string | undefined;
      if (isImage && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        previewUrl = URL.createObjectURL(file);
      }

      accepted.push({
        id: `${file.name}-${file.size}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        size: file.size,
        detectedType: check.detectedType,
        previewUrl,
      });
    } catch {
      errors.push(`Could not read "${file.name}". Ensure the file is accessible and not corrupted.`);
    }
  }

  return { accepted, errors };
}
