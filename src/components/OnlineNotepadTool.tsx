import React, { useEffect, useMemo, useState } from 'react';
import {
  NotebookPen,
  Plus,
  Trash2,
  Download,
  Search,
  Replace,
  Check,
  Copy,
} from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { computeDetailedWordCount } from '../utils/wordCounterEngine';
import { downloadBlob } from '../utils/imageTools';
import { getPageConfig } from '../seo/pages';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

interface SavedNote {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

const STORAGE_KEY = 'seo_suite_online_notepad_v1';

const DEFAULT_NOTE: SavedNote = {
  id: 'note-1',
  title: 'Scratchpad Note',
  content: '',
  updatedAt: Date.now(),
};

function loadInitialNotes(): SavedNote[] {
  if (typeof window === 'undefined') return [DEFAULT_NOTE];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [DEFAULT_NOTE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((n) => n && typeof n.id === 'string' && typeof n.content === 'string')
        .map((n) => ({
          id: n.id,
          title: typeof n.title === 'string' && n.title.trim() ? n.title : 'Untitled Note',
          content: n.content,
          updatedAt: typeof n.updatedAt === 'number' ? n.updatedAt : Date.now(),
        }));
    }
  } catch {
    // Ignore storage read blocks in private browsing
  }
  return [DEFAULT_NOTE];
}

export const OnlineNotepadTool: React.FC = () => {
  const pageConfig = getPageConfig('/online-notepad')!;
  const [notes, setNotes] = useState<SavedNote[]>(loadInitialNotes);
  const [activeId, setActiveId] = useState<string>(() => loadInitialNotes()[0]?.id || 'note-1');
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [monospace, setMonospace] = useState(false);
  const [spellcheck, setSpellcheck] = useState(true);
  const [saveLabel, setSaveLabel] = useState('Saved locally');
  const [copied, setCopied] = useState(false);

  const activeNote = notes.find((n) => n.id === activeId) || notes[0] || DEFAULT_NOTE;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      setSaveLabel('Autosaved in browser');
    } catch {
      setSaveLabel('Session-only (storage disabled)');
    }
  }, [notes]);

  const stats = useMemo(
    () => computeDetailedWordCount(activeNote.content),
    [activeNote.content]
  );

  const updateActiveNote = (patch: Partial<SavedNote>) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n
      )
    );
  };

  const handleNewNote = () => {
    const id = `note-${Date.now().toString(36)}`;
    const nextNum = notes.length + 1;
    const created: SavedNote = {
      id,
      title: `Note ${nextNum}`,
      content: '',
      updatedAt: Date.now(),
    };
    setNotes((prev) => [...prev, created]);
    setActiveId(id);
    trackToolUsed('online-notepad', 'new-note');
  };

  const handleDeleteNote = (id: string) => {
    if (notes.length <= 1) {
      updateActiveNote({ content: '', title: 'Scratchpad Note' });
      return;
    }
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (activeId === id && remaining[0]) {
      setActiveId(remaining[0].id);
    }
  };

  const handleReplaceAll = () => {
    if (!findQuery) return;
    const updated = activeNote.content.split(findQuery).join(replaceText);
    updateActiveNote({ content: updated });
    trackToolUsed('online-notepad', 'find-replace');
  };

  const handleDownload = (ext: 'txt' | 'md') => {
    const safeTitle = (activeNote.title || 'note')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'note';
    const blob = new Blob([activeNote.content], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `${safeTitle}.${ext}`);
    trackToolUsed('online-notepad', `download-${ext}`);
  };

  const handleCopyAll = async () => {
    if (!activeNote.content) return;
    try {
      await navigator.clipboard.writeText(activeNote.content);
      setCopied(true);
      trackResultCopied('online-notepad', 'copy_note');
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <ToolLayout
      toolSlug="online-notepad"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      privacyNoticeText="Saved directly in your browser localStorage—never uploaded to any server."
      seoContentLoader={() => import('../content/text-tools-extra').then((m) => m.onlineNotepadContent)}
      resultsTitle="Note Metrics & Export"
      onDownload={() => handleDownload('txt')}
      downloadButtonLabel="Download .txt"
      results={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-bold text-text">
            <span>
              Words: <span className="font-mono text-primary">{stats.words}</span>
            </span>
            <span>
              Characters: <span className="font-mono">{stats.charactersWithSpaces}</span>
            </span>
            <span>
              Lines:{' '}
              <span className="font-mono">
                {activeNote.content ? activeNote.content.split('\n').length : 0}
              </span>
            </span>
            <span className="text-text-muted font-medium">
              Read time: {stats.readingTimeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={!activeNote.content}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text disabled:opacity-45 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Note'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload('md')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .md</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Multi-note Tab Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {notes.map((n) => (
              <div
                key={n.id}
                className={`inline-flex items-center gap-1 rounded-lg border text-xs font-bold ${
                  n.id === activeNote.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-surface-2 text-text-muted hover:text-text'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveId(n.id)}
                  className="px-3 py-1.5 cursor-pointer truncate max-w-[160px]"
                >
                  {n.title || 'Untitled Note'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(n.id)}
                  aria-label={`Close ${n.title}`}
                  className="pr-2 py-1.5 opacity-70 hover:opacity-100 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={handleNewNote}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-border hover:border-primary text-xs font-bold text-text-muted hover:text-primary cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Note</span>
            </button>
          </div>

          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            {saveLabel}
          </span>
        </div>

        {/* Title & Editor Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-primary shrink-0" />
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => updateActiveNote({ title: e.target.value })}
              aria-label="Note title"
              placeholder="Note title..."
              className="w-full px-3 py-1.5 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-bold"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFindReplace((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
              showFindReplace
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface-2 text-text hover:bg-border'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find &amp; Replace</span>
          </button>

          <button
            type="button"
            onClick={() => setMonospace((m) => !m)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
              monospace
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-surface-2 text-text'
            }`}
          >
            Mono Font
          </button>

          <button
            type="button"
            onClick={() => setSpellcheck((s) => !s)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
              spellcheck
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-surface-2 text-text'
            }`}
          >
            Spellcheck {spellcheck ? 'On' : 'Off'}
          </button>
        </div>

        {showFindReplace && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-border bg-surface-2">
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Find text..."
              className="px-3 py-1.5 rounded-lg border border-input-border bg-input-bg text-input-text text-xs"
            />
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Replace with..."
              className="px-3 py-1.5 rounded-lg border border-input-border bg-input-bg text-input-text text-xs"
            />
            <button
              type="button"
              disabled={!findQuery}
              onClick={handleReplaceAll}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-extrabold disabled:opacity-45 cursor-pointer"
            >
              <Replace className="w-3.5 h-3.5" />
              <span>Replace All</span>
            </button>
          </div>
        )}

        <textarea
          rows={15}
          spellCheck={spellcheck}
          value={activeNote.content}
          onChange={(e) => updateActiveNote({ content: e.target.value })}
          placeholder="Start typing notes, meeting action items, drafts, or code snippets... Your text is automatically saved in this browser."
          className={`w-full p-4 rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus ${
            monospace ? 'font-mono text-xs sm:text-sm' : 'text-sm sm:text-base'
          }`}
        />
      </div>
    </ToolLayout>
  );
};
