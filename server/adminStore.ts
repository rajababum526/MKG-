import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_SITE_CONTENT,
  LoksewaNoteMeta,
  LoksewaPublicNote,
  SiteContent,
} from '../src/types/siteContent.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'mkg-data')
  : path.resolve(ROOT_DIR, 'data');
const SITE_CONTENT_FILE = path.resolve(DATA_DIR, 'site-content.json');
const LOKSEWA_INDEX_FILE = path.resolve(DATA_DIR, 'loksewa-notes.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

// Use explicit SESSION_SECRET first; otherwise derive from ADMIN_PASSCODE so Vercel
// serverless instances stay consistent, falling back to ephemeral CSPRNG locally.
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() ||
  (process.env.ADMIN_PASSCODE?.trim()
    ? crypto.createHmac('sha256', 'mkg-session-key-v1').update(process.env.ADMIN_PASSCODE.trim()).digest('hex')
    : crypto.randomBytes(32).toString('hex'));
const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

const INITIAL_LOKSEWA_NOTES: LoksewaNoteMeta[] = [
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

// Precomputed salted scrypt digest used only when ADMIN_PASSCODE env var and data/admin-auth.json are both unset.
const DEFAULT_SALT = '674d3391550e531cefa0fcc412435d07';
const DEFAULT_HASH =
  'c104ecd5a4b2a40635ca9da3ea1db2f3151e315a4485c034fd691bf121d1d80cec73db7748195a611cc5f248b05aed384fc2cc0d42a87e5978b1d5bae47378d9';

let sessionEpoch = 1;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export type ParsedDriveUrl =
  | {
      valid: true;
      fileId: string;
      driveUrl: string;
      previewUrl: string;
      downloadUrl: string;
    }
  | { valid: false; error: string };

const DRIVE_FILE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;

export function parseGoogleDrivePdfUrl(rawUrl: unknown): ParsedDriveUrl {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, error: 'Please paste a Google Drive PDF URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: 'Please enter a valid https:// Google Drive URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Google Drive URL must start with https://' };
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'docs.google.com') {
    return {
      valid: false,
      error: 'Only Google Drive links (drive.google.com or docs.google.com) are supported.',
    };
  }

  let fileId = '';

  // Format 1: /file/d/<ID>/view or /document/d/<ID>/...
  const pathMatch = parsed.pathname.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
  if (pathMatch && pathMatch[1]) {
    fileId = pathMatch[1];
  }

  // Format 2: /open?id=<ID> or /uc?id=<ID>&export=download
  if (!fileId) {
    const queryId = parsed.searchParams.get('id');
    if (queryId) fileId = queryId.trim();
  }

  if (!fileId || !DRIVE_FILE_ID_RE.test(fileId)) {
    return {
      valid: false,
      error:
        'Could not find a valid Google Drive file ID. Use a share link like https://drive.google.com/file/d/FILE_ID/view?usp=sharing',
    };
  }

  return {
    valid: true,
    fileId,
    driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
  };
}

function timingSafeHexEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length || bufA.length === 0) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function verifyAdminPasscode(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length < 4 || candidate.length > 128) {
    return false;
  }
  // 1. Environment variable always overrides saved hashes
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }

  // 2. Custom passcode saved by admin inside Admin Panel
  ensureDirs();
  if (fs.existsSync(ADMIN_AUTH_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')) as {
        salt?: string;
        hash?: string;
      };
      if (saved.salt && saved.hash) {
        const derived = crypto.scryptSync(candidate, saved.salt, 64).toString('hex');
        return timingSafeHexEqual(derived, saved.hash);
      }
    } catch {
      // Fallback safely below
    }
  }

  // 3. Initial salted scrypt digest
  const derivedDefault = crypto.scryptSync(candidate, DEFAULT_SALT, 64).toString('hex');
  return timingSafeHexEqual(derivedDefault, DEFAULT_HASH);
}

export function updateAdminPasscode(newPasscode: string): { overriddenByEnv: boolean } {
  ensureDirs();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(newPasscode, salt, 64).toString('hex');
  fs.writeFileSync(
    ADMIN_AUTH_FILE,
    JSON.stringify({ salt, hash, updatedAt: new Date().toISOString() }, null, 2),
    'utf-8',
  );
  // Invalidate prior tokens cleanly
  sessionEpoch += 1;
  return { overriddenByEnv: Boolean(process.env.ADMIN_PASSCODE?.trim()) };
}

export function issueAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: expiresAt, epoch: sessionEpoch, jti: crypto.randomUUID() }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifyAdminToken(authHeader: string | undefined): { valid: boolean; expiresAt?: number } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return { valid: false };
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  if (!payload || !sig) return { valid: false };

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
      epoch?: number;
    };
    if (parsed.role !== 'admin') return { valid: false };
    if (parsed.epoch !== sessionEpoch) return { valid: false };
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return { valid: false };
    return { valid: true, expiresAt: parsed.exp };
  } catch {
    return { valid: false };
  }
}

export function invalidateAllAdminSessions(): void {
  sessionEpoch += 1;
}

export function sanitizeString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

export function isSafeLinkUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function readSiteContent(): SiteContent {
  ensureDirs();
  if (!fs.existsSync(SITE_CONTENT_FILE)) {
    return structuredClone(DEFAULT_SITE_CONTENT);
  }
  try {
    const raw = JSON.parse(fs.readFileSync(SITE_CONTENT_FILE, 'utf-8')) as Partial<SiteContent>;
    return mergeSiteContent(DEFAULT_SITE_CONTENT, raw);
  } catch {
    return structuredClone(DEFAULT_SITE_CONTENT);
  }
}

function mergeSiteContent(base: SiteContent, incoming: Partial<SiteContent>): SiteContent {
  const safeAnnLink =
    incoming.announcement?.linkPath && isSafeLinkUrl(incoming.announcement.linkPath)
      ? sanitizeString(incoming.announcement.linkPath, 200)
      : base.announcement.linkPath;

  const safePdfUrl =
    incoming.cv?.pdfUrl && isSafeLinkUrl(incoming.cv.pdfUrl)
      ? sanitizeString(incoming.cv.pdfUrl, 300)
      : base.cv.pdfUrl;

  return {
    announcement: {
      enabled: Boolean(incoming.announcement?.enabled ?? base.announcement.enabled),
      text: sanitizeString(incoming.announcement?.text, 240, base.announcement.text),
      linkLabel: sanitizeString(incoming.announcement?.linkLabel, 60, base.announcement.linkLabel),
      linkPath: safeAnnLink,
    },
    hero: {
      kicker: sanitizeString(incoming.hero?.kicker, 180, base.hero.kicker),
      heading: sanitizeString(incoming.hero?.heading, 120, base.hero.heading),
      subtitle: sanitizeString(incoming.hero?.subtitle, 180, base.hero.subtitle),
      rotatingPhrases: Array.isArray(incoming.hero?.rotatingPhrases)
        ? incoming.hero!.rotatingPhrases
            .map((p) => sanitizeString(p, 80))
            .filter(Boolean)
            .slice(0, 8)
        : base.hero.rotatingPhrases,
      description: sanitizeString(incoming.hero?.description, 600, base.hero.description),
      primaryCta: sanitizeString(incoming.hero?.primaryCta, 50, base.hero.primaryCta),
      secondaryCta: sanitizeString(incoming.hero?.secondaryCta, 50, base.hero.secondaryCta),
      tertiaryCta: sanitizeString(incoming.hero?.tertiaryCta, 50, base.hero.tertiaryCta),
      founderBadge: sanitizeString(incoming.hero?.founderBadge, 100, base.hero.founderBadge),
      founderBioShort: sanitizeString(incoming.hero?.founderBioShort, 400, base.hero.founderBioShort),
      establishedLabel: sanitizeString(incoming.hero?.establishedLabel, 80, base.hero.establishedLabel),
    },
    stats: Array.isArray(incoming.stats)
      ? incoming.stats.slice(0, 4).map((s, i) => ({
          value: sanitizeString(s?.value, 24, base.stats[i]?.value || ''),
          label: sanitizeString(s?.label, 60, base.stats[i]?.label || ''),
          sublabel: sanitizeString(s?.sublabel, 60, base.stats[i]?.sublabel || ''),
        }))
      : base.stats,
    about: {
      kicker: sanitizeString(incoming.about?.kicker, 100, base.about.kicker),
      heading: sanitizeString(incoming.about?.heading, 120, base.about.heading),
      paragraph1: sanitizeString(incoming.about?.paragraph1, 900, base.about.paragraph1),
      paragraph2: sanitizeString(incoming.about?.paragraph2, 900, base.about.paragraph2),
    },
    newsletter: {
      kicker: sanitizeString(incoming.newsletter?.kicker, 100, base.newsletter.kicker),
      heading: sanitizeString(incoming.newsletter?.heading, 160, base.newsletter.heading),
      subtitle: sanitizeString(incoming.newsletter?.subtitle, 300, base.newsletter.subtitle),
      placeholder: sanitizeString(incoming.newsletter?.placeholder, 80, base.newsletter.placeholder),
      buttonLabel: sanitizeString(incoming.newsletter?.buttonLabel, 40, base.newsletter.buttonLabel),
    },
    footer: {
      tagline: sanitizeString(incoming.footer?.tagline, 120, base.footer.tagline),
      companyName: sanitizeString(incoming.footer?.companyName, 120, base.footer.companyName),
      copyright: sanitizeString(incoming.footer?.copyright, 160, base.footer.copyright),
    },
    faqs: Array.isArray(incoming.faqs)
      ? incoming.faqs
          .slice(0, 30)
          .map((f) => ({
            q: sanitizeString(f?.q, 240),
            a: sanitizeString(f?.a, 1200),
          }))
          .filter((f) => f.q && f.a)
      : base.faqs,
    cv: {
      fullName: sanitizeString(incoming.cv?.fullName, 120, base.cv.fullName),
      shortLocation: sanitizeString(incoming.cv?.shortLocation, 120, base.cv.shortLocation),
      phone: sanitizeString(incoming.cv?.phone, 40, base.cv.phone),
      email: sanitizeString(incoming.cv?.email, 160, base.cv.email),
      pdfUrl: safePdfUrl,
      careerObjective: sanitizeString(incoming.cv?.careerObjective, 800, base.cv.careerObjective),
      education: Array.isArray(incoming.cv?.education)
        ? incoming.cv!.education
            .slice(0, 15)
            .map((e) => ({
              degree: sanitizeString(e?.degree, 180),
              institution: sanitizeString(e?.institution, 180),
              grade: sanitizeString(e?.grade, 60),
              year: sanitizeString(e?.year, 20),
            }))
            .filter((e) => e.degree)
        : base.cv.education,
      certifications: Array.isArray(incoming.cv?.certifications)
        ? incoming.cv!.certifications
            .slice(0, 40)
            .map((c) => sanitizeString(c, 300))
            .filter(Boolean)
        : base.cv.certifications,
      workExperience: Array.isArray(incoming.cv?.workExperience)
        ? incoming.cv!.workExperience
            .slice(0, 40)
            .map((w) => ({
              role: sanitizeString(w?.role, 200),
              organization: sanitizeString(w?.organization, 320),
            }))
            .filter((w) => w.role)
        : base.cv.workExperience,
      technicalSkills: Array.isArray(incoming.cv?.technicalSkills)
        ? incoming.cv!.technicalSkills
            .slice(0, 25)
            .map((t) => ({
              category: sanitizeString(t?.category, 80),
              items: sanitizeString(t?.items, 260),
            }))
            .filter((t) => t.category)
        : base.cv.technicalSkills,
      skillsAndAbilities: Array.isArray(incoming.cv?.skillsAndAbilities)
        ? incoming.cv!.skillsAndAbilities
            .slice(0, 30)
            .map((s) => sanitizeString(s, 300))
            .filter(Boolean)
        : base.cv.skillsAndAbilities,
      scholarships: Array.isArray(incoming.cv?.scholarships)
        ? incoming.cv!.scholarships
            .slice(0, 15)
            .map((s) => sanitizeString(s, 350))
            .filter(Boolean)
        : base.cv.scholarships,
      extracurricularActivities: Array.isArray(incoming.cv?.extracurricularActivities)
        ? incoming.cv!.extracurricularActivities
            .slice(0, 30)
            .map((a) => sanitizeString(a, 300))
            .filter(Boolean)
        : base.cv.extracurricularActivities,
      personalDetails: {
        dateOfBirth: sanitizeString(incoming.cv?.personalDetails?.dateOfBirth, 60, base.cv.personalDetails.dateOfBirth),
        languagesKnown: sanitizeString(
          incoming.cv?.personalDetails?.languagesKnown,
          160,
          base.cv.personalDetails.languagesKnown,
        ),
        contactAddress: sanitizeString(
          incoming.cv?.personalDetails?.contactAddress,
          200,
          base.cv.personalDetails.contactAddress,
        ),
        fathersName: sanitizeString(incoming.cv?.personalDetails?.fathersName, 100, base.cv.personalDetails.fathersName),
        mothersName: sanitizeString(incoming.cv?.personalDetails?.mothersName, 100, base.cv.personalDetails.mothersName),
      },
      declaration: sanitizeString(incoming.cv?.declaration, 400, base.cv.declaration),
    },
    customArticles: Array.isArray(incoming.customArticles)
      ? incoming.customArticles
          .slice(0, 60)
          .map((a) => ({
            id: sanitizeString(a?.id, 80) || `art_${crypto.randomUUID().slice(0, 8)}`,
            slug: sanitizeString(a?.slug, 140).toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'mkg-briefing',
            title: sanitizeString(a?.title, 180),
            category: sanitizeString(a?.category, 60, 'Cybersecurity News'),
            authorName: sanitizeString(a?.authorName, 100, 'Megha Kumari Gupta'),
            publishedDate: sanitizeString(a?.publishedDate, 40, '2026'),
            readingTime: sanitizeString(a?.readingTime, 30, '4 min read'),
            featured: Boolean(a?.featured),
            isResearchReport: Boolean(a?.isResearchReport),
            summary: sanitizeString(a?.summary, 450),
            content: sanitizeString(a?.content, 16000),
          }))
          .filter((a) => a.title && a.content)
      : base.customArticles,
    updatedAt: new Date().toISOString(),
  };
}

export function writeSiteContent(patch: Partial<SiteContent>): SiteContent {
  ensureDirs();
  const current = readSiteContent();
  const next = mergeSiteContent(current, patch);
  fs.writeFileSync(SITE_CONTENT_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

export function resetSiteContent(): SiteContent {
  ensureDirs();
  const fresh: SiteContent = {
    ...structuredClone(DEFAULT_SITE_CONTENT),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(SITE_CONTENT_FILE, JSON.stringify(fresh, null, 2), 'utf-8');
  return fresh;
}

export function readLoksewaNotesMeta(): LoksewaNoteMeta[] {
  ensureDirs();
  if (!fs.existsSync(LOKSEWA_INDEX_FILE)) {
    return structuredClone(INITIAL_LOKSEWA_NOTES);
  }
  try {
    const raw = JSON.parse(fs.readFileSync(LOKSEWA_INDEX_FILE, 'utf-8'));
    return Array.isArray(raw) ? raw : structuredClone(INITIAL_LOKSEWA_NOTES);
  } catch {
    return structuredClone(INITIAL_LOKSEWA_NOTES);
  }
}

export function writeLoksewaNotesMeta(notes: LoksewaNoteMeta[]): void {
  ensureDirs();
  fs.writeFileSync(LOKSEWA_INDEX_FILE, JSON.stringify(notes, null, 2), 'utf-8');
}

export function toPublicLoksewaNote(note: LoksewaNoteMeta): LoksewaPublicNote {
  return {
    id: note.id,
    title: note.title,
    subject: note.subject,
    level: note.level,
    language: note.language,
    description: note.description,
    driveFileId: note.driveFileId,
    driveUrl: note.driveUrl,
    previewUrl: note.previewUrl,
    downloadUrl: note.downloadUrl,
    opens: Number(note.opens) || 0,
    featured: Boolean(note.featured),
    published: Boolean(note.published),
    addedAt: note.addedAt,
  };
}
