import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  AlertCircle,
  Trash2,
  ClipboardPaste,
} from 'lucide-react';
import {
  MAX_BATCH_FILES,
  MAX_FILE_SIZE_BYTES,
  SupportedFileType,
  ValidatedFileEntry,
  buildAcceptString,
  formatAllowedTypesLabel,
  formatFileSize,
  validateFilesBatch,
} from '../utils/fileValidation';

export interface FileDropzoneProps {
  allowedTypes: SupportedFileType[];
  files: ValidatedFileEntry[];
  onFilesChange: (nextFiles: ValidatedFileEntry[]) => void;
  multiple?: boolean;
  maxFiles?: number;
  maxFileSizeBytes?: number;
  title?: string;
  subtitle?: string;
  enableGlobalPaste?: boolean;
  disabled?: boolean;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  allowedTypes,
  files,
  onFilesChange,
  multiple = true,
  maxFiles = multiple ? MAX_BATCH_FILES : 1,
  maxFileSizeBytes = MAX_FILE_SIZE_BYTES,
  title = 'Drop files here, paste with Ctrl+V, or click to browse',
  subtitle,
  enableGlobalPaste = true,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const filesRef = useRef<ValidatedFileEntry[]>(files);
  filesRef.current = files;

  // Clean up object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      for (const entry of filesRef.current) {
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      }
    };
  }, []);

  const handleIncomingFiles = async (rawFiles: File[]) => {
    if (disabled || !rawFiles || rawFiles.length === 0) return;
    setIsValidating(true);
    setErrors([]);

    try {
      const existingCount = multiple ? filesRef.current.length : 0;
      const result = await validateFilesBatch(rawFiles, allowedTypes, {
        maxFileSizeBytes,
        maxFiles,
        existingCount,
      });

      if (result.errors.length > 0) {
        setErrors(result.errors);
      }

      if (result.accepted.length > 0) {
        if (!multiple) {
          for (const prev of filesRef.current) {
            if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          }
          onFilesChange([result.accepted[0]]);
        } else {
          onFilesChange([...filesRef.current, ...result.accepted]);
        }
      }
    } finally {
      setIsValidating(false);
    }
  };

  useEffect(() => {
    if (!enableGlobalPaste || disabled) return;

    const handleWindowPaste = (e: ClipboardEvent) => {
      const clipboardFiles = Array.from(e.clipboardData?.files || []);
      if (clipboardFiles.length === 0) return;

      // Skip intercepting plain text inputs unless actual binary files are pasted
      e.preventDefault();
      void handleIncomingFiles(clipboardFiles);
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  });

  const handleRemoveFile = (id: string) => {
    const target = files.find((f) => f.id === id);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onFilesChange(files.filter((f) => f.id !== id));
    setErrors([]);
  };

  const handleClearAll = () => {
    for (const f of files) {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    }
    onFilesChange([]);
    setErrors([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const acceptAttr = buildAcceptString(allowedTypes);
  const allowedLabel = formatAllowedTypesLabel(allowedTypes);

  return (
    <div className="space-y-3">
      {/* Drop Zone */}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={title}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled) {
            const dropped = Array.from(e.dataTransfer.files || []);
            void handleIncomingFiles(dropped);
          }
        }}
        onPaste={(e) => {
          const pasted = Array.from(e.clipboardData?.files || []);
          if (pasted.length > 0) {
            e.preventDefault();
            e.stopPropagation();
            void handleIncomingFiles(pasted);
          }
        }}
        className={`relative rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-all select-none ${
          disabled
            ? 'opacity-60 cursor-not-allowed border-border bg-disabled-bg text-disabled-text'
            : isDragging
              ? 'border-input-border-focus bg-blue-50/70 dark:bg-blue-950/30 cursor-pointer scale-[1.005]'
              : 'border-dropzone-border bg-dropzone-bg hover:bg-surface-2 hover:border-input-border-focus cursor-pointer'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          multiple={multiple}
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            const selected = Array.from(e.target.files || []);
            void handleIncomingFiles(selected);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-surface border border-border flex items-center justify-center shadow-2xs">
            <Upload className="w-6 h-6 text-primary" />
          </div>

          <div className="space-y-1 max-w-md">
            <p className="text-sm sm:text-base font-bold text-text">
              {isValidating ? 'Checking file signatures...' : title}
            </p>
            <p className="text-xs text-text-muted leading-relaxed">
              {subtitle ||
                `Supports ${allowedLabel}. Max ${formatFileSize(maxFileSizeBytes)} per file${
                  multiple ? `, up to ${maxFiles} files per batch` : ''
                }.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-semibold text-text-muted">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-border">
              <Upload className="w-3 h-3 text-primary" />
              Click to select
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-border">
              <ClipboardPaste className="w-3 h-3 text-primary" />
              Paste (Ctrl+V)
            </span>
          </div>
        </div>
      </div>

      {/* Validation Errors */}
      {errors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-xs space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>File validation alert</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 pl-1">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Selected Files List */}
      {files.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
            <span className="text-xs font-bold text-text">
              Selected {files.length} {files.length === 1 ? 'file' : 'files'}
              {multiple ? ` / ${maxFiles} max` : ''}
            </span>
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear all</span>
            </button>
          </div>

          <ul className="divide-y divide-border">
            {files.map((item) => (
              <li
                key={item.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      className="w-10 h-10 rounded-lg object-cover border border-border shrink-0 bg-surface-2"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-surface-2 border border-border flex items-center justify-center shrink-0">
                      {item.detectedType === 'pdf' || item.detectedType === 'docx' ? (
                        <FileText className="w-5 h-5 text-primary" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-primary" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-text truncate">{item.name}</p>
                    <p className="text-[11px] text-text-muted font-medium">
                      {item.detectedType.toUpperCase()} &bull; {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveFile(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-surface-2 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
