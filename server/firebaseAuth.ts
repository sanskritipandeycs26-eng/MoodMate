import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const FIREBASE_PROJECT_ID = 'moodmate-23edb';
const EXPECTED_ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

function decodeBase64Url(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase verification certificates (${res.status}).`);
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') ?? '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  certCache = {
    certs,
    expiresAt: now + Math.max(60_000, maxAgeMs),
  };

  return certs;
}

export interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required. Please sign in to generate AI insights.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    res.status(401).json({ error: 'Invalid authentication token format.' });
    return;
  }

  try {
    const [headerB64, payloadB64, signatureB64] = parts;
    const header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      res.status(401).json({ error: 'Unsupported authentication token signature.' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== EXPECTED_ISSUER ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec - 30
    ) {
      res.status(401).json({ error: 'Your session token is expired or invalid.' });
      return;
    }

    let certs = await getGooglePublicCerts(false);
    let cert = certs[header.kid];
    if (!cert) {
      certs = await getGooglePublicCerts(true);
      cert = certs[header.kid];
    }

    if (!cert) {
      res.status(401).json({ error: 'Authentication certificate could not be verified.' });
      return;
    }

    const signedData = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
    const signature = decodeBase64Url(signatureB64);
    const isValid = crypto.verify('RSA-SHA256', signedData, cert, signature);

    if (!isValid) {
      res.status(401).json({ error: 'Invalid authentication token signature.' });
      return;
    }

    req.firebaseUid = payload.sub;
    next();
  } catch (err) {
    console.error('Firebase token verification failed:', err);
    res.status(401).json({
      error: 'Unable to verify your MoodMate session. Please refresh or sign in again.',
    });
  }
}
