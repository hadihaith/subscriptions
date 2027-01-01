import { DRIVE_FILE_NAME } from '../config';
import type { DriveUser, SubscriptionsPayload } from '../types';
import { createEmptyPayload, normalizePayload } from '../utils/calculations';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export class DriveAuthError extends Error {
  constructor(message = 'Your Google Drive session expired. Please reconnect.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFileRef {
  id: string;
  name: string;
  modifiedTime?: string;
}

async function driveFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status === 401) {
    throw new DriveAuthError();
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string };
      };
      detail = errJson?.error?.message ?? '';
    } catch {
      detail = response.statusText;
    }
    throw new Error(
      `Google Drive API error (${response.status})${detail ? `: ${detail}` : ''}`
    );
  }

  return response;
}

export async function fetchDriveUser(
  accessToken: string
): Promise<DriveUser | null> {
  try {
    const params = new URLSearchParams({
      fields: 'user(displayName,emailAddress,photoLink)',
    });
    const res = await driveFetch(
      `${DRIVE_API_BASE}/about?${params.toString()}`,
      accessToken
    );
    const data = (await res.json()) as { user?: DriveUser };
    return data.user ?? null;
  } catch (err) {
    if (err instanceof DriveAuthError) throw err;
    return null;
  }
}

export async function findDataFile(
  accessToken: string
): Promise<DriveFileRef | null> {
  const escapedName = DRIVE_FILE_NAME.replace(/'/g, "\\'");
  const params = new URLSearchParams({
    q: `name='${escapedName}' and trashed=false`,
    spaces: 'drive',
    fields: 'files(id,name,modifiedTime)',
    orderBy: 'modifiedTime desc',
    pageSize: '5',
  });

  const res = await driveFetch(
    `${DRIVE_API_BASE}/files?${params.toString()}`,
    accessToken
  );
  const data = (await res.json()) as { files?: DriveFileRef[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function readDataFile(
  accessToken: string,
  fileId: string
): Promise<SubscriptionsPayload> {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
    accessToken
  );
  const text = await res.text();
  if (!text.trim()) {
    return createEmptyPayload();
  }
  const parsed: unknown = JSON.parse(text);
  return normalizePayload(parsed);
}

export async function createDataFile(
  accessToken: string,
  payload: SubscriptionsPayload
): Promise<DriveFileRef> {
  const boundary = `subdash_${crypto.randomUUID().replace(/-/g, '')}`;
  const metadata = {
    name: DRIVE_FILE_NAME,
    mimeType: 'application/json',
    appProperties: {
      app: 'subscriptions-hadihaidar-tech',
      schemaVersion: '1',
    },
  };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(payload, null, 2)}\r\n` +
    `--${boundary}--`;

  const params = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id,name,modifiedTime',
  });

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?${params.toString()}`,
    accessToken,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  return (await res.json()) as DriveFileRef;
}

export async function updateDataFile(
  accessToken: string,
  fileId: string,
  payload: SubscriptionsPayload
): Promise<{ modifiedTime?: string }> {
  const params = new URLSearchParams({
    uploadType: 'media',
    fields: 'id,modifiedTime',
  });

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?${params.toString()}`,
    accessToken,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(payload, null, 2),
    }
  );

  return (await res.json()) as { modifiedTime?: string };
}

export async function loadOrInitDashboard(accessToken: string): Promise<{
  fileId: string;
  modifiedTime?: string;
  payload: SubscriptionsPayload;
  user: DriveUser | null;
  createdNew: boolean;
}> {
  const [user, existing] = await Promise.all([
    fetchDriveUser(accessToken),
    findDataFile(accessToken),
  ]);

  if (existing) {
    const payload = await readDataFile(accessToken, existing.id);
    return {
      fileId: existing.id,
      modifiedTime: existing.modifiedTime,
      payload,
      user,
      createdNew: false,
    };
  }

  const initialPayload = createEmptyPayload();
  const created = await createDataFile(accessToken, initialPayload);
  return {
    fileId: created.id,
    modifiedTime: created.modifiedTime,
    payload: initialPayload,
    user,
    createdNew: true,
  };
}
