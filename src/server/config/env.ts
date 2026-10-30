// src/server/config/env.ts
import fs from 'node:fs';
import path from 'node:path';

export const DEV_FALLBACK_JWT_SECRET = 'sagat-super-secure-jwt-secret-key-2026';

let envLoaded = false;

/**
 * Loads key=value pairs from `.env` at the project root if present.
 * Existing environment variables take precedence and are never overwritten.
 */
export function loadEnvFile(envFilePath?: string): void {
  if (envLoaded && !envFilePath) return;
  const resolvedPath = envFilePath || path.resolve(process.cwd(), '.env');

  if (fs.existsSync(resolvedPath)) {
    const raw = fs.readFileSync(resolvedPath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }

  if (!envFilePath) {
    envLoaded = true;
  }
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }
  return DEV_FALLBACK_JWT_SECRET;
}

/**
 * Validates critical security configuration before starting the production server.
 * Throws descriptive Error if unsafe defaults or missing secrets are detected.
 */
export function validateProductionConfig(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== 'production') return;

  const secret = env.JWT_SECRET?.trim();
  if (
    !secret ||
    secret === DEV_FALLBACK_JWT_SECRET ||
    secret === 'replace-with-a-strong-random-64-char-jwt-secret-before-launch' ||
    secret.length < 32
  ) {
    throw new Error(
      '[SECURITY] Refusing to start in NODE_ENV=production without a strong JWT_SECRET (>= 32 characters) in .env or environment variables.'
    );
  }
}

export function getUploadsDir(): string {
  if (process.env.UPLOADS_DIR?.trim()) {
    return path.resolve(process.cwd(), process.env.UPLOADS_DIR.trim());
  }
  return path.resolve(process.cwd(), 'data', 'uploads');
}

export function getClientDistDir(): string {
  if (process.env.CLIENT_DIST_DIR?.trim()) {
    return path.resolve(process.cwd(), process.env.CLIENT_DIST_DIR.trim());
  }
  return path.resolve(process.cwd(), 'dist', 'client');
}

export function getAllowedCorsOrigins(): string[] | null {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw) return null;
  const list = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return list.length > 0 ? list : null;
}
