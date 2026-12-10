import { describe, expect, it } from 'vitest';
import {
  MAX_BATCH_FILES,
  MAX_FILE_SIZE_BYTES,
  buildAcceptString,
  detectFileMagicType,
  formatFileSize,
  validateFileBuffer,
  validateFilesBatch,
} from '../fileValidation';

const PNG_MAGIC = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const JPEG_MAGIC = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const WEBP_MAGIC = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);
const PDF_MAGIC = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const DOCX_MAGIC = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
const TEXT_BYTES = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e]); // <script>

describe('File Magic-Byte Detection & Validation', () => {
  it('accurately identifies PNG, JPEG, WebP, PDF, and DOCX magic signatures', () => {
    expect(detectFileMagicType(PNG_MAGIC)).toBe('png');
    expect(detectFileMagicType(JPEG_MAGIC)).toBe('jpeg');
    expect(detectFileMagicType(WEBP_MAGIC)).toBe('webp');
    expect(detectFileMagicType(PDF_MAGIC)).toBe('pdf');
    expect(detectFileMagicType(DOCX_MAGIC)).toBe('docx');
    expect(detectFileMagicType(TEXT_BYTES)).toBeNull();
    expect(detectFileMagicType(new Uint8Array([0x00]))).toBeNull();
  });

  it('rejects empty files and files exceeding 10 MB', () => {
    const emptyRes = validateFileBuffer('empty.png', 0, PNG_MAGIC, ['png']);
    expect(emptyRes.valid).toBe(false);
    expect(emptyRes.error).toContain('empty');

    const overRes = validateFileBuffer(
      'huge.png',
      MAX_FILE_SIZE_BYTES + 1,
      PNG_MAGIC,
      ['png']
    );
    expect(overRes.valid).toBe(false);
    expect(overRes.error).toContain('10.00 MB');

    const exactLimitRes = validateFileBuffer(
      'exact.png',
      MAX_FILE_SIZE_BYTES,
      PNG_MAGIC,
      ['png']
    );
    expect(exactLimitRes.valid).toBe(true);
    expect(exactLimitRes.detectedType).toBe('png');
  });

  it('rejects spoofed extensions and mismatched file types', () => {
    const scriptAsPng = validateFileBuffer('fake.png', 2048, TEXT_BYTES, ['png', 'jpeg']);
    expect(scriptAsPng.valid).toBe(false);
    expect(scriptAsPng.error).toContain('file signature');

    const pdfAsImage = validateFileBuffer('doc.png', 4096, PDF_MAGIC, ['png', 'jpeg', 'webp']);
    expect(pdfAsImage.valid).toBe(false);
    expect(pdfAsImage.detectedType).toBe('pdf');
    expect(pdfAsImage.error).toContain('PDF Document');

    const zipAsDocx = validateFileBuffer('archive.zip', 4096, DOCX_MAGIC, ['docx']);
    expect(zipAsDocx.valid).toBe(false);
    expect(zipAsDocx.error).toContain('.docx');

    const realDocx = validateFileBuffer('report.docx', 4096, DOCX_MAGIC, ['docx']);
    expect(realDocx.valid).toBe(true);
    expect(realDocx.detectedType).toBe('docx');
  });

  it('validates file batches asynchronously and enforces max 20 files', async () => {
    const files: File[] = [];
    for (let i = 0; i < 23; i++) {
      files.push(new File([PNG_MAGIC], `photo-${i}.png`, { type: 'image/png' }));
    }

    const result = await validateFilesBatch(files, ['png', 'jpeg'], {
      existingCount: 0,
      maxFiles: MAX_BATCH_FILES,
    });

    expect(result.accepted).toHaveLength(20);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('20 files');

    const fullBatch = await validateFilesBatch(
      [new File([PNG_MAGIC], 'extra.png', { type: 'image/png' })],
      ['png'],
      { existingCount: 20 }
    );
    expect(fullBatch.accepted).toHaveLength(0);
    expect(fullBatch.errors[0]).toContain('Maximum batch limit reached');
  });

  it('formats file sizes and builds accept attributes cleanly', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.00 MB');
    expect(buildAcceptString(['png', 'pdf'])).toContain('.png');
    expect(buildAcceptString(['png', 'pdf'])).toContain('application/pdf');
  });
});
