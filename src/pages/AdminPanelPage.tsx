import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Link2,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  Download,
  Save,
  RotateCcw,
  Plus,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  LayoutDashboard,
  Newspaper,
  UserCheck,
  Edit3,
  X,
  Star,
  Globe,
  Cloud,
  CloudOff,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useSiteContent } from '../context/SiteContentContext';
import { parseGoogleDrivePdfUrlClient } from '../lib/driveUrl';
import {
  deleteLoksewaNoteInCloud,
  saveSiteContentToCloud,
  upsertLoksewaNoteInCloud,
} from '../lib/cloudSync';
import {
  LOKSEWA_LEVELS,
  LOKSEWA_SUBJECTS,
  LoksewaPublicNote,
  SiteContent,
  SiteCustomArticle,
} from '../types/siteContent';

type AdminTab = 'overview' | 'loksewa' | 'content' | 'articles' | 'cv' | 'security';

export const AdminPanelPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const {
    content,
    loksewaNotes,
    adminToken,
    adminExpiresAt,
    usingEnvOverride,
    isAdmin,
    isCloudAdmin,
    cloudEmail,
    cloudUserUid,
    cloudHasContent,
    cloudNotesCount,
    connectCloudAdmin,
    disconnectCloudAdmin,
    unlockAdmin,
    logoutAdmin,
    saveSiteContent,
    resetAllSiteContent,
    refreshLoksewaNotes,
    broadcastUpdate,
    setSessionState,
  } = useSiteContent();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [unlockInput, setUnlockInput] = useState('');
  const [showUnlockPasscode, setShowUnlockPasscode] = useState(false);
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  // Draft site content cloned from live context
  const [draft, setDraft] = useState<SiteContent>(content);
  const [rotatingText, setRotatingText] = useState((content.hero.rotatingPhrases || []).join('\n'));
  const [savingContent, setSavingContent] = useState(false);

  // Sync draft when server content loads or resets
  useEffect(() => {
    setDraft(content);
    setRotatingText((content.hero.rotatingPhrases || []).join('\n'));
  }, [content]);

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

  // Article Editor State
  const [newArticle, setNewArticle] = useState<Omit<SiteCustomArticle, 'id' | 'slug'>>({
    title: '',
    category: 'Cybersecurity News',
    authorName: 'Megha Kumari Gupta',
    publishedDate: new Date().toISOString().split('T')[0],
    readingTime: '5 min read',
    featured: false,
    isResearchReport: false,
    summary: '',
    content: '',
  });

  // Security Passcode Change State
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [changingPasscode, setChangingPasscode] = useState(false);

  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const note of loksewaNotes) {
      counts[note.subject] = (counts[note.subject] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, count]) => ({ name: name.length > 16 ? `${name.slice(0, 15)}…` : name, count }))
      .slice(0, 7);
  }, [loksewaNotes]);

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
      notify('ok', 'Admin Command Center unlocked.');
    }
  };

  const handleSaveDraft = async (override?: Partial<SiteContent>) => {
    setSavingContent(true);
    const phrases = rotatingText
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
    const payload: Partial<SiteContent> = override || {
      announcement: draft.announcement,
      hero: { ...draft.hero, rotatingPhrases: phrases.length ? phrases : draft.hero.rotatingPhrases },
      stats: draft.stats,
      about: draft.about,
      newsletter: draft.newsletter,
      footer: draft.footer,
      faqs: draft.faqs,
      cv: draft.cv,
      customArticles: draft.customArticles,
    };
    const res = await saveSiteContent(payload);
    setSavingContent(false);
    if (res.ok) {
      notify('ok', 'Site content saved and published live.');
    } else {
      notify('err', res.error || 'Failed to save changes.');
    }
  };

  const handleResetDefaults = async () => {
    const res = await resetAllSiteContent();
    if (res.ok) {
      notify('ok', 'All site content restored to defaults.');
    } else {
      notify('err', res.error || 'Failed to reset site content.');
    }
  };

  const handleConnectCloud = async () => {
    setCloudBusy(true);
    const res = await connectCloudAdmin();
    setCloudBusy(false);
    if (res.ok) {
      notify('ok', 'Google Cloud Sync connected. All changes now save permanently and update live on Vercel.');
    } else {
      notify('err', res.error || 'Could not connect Google Cloud Sync.');
    }
  };

  const handleSeedCloudFromLocal = async () => {
    if (!isCloudAdmin || !cloudUserUid) return;
    setCloudBusy(true);
    try {
      await saveSiteContentToCloud(content, cloudUserUid);
      for (const note of loksewaNotes) {
        await upsertLoksewaNoteInCloud(note);
      }
      notify('ok', `Synced site content and ${loksewaNotes.length} Loksewa note(s) to Cloud.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to sync existing data to Cloud.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleAddDrivePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken && !isCloudAdmin) return;
    if (!pdfTitle.trim()) {
      notify('err', 'Please enter a title for the Loksewa note.');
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
          lastError = err instanceof Error ? err.message : 'Could not save note to Cloud.';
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
            lastError = data.error || 'Could not save Google Drive link.';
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
        notify('err', lastError || 'Could not save Google Drive link.');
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
          lastError = err instanceof Error ? err.message : 'Could not update note in Cloud.';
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
          lastError = data.error || 'Could not update note.';
        }
      } catch {
        if (!savedCloud) lastError = 'Network error updating note.';
      }
    }

    if (savedCloud || savedServer) {
      notify('ok', 'Note updated live.');
      setEditingNote(null);
      if (!savedCloud) await refreshLoksewaNotes(true);
      broadcastUpdate('notes');
    } else {
      notify('err', lastError || 'Could not update note.');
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
        lastError = err instanceof Error ? err.message : 'Failed to delete note from Cloud.';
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
        if (!deletedCloud) lastError = 'Network error deleting note.';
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

  const handleAddArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newArticle.title.trim() || !newArticle.content.trim()) {
      notify('err', 'Article title and content are required.');
      return;
    }
    const id = `art-${Date.now()}`;
    const slug = newArticle.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64);
    const updatedArticles = [{ ...newArticle, id, slug: slug || id }, ...draft.customArticles];
    setDraft((prev) => ({ ...prev, customArticles: updatedArticles }));
    await handleSaveDraft({ customArticles: updatedArticles });
    setNewArticle({
      title: '',
      category: 'Cybersecurity News',
      authorName: 'Megha Kumari Gupta',
      publishedDate: new Date().toISOString().split('T')[0],
      readingTime: '5 min read',
      featured: false,
      isResearchReport: false,
      summary: '',
      content: '',
    });
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    if (newPasscode.length < 8) {
      notify('err', 'New passcode must be at least 8 characters long.');
      return;
    }
    if (newPasscode !== confirmPasscode) {
      notify('err', 'New passcode and confirmation do not match.');
      return;
    }
    setChangingPasscode(true);
    try {
      const res = await fetch('/api/admin/passcode', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('err', data.error || 'Could not update passcode.');
      } else {
        if (data.token) {
          setSessionState(String(data.token), typeof data.expiresAt === 'number' ? data.expiresAt : null);
        }
        setCurrentPasscode('');
        setNewPasscode('');
        setConfirmPasscode('');
        notify('ok', 'Admin passcode updated and all older sessions invalidated.');
      }
    } catch {
      notify('err', 'Network error updating passcode.');
    } finally {
      setChangingPasscode(false);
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
            <p className="text-xs font-mono text-[#00D4FF]">Restricted Command Center</p>
            <h1 className="font-display text-2xl font-bold text-white">MKG Admin Panel</h1>
            <p className="text-sm text-slate-400">
              Enter your administrator passcode to manage site content, FAQs, Founder CV details, articles, and
              Loksewa PDF notes.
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
              {unlockBusy ? 'Verifying...' : 'Unlock Admin Panel'}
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
                  notify('ok', 'Admin Panel unlocked via Google Cloud Sync.');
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Top Bar */}
      <div className="mkg-surface-elevated rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1677FF]/20 border border-[#00D4FF]/40 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-[#00D4FF]" />
          </div>
          <div>
            <p className="text-xs font-mono text-[#00D4FF]">
              Admin Active · Real-Time Sync On {remainingText ? `· Auto-lock in ${remainingText}` : ''}
            </p>
            <h1 className="font-display text-2xl font-bold text-white">MKG Admin Command Center</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/loksewa-notes')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white"
          >
            <Globe className="w-3.5 h-3.5 text-[#00D4FF]" />
            View Loksewa Hub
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
                : 'Connect Cloud Sync for Permanent Real-Time Updates on Vercel'}
            </p>
            <p className="text-slate-300 text-xs">
              {isCloudAdmin
                ? 'All site edits and Loksewa Google Drive notes save permanently in Firestore and update every visitor live.'
                : 'Sign in with your authorized admin Google account once so changes stay permanently saved across meghagupta.vercel.app and update live.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isCloudAdmin ? (
            <>
              {(!cloudHasContent || cloudNotesCount === 0) && (
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={handleSeedCloudFromLocal}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {cloudBusy ? 'Syncing...' : 'Sync Existing Data to Cloud'}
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

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'loksewa', label: `Loksewa PDFs (${loksewaNotes.length})`, icon: Link2 },
          { id: 'content', label: 'Site Content', icon: Edit3 },
          { id: 'articles', label: 'FAQs & Articles', icon: Newspaper },
          { id: 'cv', label: 'Founder CV', icon: UserCheck },
          { id: 'security', label: 'Security', icon: Lock },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as AdminTab)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#1677FF] text-white'
                : 'bg-[#0B1426] border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Loksewa PDFs', value: loksewaNotes.length, color: 'text-white' },
              { label: 'Published PDFs', value: publishedCount, color: 'text-[#00D4FF]' },
              { label: 'PDF Opens', value: totalOpens, color: 'text-emerald-400' },
              { label: 'Custom Articles', value: content.customArticles.length, color: 'text-white' },
              { label: 'Live FAQs', value: content.faqs.length, color: 'text-[#00D4FF]' },
            ].map((kpi) => (
              <div key={kpi.label} className="mkg-surface rounded-2xl p-5">
                <p className={`font-mono text-3xl font-bold tabular-nums ${kpi.color}`}>{kpi.value}</p>
                <p className="text-xs text-slate-400 mt-1">{kpi.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 mkg-surface rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold">Loksewa PDF Notes by Subject</h2>
              {chartData.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-sm text-slate-400 text-center px-6">
                  Add your first Google Drive PDF link in the Loksewa PDFs tab to populate subject analytics.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} interval={0} angle={-12} textAnchor="end" />
                      <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          background: '#0B1426',
                          border: '1px solid rgba(255,255,255,0.15)',
                          borderRadius: '10px',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#00D4FF" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 mkg-surface rounded-2xl p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <h2 className="font-display text-lg font-bold">Quick Actions</h2>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('loksewa')}
                    className="w-full text-left p-4 rounded-xl bg-[#070B14] border border-white/10 hover:border-[#00D4FF]/50 transition-colors"
                  >
                    <p className="font-display text-sm font-semibold text-white">Add Google Drive PDF Notes</p>
                    <p className="text-xs text-slate-400 mt-0.5">Link public Computer, Cyber, GK, IQ, or Banking PDFs</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('content')}
                    className="w-full text-left p-4 rounded-xl bg-[#070B14] border border-white/10 hover:border-[#00D4FF]/50 transition-colors"
                  >
                    <p className="font-display text-sm font-semibold text-white">Edit Homepage &amp; Announcement Banner</p>
                    <p className="text-xs text-slate-400 mt-0.5">Update hero headlines, rotating phrases, stats, and footer</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('cv')}
                    className="w-full text-left p-4 rounded-xl bg-[#070B14] border border-white/10 hover:border-[#00D4FF]/50 transition-colors"
                  >
                    <p className="font-display text-sm font-semibold text-white">Update Founder CV Details</p>
                    <p className="text-xs text-slate-400 mt-0.5">Modify education, roles, certifications, and skills live</p>
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-500 pt-2">
                Last content update: {new Date(content.updatedAt).getTime() > 0 ? new Date(content.updatedAt).toLocaleString() : 'Default configuration'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB: LOKSEWA PDF NOTES */}
      {tab === 'loksewa' && (
        <div className="space-y-8">
          {/* Add Google Drive PDF URL Card */}
          <form onSubmit={handleAddDrivePdf} className="mkg-surface-elevated rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Add Loksewa Google Drive PDF URL</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Paste a public Google Drive PDF link. In Google Drive, set Share access to{' '}
                <strong className="text-slate-200">&ldquo;Anyone with the link → Viewer&rdquo;</strong> so visitors can
                open and read the PDF directly without any sign-up or login.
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
              {savingNote ? 'Saving Link...' : 'Add Google Drive PDF'}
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
                        title="Edit Metadata"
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
        </div>
      )}

      {/* TAB: SITE CONTENT */}
      {tab === 'content' && (
        <div className="space-y-6">
          {/* Announcement Banner */}
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Top Announcement Banner</h2>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.announcement.enabled}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, announcement: { ...p.announcement, enabled: e.target.checked } }))
                  }
                  className="accent-[#1677FF]"
                />
                Show Banner
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                value={draft.announcement.text}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, announcement: { ...p.announcement, text: e.target.value } }))
                }
                placeholder="Announcement message"
                className="md:col-span-1 px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={draft.announcement.linkLabel}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, announcement: { ...p.announcement, linkLabel: e.target.value } }))
                }
                placeholder="Link label"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={draft.announcement.linkPath}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, announcement: { ...p.announcement, linkPath: e.target.value } }))
                }
                placeholder="/loksewa-notes"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          {/* Hero Section */}
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Hero Section &amp; Founder Spotlight</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Kicker Line</label>
                <input
                  type="text"
                  value={draft.hero.kicker}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, kicker: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Main Heading</label>
                <input
                  type="text"
                  value={draft.hero.heading}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, heading: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={draft.hero.subtitle}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Animated Rotating Phrases (one per line)</label>
                <textarea
                  rows={3}
                  value={rotatingText}
                  onChange={(e) => setRotatingText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Hero Description</label>
                <textarea
                  rows={3}
                  value={draft.hero.description}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, description: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Primary CTA Button</label>
                <input
                  type="text"
                  value={draft.hero.primaryCta}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, primaryCta: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Secondary CTA Button</label>
                <input
                  type="text"
                  value={draft.hero.secondaryCta}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, secondaryCta: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Founder Badge</label>
                <input
                  type="text"
                  value={draft.hero.founderBadge}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, founderBadge: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Established Label</label>
                <input
                  type="text"
                  value={draft.hero.establishedLabel}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, establishedLabel: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Founder Spotlight Short Bio</label>
                <textarea
                  rows={2}
                  value={draft.hero.founderBioShort}
                  onChange={(e) => setDraft((p) => ({ ...p, hero: { ...p.hero, founderBioShort: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Platform Highlights (4 KPI Cards)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.stats.map((stat, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-2">
                  <input
                    type="text"
                    value={stat.value}
                    onChange={(e) => {
                      const next = [...draft.stats];
                      next[idx] = { ...next[idx], value: e.target.value };
                      setDraft((p) => ({ ...p, stats: next }));
                    }}
                    placeholder="Value"
                    className="w-full px-3 py-1.5 rounded bg-[#0B1426] border border-white/10 text-sm font-mono text-white"
                  />
                  <input
                    type="text"
                    value={stat.label}
                    onChange={(e) => {
                      const next = [...draft.stats];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setDraft((p) => ({ ...p, stats: next }));
                    }}
                    placeholder="Label"
                    className="w-full px-3 py-1.5 rounded bg-[#0B1426] border border-white/10 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={stat.sublabel}
                    onChange={(e) => {
                      const next = [...draft.stats];
                      next[idx] = { ...next[idx], sublabel: e.target.value };
                      setDraft((p) => ({ ...p, stats: next }));
                    }}
                    placeholder="Sublabel"
                    className="w-full px-3 py-1.5 rounded bg-[#0B1426] border border-white/10 text-xs text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* About, Newsletter, Footer */}
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">About, Newsletter &amp; Footer Copy</h2>
            <div className="space-y-3">
              <input
                type="text"
                value={draft.about.heading}
                onChange={(e) => setDraft((p) => ({ ...p, about: { ...p.about, heading: e.target.value } }))}
                placeholder="About Heading"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <textarea
                rows={2}
                value={draft.about.paragraph1}
                onChange={(e) => setDraft((p) => ({ ...p, about: { ...p.about, paragraph1: e.target.value } }))}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <textarea
                rows={2}
                value={draft.about.paragraph2}
                onChange={(e) => setDraft((p) => ({ ...p, about: { ...p.about, paragraph2: e.target.value } }))}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                <input
                  type="text"
                  value={draft.newsletter.heading}
                  onChange={(e) => setDraft((p) => ({ ...p, newsletter: { ...p.newsletter, heading: e.target.value } }))}
                  placeholder="Newsletter Heading"
                  className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={draft.newsletter.buttonLabel}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, newsletter: { ...p.newsletter, buttonLabel: e.target.value } }))
                  }
                  placeholder="Newsletter Button Label"
                  className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={draft.footer.companyName}
                  onChange={(e) => setDraft((p) => ({ ...p, footer: { ...p.footer, companyName: e.target.value } }))}
                  placeholder="Footer Company Name"
                  className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={draft.footer.copyright}
                  onChange={(e) => setDraft((p) => ({ ...p, footer: { ...p.footer, copyright: e.target.value } }))}
                  placeholder="Footer Copyright"
                  className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={savingContent}
              onClick={() => handleSaveDraft()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white"
            >
              <Save className="w-4 h-4" />
              {savingContent ? 'Saving...' : 'Save All Changes'}
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/15 hover:border-rose-400/60 text-sm font-semibold text-slate-300 hover:text-white"
            >
              <RotateCcw className="w-4 h-4" />
              Reset to Defaults
            </button>
          </div>
        </div>
      )}

      {/* TAB: FAQS & ARTICLES */}
      {tab === 'articles' && (
        <div className="space-y-8">
          {/* FAQs Manager */}
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold">Manage FAQs ({draft.faqs.length})</h2>
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, faqs: [...p.faqs, { q: 'New Question', a: 'Answer here.' }] }))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1677FF]/20 border border-[#1677FF]/50 text-xs font-semibold text-[#00D4FF]"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
            <div className="space-y-3">
              {draft.faqs.map((faq, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.q}
                      onChange={(e) => {
                        const next = [...draft.faqs];
                        next[idx] = { ...next[idx], q: e.target.value };
                        setDraft((p) => ({ ...p, faqs: next }));
                      }}
                      className="flex-1 px-3 py-2 rounded bg-[#0B1426] border border-white/10 text-sm font-semibold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, faqs: p.faqs.filter((_, i) => i !== idx) }))}
                      className="p-2 rounded border border-rose-500/30 text-rose-300 hover:bg-rose-500/15"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...next[idx], a: e.target.value };
                      setDraft((p) => ({ ...p, faqs: next }));
                    }}
                    className="w-full px-3 py-2 rounded bg-[#0B1426] border border-white/10 text-xs sm:text-sm text-slate-300"
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleSaveDraft({ faqs: draft.faqs })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
            >
              <Save className="w-3.5 h-3.5" /> Save FAQs Live
            </button>
          </div>

          {/* Publish New Article */}
          <form onSubmit={handleAddArticle} className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Publish News / Research Article</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={newArticle.title}
                onChange={(e) => setNewArticle((p) => ({ ...p, title: e.target.value }))}
                placeholder="Article Title"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={newArticle.category}
                onChange={(e) => setNewArticle((p) => ({ ...p, category: e.target.value }))}
                placeholder="Category"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={newArticle.authorName}
                onChange={(e) => setNewArticle((p) => ({ ...p, authorName: e.target.value }))}
                placeholder="Author"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={newArticle.readingTime}
                onChange={(e) => setNewArticle((p) => ({ ...p, readingTime: e.target.value }))}
                placeholder="5 min read"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
            </div>
            <input
              type="text"
              value={newArticle.summary}
              onChange={(e) => setNewArticle((p) => ({ ...p, summary: e.target.value }))}
              placeholder="Short summary..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <textarea
              rows={4}
              required
              value={newArticle.content}
              onChange={(e) => setNewArticle((p) => ({ ...p, content: e.target.value }))}
              placeholder="Full article content..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(newArticle.isResearchReport)}
                onChange={(e) => setNewArticle((p) => ({ ...p, isResearchReport: e.target.checked }))}
                className="accent-[#1677FF]"
              />
              Show in Research &amp; Reports section
            </label>
            <div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Publish Article
              </button>
            </div>
          </form>

          {/* Existing Custom Articles */}
          {draft.customArticles.length > 0 && (
            <div className="mkg-surface rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-lg font-bold">Published Custom Articles ({draft.customArticles.length})</h3>
              {draft.customArticles.map((art) => (
                <div
                  key={art.id}
                  className="p-4 rounded-xl bg-[#070B14] border border-white/10 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#00D4FF]">
                      {art.category} · {art.publishedDate} {art.isResearchReport ? '· Research Report' : ''}
                    </p>
                    <p className="text-sm font-semibold text-white truncate">{art.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = draft.customArticles.filter((a) => a.id !== art.id);
                      setDraft((p) => ({ ...p, customArticles: next }));
                      await handleSaveDraft({ customArticles: next });
                    }}
                    className="p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: FOUNDER CV EDITOR */}
      {tab === 'cv' && (
        <div className="space-y-6">
          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Founder Profile &amp; Contact</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={draft.cv.fullName}
                onChange={(e) => setDraft((p) => ({ ...p, cv: { ...p.cv, fullName: e.target.value } }))}
                placeholder="Full Name"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={draft.cv.shortLocation}
                onChange={(e) => setDraft((p) => ({ ...p, cv: { ...p.cv, shortLocation: e.target.value } }))}
                placeholder="Location"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={draft.cv.phone}
                onChange={(e) => setDraft((p) => ({ ...p, cv: { ...p.cv, phone: e.target.value } }))}
                placeholder="Phone"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                value={draft.cv.email}
                onChange={(e) => setDraft((p) => ({ ...p, cv: { ...p.cv, email: e.target.value } }))}
                placeholder="Email"
                className="px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Career Objective</label>
                <textarea
                  rows={3}
                  value={draft.cv.careerObjective}
                  onChange={(e) => setDraft((p) => ({ ...p, cv: { ...p.cv, careerObjective: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Certifications (one per line)</label>
                <textarea
                  rows={5}
                  value={draft.cv.certifications.join('\n')}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      cv: { ...p.cv, certifications: e.target.value.split('\n').filter(Boolean) },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-xs sm:text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Skills &amp; Abilities (one per line)</label>
                <textarea
                  rows={4}
                  value={draft.cv.skillsAndAbilities.join('\n')}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      cv: { ...p.cv, skillsAndAbilities: e.target.value.split('\n').filter(Boolean) },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-xs sm:text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div className="mkg-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Work Experience ({draft.cv.workExperience.length})</h2>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    cv: {
                      ...p.cv,
                      workExperience: [{ role: 'New Role', organization: 'Organization' }, ...p.cv.workExperience],
                    },
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1677FF]/20 border border-[#1677FF]/50 text-xs font-semibold text-[#00D4FF]"
              >
                <Plus className="w-3.5 h-3.5" /> Add Role
              </button>
            </div>
            <div className="space-y-2.5">
              {draft.cv.workExperience.map((exp, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...draft.cv.workExperience];
                      next[idx] = { ...next[idx], role: e.target.value };
                      setDraft((p) => ({ ...p, cv: { ...p.cv, workExperience: next } }));
                    }}
                    className="md:col-span-5 px-3 py-2 rounded-lg bg-[#070B14] border border-white/10 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={exp.organization}
                    onChange={(e) => {
                      const next = [...draft.cv.workExperience];
                      next[idx] = { ...next[idx], organization: e.target.value };
                      setDraft((p) => ({ ...p, cv: { ...p.cv, workExperience: next } }));
                    }}
                    className="md:col-span-6 px-3 py-2 rounded-lg bg-[#070B14] border border-white/10 text-xs text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        cv: { ...p.cv, workExperience: p.cv.workExperience.filter((_, i) => i !== idx) },
                      }))
                    }
                    className="md:col-span-1 p-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/15 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={savingContent}
            onClick={() => handleSaveDraft({ cv: draft.cv })}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white"
          >
            <Save className="w-4 h-4" /> Save Founder CV Changes
          </button>
        </div>
      )}

      {/* TAB: SECURITY */}
      {tab === 'security' && (
        <div className="max-w-xl space-y-6">
          <form onSubmit={handleChangePasscode} className="mkg-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Change Administrator Passcode</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Passcodes are hashed server-side using salted scrypt. Updating your passcode immediately invalidates all
              prior admin sessions.
            </p>
            {usingEnvOverride && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                Note: The server environment variable <code className="font-mono">ADMIN_PASSCODE</code> is currently set
                and takes priority over saved passcodes.
              </div>
            )}
            <input
              type="password"
              required
              value={currentPasscode}
              onChange={(e) => setCurrentPasscode(e.target.value)}
              placeholder="Current passcode"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="New passcode (min 8 characters)"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="Confirm new passcode"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            <button
              type="submit"
              disabled={changingPasscode}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
            >
              <Lock className="w-3.5 h-3.5" />
              {changingPasscode ? 'Updating...' : 'Update Passcode'}
            </button>
          </form>

          <div className="mkg-surface rounded-2xl p-6 flex items-center justify-between gap-4">
            <div>
              <p className="font-display font-bold text-sm">Session Protection</p>
              <p className="text-xs text-slate-400">
                Your session token lives solely in memory and clears automatically on refresh or logout.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logoutAdmin();
                onNavigate('/');
              }}
              className="px-4 py-2 rounded-lg border border-rose-500/40 text-xs font-semibold text-rose-200 hover:bg-rose-500/15 shrink-0"
            >
              Logout Now
            </button>
          </div>
        </div>
      )}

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
              <h3 className="font-display text-lg font-bold">Edit Loksewa Note</h3>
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
            <iframe src={previewNote.previewUrl} title={previewNote.title} allow="autoplay" className="flex-1 w-full bg-[#0B1426]" />
          </div>
        </div>
      )}
    </div>
  );
};
