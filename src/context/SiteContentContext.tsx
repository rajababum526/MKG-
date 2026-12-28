import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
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

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [contentLoaded, setContentLoaded] = useState(false);
  const [loksewaNotes, setLoksewaNotes] = useState<LoksewaPublicNote[]>([]);

  // Admin session token lives strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminExpiresAt, setAdminExpiresAt] = useState<number | null>(null);
  const [usingEnvOverride, setUsingEnvOverride] = useState(false);
  const adminTokenRef = useRef<string | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    adminTokenRef.current = adminToken;
  }, [adminToken]);

  const broadcastUpdate = useCallback((topic: 'content' | 'notes') => {
    try {
      channelRef.current?.postMessage({ topic, at: Date.now() });
    } catch {
      // BroadcastChannel unavailable in older browsers
    }
  }, []);

  const refreshContent = useCallback(async () => {
    try {
      const res = await fetch('/api/site-content', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as SiteContent;
        setContent(data);
      }
    } catch {
      // Keep default site content seamlessly
    } finally {
      setContentLoaded(true);
    }
  }, []);

  const refreshLoksewaNotes = useCallback(async (includeDrafts = false) => {
    try {
      const token = adminTokenRef.current;
      const shouldInclude = includeDrafts && Boolean(token);
      const url = shouldInclude ? '/api/loksewa/notes?all=1' : '/api/loksewa/notes';
      const res = await fetch(url, {
        cache: 'no-store',
        headers: shouldInclude && token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as { notes?: LoksewaPublicNote[] };
        setLoksewaNotes(Array.isArray(data.notes) ? data.notes : []);
      }
    } catch {
      // Leave existing notes
    }
  }, []);

  // Initial load + Real-time SSE + BroadcastChannel + Visibility/Interval safety sync
  useEffect(() => {
    refreshContent();
    refreshLoksewaNotes(false);

    // Same-browser cross-tab instant sync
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

    // Cross-device / cross-user real-time Server-Sent Events stream
    let source: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        source = new EventSource('/api/live-events');
        source.addEventListener('content', () => {
          refreshContent();
        });
        source.addEventListener('notes', () => {
          refreshLoksewaNotes(Boolean(adminTokenRef.current));
        });
      } catch {
        // Fallback polling below handles it
      }
    }

    // Re-sync whenever tab regains focus or visibility
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshContent();
        refreshLoksewaNotes(Boolean(adminTokenRef.current));
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    // Lightweight fallback poll every 15s in case proxy buffers SSE
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshContent();
        refreshLoksewaNotes(Boolean(adminTokenRef.current));
      }
    }, 15_000);

    return () => {
      source?.close();
      channelRef.current?.close();
      channelRef.current = null;
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.clearInterval(pollTimer);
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
            'Admin server is unavailable on this host. Static hosting like Netlify does not run the backend API—use your published full-stack app URL.',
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
      if (!token) return { ok: false, error: 'Admin session not active.' };
      try {
        const res = await fetch('/api/admin/site-content', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok || !data.content) {
          return { ok: false, error: data.error || 'Unable to save site content.' };
        }
        setContent(data.content as SiteContent);
        broadcastUpdate('content');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while saving content.' };
      }
    },
    [broadcastUpdate],
  );

  const resetAllSiteContent = useCallback(async () => {
    const token = adminTokenRef.current;
    if (!token) return { ok: false, error: 'Admin session not active.' };
    try {
      const res = await fetch('/api/admin/site-content/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.content) {
        return { ok: false, error: data.error || 'Unable to reset content.' };
      }
      setContent(data.content as SiteContent);
      broadcastUpdate('content');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while resetting content.' };
    }
  }, [broadcastUpdate]);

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
        isAdmin: Boolean(adminToken),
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
