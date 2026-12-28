import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  CLOUD_ADMIN_EMAIL,
  isVerifiedCloudAdmin,
  saveSiteContentToCloud,
  subscribeLoksewaNotes,
  subscribeSiteContent,
} from '../lib/cloudSync';
import {
  DEFAULT_SITE_CONTENT,
  LoksewaPublicNote,
  SiteContent,
} from '../types/siteContent';

interface SiteContentContextValue {
  content: SiteContent;
  contentLoaded: boolean;
  loksewaNotes: LoksewaPublicNote[];
  adminToken: string | null;
  adminExpiresAt: number | null;
  usingEnvOverride: boolean;
  isAdmin: boolean;
  isCloudAdmin: boolean;
  cloudEmail: string | null;
  cloudUserUid: string | null;
  cloudHasContent: boolean;
  cloudNotesCount: number;
  connectCloudAdmin: () => Promise<{ ok: boolean; error?: string }>;
  disconnectCloudAdmin: () => Promise<void>;
  refreshContent: () => Promise<void>;
  refreshLoksewaNotes: (includeDrafts?: boolean) => Promise<void>;
  broadcastUpdate: (topic: 'content' | 'notes') => void;
  unlockAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string; status?: number }>;
  logoutAdmin: () => Promise<void>;
  saveSiteContent: (patch: Partial<SiteContent>) => Promise<{ ok: boolean; error?: string }>;
  resetAllSiteContent: () => Promise<{ ok: boolean; error?: string }>;
  setSessionState: (token: string | null, expiresAt: number | null) => void;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);
const LIVE_CHANNEL_NAME = 'mkg_live_sync';

const DEFAULT_FALLBACK_NOTES: LoksewaPublicNote[] = [
  {
    id: 'lok_03b0bffa-6a7',
    title: 'C programming',
    subject: 'Computer Science & IT',
    level: 'Computer Operator',
    language: 'English',
    description: '',
    driveFileId: '1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj',
    driveUrl: 'https://drive.google.com/file/d/1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj/view',
    previewUrl: 'https://drive.google.com/file/d/1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj',
    opens: 0,
    featured: false,
    published: true,
    addedAt: '2026-12-28T08:36:45.190Z',
  },
];

function mergeLocalContent(base: SiteContent, patch: Partial<SiteContent>): SiteContent {
  return {
    ...base,
    ...patch,
    announcement: patch.announcement ? { ...base.announcement, ...patch.announcement } : base.announcement,
    hero: patch.hero ? { ...base.hero, ...patch.hero } : base.hero,
    about: patch.about ? { ...base.about, ...patch.about } : base.about,
    newsletter: patch.newsletter ? { ...base.newsletter, ...patch.newsletter } : base.newsletter,
    footer: patch.footer ? { ...base.footer, ...patch.footer } : base.footer,
    cv: patch.cv
      ? {
          ...base.cv,
          ...patch.cv,
          personalDetails: patch.cv.personalDetails
            ? { ...base.cv.personalDetails, ...patch.cv.personalDetails }
            : base.cv.personalDetails,
        }
      : base.cv,
    stats: patch.stats ?? base.stats,
    faqs: patch.faqs ?? base.faqs,
    customArticles: patch.customArticles ?? base.customArticles,
    updatedAt: new Date().toISOString(),
  };
}

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [contentLoaded, setContentLoaded] = useState(false);
  const [loksewaNotes, setLoksewaNotes] = useState<LoksewaPublicNote[]>(DEFAULT_FALLBACK_NOTES);

  // Admin session token lives strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminExpiresAt, setAdminExpiresAt] = useState<number | null>(null);
  const [usingEnvOverride, setUsingEnvOverride] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudHasContent, setCloudHasContent] = useState(false);
  const [cloudNotesCount, setCloudNotesCount] = useState(0);

  const adminTokenRef = useRef<string | null>(null);
  const contentRef = useRef<SiteContent>(DEFAULT_SITE_CONTENT);
  const cloudHasContentRef = useRef(false);
  const cloudNotesActiveRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const isCloudAdmin = isVerifiedCloudAdmin(cloudUser);

  useEffect(() => {
    adminTokenRef.current = adminToken;
  }, [adminToken]);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  // Track Firebase Auth state for Cloud Admin persistence on Vercel + AI Studio
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
    });
  }, []);

  const broadcastUpdate = useCallback((topic: 'content' | 'notes') => {
    try {
      channelRef.current?.postMessage({ topic, at: Date.now() });
    } catch {
      // BroadcastChannel unavailable in older browsers
    }
  }, []);

  const refreshContent = useCallback(async () => {
    if (cloudHasContentRef.current) {
      setContentLoaded(true);
      return;
    }
    try {
      const res = await fetch('/api/site-content', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as Partial<SiteContent> & { initialized?: boolean };
        if (!cloudHasContentRef.current && data.initialized !== false && data.hero && data.cv) {
          setContent(data as SiteContent);
        }
      }
    } catch {
      // Keep default site content seamlessly
    } finally {
      setContentLoaded(true);
    }
  }, []);

  const refreshLoksewaNotes = useCallback(async (includeDrafts = false) => {
    if (cloudNotesActiveRef.current) {
      return;
    }
    try {
      const token = adminTokenRef.current;
      const shouldInclude = includeDrafts && Boolean(token);
      const url = shouldInclude ? '/api/loksewa/notes?all=1' : '/api/loksewa/notes';
      const res = await fetch(url, {
        cache: 'no-store',
        headers: shouldInclude && token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as { notes?: LoksewaPublicNote[] };
        if (Array.isArray(data.notes) && !cloudNotesActiveRef.current) {
          setLoksewaNotes(data.notes);
        }
      }
    } catch {
      // Keep existing notes
    }
  }, []);

  // Real-time Firestore listener for Site Content (works on Vercel & AI Studio without polling)
  useEffect(() => {
    const unsub = subscribeSiteContent(
      (cloudDoc) => {
        if (cloudDoc) {
          cloudHasContentRef.current = true;
          setCloudHasContent(true);
          setContent(cloudDoc);
          setContentLoaded(true);
        } else {
          cloudHasContentRef.current = false;
          setCloudHasContent(false);
          refreshContent();
        }
      },
      () => {
        refreshContent();
      },
    );
    return () => unsub();
  }, [refreshContent]);

  // Real-time Firestore listener for Loksewa Notes
  useEffect(() => {
    const includeDrafts = isCloudAdmin && Boolean(adminToken);
    const unsub = subscribeLoksewaNotes(
      includeDrafts,
      (notes) => {
        setCloudNotesCount(notes.length);
        if (notes.length > 0) {
          cloudNotesActiveRef.current = true;
          setLoksewaNotes(notes);
        } else {
          cloudNotesActiveRef.current = false;
          refreshLoksewaNotes(Boolean(adminTokenRef.current));
        }
      },
      () => {
        cloudNotesActiveRef.current = false;
        refreshLoksewaNotes(Boolean(adminTokenRef.current));
      },
    );
    return () => unsub();
  }, [isCloudAdmin, adminToken, refreshLoksewaNotes]);

  // Same-browser BroadcastChannel + SSE fallback (for AI Studio / non-cloud mode)
  useEffect(() => {
    refreshContent();
    refreshLoksewaNotes(false);

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const ch = new BroadcastChannel(LIVE_CHANNEL_NAME);
        channelRef.current = ch;
        ch.onmessage = (event: MessageEvent<{ topic?: string }>) => {
          if (event.data?.topic === 'content') {
            refreshContent();
          } else if (event.data?.topic === 'notes') {
            refreshLoksewaNotes(Boolean(adminTokenRef.current));
          }
        };
      } catch {
        // Ignore
      }
    }

    // Only connect SSE when running locally / on AI Studio (not serverless Vercel)
    let source: EventSource | null = null;
    const isVercelHost =
      typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    if (typeof EventSource !== 'undefined' && !isVercelHost) {
      try {
        source = new EventSource('/api/live-events');
        source.addEventListener('content', () => {
          refreshContent();
        });
        source.addEventListener('notes', () => {
          refreshLoksewaNotes(Boolean(adminTokenRef.current));
        });
      } catch {
        // Ignore
      }
    }

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshContent();
        refreshLoksewaNotes(Boolean(adminTokenRef.current));
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      source?.close();
      channelRef.current?.close();
      channelRef.current = null;
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [refreshContent, refreshLoksewaNotes]);

  // Auto-clear expired admin token in memory
  useEffect(() => {
    if (!adminToken || !adminExpiresAt) return;
    const remaining = adminExpiresAt - Date.now();
    if (remaining <= 0) {
      setAdminToken(null);
      setAdminExpiresAt(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setAdminToken(null);
      setAdminExpiresAt(null);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [adminToken, adminExpiresAt]);

  const connectCloudAdmin = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isVerifiedCloudAdmin(cred.user)) {
        await signOut(auth);
        return {
          ok: false,
          error: `Please sign in with the authorized admin Google account (${CLOUD_ADMIN_EMAIL}).`,
        };
      }
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect Google Cloud Sync.';
      return { ok: false, error: msg };
    }
  }, []);

  const disconnectCloudAdmin = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
  }, []);

  const unlockAdmin = useCallback(async (passcode: string) => {
    try {
      const res = await fetch('/api/admin/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          ok: false,
          status: res.status === 401 ? 503 : res.status || 503,
          error:
            'Admin server is unavailable on this host. Make sure the latest Vercel API deployment is live or use your published full-stack app URL.',
        };
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.token) {
        return { ok: false, status: res.status, error: data.error || 'Invalid passcode.' };
      }
      adminTokenRef.current = String(data.token);
      setAdminToken(String(data.token));
      setAdminExpiresAt(typeof data.expiresAt === 'number' ? data.expiresAt : null);
      setUsingEnvOverride(Boolean(data.usingEnvOverride));
      return { ok: true, status: 200 };
    } catch {
      return { ok: false, status: 0, error: 'Unable to reach admin verification server.' };
    }
  }, []);

  const logoutAdmin = useCallback(async () => {
    const token = adminTokenRef.current;
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network error on logout
      }
    }
    adminTokenRef.current = null;
    setAdminToken(null);
    setAdminExpiresAt(null);
    refreshLoksewaNotes(false);
  }, [refreshLoksewaNotes]);

  const saveSiteContent = useCallback(
    async (patch: Partial<SiteContent>) => {
      const token = adminTokenRef.current;
      if (!token && !isCloudAdmin) return { ok: false, error: 'Admin session not active.' };

      const merged = mergeLocalContent(contentRef.current, patch);
      let cloudSaved = false;
      let serverSaved = false;
      let lastError = '';

      if (isCloudAdmin && cloudUser) {
        try {
          await saveSiteContentToCloud(merged, cloudUser.uid);
          cloudSaved = true;
          cloudHasContentRef.current = true;
          setCloudHasContent(true);
          setContent(merged);
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Unable to save to Cloud Sync.';
        }
      }

      if (token) {
        try {
          const res = await fetch('/api/admin/site-content', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(patch),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.content) {
            serverSaved = true;
            if (!cloudSaved) {
              setContent(data.content as SiteContent);
            }
          } else if (!cloudSaved) {
            lastError = data.error || 'Unable to save site content.';
          }
        } catch {
          if (!cloudSaved) {
            lastError = 'Network error while saving content.';
          }
        }
      }

      if (cloudSaved || serverSaved) {
        broadcastUpdate('content');
        return { ok: true };
      }
      return { ok: false, error: lastError || 'Unable to save site content.' };
    },
    [broadcastUpdate, isCloudAdmin, cloudUser],
  );

  const resetAllSiteContent = useCallback(async () => {
    const token = adminTokenRef.current;
    if (!token && !isCloudAdmin) return { ok: false, error: 'Admin session not active.' };

    const fresh: SiteContent = {
      ...structuredClone(DEFAULT_SITE_CONTENT),
      updatedAt: new Date().toISOString(),
    };
    let cloudSaved = false;
    let serverSaved = false;
    let lastError = '';

    if (isCloudAdmin && cloudUser) {
      try {
        await saveSiteContentToCloud(fresh, cloudUser.uid);
        cloudSaved = true;
        cloudHasContentRef.current = true;
        setCloudHasContent(true);
        setContent(fresh);
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Unable to reset Cloud Sync.';
      }
    }

    if (token) {
      try {
        const res = await fetch('/api/admin/site-content/reset', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.content) {
          serverSaved = true;
          if (!cloudSaved) {
            setContent(data.content as SiteContent);
          }
        } else if (!cloudSaved) {
          lastError = data.error || 'Unable to reset content.';
        }
      } catch {
        if (!cloudSaved) {
          lastError = 'Network error while resetting content.';
        }
      }
    }

    if (cloudSaved || serverSaved) {
      broadcastUpdate('content');
      return { ok: true };
    }
    return { ok: false, error: lastError || 'Unable to reset content.' };
  }, [broadcastUpdate, isCloudAdmin, cloudUser]);

  const setSessionState = useCallback((token: string | null, expiresAt: number | null) => {
    adminTokenRef.current = token;
    setAdminToken(token);
    setAdminExpiresAt(expiresAt);
  }, []);

  return (
    <SiteContentContext.Provider
      value={{
        content,
        contentLoaded,
        loksewaNotes,
        adminToken,
        adminExpiresAt,
        usingEnvOverride,
        isAdmin: Boolean(adminToken) || isCloudAdmin,
        isCloudAdmin,
        cloudEmail: isCloudAdmin && cloudUser?.email ? cloudUser.email : null,
        cloudUserUid: isCloudAdmin && cloudUser?.uid ? cloudUser.uid : null,
        cloudHasContent,
        cloudNotesCount,
        connectCloudAdmin,
        disconnectCloudAdmin,
        refreshContent,
        refreshLoksewaNotes,
        broadcastUpdate,
        unlockAdmin,
        logoutAdmin,
        saveSiteContent,
        resetAllSiteContent,
        setSessionState,
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
};

export function useSiteContent(): SiteContentContextValue {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used inside SiteContentProvider');
  }
  return ctx;
}
