import React, { useState } from 'react';
import { Loader2, RefreshCw, Sparkles, Wand2, Info } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import {
  downloadBlob,
  IMAGE_GEN_ASPECT_RATIOS,
  IMAGE_GEN_STYLES,
} from '../utils/imageTools';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

function getAspectDimensions(ratio: string): { width: number; height: number } {
  switch (ratio) {
    case '16:9':
      return { width: 1344, height: 768 };
    case '4:3':
      return { width: 1152, height: 896 };
    case '3:4':
      return { width: 896, height: 1152 };
    case '9:16':
      return { width: 768, height: 1344 };
    default:
      return { width: 1024, height: 1024 };
  }
}

interface GeneratedImageState {
  imageDataUrl: string;
  prompt: string;
  aspectRatio: string;
  style: string;
  notes?: string;
}

export const TextToImageTool: React.FC = () => {
  const pageConfig = getPageConfig('/text-to-image')!;
  const [prompt, setPrompt] = useState(
    'Warm minimalist desk flatlay with an open notebook, mechanical keyboard, and morning window sunlight for a productivity blog header'
  );
  const [style, setStyle] = useState('photorealistic');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [avoid, setAvoid] = useState('text, watermarks, cluttered background');
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [generated, setGenerated] = useState<GeneratedImageState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paidKeyNeeded, setPaidKeyNeeded] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
  } | null>(null);

  const runGenerate = async (turnstileToken?: string) => {
    if (!prompt.trim() || prompt.trim().length < 3 || isLoading) return;
    setErrorMsg(null);
    setPaidKeyNeeded(false);
    setTurnstileState(null);
    setLiveStatus('Sending prompt to image generator...');
    setIsLoading(true);

    try {
      const data = await streamSsePost<any>(
        '/api/text-to-image',
        {
          prompt: prompt.trim(),
          style,
          aspectRatio,
          avoid: avoid.trim(),
        },
        {
          turnstileToken,
          onStatus: (msg) => {
            if (msg) setLiveStatus(msg);
          },
        },
        55000
      );

      if (data?.imageDataUrl) {
        setGenerated({
          imageDataUrl: data.imageDataUrl,
          prompt: prompt.trim(),
          aspectRatio: data.aspectRatio || aspectRatio,
          style: data.style || style,
          notes: data.notes,
        });
        trackToolUsed('text-to-image', `${style}:${aspectRatio}`);
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
        });
      } else {
        const msg = err?.message || 'Unable to generate image from prompt right now.';
        setErrorMsg(msg);
        if (err?.paidKeyRequired || /billing|paid|402|quota/i.test(msg)) {
          setPaidKeyNeeded(true);
        }
        trackErrorShown('text-to-image', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
    }
  };

  const handleDownloadImage = async () => {
    if (!generated?.imageDataUrl) return;
    try {
      const resp = await fetch(generated.imageDataUrl);
      const blob = await resp.blob();
      const ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
      downloadBlob(blob, `ai-generated-${aspectRatio.replace(':', 'x')}.${ext}`);
    } catch {
      // Ignore blob download fallback errors
    }
  };

  return (
    <ToolLayout
      toolSlug="text-to-image"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="ai-server"
      seoContentLoader={() =>
        import('../content/image-tools-ocr-gen').then((m) => m.textToImageContent)
      }
      resultsTitle="Generated Image Output"
      copyText={generated ? generated.prompt : undefined}
      copyButtonLabel="Copy Prompt"
      onDownload={generated ? handleDownloadImage : undefined}
      downloadButtonLabel="Download Image"
      results={
        generated ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-md font-bold bg-surface-2 border border-border text-text">
                  Style: {generated.style}
                </span>
                <span className="px-2.5 py-1 rounded-md font-bold bg-surface-2 border border-border text-text">
                  Aspect: {generated.aspectRatio}
                </span>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => runGenerate()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Regenerate</span>
              </button>
            </div>

            <div className="rounded-xl border border-border bg-surface-2 p-3 flex justify-center">
              {(() => {
                const dims = getAspectDimensions(generated.aspectRatio);
                return (
                  <img
                    src={generated.imageDataUrl}
                    alt={generated.prompt}
                    width={dims.width}
                    height={dims.height}
                    decoding="async"
                    className="max-h-[540px] w-auto rounded-lg object-contain shadow-xs"
                  />
                );
              })()}
            </div>

            {generated.notes && (
              <p className="text-xs text-text-muted">{generated.notes}</p>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center space-y-2">
            <Wand2 className="w-8 h-8 mx-auto text-text-muted" />
            <p className="text-sm font-bold text-text">Ready to generate your visual asset</p>
            <p className="text-xs text-text-muted max-w-lg mx-auto leading-relaxed">
              Describe the scene, choose an aspect ratio and style preset above, and click{' '}
              <strong className="text-text">Generate Image</strong>. No fake placeholder artwork
              will ever be substituted if generation fails.
            </p>
          </div>
        )
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runGenerate();
        }}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="t2i-prompt"
            className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
          >
            Image Prompt
          </label>
          <textarea
            id="t2i-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
            placeholder="Describe subject, lighting, setting, and mood in plain detail..."
            className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="t2i-style"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Visual Style Preset
            </label>
            <select
              id="t2i-style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              disabled={isLoading}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {IMAGE_GEN_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="t2i-ratio"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Aspect Ratio
            </label>
            <select
              id="t2i-ratio"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              disabled={isLoading}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {IMAGE_GEN_ASPECT_RATIOS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="t2i-avoid"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Elements to Avoid (Optional)
            </label>
            <input
              id="t2i-avoid"
              type="text"
              value={avoid}
              onChange={(e) => setAvoid(e.target.value)}
              disabled={isLoading}
              placeholder="e.g. text, watermarks, blurry edges"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || prompt.trim().length < 3}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{liveStatus || 'Generating Image...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Image</span>
            </>
          )}
        </button>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runGenerate(token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </React.Suspense>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs space-y-1.5"
          >
            <div className="flex items-center gap-1.5 font-bold">
              <Info className="w-4 h-4 shrink-0" />
              <span>{paidKeyNeeded ? 'Billing-Enabled Gemini API Key Required' : 'Image Generation Notice'}</span>
            </div>
            <p className="leading-relaxed">{errorMsg}</p>
          </div>
        )}
      </form>
    </ToolLayout>
  );
};
