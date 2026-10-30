// src/server/routes/auth.ts
import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/connection';
import { authenticateToken, generateToken } from '../middleware/auth';

export const authRouter = Router();

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates password strength: min 8 chars, 1 uppercase, 1 lowercase, 1 number.
 */
export function isValidPassword(password: string): boolean {
  if (!password || typeof password !== 'string') return false;
  if (password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasUpper && hasLower && hasNumber;
}

/**
 * Formats a user row into a safe, client-facing profile DTO (excluding password hashes).
 */
export function formatUserResponse(row: any) {
  const role = row.role?.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'CUSTOMER';
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    name: row.fullName,
    phone: row.phone || null,
    role,
    address: row.savedAddressLine1 || null,
    city: row.savedCity || null,
    savedAddress: {
      addressLine1: row.savedAddressLine1 || '',
      addressLine2: row.savedAddressLine2 || '',
      city: row.savedCity || '',
      postalCode: row.savedPostalCode || '',
    },
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// -----------------------------------------------------------------------------
// POST /api/auth/register
// -----------------------------------------------------------------------------
authRouter.post('/register', (req: Request, res: Response): void => {
  const { email, password, fullName, name, phone, address, city } = req.body || {};

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const resolvedName = (typeof fullName === 'string' ? fullName : typeof name === 'string' ? name : '').trim();

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'A valid email address is required',
    });
    return;
  }

  if (!isValidPassword(password)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Password must be at least 8 characters long and contain uppercase, lowercase, and numeric characters',
    });
    return;
  }

  const db = getDb();

  // Check email uniqueness case-insensitively
  const existing = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(cleanEmail);
  if (existing) {
    res.status(409).json({
      error: 'Conflict',
      message: 'An account with this email already exists',
    });
    return;
  }

  const userId = crypto.randomUUID();
  const passwordHash = bcrypt.hashSync(password, 10);
  const cleanPhone = typeof phone === 'string' ? phone.trim() : null;
  const cleanAddress = typeof address === 'string' ? address.trim() : null;
  const cleanCity = typeof city === 'string' ? city.trim() : null;

  db.prepare(`
    INSERT INTO users (
      id, email, passwordHash, fullName, phone, role, savedAddressLine1, savedCity
    ) VALUES (
      ?, ?, ?, ?, ?, 'CUSTOMER', ?, ?
    )
  `).run(
    userId,
    cleanEmail,
    passwordHash,
    resolvedName || cleanEmail.split('@')[0],
    cleanPhone,
    cleanAddress,
    cleanCity
  );

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const user = formatUserResponse(userRow);
  const token = generateToken(user);

  res.status(201).json({
    token,
    accessToken: token,
    user,
  });
});

// -----------------------------------------------------------------------------
// POST /api/auth/login
// -----------------------------------------------------------------------------
authRouter.post('/login', (req: Request, res: Response): void => {
  const { email, password } = req.body || {};

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanEmail || typeof password !== 'string') {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Email and password are required',
    });
    return;
  }

  const db = getDb();
  const userRow: any = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(cleanEmail);

  if (!userRow) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password',
    });
    return;
  }

  let isValid = false;
  try {
    isValid = bcrypt.compareSync(password, userRow.passwordHash);
  } catch {
    isValid = false;
  }

  if (!isValid) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password',
    });
    return;
  }

  const user = formatUserResponse(userRow);
  const token = generateToken(user);

  res.status(200).json({
    token,
    accessToken: token,
    user,
  });
});

// -----------------------------------------------------------------------------
// GET /api/auth/profile and GET /api/auth/me
// -----------------------------------------------------------------------------
const getProfileHandler = (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

  if (!userRow) {
    res.status(404).json({ error: 'NotFound', message: 'User not found' });
    return;
  }

  res.status(200).json(formatUserResponse(userRow));
};

authRouter.get('/profile', authenticateToken, getProfileHandler);
authRouter.get('/me', authenticateToken, getProfileHandler);

// -----------------------------------------------------------------------------
// PUT /api/auth/profile
// -----------------------------------------------------------------------------
authRouter.put('/profile', authenticateToken, (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const db = getDb();
  const existing: any = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!existing) {
    res.status(404).json({ error: 'NotFound', message: 'User not found' });
    return;
  }

  const { fullName, name, phone, address, city, savedAddress } = req.body || {};

  const updatedName = typeof fullName === 'string' ? fullName : typeof name === 'string' ? name : existing.fullName;
  const updatedPhone = typeof phone === 'string' ? phone : existing.phone;
  const updatedAddress1 =
    typeof savedAddress?.addressLine1 === 'string'
      ? savedAddress.addressLine1
      : typeof address === 'string'
        ? address
        : existing.savedAddressLine1;
  const updatedAddress2 =
    typeof savedAddress?.addressLine2 === 'string'
      ? savedAddress.addressLine2
      : existing.savedAddressLine2;
  const updatedCity =
    typeof savedAddress?.city === 'string'
      ? savedAddress.city
      : typeof city === 'string'
        ? city
        : existing.savedCity;
  const updatedPostalCode =
    typeof savedAddress?.postalCode === 'string'
      ? savedAddress.postalCode
      : existing.savedPostalCode;

  db.prepare(`
    UPDATE users SET
      fullName = ?,
      phone = ?,
      savedAddressLine1 = ?,
      savedAddressLine2 = ?,
      savedCity = ?,
      savedPostalCode = ?,
      updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    updatedName,
    updatedPhone,
    updatedAddress1,
    updatedAddress2,
    updatedCity,
    updatedPostalCode,
    userId
  );

  const updatedRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  res.status(200).json(formatUserResponse(updatedRow));
});

// -----------------------------------------------------------------------------
// PUT /api/auth/password & POST /api/auth/change-password
// -----------------------------------------------------------------------------
const changePasswordHandler = (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || typeof currentPassword !== 'string') {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Current password is required',
    });
    return;
  }

  if (!isValidPassword(newPassword)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'New password must be at least 8 characters long and contain uppercase, lowercase, and numeric characters',
    });
    return;
  }

  const db = getDb();
  const existing: any = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!existing) {
    res.status(404).json({ error: 'NotFound', message: 'User not found' });
    return;
  }

  let currentMatches = false;
  try {
    currentMatches = bcrypt.compareSync(currentPassword, existing.passwordHash);
  } catch {
    currentMatches = false;
  }

  if (!currentMatches) {
    res.status(401).json({
      error: 'InvalidPassword',
      message: 'Current password is incorrect',
    });
    return;
  }

  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET passwordHash = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(
    newHash,
    userId
  );

  res.status(200).json({ message: 'Password updated successfully' });
};

authRouter.put('/password', authenticateToken, changePasswordHandler);
authRouter.post('/change-password', authenticateToken, changePasswordHandler);
