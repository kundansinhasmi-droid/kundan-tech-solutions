import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

type FolderType = 'products' | 'stores' | 'categories';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const ALLOWED_FORMATS = 'jpg,jpeg,png,webp';
const BOOTSTRAPPED_ADMIN_EMAIL = 'kundansinhasmi@gmail.com';

function loadAppletConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf-8');
      return JSON.parse(raw) as FirebaseAppletConfig;
    }
  } catch {
    // Ignore missing/unreadable config when env vars are supplied on Vercel
  }
  return {};
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  const maybeExpressRes = res as Partial<ApiResponse>;
  if (typeof maybeExpressRes.status === 'function' && typeof maybeExpressRes.json === 'function') {
    maybeExpressRes.status(statusCode).json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    sendJson(res, 500, {
      error:
        'Cloudinary is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables.',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendJson(res, 401, { error: 'Authentication required. Missing Bearer token.' });
    return;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    sendJson(res, 401, { error: 'Invalid authentication token.' });
    return;
  }

  const appletConfig = loadAppletConfig();
  const firebaseApiKey =
    process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || appletConfig.apiKey;
  const projectId =
    process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || appletConfig.projectId;
  const databaseId =
    process.env.VITE_FIREBASE_DATABASE_ID ||
    process.env.FIREBASE_DATABASE_ID ||
    appletConfig.firestoreDatabaseId ||
    '(default)';

  if (!firebaseApiKey || !projectId) {
    sendJson(res, 500, { error: 'Firebase project configuration is missing on the server.' });
    return;
  }

  try {
    // 1. Verify Firebase ID Token via Firebase Auth Identity Toolkit
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      sendJson(res, 401, { error: 'Invalid or expired Firebase session. Please sign in again.' });
      return;
    }

    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const verifiedUser = lookupData.users?.[0];
    const uid = verifiedUser?.localId;
    if (!uid || !VALID_ID_REGEX.test(uid)) {
      sendJson(res, 401, { error: 'Unable to verify authenticated user identity.' });
      return;
    }

    const isBootstrappedAdmin =
      verifiedUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
      Boolean(verifiedUser?.emailVerified);

    // 2. Parse upload request payload
    const body = await readJsonBody(req);
    const folderType = body.folderType as FolderType;
    const storeId = typeof body.storeId === 'string' ? body.storeId.trim() : '';

    if (!['products', 'stores', 'categories'].includes(folderType)) {
      sendJson(res, 400, { error: 'Invalid upload folderType.' });
      return;
    }

    if ((folderType === 'products' || folderType === 'categories') && !storeId) {
      sendJson(res, 400, { error: 'storeId is required for product and category uploads.' });
      return;
    }

    if (storeId && !VALID_ID_REGEX.test(storeId)) {
      sendJson(res, 400, { error: 'Invalid storeId format.' });
      return;
    }

    // 3. Verify user role & active status from Firestore using caller's verified ID token
    const firestoreBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents`;

    const userDocRes = await fetch(`${firestoreBase}/users/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });

    let userRole = '';
    let isActive = true;
    if (userDocRes.ok) {
      const userDoc = (await userDocRes.json()) as {
        fields?: {
          role?: { stringValue?: string };
          isActive?: { booleanValue?: boolean };
        };
      };
      userRole = userDoc.fields?.role?.stringValue || '';
      if (typeof userDoc.fields?.isActive?.booleanValue === 'boolean') {
        isActive = userDoc.fields.isActive.booleanValue;
      }
    }

    if (!isActive && !isBootstrappedAdmin) {
      sendJson(res, 403, { error: 'Your account is currently suspended.' });
      return;
    }

    const isSuperAdmin = isBootstrappedAdmin || userRole === 'super_admin';

    // 4. Verify merchant ownership
    if (storeId) {
      const storeDocRes = await fetch(`${firestoreBase}/stores/${encodeURIComponent(storeId)}`, {
        headers: { Authorization: `Bearer ${idToken}` },
      });

      if (!storeDocRes.ok) {
        sendJson(res, 403, { error: 'Store not found or you do not have access to it.' });
        return;
      }

      const storeDoc = (await storeDocRes.json()) as {
        fields?: { ownerId?: { stringValue?: string } };
      };
      const storeOwnerId = storeDoc.fields?.ownerId?.stringValue;
      if (storeOwnerId !== uid && !isSuperAdmin) {
        sendJson(res, 403, { error: 'Forbidden: You are not the owner of this store.' });
        return;
      }
    } else if (userRole !== 'store_owner' && !isSuperAdmin) {
      sendJson(res, 403, {
        error: 'Only Store Owner accounts can upload store branding assets.',
      });
      return;
    }

    // 5. Generate Cloudinary signed upload parameters
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = storeId
      ? `kundan-tech-solutions/${uid}/${storeId}/${folderType}`
      : `kundan-tech-solutions/${uid}/${folderType}`;

    // Cloudinary signature string requires alphabetical parameter ordering + API secret suffix
    const paramsToSign = `allowed_formats=${ALLOWED_FORMATS}&folder=${folder}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash('sha1')
      .update(`${paramsToSign}${apiSecret}`)
      .digest('hex');

    sendJson(res, 200, {
      signature,
      timestamp,
      cloudName,
      apiKey,
      folder,
      allowedFormats: ALLOWED_FORMATS,
    });
  } catch (err) {
    console.error('Cloudinary signature error:', err);
    sendJson(res, 500, { error: 'Failed to generate upload signature.' });
  }
}
