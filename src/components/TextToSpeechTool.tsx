import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Square, Trash2, Volume2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { trackToolUsed } from '../utils/analytics';

const SAMPLE_SCRIPT = `Reading your own content aloud exposes awkward phrasing, missing commas, and overly dense sentences almost immediately. Adjust playback speed or pick a different device voice to test clarity before publishing.`;

export const TextToSpeechTool: React.FC = () => {
  const pageConfig = getPageConfig('/text-to-speech')!;
  const [text, setText] = useState<string>(SAMPLE_SCRIPT);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [rate, setRate] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(1.0);
  const [status, setStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [charIndex, setCharIndex] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    if (!isSupported) return;
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const available = synth.getVoices();
      setVoices(available);
      if (available.length > 0) {
        setSelectedVoiceUri((prev) => {
          if (prev && available.some((v) => v.voiceURI === prev)) return prev;
          const eng = available.find((v) => v.lang.toLowerCase().startsWith('en'));
          return (eng || available[0]).voiceURI;
        });
      }
    };

    loadVoices();
    synth.addEventListener?.('voiceschanged', loadVoices);

    return () => {
      synth.removeEventListener?.('voiceschanged', loadVoices);
      synth.cancel();
    };
  }, [isSupported]);

  const progressPercent = useMemo(() => {
    if (!text.length || status === 'idle') return 0;
    return Math.min(100, Math.round((charIndex / Math.max(1, text.length)) * 100));
  }, [charIndex, text.length, status]);

  const handlePlay = () => {
    setErrorMsg(null);
    if (!isSupported) {
      setErrorMsg('Web Speech synthesis is unavailable in this browser environment.');
      return;
    }
    const clean = text.trim();
    if (!clean) {
      setErrorMsg('Please enter or paste some text to read aloud.');
      return;
    }

    const synth = window.speechSynthesis;
    if (status === 'paused' && synth.paused) {
      synth.resume();
      setStatus('speaking');
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const matchedVoice = voices.find((v) => v.voiceURI === selectedVoiceUri);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;

    utterance.onboundary = (event) => {
      if (typeof event.charIndex === 'number') {
        setCharIndex(event.charIndex);
      }
    };
    utterance.onend = () => {
      setStatus('idle');
      setCharIndex(0);
    };
    utterance.onerror = () => {
      setStatus('idle');
      setCharIndex(0);
    };

    utteranceRef.current = utterance;
    setCharIndex(0);
    setStatus('speaking');
    trackToolUsed('text-to-speech', 'speak');
    synth.speak(utterance);
  };

  const handlePause = () => {
    if (!isSupported) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  };

  const handleStop = () => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setStatus('idle');
    setCharIndex(0);
  };

  const handleDownload = () => {
    trackToolUsed('text-to-speech', 'download_script');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'speech-script.txt');
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estMinutes = Math.max(1, Math.round(wordCount / (150 * rate)));

  const resultsNode = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Playback State</div>
          <div className="text-lg font-black capitalize text-text mt-0.5">{status}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Word Count / Est. Audio</div>
          <div className="text-lg font-black font-mono text-text mt-0.5">
            {wordCount} words · ~{estMinutes} min
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Installed Device Voices</div>
          <div className="text-lg font-black font-mono text-text mt-0.5">{voices.length}</div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-text-muted">
          <span>Playback Progress</span>
          <span className="font-mono">{progressPercent}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-surface-2 border border-border overflow-hidden">
          <div
            className="h-full bg-[#475569] dark:bg-[#94A3B8] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <ToolLayout
      toolSlug="text-to-speech"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Speech Playback Status"
      results={resultsNode}
      copyText={text}
      copyButtonLabel="Copy Script"
      onDownload={handleDownload}
      downloadButtonLabel="Download Script .txt"
      seoContentLoader={() => import('../content/text-tools-2').then((m) => m.textToSpeechContent)}
    >
      <div className="space-y-4">
        {!isSupported && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200">
            Web Speech API (`speechSynthesis`) is not exposed in this browser runtime. Copy or download your script or open in desktop Chrome, Safari, or Edge to play native audio voices.
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="tts-input" className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>Text Script to Read Aloud</span>
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                handleStop();
                setText(SAMPLE_SCRIPT);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-text cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sample</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleStop();
                setText('');
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-danger cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="tts-input"
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste article copy, notes, or scripts here to listen aloud..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus text-sm leading-relaxed"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="tts-voice" className="text-xs font-bold text-text">
              System Voice
            </label>
            <select
              id="tts-voice"
              value={selectedVoiceUri}
              onChange={(e) => setSelectedVoiceUri(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus text-xs sm:text-sm font-semibold"
            >
              {voices.length === 0 ? (
                <option value="">Default Browser Voice</option>
              ) : (
                voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-text">
              <label htmlFor="tts-rate">Speed (Rate)</label>
              <span className="font-mono">{rate.toFixed(1)}×</span>
            </div>
            <input
              id="tts-rate"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-text">
              <label htmlFor="tts-pitch">Pitch</label>
              <span className="font-mono">{pitch.toFixed(1)}</span>
            </div>
            <input
              id="tts-pitch"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={pitch}
              onChange={(e) => setPitch(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handlePlay}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#475569] hover:bg-[#334155] dark:bg-[#334155] dark:hover:bg-[#475569] text-white transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{status === 'paused' ? 'Resume' : 'Speak Text'}</span>
          </button>

          <button
            type="button"
            disabled={status !== 'speaking'}
            onClick={handlePause}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-border bg-surface-2 hover:bg-border text-text disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
            <span>Pause</span>
          </button>

          <button
            type="button"
            disabled={status === 'idle'}
            onClick={handleStop}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-border bg-surface-2 hover:bg-border text-text disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Square className="w-4 h-4" />
            <span>Stop</span>
          </button>
        </div>
      </div>
    </ToolLayout>
  );
};
