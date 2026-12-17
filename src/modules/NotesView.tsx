import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FileText,
  Folder,
  Loader2,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatDateTime } from '../lib/format';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Note } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  EmptyStateCard,
  PageHeaderCard,
  compactInputCls,
  tintedSurfaceCls,
} from '../components/ui/Primitives';

interface NotesViewProps {
  notes: Note[];
  timezone: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const DEFAULT_FOLDERS = ['Personal', 'Work', 'Household', 'Finance', 'Ideas'];

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  timezone,
  onRefresh,
  onToast,
}) => {
  const accent = MODULE_ACCENTS.notes;
  const isOnline = useOnlineStatus();
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(notes[0]?.id ?? null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftFolder, setDraftFolder] = useState('Personal');
  const [saveState, setSaveState] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>(
    'idle',
  );
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const timerRef = useRef<number | null>(null);

  const activeNote = useMemo(() => {
    if (notes.length === 0) return null;
    return notes.find((n) => n.id === activeNoteId) ?? notes[0];
  }, [notes, activeNoteId]);

  useEffect(() => {
    if (activeNote) {
      setDraftTitle(activeNote.title);
      setDraftContent(activeNote.content);
      setDraftFolder(activeNote.folder);
      setSaveState('saved');
    }
  }, [activeNote?.id]);

  const folders = useMemo(() => {
    const set = new Set<string>(DEFAULT_FOLDERS);
    notes.forEach((n) => set.add(n.folder || 'Personal'));
    return ['All', ...Array.from(set)];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (selectedFolder !== 'All' && n.folder !== selectedFolder) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, selectedFolder, search]);

  const persistNoteUpdate = async (
    noteId: string,
    payload: { title: string; content: string; folder: string },
  ) => {
    if (!navigator.onLine) {
      localStorage.setItem(`daynest_note_draft_${noteId}`, JSON.stringify(payload));
      setSaveState('error');
      return;
    }
    setSaveState('saving');
    try {
      const res = await authFetch(`/api/notes/${noteId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Autosave failed');
      localStorage.removeItem(`daynest_note_draft_${noteId}`);
      await onRefresh();
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const scheduleAutosave = (nextTitle: string, nextContent: string, nextFolder: string) => {
    if (!activeNote) return;
    setSaveState('unsaved');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = activeNote.id;
    timerRef.current = window.setTimeout(() => {
      persistNoteUpdate(id, {
        title: nextTitle,
        content: nextContent,
        folder: nextFolder,
      });
    }, 650);
  };

  const handleCreateNote = async () => {
    setSubmitting(true);
    try {
      const folder = selectedFolder === 'All' ? 'Personal' : selectedFolder;
      const res = await authFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Untitled Note',
          content: '',
          folder,
          isPinned: false,
        }),
      });
      if (!res.ok) throw new Error('Failed to create note');
      const data = await res.json();
      await onRefresh();
      if (data.note?.id) setActiveNoteId(data.note.id);
      onToast('success', 'New note created.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to create note.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (note: Note) => {
    try {
      const res = await authFetch(`/api/notes/${note.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: !note.isPinned }),
      });
      if (!res.ok) throw new Error('Failed to update pin');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to pin note.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/notes/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete note');
      setDeleteTarget(null);
      setActiveNoteId(null);
      await onRefresh();
      onToast('success', 'Note deleted.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete note.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeaderCard
        icon={<FileText className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="My Notes"
        subtitle="Organize folders, pin important references, and edit with automatic saving."
        actions={
          <button
            type="button"
            disabled={submitting}
            onClick={handleCreateNote}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-[#831843] shadow-lg hover:bg-[#FFE2F0] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-5 w-5 text-[#DB2777]" />
            <span>New Note</span>
          </button>
        }
      />

      {/* Folder Filter & Search */}
      <div className={`${tintedSurfaceCls.pink} p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3`}>
        <div className="flex flex-wrap items-center gap-2">
          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setSelectedFolder(folder)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[14px] font-semibold cursor-pointer transition-all ${
                selectedFolder === folder
                  ? 'dn-notes-gradient text-white shadow-xs'
                  : 'bg-white/70 dark:bg-[#1B2745]/75 text-[#831843] dark:text-slate-200 hover:bg-white dark:hover:bg-[#242F55]'
              }`}
            >
              <Folder className="h-3.5 w-3.5" />
              <span>{folder}</span>
            </button>
          ))}
        </div>

        <div className="relative md:w-68">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#BE185D] dark:text-[#F47BAE]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className={`${compactInputCls} pl-10`}
          />
        </div>
      </div>

      {notes.length === 0 ? (
        <EmptyStateCard
          surfaceCls={tintedSurfaceCls.pink}
          icon={<FileText className="h-6 w-6" />}
          iconContainerCls="dn-notes-gradient text-white"
          title="No notes yet"
          description="Create your first note to save ideas, recipes, meeting summaries, or household details."
          action={
            <button
              type="button"
              onClick={handleCreateNote}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold cursor-pointer ${accent.buttonCls}`}
            >
              <Plus className="h-5 w-5" />
              <span>Create First Note</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Note List */}
          <div className={`${tintedSurfaceCls.pink} p-3.5 space-y-2.5 max-h-[620px] overflow-y-auto`}>
            {filteredNotes.length === 0 ? (
              <p className="p-6 text-center text-[14px] font-medium text-[#831843]/80 dark:text-slate-300">
                No matching notes.
              </p>
            ) : (
              filteredNotes.map((note) => {
                const active = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setActiveNoteId(note.id)}
                    className={`w-full text-left rounded-xl p-4 transition-all cursor-pointer border ${
                      active
                        ? 'dn-notes-gradient text-white border-transparent shadow-md'
                        : 'border-white/65 dark:border-[#F47BAE]/15 bg-white/70 dark:bg-[#1B2745]/80 hover:bg-white dark:hover:bg-[#242F55]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[13px] font-semibold ${
                          active ? 'text-pink-100' : 'text-[#BE185D] dark:text-[#F47BAE]'
                        }`}
                      >
                        {note.folder}
                      </span>
                      {note.isPinned && (
                        <Pin
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#FFBC55]' : 'text-[#D97706] dark:text-[#FFBC55]'
                          }`}
                        />
                      )}
                    </div>
                    <p
                      className={`mt-1 text-[15px] sm:text-base font-semibold truncate ${
                        active ? 'text-white' : 'text-[#310B1F] dark:text-white'
                      }`}
                    >
                      {note.title || 'Untitled Note'}
                    </p>
                    <p
                      className={`mt-1 text-[14px] line-clamp-2 ${
                        active ? 'text-pink-100/90' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {note.content || 'Empty note'}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Note Editor */}
          {activeNote && (
            <div className="lg:col-span-2 rounded-2xl border border-[#F47BAE]/35 dark:border-[#F47BAE]/25 bg-gradient-to-br from-[#FFF6FA] via-[#FFEBF4] to-[#F4EAFF] dark:from-[#1B1835] dark:via-[#221736] dark:to-[#141D36] p-6 sm:p-7 shadow-[0_12px_32px_-14px_rgba(219,39,119,0.22)] flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F47BAE]/20 dark:border-[#F47BAE]/15 pb-4">
                <div className="flex items-center gap-3">
                  <select
                    value={draftFolder}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDraftFolder(next);
                      scheduleAutosave(draftTitle, draftContent, next);
                    }}
                    className="rounded-xl border border-[#F47BAE]/35 dark:border-[#F47BAE]/25 bg-white/80 dark:bg-[#1B2745] px-3 py-2 text-[14px] font-semibold text-[#310B1F] dark:text-slate-100"
                  >
                    {DEFAULT_FOLDERS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <span className="text-[13.5px] sm:text-[14px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    Updated {formatDateTime(activeNote.updatedAt, timezone)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-slate-600 dark:text-slate-300">
                    {saveState === 'saving' && (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#DB2777]" />
                        <span>Saving...</span>
                      </>
                    )}
                    {saveState === 'saved' && (
                      <>
                        <Check className="h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
                        <span>Saved</span>
                      </>
                    )}
                    {saveState === 'unsaved' && <span>Unsaved changes</span>}
                    {saveState === 'error' && (
                      <span className="text-[#D97706] dark:text-[#FFBC55]">
                        {isOnline ? 'Save retry needed' : 'Saved locally offline'}
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleTogglePin(activeNote)}
                    className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                      activeNote.isPinned
                        ? 'border-[#FFBC55]/60 bg-[#FFF0D3] dark:bg-[#342619] text-[#B45309] dark:text-[#FFBC55]'
                        : 'border-[#F47BAE]/30 bg-white/70 dark:bg-[#1B2745] text-slate-600 dark:text-slate-300 hover:bg-white'
                    }`}
                    aria-label={activeNote.isPinned ? 'Unpin note' : 'Pin note'}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeNote)}
                    className="rounded-xl border border-[#F47BAE]/30 bg-white/70 dark:bg-[#1B2745] p-2 text-slate-600 dark:text-slate-300 hover:text-[#BE185D] cursor-pointer"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  const next = e.target.value;
                  setDraftTitle(next);
                  scheduleAutosave(next, draftContent, draftFolder);
                }}
                placeholder="Note title..."
                className="font-heading text-[22px] sm:text-[24px] font-semibold text-[#310B1F] dark:text-white bg-transparent focus:outline-none"
              />

              <textarea
                rows={14}
                value={draftContent}
                onChange={(e) => {
                  const next = e.target.value;
                  setDraftContent(next);
                  scheduleAutosave(draftTitle, next, draftFolder);
                }}
                placeholder="Start writing..."
                className="w-full flex-1 resize-none bg-transparent text-[15px] sm:text-base leading-relaxed text-[#310B1F]/90 dark:text-slate-200 focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete note"
        message={`Permanently delete "${deleteTarget?.title || 'Untitled Note'}"?`}
        loading={submitting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
