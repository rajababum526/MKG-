export type ParsedDriveUrlClient =
  | {
      valid: true;
      fileId: string;
      driveUrl: string;
      previewUrl: string;
      downloadUrl: string;
    }
  | { valid: false; error: string };

const DRIVE_FILE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;

export function parseGoogleDrivePdfUrlClient(rawUrl: string): ParsedDriveUrlClient {
  if (!rawUrl || !rawUrl.trim()) {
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
  const pathMatch = parsed.pathname.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
  if (pathMatch && pathMatch[1]) {
    fileId = pathMatch[1];
  }
  if (!fileId) {
    const queryId = parsed.searchParams.get('id');
    if (queryId) fileId = queryId.trim();
  }

  if (!fileId || !DRIVE_FILE_ID_RE.test(fileId)) {
    return {
      valid: false,
      error:
        'Could not find a valid Google Drive file ID. Use a link like https://drive.google.com/file/d/FILE_ID/view?usp=sharing',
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
