import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import type { LoksewaPublicNote, SiteContent } from '../types/siteContent';

export const CLOUD_ADMIN_EMAIL = 'rajababum526@gmail.com';
export const SITE_CONTENT_COLLECTION = 'site_content';
export const SITE_CONTENT_DOC_ID = 'main';
export const LOKSEWA_NOTES_COLLECTION = 'loksewa_notes';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function isVerifiedCloudAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      typeof user.email === 'string' &&
      user.email.toLowerCase() === CLOUD_ADMIN_EMAIL,
  );
}

export function subscribeSiteContent(
  onData: (content: SiteContent | null) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const ref = doc(db, SITE_CONTENT_COLLECTION, SITE_CONTENT_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as { payloadJson?: unknown };
      if (typeof data.payloadJson !== 'string') {
        onData(null);
        return;
      }
      try {
        const parsed = JSON.parse(data.payloadJson) as SiteContent;
        if (parsed && typeof parsed === 'object') {
          onData(parsed);
        }
      } catch {
        onData(null);
      }
    },
    (err) => {
      if (onError) onError(err);
    },
  );
}

export function subscribeLoksewaNotes(
  includeDrafts: boolean,
  onData: (notes: LoksewaPublicNote[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const col = collection(db, LOKSEWA_NOTES_COLLECTION);
  const q = includeDrafts
    ? query(col, limit(100))
    : query(col, where('published', '==', true), limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const rows: LoksewaPublicNote[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Partial<LoksewaPublicNote>;
        if (!d || typeof d.title !== 'string' || typeof d.driveUrl !== 'string') return;
        rows.push({
          id: typeof d.id === 'string' && SAFE_ID_RE.test(d.id) ? d.id : docSnap.id,
          title: d.title,
          subject: typeof d.subject === 'string' ? d.subject : 'Other',
          level: typeof d.level === 'string' ? d.level : 'General Preparation',
          language:
            d.language === 'Nepali' || d.language === 'English' || d.language === 'Bilingual'
              ? d.language
              : 'Bilingual',
          description: typeof d.description === 'string' ? d.description : '',
          driveFileId: typeof d.driveFileId === 'string' ? d.driveFileId : '',
          driveUrl: d.driveUrl,
          previewUrl: typeof d.previewUrl === 'string' ? d.previewUrl : d.driveUrl,
          downloadUrl: typeof d.downloadUrl === 'string' ? d.downloadUrl : d.driveUrl,
          opens: typeof d.opens === 'number' && Number.isFinite(d.opens) ? Math.max(0, Math.floor(d.opens)) : 0,
          featured: Boolean(d.featured),
          published: Boolean(d.published),
          addedAt: typeof d.addedAt === 'string' ? d.addedAt : new Date().toISOString(),
        });
      });
      rows.sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));
      onData(rows);
    },
    (err) => {
      if (onError) onError(err);
    },
  );
}

export async function saveSiteContentToCloud(content: SiteContent, uid: string): Promise<void> {
  const payloadJson = JSON.stringify(content);
  if (payloadJson.length > 200000) {
    throw new Error('Site content exceeds cloud storage limit (200KB).');
  }
  const ref = doc(db, SITE_CONTENT_COLLECTION, SITE_CONTENT_DOC_ID);
  await setDoc(ref, {
    payloadJson,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
}

function sanitizeField(val: string, maxLen: number): string {
  return val.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

export async function upsertLoksewaNoteInCloud(note: LoksewaPublicNote): Promise<void> {
  if (!SAFE_ID_RE.test(note.id)) {
    throw new Error('Invalid note identifier.');
  }
  const ref = doc(db, LOKSEWA_NOTES_COLLECTION, note.id);
  await setDoc(ref, {
    id: note.id,
    title: sanitizeField(note.title, 180),
    subject: sanitizeField(note.subject, 100),
    level: sanitizeField(note.level, 100),
    language:
      note.language === 'Nepali' || note.language === 'English' || note.language === 'Bilingual'
        ? note.language
        : 'Bilingual',
    description: sanitizeField(note.description || '', 1000),
    driveFileId: sanitizeField(note.driveFileId, 120),
    driveUrl: sanitizeField(note.driveUrl, 300),
    previewUrl: sanitizeField(note.previewUrl, 300),
    downloadUrl: sanitizeField(note.downloadUrl, 300),
    opens: Math.max(0, Math.floor(Number(note.opens) || 0)),
    featured: Boolean(note.featured),
    published: Boolean(note.published),
    addedAt: sanitizeField(note.addedAt || new Date().toISOString(), 64),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteLoksewaNoteInCloud(noteId: string): Promise<void> {
  if (!SAFE_ID_RE.test(noteId)) {
    throw new Error('Invalid note identifier.');
  }
  await deleteDoc(doc(db, LOKSEWA_NOTES_COLLECTION, noteId));
}
