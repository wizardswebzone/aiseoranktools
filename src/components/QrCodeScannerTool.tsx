import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CameraOff, ScanLine, Upload, ExternalLink, Wifi } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ValidatedFileEntry } from '../utils/fileValidation';
import {
  classifyQrPayload,
  decodeQrFromFile,
  decodeQrFromImageData,
} from '../utils/qrHelpers';
import { prefetchJsQr } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const QrCodeScannerTool: React.FC = () => {
  const pageConfig = getPageConfig('/qr-code-scanner')!;
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [decodedRaw, setDecodedRaw] = useState<string>('');
  const [isScanningImage, setIsScanningImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleUploadScan = async (next: ValidatedFileEntry[]) => {
    setFiles(next);
    setErrorMsg(null);
    setDecodedRaw('');
    if (next.length === 0) return;

    setIsScanningImage(true);
    try {
      const payload = await decodeQrFromFile(next[0].file);
      if (!payload) {
        setErrorMsg('No readable QR code was detected in that image. Try cropping closer to the QR square.');
      } else {
        setDecodedRaw(payload);
        trackToolUsed('qr-code-scanner', 'image-upload');
      }
    } catch (err: any) {
      const msg = err?.message || 'Unable to decode uploaded image.';
      setErrorMsg(msg);
      trackErrorShown('qr-code-scanner', msg);
    } finally {
      setIsScanningImage(false);
    }
  };

  const startCamera = async () => {
    setErrorMsg(null);
    setDecodedRaw('');
    prefetchJsQr();

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Live camera access is unavailable in this browser context. Upload or paste an image instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      let busy = false;
      const tick = async () => {
        const video = videoRef.current;
        if (!streamRef.current || !video) return;

        if (video.readyState >= 2 && video.videoWidth > 0 && !busy) {
          busy = true;
          try {
            if (!scanCanvasRef.current) {
              scanCanvasRef.current = document.createElement('canvas');
            }
            const canvas = scanCanvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const found = await decodeQrFromImageData(imgData);
              if (found) {
                setDecodedRaw(found);
                trackToolUsed('qr-code-scanner', 'live-camera');
                stopCamera();
                return;
              }
            }
          } catch {
            // Continue scanning frames
          } finally {
            busy = false;
          }
        }
        rafRef.current = requestAnimationFrame(() => {
          void tick();
        });
      };

      rafRef.current = requestAnimationFrame(() => {
        void tick();
      });
    } catch (err: any) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access or switch to Image Upload.'
          : err?.message || 'Unable to start device camera.';
      setErrorMsg(msg);
      trackErrorShown('qr-code-scanner', msg);
      stopCamera();
    }
  };

  const analysis = useMemo(
    () => (decodedRaw ? classifyQrPayload(decodedRaw) : null),
    [decodedRaw]
  );

  return (
    <ToolLayout
      toolSlug="qr-code-scanner"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/image-tools-extra').then((m) => m.qrCodeScannerContent)}
      resultsTitle="Decoded QR Payload"
      copyText={decodedRaw || undefined}
      copyButtonLabel="Copy QR Content"
      results={
        analysis ? (
          <div className="space-y-3">
            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Detected Type: {analysis.kind.toUpperCase()}
              </div>
              <pre className="text-xs sm:text-sm font-mono text-text whitespace-pre-wrap break-all bg-surface border border-border rounded-lg p-3">
                {analysis.raw}
              </pre>

              {analysis.safeHttpUrl && (
                <a
                  href={analysis.safeHttpUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold bg-primary hover:bg-primary-hover text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Link Safely in New Tab</span>
                </a>
              )}

              {analysis.wifiInfo && (
                <div className="rounded-lg border border-border bg-surface p-3 text-xs space-y-1">
                  <div className="font-extrabold text-text inline-flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-primary" />
                    <span>WiFi Credentials</span>
                  </div>
                  <p>
                    <strong className="text-text">Network (SSID):</strong> {analysis.wifiInfo.ssid || '—'}
                  </p>
                  <p>
                    <strong className="text-text">Security:</strong> {analysis.wifiInfo.encryption}
                  </p>
                  {analysis.wifiInfo.password && (
                    <p>
                      <strong className="text-text">Password:</strong>{' '}
                      <span className="font-mono">{analysis.wifiInfo.password}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload or paste a QR image, or start your webcam above to decode its link, WiFi details, or text.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <div
          className="flex flex-wrap gap-2"
          onMouseEnter={() => prefetchJsQr()}
          onFocus={() => prefetchJsQr()}
        >
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('upload');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
              mode === 'upload'
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface-2 text-text hover:bg-border'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload / Paste Image</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
              mode === 'camera'
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface-2 text-text hover:bg-border'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Scan with Webcam</span>
          </button>
        </div>

        {mode === 'upload' ? (
          <div className="space-y-3">
            <FileDropzone
              allowedTypes={['png', 'jpeg', 'webp']}
              files={files}
              onFilesChange={handleUploadScan}
              multiple={false}
              maxFiles={1}
              disabled={isScanningImage}
              title="Drop a QR code screenshot or photo here, paste with Ctrl+V, or click to select"
            />
            {isScanningImage && (
              <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                <ScanLine className="w-4 h-4 animate-pulse" />
                <span>Decoding QR modules...</span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-primary hover:bg-primary-hover text-white cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Start Live Camera Scanner</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Stop Camera</span>
                </button>
              )}
            </div>

            <div className="rounded-xl border border-border bg-black/90 overflow-hidden flex items-center justify-center min-h-[240px]">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`max-h-[320px] w-full object-contain ${cameraActive ? 'block' : 'hidden'}`}
              />
              {!cameraActive && (
                <div className="text-xs text-slate-300 p-6 text-center">
                  Click <strong className="text-white">Start Live Camera Scanner</strong> and hold a QR code steady inside the frame.
                </div>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
