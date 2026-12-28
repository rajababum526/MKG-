import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
  unlockAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  saveSiteContent: (patch: Partial<SiteContent>) => Promise<{ ok: boolean; error?: string }>;
  resetAllSiteContent: () => Promise<{ ok: boolean; error?: string }>;
  setSessionState: (token: string | null, expiresAt: number | null) => void;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [contentLoaded, setContentLoaded] = useState(false);
  const [loksewaNotes, setLoksewaNotes] = useState<LoksewaPublicNote[]>([]);

  // Admin session token lives strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminExpiresAt, setAdminExpiresAt] = useState<number | null>(null);
  const [usingEnvOverride, setUsingEnvOverride] = useState(false);

  const refreshContent = useCallback(async () => {
    try {
      const res = await fetch('/api/site-content');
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

  const refreshLoksewaNotes = useCallback(
    async (includeDrafts = false) => {
      try {
        const url = includeDrafts && adminToken ? '/api/loksewa/notes?all=1' : '/api/loksewa/notes';
        const res = await fetch(url, {
          headers: includeDrafts && adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
        });
        if (res.ok) {
          const data = (await res.json()) as { notes?: LoksewaPublicNote[] };
          setLoksewaNotes(Array.isArray(data.notes) ? data.notes : []);
        }
      } catch {
        // Leave existing notes
      }
    },
    [adminToken],
  );

  useEffect(() => {
    refreshContent();
    refreshLoksewaNotes(false);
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
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        return { ok: false, error: data.error || 'Invalid passcode.' };
      }
      setAdminToken(String(data.token));
      setAdminExpiresAt(typeof data.expiresAt === 'number' ? data.expiresAt : null);
      setUsingEnvOverride(Boolean(data.usingEnvOverride));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach admin verification server.' };
    }
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore network error on logout
      }
    }
    setAdminToken(null);
    setAdminExpiresAt(null);
    refreshLoksewaNotes(false);
  }, [adminToken, refreshLoksewaNotes]);

  const saveSiteContent = useCallback(
    async (patch: Partial<SiteContent>) => {
      if (!adminToken) return { ok: false, error: 'Admin session not active.' };
      try {
        const res = await fetch('/api/admin/site-content', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok || !data.content) {
          return { ok: false, error: data.error || 'Unable to save site content.' };
        }
        setContent(data.content as SiteContent);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while saving content.' };
      }
    },
    [adminToken],
  );

  const resetAllSiteContent = useCallback(async () => {
    if (!adminToken) return { ok: false, error: 'Admin session not active.' };
    try {
      const res = await fetch('/api/admin/site-content/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok || !data.content) {
        return { ok: false, error: data.error || 'Unable to reset content.' };
      }
      setContent(data.content as SiteContent);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while resetting content.' };
    }
  }, [adminToken]);

  const setSessionState = useCallback((token: string | null, expiresAt: number | null) => {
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
