import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Link2,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  Download,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Edit3,
  X,
  Star,
  Globe,
  Cloud,
  CloudOff,
} from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { parseGoogleDrivePdfUrlClient } from '../lib/driveUrl';
import { deleteLoksewaNoteInCloud, upsertLoksewaNoteInCloud } from '../lib/cloudSync';
import {
  LOKSEWA_LEVELS,
  LOKSEWA_SUBJECTS,
  LoksewaPublicNote,
} from '../types/siteContent';

export const AdminPanelPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const {
    loksewaNotes,
    adminToken,
    adminExpiresAt,
    isAdmin,
    isCloudAdmin,
    cloudEmail,
    cloudNotesCount,
    connectCloudAdmin,
    disconnectCloudAdmin,
    unlockAdmin,
    logoutAdmin,
    refreshLoksewaNotes,
    broadcastUpdate,
  } = useSiteContent();

  const [unlockInput, setUnlockInput] = useState('');
  const [showUnlockPasscode, setShowUnlockPasscode] = useState(false);
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  // Fetch all notes (including drafts) when admin session is active
  useEffect(() => {
    if (isAdmin) {
      refreshLoksewaNotes(true);
    }
  }, [isAdmin, refreshLoksewaNotes]);

  // Remaining session time countdown
  const [remainingText, setRemainingText] = useState('');
  useEffect(() => {
    if (!adminExpiresAt || !isAdmin) {
      setRemainingText('');
      return;
    }
    const update = () => {
      const diffMs = Math.max(0, adminExpiresAt - Date.now());
      const mins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      setRemainingText(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [adminExpiresAt, isAdmin]);

  // Loksewa Google Drive PDF Form
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfDriveUrl, setPdfDriveUrl] = useState('');
  const [pdfSubject, setPdfSubject] = useState<string>(LOKSEWA_SUBJECTS[0]);
  const [pdfLevel, setPdfLevel] = useState<string>(LOKSEWA_LEVELS[0]);
  const [pdfLanguage, setPdfLanguage] = useState<'Nepali' | 'English' | 'Bilingual'>('Bilingual');
  const [pdfDescription, setPdfDescription] = useState('');
  const [pdfFeatured, setPdfFeatured] = useState(false);
  const [pdfPublished, setPdfPublished] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [editingNote, setEditingNote] = useState<LoksewaPublicNote | null>(null);
  const [previewNote, setPreviewNote] = useState<LoksewaPublicNote | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockInput.trim()) return;
    setUnlockBusy(true);
    setUnlockError('');
    const res = await unlockAdmin(unlockInput.trim());
    setUnlockBusy(false);
    if (!res.ok) {
      setUnlockError(res.error || 'Access denied.');
    } else {
      setUnlockInput('');
      notify('ok', 'PDF Admin Panel unlocked.');
    }
  };

  const handleConnectCloud = async () => {
    setCloudBusy(true);
    const res = await connectCloudAdmin();
    setCloudBusy(false);
    if (res.ok) {
      notify('ok', 'Google Cloud Sync connected. All PDF notes now save permanently and sync live.');
    } else {
      notify('err', res.error || 'Could not connect Google Cloud Sync.');
    }
  };

  const handleSeedCloudNotes = async () => {
    if (!isCloudAdmin) return;
    setCloudBusy(true);
    try {
      for (const note of loksewaNotes) {
        await upsertLoksewaNoteInCloud(note);
      }
      notify('ok', `Synced ${loksewaNotes.length} PDF note(s) to Cloud.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to sync existing PDF notes to Cloud.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleAddDrivePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken && !isCloudAdmin) return;
    if (!pdfTitle.trim()) {
      notify('err', 'Please enter a title for the PDF note.');
      return;
    }
    const parsedDrive = parseGoogleDrivePdfUrlClient(pdfDriveUrl.trim());
    if (!parsedDrive.valid) {
      notify('err', parsedDrive.error);
      return;
    }
    setSavingNote(true);
    let savedCloud = false;
    let savedServer = false;
    let lastError = '';
    const noteId = `lok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const newNote: LoksewaPublicNote = {
      id: noteId,
      title: pdfTitle.trim(),
      subject: pdfSubject,
      level: pdfLevel,
      language: pdfLanguage,
      description: pdfDescription.trim(),
      driveFileId: parsedDrive.fileId,
      driveUrl: parsedDrive.driveUrl,
      previewUrl: parsedDrive.previewUrl,
      downloadUrl: parsedDrive.downloadUrl,
      opens: 0,
      featured: pdfFeatured,
      published: pdfPublished,
      addedAt: new Date().toISOString(),
    };

    try {
      if (isCloudAdmin) {
        try {
          await upsertLoksewaNoteInCloud(newNote);
          savedCloud = true;
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Could not save PDF note to Cloud.';
        }
      }

      if (adminToken) {
        try {
          const res = await fetch('/api/admin/loksewa/notes', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({
              title: newNote.title,
              driveUrl: newNote.driveUrl,
              subject: newNote.subject,
              level: newNote.level,
              language: newNote.language,
              description: newNote.description,
              featured: newNote.featured,
              published: newNote.published,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            savedServer = true;
          } else if (!savedCloud) {
            lastError = data.error || 'Could not save Google Drive PDF link.';
          }
        } catch (err) {
          if (!savedCloud) {
            lastError = err instanceof Error ? err.message : 'Network error saving PDF link.';
          }
        }
      }

      if (savedCloud || savedServer) {
        notify('ok', `"${newNote.title}" added and published live.`);
        setPdfTitle('');
        setPdfDriveUrl('');
        setPdfDescription('');
        setPdfFeatured(false);
        setPdfPublished(true);
        if (!savedCloud) {
          await refreshLoksewaNotes(true);
        }
        broadcastUpdate('notes');
      } else {
        notify('err', lastError || 'Could not save Google Drive PDF link.');
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handlePatchNote = async (id: string, patch: Record<string, unknown>) => {
    if (!adminToken && !isCloudAdmin) return;
    let savedCloud = false;
    let savedServer = false;
    let lastError = '';

    if (isCloudAdmin) {
      const existing = loksewaNotes.find((n) => n.id === id);
      if (existing) {
        let nextDrive = {
          driveFileId: existing.driveFileId,
          driveUrl: existing.driveUrl,
          previewUrl: existing.previewUrl,
          downloadUrl: existing.downloadUrl,
        };
        if (typeof patch.driveUrl === 'string' && patch.driveUrl.trim()) {
          const parsed = parseGoogleDrivePdfUrlClient(patch.driveUrl.trim());
          if (!parsed.valid) {
            notify('err', parsed.error);
            return;
          }
          nextDrive = {
            driveFileId: parsed.fileId,
            driveUrl: parsed.driveUrl,
            previewUrl: parsed.previewUrl,
            downloadUrl: parsed.downloadUrl,
          };
        }
        const updated: LoksewaPublicNote = {
          ...existing,
          ...nextDrive,
          title: typeof patch.title === 'string' ? patch.title.trim() : existing.title,
          subject: typeof patch.subject === 'string' ? patch.subject : existing.subject,
          level: typeof patch.level === 'string' ? patch.level : existing.level,
          language:
            patch.language === 'Nepali' || patch.language === 'English' || patch.language === 'Bilingual'
              ? patch.language
              : existing.language,
          description:
            typeof patch.description === 'string' ? patch.description.trim() : existing.description,
          featured: typeof patch.featured === 'boolean' ? patch.featured : existing.featured,
          published: typeof patch.published === 'boolean' ? patch.published : existing.published,
        };
        try {
          await upsertLoksewaNoteInCloud(updated);
          savedCloud = true;
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Could not update PDF note in Cloud.';
        }
      }
    }

    if (adminToken) {
      try {
        const res = await fetch(`/api/admin/loksewa/notes/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          savedServer = true;
        } else if (!savedCloud) {
          lastError = data.error || 'Could not update PDF note.';
        }
      } catch {
        if (!savedCloud) lastError = 'Network error updating PDF note.';
      }
    }

    if (savedCloud || savedServer) {
      notify('ok', 'PDF note updated live.');
      setEditingNote(null);
      if (!savedCloud) await refreshLoksewaNotes(true);
      broadcastUpdate('notes');
    } else {
      notify('err', lastError || 'Could not update PDF note.');
    }
  };

  const handleDeleteNote = async (note: LoksewaPublicNote) => {
    if (!adminToken && !isCloudAdmin) return;
    let deletedCloud = false;
    let deletedServer = false;
    let lastError = '';

    if (isCloudAdmin) {
      try {
        await deleteLoksewaNoteInCloud(note.id);
        deletedCloud = true;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Failed to delete PDF note from Cloud.';
      }
    }

    if (adminToken) {
      try {
        const res = await fetch(`/api/admin/loksewa/notes/${encodeURIComponent(note.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          deletedServer = true;
        } else if (!deletedCloud) {
          const data = await res.json().catch(() => ({}));
          lastError = data.error || 'Failed to delete PDF note.';
        }
      } catch {
        if (!deletedCloud) lastError = 'Network error deleting PDF note.';
      }
    }

    if (deletedCloud || deletedServer) {
      notify('ok', `Deleted "${note.title}".`);
      if (!deletedCloud) await refreshLoksewaNotes(true);
      broadcastUpdate('notes');
    } else {
      notify('err', lastError || 'Failed to delete PDF note.');
    }
  };

  // LOCKED STATE
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-24">
        <div className="mkg-surface-elevated rounded-2xl p-8 space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1677FF]/15 border border-[#00D4FF]/40 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-[#00D4FF]" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#00D4FF]">Restricted PDF Manager</p>
            <h1 className="font-display text-2xl font-bold text-white">MKG PDF Admin Panel</h1>
            <p className="text-sm text-slate-400">
              Enter your administrator passcode or sign in with your admin Google account to add and manage Loksewa
              Google Drive PDF notes.
            </p>
          </div>

          <form onSubmit={handleUnlockSubmit} className="space-y-3 text-left">
            <div className="relative">
              <input
                type={showUnlockPasscode ? 'text' : 'password'}
                value={unlockInput}
                onChange={(e) => setUnlockInput(e.target.value)}
                placeholder="Administrator passcode"
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="w-full pl-4 pr-11 py-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="button"
                onClick={() => setShowUnlockPasscode((v) => !v)}
                aria-label={showUnlockPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-3 top-3 text-slate-400 hover:text-white"
              >
                {showUnlockPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {unlockError && <p className="text-xs text-rose-400">{unlockError}</p>}
            <button
              type="submit"
              disabled={unlockBusy}
              className="w-full py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
            >
              {unlockBusy ? 'Verifying...' : 'Unlock PDF Admin Panel'}
            </button>
          </form>

          <div className="pt-2 border-t border-white/10 space-y-3">
            <button
              type="button"
              disabled={cloudBusy}
              onClick={async () => {
                setCloudBusy(true);
                setUnlockError('');
                const res = await connectCloudAdmin();
                setCloudBusy(false);
                if (!res.ok) {
                  setUnlockError(res.error || 'Google Cloud sign-in failed.');
                } else {
                  notify('ok', 'PDF Admin Panel unlocked via Google Cloud Sync.');
                }
              }}
              className="w-full py-2.5 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 bg-[#070B14] text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Cloud className="w-4 h-4 text-[#00D4FF]" />
              {cloudBusy ? 'Connecting...' : 'Unlock with Admin Google Account'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-xs text-slate-400 hover:text-white"
          >
            Return to Homepage
          </button>
        </div>
      </div>
    );
  }

  const publishedCount = loksewaNotes.filter((n) => n.published).length;
  const totalOpens = loksewaNotes.reduce((sum, n) => sum + (n.opens || 0), 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Top Bar */}
      <div className="mkg-surface-elevated rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1677FF]/20 border border-[#00D4FF]/40 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-[#00D4FF]" />
          </div>
          <div>
            <p className="text-xs font-mono text-[#00D4FF]">
              PDF Manager Active · Real-Time Sync On {remainingText ? `· Auto-lock in ${remainingText}` : ''}
            </p>
            <h1 className="font-display text-2xl font-bold text-white">Loksewa PDF Admin Panel</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/loksewa-notes')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white"
          >
            <Globe className="w-3.5 h-3.5 text-[#00D4FF]" />
            View Loksewa Notes
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white"
          >
            View Live Site
          </button>
          <button
            type="button"
            onClick={async () => {
              await logoutAdmin();
              if (isCloudAdmin) {
                await disconnectCloudAdmin();
              }
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 hover:bg-rose-500/25 text-xs font-semibold text-rose-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock &amp; Logout
          </button>
        </div>
      </div>

      {/* Cloud Sync Status Strip */}
      <div
        className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isCloudAdmin
            ? 'bg-emerald-500/10 border-emerald-500/35'
            : 'bg-amber-500/10 border-amber-500/35'
        }`}
      >
        <div className="flex items-start gap-3">
          {isCloudAdmin ? (
            <Cloud className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
          ) : (
            <CloudOff className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          )}
          <div className="text-xs sm:text-sm space-y-0.5">
            <p className={`font-semibold ${isCloudAdmin ? 'text-emerald-200' : 'text-amber-200'}`}>
              {isCloudAdmin
                ? `Cloud Sync Connected (${cloudEmail || 'Admin'})`
                : 'Connect Cloud Sync for Permanent Real-Time PDF Storage'}
            </p>
            <p className="text-slate-300 text-xs">
              {isCloudAdmin
                ? 'Every Google Drive PDF note you add, edit, or delete updates live for all visitors.'
                : 'Sign in with your authorized admin Google account so PDF notes stay permanently saved and sync live across devices.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isCloudAdmin ? (
            <>
              {cloudNotesCount === 0 && loksewaNotes.length > 0 && (
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={handleSeedCloudNotes}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {cloudBusy ? 'Syncing...' : 'Sync Existing PDFs to Cloud'}
                </button>
              )}
              <button
                type="button"
                onClick={disconnectCloudAdmin}
                className="px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs text-slate-200"
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={cloudBusy}
              onClick={handleConnectCloud}
              className="px-4 py-2 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white disabled:opacity-60"
            >
              {cloudBusy ? 'Connecting...' : 'Connect Google Cloud Sync'}
            </button>
          )}
        </div>
      </div>

      {/* Inline Toast */}
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm border ${
            toast.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{toast.text}</span>
        </motion.div>
      )}

      {/* PDF Quick Counts */}
      <div className="grid grid-cols-3 gap-4">
        <div className="mkg-surface rounded-2xl p-5">
          <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">{loksewaNotes.length}</p>
          <p className="text-xs text-slate-400 mt-1">Total PDFs</p>
        </div>
        <div className="mkg-surface rounded-2xl p-5">
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00D4FF] tabular-nums">{publishedCount}</p>
          <p className="text-xs text-slate-400 mt-1">Published Live</p>
        </div>
        <div className="mkg-surface rounded-2xl p-5">
          <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums">{totalOpens}</p>
          <p className="text-xs text-slate-400 mt-1">Total Opens</p>
        </div>
      </div>

      {/* Add Google Drive PDF URL Form */}
      <form onSubmit={handleAddDrivePdf} className="mkg-surface-elevated rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Add Loksewa Google Drive PDF URL</h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Paste a public Google Drive PDF link. In Google Drive, set Share access to{' '}
            <strong className="text-slate-200">&ldquo;Anyone with the link → Viewer&rdquo;</strong> so visitors can open
            and read the PDF directly without any sign-up or login.
          </p>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1">Google Drive PDF URL</label>
          <div className="relative">
            <Link2 className="w-4 h-4 text-[#00D4FF] absolute left-3.5 top-3.5" />
            <input
              type="url"
              value={pdfDriveUrl}
              onChange={(e) => setPdfDriveUrl(e.target.value)}
              required
              placeholder="https://drive.google.com/file/d/YOUR_FILE_ID/view?usp=sharing"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            Supports standard share links (<code className="font-mono">/file/d/ID/view</code>,{' '}
            <code className="font-mono">/open?id=ID</code>, <code className="font-mono">/uc?id=ID</code>).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Note Title</label>
            <input
              type="text"
              value={pdfTitle}
              onChange={(e) => setPdfTitle(e.target.value)}
              required
              placeholder="e.g., Computer Operator Complete Networking Notes"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Subject</label>
            <select
              value={pdfSubject}
              onChange={(e) => setPdfSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            >
              {LOKSEWA_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Exam Level</label>
            <select
              value={pdfLevel}
              onChange={(e) => setPdfLevel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            >
              {LOKSEWA_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Language</label>
            <select
              value={pdfLanguage}
              onChange={(e) => setPdfLanguage(e.target.value as 'Nepali' | 'English' | 'Bilingual')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            >
              <option value="Bilingual">Bilingual</option>
              <option value="English">English</option>
              <option value="Nepali">Nepali</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1">Short Description</label>
          <textarea
            rows={2}
            value={pdfDescription}
            onChange={(e) => setPdfDescription(e.target.value)}
            placeholder="Syllabus coverage, chapters included, or revision tips..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={pdfPublished}
              onChange={(e) => setPdfPublished(e.target.checked)}
              className="rounded accent-[#1677FF]"
            />
            Publish immediately on Loksewa Notes page
          </label>
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={pdfFeatured}
              onChange={(e) => setPdfFeatured(e.target.checked)}
              className="rounded accent-amber-400"
            />
            Feature on Homepage preview
          </label>
        </div>

        <button
          type="submit"
          disabled={savingNote}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white"
        >
          <Link2 className="w-4 h-4" />
          {savingNote ? 'Saving PDF Link...' : 'Add Google Drive PDF'}
        </button>
      </form>

      {/* Manage Existing Notes */}
      <div className="mkg-surface rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold">Manage Google Drive PDF Notes ({loksewaNotes.length})</h2>
        {loksewaNotes.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">No Google Drive PDF notes added yet.</p>
        ) : (
          <div className="space-y-3">
            {loksewaNotes.map((note) => (
              <div
                key={note.id}
                className="p-4 rounded-xl bg-[#070B14] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-mono text-[#00D4FF]">
                    {note.subject} · {note.level} · {note.language} · {note.opens || 0} opens
                  </p>
                  <p className="font-display text-base font-bold text-white truncate">
                    {note.title}
                    {!note.published && <span className="ml-2 text-xs font-mono text-slate-400">(Draft)</span>}
                    {note.featured && <span className="ml-2 text-xs font-mono text-amber-300">★ Featured</span>}
                  </p>
                  {note.description && <p className="text-xs text-slate-400 line-clamp-1">{note.description}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePatchNote(note.id, { published: !note.published })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      note.published
                        ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10'
                        : 'border-white/15 text-slate-300 hover:text-white'
                    }`}
                  >
                    {note.published ? 'Published' : 'Draft'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePatchNote(note.id, { featured: !note.featured })}
                    title="Toggle Featured"
                    className={`p-2 rounded-lg border ${
                      note.featured
                        ? 'border-amber-400/50 text-amber-300 bg-amber-400/10'
                        : 'border-white/15 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingNote(note)}
                    title="Edit PDF"
                    className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewNote(note)}
                    title="Preview PDF"
                    className="p-2 rounded-lg border border-white/15 text-[#00D4FF] hover:bg-white/5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={note.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open in Google Drive"
                    className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-[#00D4FF]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={note.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Download PDF"
                    className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note)}
                    title="Delete PDF"
                    className="p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Note Modal */}
      {editingNote && (
        <div
          onClick={() => setEditingNote(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg mkg-surface-elevated rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Edit PDF Note</h3>
              <button type="button" onClick={() => setEditingNote(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editingNote.title}
              onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
              placeholder="Note Title"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <input
              type="url"
              value={editingNote.driveUrl}
              onChange={(e) => setEditingNote({ ...editingNote, driveUrl: e.target.value })}
              placeholder="https://drive.google.com/file/d/FILE_ID/view?usp=sharing"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={editingNote.subject}
                onChange={(e) => setEditingNote({ ...editingNote, subject: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
              >
                {LOKSEWA_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={editingNote.level}
                onChange={(e) => setEditingNote({ ...editingNote, level: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
              >
                {LOKSEWA_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={editingNote.description}
              onChange={(e) => setEditingNote({ ...editingNote, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNote(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePatchNote(editingNote.id, {
                    title: editingNote.title,
                    driveUrl: editingNote.driveUrl,
                    subject: editingNote.subject,
                    level: editingNote.level,
                    description: editingNote.description,
                  })
                }
                className="px-4 py-2 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview PDF Modal */}
      {previewNote && (
        <div
          onClick={() => setPreviewNote(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl h-[86vh] mkg-surface-elevated rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
              <p className="font-display text-sm font-bold text-white truncate">{previewNote.title}</p>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewNote.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#00D4FF]" />
                  Open in New Tab
                </a>
                <button type="button" onClick={() => setPreviewNote(null)} className="text-slate-300 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewNote.previewUrl}
              title={previewNote.title}
              allow="autoplay"
              className="flex-1 w-full bg-[#0B1426]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
