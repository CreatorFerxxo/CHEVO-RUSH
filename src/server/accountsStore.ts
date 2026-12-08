import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const BCRYPT_ROUNDS = 10;

export interface PublicUserAccount {
  id: string;
  email: string;
  username: string;
  updatedAt: string;
  revision: number;
  saveData: Record<string, unknown>;
}

export interface PublicLeaderboardRow {
  userId?: string;
  username: string;
  bestDistance: number;
  bestScore0To100: number;
  updatedAt: string;
  recordCoins?: number;
  recordIsInfinito?: boolean;
  recordStickerId?: string;
  recordStickerImage?: string;
  recordStickerRankLabel?: string;
  recordRunId?: string;
  recordDurationSeconds?: number;
  recordScenario?: string;
  recordAchievedAt?: string;
}

interface LegacyJsonUser {
  id?: string;
  email?: string;
  username?: string;
  usernameLower?: string;
  passwordSalt?: string;
  passwordHash?: string;
  recoveryCodeHash?: string;
  createdAt?: string;
  updatedAt?: string;
  saveData?: Record<string, unknown>;
}

interface DbUserRow {
  id: string;
  email: string;
  username: string;
  username_lower: string;
  password_hash: string;
  recovery_code_hash: string;
  legacy_salt: string | null;
  created_at: string;
  updated_at: string;
  revision: number | null;
  save_json: string | null;
}

export function validateUsername(
  raw: unknown,
): { ok: true; username: string; lower: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Ingresa un nombre de usuario.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 20) {
    return { ok: false, error: 'El nombre debe tener entre 3 y 20 caracteres.' };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return { ok: false, error: 'Usa solo letras, números, guion o guion bajo.' };
  }
  return { ok: true, username: trimmed, lower: trimmed.toLowerCase() };
}

export function validateEmail(
  raw: unknown,
): { ok: true; email: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Ingresa un correo electrónico válido.' };
  }
  const email = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return { ok: false, error: 'El formato del correo electrónico no es válido.' };
  }
  return { ok: true, email };
}

export function sanitizeSavePayload(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  return JSON.parse(JSON.stringify(input)) as Record<string, unknown>;
}

export function mergeMonotonicServerSave(
  existingRaw: Record<string, unknown>,
  incomingRaw: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...existingRaw, ...incomingRaw };
  const maxNum = (key: string) =>
    Math.max(
      typeof existingRaw[key] === 'number' && Number.isFinite(existingRaw[key] as number)
        ? (existingRaw[key] as number)
        : 0,
      typeof incomingRaw[key] === 'number' && Number.isFinite(incomingRaw[key] as number)
        ? (incomingRaw[key] as number)
        : 0,
    );
  const unionArr = (key: string) => {
    const a = Array.isArray(existingRaw[key]) ? existingRaw[key] : [];
    const b = Array.isArray(incomingRaw[key]) ? incomingRaw[key] : [];
    return Array.from(new Set([...a, ...b]));
  };

  merged.bestDistance = maxNum('bestDistance');
  merged.bestScore0To100 = Math.min(100, maxNum('bestScore0To100'));
  merged.totalRuns = maxNum('totalRuns');
  merged.powerBanksCollected = maxNum('powerBanksCollected');
  merged.el100Collected = maxNum('el100Collected');
  merged.vestidorNoticeVersion = maxNum('vestidorNoticeVersion');
  merged.unlockedSecret67 = Boolean(existingRaw.unlockedSecret67 || incomingRaw.unlockedSecret67);
  merged.hasSeenStickerUpdateIntro = Boolean(
    existingRaw.hasSeenStickerUpdateIntro || incomingRaw.hasSeenStickerUpdateIntro,
  );
  merged.hasSeenChevoObjetosIntro = Boolean(
    existingRaw.hasSeenChevoObjetosIntro || incomingRaw.hasSeenChevoObjetosIntro,
  );
  merged.unlockedSkins = unionArr('unlockedSkins');
  merged.unlockedScenarios = unionArr('unlockedScenarios');
  merged.completedZones = unionArr('completedZones');
  merged.claimedMilestones = unionArr('claimedMilestones');
  merged.unlockedPhrases = unionArr('unlockedPhrases');
  merged.unlockedStickers = unionArr('unlockedStickers');
  merged.unlockedPrintedStickers = unionArr('unlockedPrintedStickers');
  merged.unlockedStickerPhrases = unionArr('unlockedStickerPhrases');
  merged.confirmedUpdateVersions = unionArr('confirmedUpdateVersions');
  merged.appliedResetVersions = unionArr('appliedResetVersions');

  const existingStages =
    existingRaw.buildingStages && typeof existingRaw.buildingStages === 'object'
      ? (existingRaw.buildingStages as Record<string, unknown>)
      : {};
  const incomingStages =
    incomingRaw.buildingStages && typeof incomingRaw.buildingStages === 'object'
      ? (incomingRaw.buildingStages as Record<string, unknown>)
      : {};
  const mergedStages: Record<string, number> = {};
  for (const key of new Set([...Object.keys(existingStages), ...Object.keys(incomingStages)])) {
    const ev = typeof existingStages[key] === 'number' ? (existingStages[key] as number) : 0;
    const iv = typeof incomingStages[key] === 'number' ? (incomingStages[key] as number) : 0;
    const best = Math.max(ev, iv);
    if (best > 0) mergedStages[key] = best;
  }
  merged.buildingStages = mergedStages;

  const pickBestRecord = (
    aRaw: unknown,
    bRaw: unknown,
  ): Record<string, unknown> | undefined => {
    const valid = (raw: unknown): Record<string, unknown> | null => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
      const obj = raw as Record<string, unknown>;
      if (typeof obj.distance !== 'number' || !Number.isFinite(obj.distance)) return null;
      return obj;
    };
    const a = valid(aRaw);
    const b = valid(bRaw);
    if (!a && !b) return undefined;
    if (!a) return b ?? undefined;
    if (!b) return a;
    const ad = Number(a.distance) || 0;
    const bd = Number(b.distance) || 0;
    if (ad !== bd) return ad > bd ? a : b;
    const as = Number(a.score0To100) || 0;
    const bs = Number(b.score0To100) || 0;
    if (as !== bs) return as > bs ? a : b;
    const ac = Number(a.coins) || 0;
    const bc = Number(b.coins) || 0;
    return ac >= bc ? a : b;
  };

  const winningRecord = pickBestRecord(existingRaw.bestRunRecord, incomingRaw.bestRunRecord);
  if (winningRecord) {
    merged.bestRunRecord = winningRecord;
  } else {
    delete merged.bestRunRecord;
  }
  return merged;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function verifyLegacyScryptSecret(
  secret: string,
  saltHex: string | null,
  expectedHashHex: string,
): boolean {
  if (!saltHex || !expectedHashHex) return false;
  try {
    const actual = crypto.scryptSync(secret, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function verifyStoredSecret(
  secret: string,
  storedHash: string,
  legacySalt: string | null,
): { matched: boolean; needsBcryptUpgrade: boolean } {
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    return {
      matched: bcrypt.compareSync(secret, storedHash),
      needsBcryptUpgrade: false,
    };
  }
  const legacyMatched = verifyLegacyScryptSecret(secret, legacySalt, storedHash);
  return {
    matched: legacyMatched,
    needsBcryptUpgrade: legacyMatched,
  };
}

function rowToPublicUser(row: DbUserRow): PublicUserAccount {
  let parsedSave: Record<string, unknown> = {};
  if (row.save_json) {
    try {
      parsedSave = sanitizeSavePayload(JSON.parse(row.save_json));
    } catch {
      parsedSave = {};
    }
  }
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    updatedAt: row.updated_at,
    revision: typeof row.revision === 'number' ? row.revision : 1,
    saveData: parsedSave,
  };
}

export interface AccountsStoreOptions {
  dbPath: string;
  legacyJsonPath?: string;
}

export class AccountsStore {
  private readonly db: DatabaseSync;

  constructor(options: AccountsStoreOptions) {
    const resolvedDb = path.resolve(options.dbPath);
    const dir = path.dirname(resolvedDb);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new DatabaseSync(resolvedDb);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        username TEXT NOT NULL,
        username_lower TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        recovery_code_hash TEXT NOT NULL,
        legacy_salt TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);

      CREATE TABLE IF NOT EXISTS player_saves (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        revision INTEGER NOT NULL DEFAULT 1,
        save_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sync_receipts (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        sync_id TEXT NOT NULL,
        revision INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, sync_id)
      );

      CREATE TABLE IF NOT EXISTS leaderboard_entries (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        username TEXT NOT NULL,
        best_distance INTEGER NOT NULL,
        best_score INTEGER NOT NULL,
        record_json TEXT,
        updated_at TEXT NOT NULL
      );
    `);

    if (options.legacyJsonPath) {
      this.migrateLegacyJsonIfNeeded(path.resolve(options.legacyJsonPath));
    }
    this.hydrateFromLatestBackupIfEmpty(dir);
  }

  private hydrateFromLatestBackupIfEmpty(dataDir: string): void {
    try {
      const existingCountRow = this.db.prepare('SELECT COUNT(*) as cnt FROM users').get() as
        | { cnt: number }
        | undefined;
      if ((existingCountRow?.cnt ?? 0) > 0) return;

      const entries = fs.readdirSync(dataDir);
      const backupFiles = entries
        .filter((f) => /^chevo-rush\.backup-.*\.json$/.test(f))
        .sort()
        .reverse();
      if (backupFiles.length === 0) return;

      const raw = fs.readFileSync(path.join(dataDir, backupFiles[0]), 'utf8');
      const parsed = JSON.parse(raw) as {
        users?: Array<{
          id: string;
          email: string;
          username: string;
          username_lower: string;
          password_hash: string;
          recovery_code_hash: string;
          legacy_salt?: string | null;
          created_at: string;
          updated_at: string;
        }>;
        sessions?: Array<{
          token_hash: string;
          user_id: string;
          expires_at: number;
          created_at: string;
        }>;
        player_saves?: Array<{
          user_id: string;
          revision: number;
          save_json: string;
          updated_at: string;
        }>;
        sync_receipts?: Array<{
          user_id: string;
          sync_id: string;
          revision: number;
          created_at: string;
        }>;
      };

      const insertUser = this.db.prepare(`
        INSERT OR IGNORE INTO users (
          id, email, username, username_lower, password_hash, recovery_code_hash, legacy_salt, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertSave = this.db.prepare(`
        INSERT OR IGNORE INTO player_saves (user_id, revision, save_json, updated_at)
        VALUES (?, ?, ?, ?)
      `);
      const insertSession = this.db.prepare(`
        INSERT OR IGNORE INTO sessions (token_hash, user_id, expires_at, created_at)
        VALUES (?, ?, ?, ?)
      `);
      const insertReceipt = this.db.prepare(`
        INSERT OR IGNORE INTO sync_receipts (user_id, sync_id, revision, created_at)
        VALUES (?, ?, ?, ?)
      `);

      this.db.exec('BEGIN IMMEDIATE');
      try {
        for (const u of parsed.users ?? []) {
          if (!u?.id || !u?.email || !u?.username || !u?.password_hash || !u?.recovery_code_hash) {
            continue;
          }
          insertUser.run(
            u.id,
            u.email,
            u.username,
            u.username_lower || u.username.toLowerCase(),
            u.password_hash,
            u.recovery_code_hash,
            u.legacy_salt ?? null,
            u.created_at,
            u.updated_at,
          );
        }
        for (const s of parsed.player_saves ?? []) {
          if (!s?.user_id || typeof s.save_json !== 'string') continue;
          insertSave.run(s.user_id, s.revision ?? 1, s.save_json, s.updated_at);
        }
        for (const sess of parsed.sessions ?? []) {
          if (!sess?.token_hash || !sess?.user_id) continue;
          insertSession.run(sess.token_hash, sess.user_id, sess.expires_at, sess.created_at);
        }
        for (const r of parsed.sync_receipts ?? []) {
          if (!r?.user_id || !r?.sync_id) continue;
          insertReceipt.run(r.user_id, r.sync_id, r.revision ?? 1, r.created_at);
        }
        this.db.exec('COMMIT');
      } catch (err) {
        this.db.exec('ROLLBACK');
        throw err;
      }
    } catch {
      // Never crash startup if backup read fails
    }
  }

  private migrateLegacyJsonIfNeeded(legacyPath: string): void {
    if (!fs.existsSync(legacyPath)) return;
    try {
      const raw = fs.readFileSync(legacyPath, 'utf8');
      const parsed = JSON.parse(raw) as { users?: LegacyJsonUser[] };
      if (!Array.isArray(parsed.users) || parsed.users.length === 0) return;

      const checkExisting = this.db.prepare(
        'SELECT id FROM users WHERE id = ? OR email = ? OR username_lower = ? LIMIT 1',
      );
      const insertUser = this.db.prepare(`
        INSERT INTO users (
          id, email, username, username_lower, password_hash, recovery_code_hash, legacy_salt, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertSave = this.db.prepare(`
        INSERT OR IGNORE INTO player_saves (user_id, revision, save_json, updated_at)
        VALUES (?, 1, ?, ?)
      `);

      this.db.exec('BEGIN IMMEDIATE');
      try {
        for (const u of parsed.users) {
          if (!u.id || !u.email || !u.username || !u.passwordHash || !u.recoveryCodeHash) {
            continue;
          }
          const email = u.email.trim().toLowerCase();
          const username = u.username.trim();
          const usernameLower = (u.usernameLower || username).trim().toLowerCase();
          const existing = checkExisting.get(u.id, email, usernameLower);
          if (existing) continue;

          const now = new Date().toISOString();
          const createdAt = typeof u.createdAt === 'string' ? u.createdAt : now;
          const updatedAt = typeof u.updatedAt === 'string' ? u.updatedAt : now;
          insertUser.run(
            u.id,
            email,
            username,
            usernameLower,
            u.passwordHash,
            u.recoveryCodeHash,
            u.passwordSalt ?? null,
            createdAt,
            updatedAt,
          );
          insertSave.run(u.id, JSON.stringify(sanitizeSavePayload(u.saveData)), updatedAt);
        }
        this.db.exec('COMMIT');
      } catch (err) {
        this.db.exec('ROLLBACK');
        throw err;
      }
    } catch {
      // Preserve legacy JSON untouched if malformed
    }
  }

  private getJoinedUserById(userId: string): DbUserRow | null {
    const row = this.db
      .prepare(`
        SELECT u.*, ps.revision, ps.save_json
        FROM users u
        LEFT JOIN player_saves ps ON ps.user_id = u.id
        WHERE u.id = ?
        LIMIT 1
      `)
      .get(userId) as DbUserRow | undefined;
    return row ?? null;
  }

  private createSession(userId: string): string {
    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = hashSessionToken(rawToken);
    const nowMs = Date.now();
    const expiresAt = nowMs + SESSION_TTL_MS;
    const createdAt = new Date(nowMs).toISOString();

    this.db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(nowMs);
    this.db
      .prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(tokenHash, userId, expiresAt, createdAt);
    return rawToken;
  }

  isUsernameAvailable(rawUsername: unknown): {
    available: boolean;
    normalized?: string;
    error?: string;
  } {
    const check = validateUsername(rawUsername);
    if (!check.ok) {
      return { available: false, error: check.error };
    }
    const taken = this.db
      .prepare('SELECT 1 FROM users WHERE username_lower = ? LIMIT 1')
      .get(check.lower);
    return {
      available: !taken,
      normalized: check.username,
      error: taken ? 'Este nombre de usuario ya está ocupado.' : undefined,
    };
  }

  registerUser(params: {
    email: unknown;
    username: unknown;
    password: unknown;
    initialSave?: unknown;
  }):
    | { ok: true; token: string; recoveryCode: string; user: PublicUserAccount }
    | { ok: false; status: number; error: string } {
    const emailCheck = validateEmail(params.email);
    if (!emailCheck.ok) {
      return { ok: false, status: 400, error: emailCheck.error };
    }
    const userCheck = validateUsername(params.username);
    if (!userCheck.ok) {
      return { ok: false, status: 400, error: userCheck.error };
    }
    if (
      typeof params.password !== 'string' ||
      params.password.length < 6 ||
      params.password.length > 100
    ) {
      return {
        ok: false,
        status: 400,
        error: 'La contraseña debe tener al menos 6 caracteres.',
      };
    }

    const emailExists = this.db
      .prepare('SELECT 1 FROM users WHERE email = ? LIMIT 1')
      .get(emailCheck.email);
    if (emailExists) {
      return {
        ok: false,
        status: 409,
        error: 'Ya existe una cuenta registrada con ese correo.',
      };
    }
    const usernameExists = this.db
      .prepare('SELECT 1 FROM users WHERE username_lower = ? LIMIT 1')
      .get(userCheck.lower);
    if (usernameExists) {
      return {
        ok: false,
        status: 409,
        error: 'Ese nombre de usuario ya está en uso.',
      };
    }

    const userId = crypto.randomUUID();
    const recoveryCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const passwordHash = bcrypt.hashSync(params.password, BCRYPT_ROUNDS);
    const recoveryCodeHash = bcrypt.hashSync(recoveryCode, BCRYPT_ROUNDS);
    const now = new Date().toISOString();
    const sanitizedSave = sanitizeSavePayload(params.initialSave);

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db
        .prepare(`
          INSERT INTO users (
            id, email, username, username_lower, password_hash, recovery_code_hash, legacy_salt, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)
        `)
        .run(
          userId,
          emailCheck.email,
          userCheck.username,
          userCheck.lower,
          passwordHash,
          recoveryCodeHash,
          now,
          now,
        );

      this.db
        .prepare(`
          INSERT INTO player_saves (user_id, revision, save_json, updated_at)
          VALUES (?, 1, ?, ?)
        `)
        .run(userId, JSON.stringify(sanitizedSave), now);

      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      const message = err instanceof Error ? err.message : '';
      if (message.includes('UNIQUE')) {
        return { ok: false, status: 409, error: 'El correo o usuario ya está registrado.' };
      }
      throw err;
    }

    const token = this.createSession(userId);
    const row = this.getJoinedUserById(userId);
    if (!row) {
      return { ok: false, status: 500, error: 'No se pudo recuperar la cuenta creada.' };
    }
    return {
      ok: true,
      token,
      recoveryCode,
      user: rowToPublicUser(row),
    };
  }

  loginUser(params: {
    identifier: unknown;
    password: unknown;
  }):
    | { ok: true; token: string; user: PublicUserAccount }
    | { ok: false; status: number; error: string } {
    const identifier =
      typeof params.identifier === 'string' ? params.identifier.trim().toLowerCase() : '';
    const password = typeof params.password === 'string' ? params.password : '';
    if (!identifier || !password) {
      return { ok: false, status: 400, error: 'Ingresa tu correo o usuario y contraseña.' };
    }

    const row = this.db
      .prepare(`
        SELECT u.*, ps.revision, ps.save_json
        FROM users u
        LEFT JOIN player_saves ps ON ps.user_id = u.id
        WHERE u.email = ? OR u.username_lower = ?
        LIMIT 1
      `)
      .get(identifier, identifier) as DbUserRow | undefined;

    if (!row) {
      return { ok: false, status: 401, error: 'Credenciales incorrectas.' };
    }

    const verified = verifyStoredSecret(password, row.password_hash, row.legacy_salt);
    if (!verified.matched) {
      return { ok: false, status: 401, error: 'Credenciales incorrectas.' };
    }

    if (verified.needsBcryptUpgrade) {
      const upgradedHash = bcrypt.hashSync(password, BCRYPT_ROUNDS);
      this.db
        .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        .run(upgradedHash, row.id);
    }

    const token = this.createSession(row.id);
    const fresh = this.getJoinedUserById(row.id) ?? row;
    return {
      ok: true,
      token,
      user: rowToPublicUser(fresh),
    };
  }

  getUserBySessionToken(rawToken: string): PublicUserAccount | null {
    if (!rawToken) return null;
    const tokenHash = hashSessionToken(rawToken);
    const sessionRow = this.db
      .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ? LIMIT 1')
      .get(tokenHash) as { user_id: string; expires_at: number } | undefined;

    if (!sessionRow) return null;
    if (sessionRow.expires_at < Date.now()) {
      this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      return null;
    }

    const userRow = this.getJoinedUserById(sessionRow.user_id);
    return userRow ? rowToPublicUser(userRow) : null;
  }

  logoutSession(rawToken: string): void {
    if (!rawToken) return;
    const tokenHash = hashSessionToken(rawToken);
    this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }

  resetPassword(params: {
    email: unknown;
    recoveryCode: unknown;
    newPassword: unknown;
  }):
    | { ok: true; newRecoveryCode: string; message: string }
    | { ok: false; status: number; error: string } {
    const emailCheck = validateEmail(params.email);
    if (!emailCheck.ok) {
      return { ok: false, status: 400, error: emailCheck.error };
    }
    const recoveryCode =
      typeof params.recoveryCode === 'string' ? params.recoveryCode.trim().toUpperCase() : '';
    const newPassword = typeof params.newPassword === 'string' ? params.newPassword : '';
    if (!recoveryCode || newPassword.length < 6 || newPassword.length > 100) {
      return {
        ok: false,
        status: 400,
        error: 'Ingresa tu código de recuperación y una nueva contraseña (mín. 6 caracteres).',
      };
    }

    const user = this.db
      .prepare('SELECT id, recovery_code_hash, legacy_salt FROM users WHERE email = ? LIMIT 1')
      .get(emailCheck.email) as
      | { id: string; recovery_code_hash: string; legacy_salt: string | null }
      | undefined;

    if (!user) {
      return { ok: false, status: 400, error: 'Correo o código de recuperación inválido.' };
    }

    const verified = verifyStoredSecret(recoveryCode, user.recovery_code_hash, user.legacy_salt);
    if (!verified.matched) {
      return { ok: false, status: 400, error: 'Correo o código de recuperación inválido.' };
    }

    const nextRecovery = crypto.randomBytes(4).toString('hex').toUpperCase();
    const nextPasswordHash = bcrypt.hashSync(newPassword, BCRYPT_ROUNDS);
    const nextRecoveryHash = bcrypt.hashSync(nextRecovery, BCRYPT_ROUNDS);
    const now = new Date().toISOString();

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db
        .prepare(`
          UPDATE users
          SET password_hash = ?, recovery_code_hash = ?, legacy_salt = NULL, updated_at = ?
          WHERE id = ?
        `)
        .run(nextPasswordHash, nextRecoveryHash, now, user.id);
      this.db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      ok: true,
      newRecoveryCode: nextRecovery,
      message: 'Contraseña actualizada correctamente.',
    };
  }

  saveUserProgress(params: {
    userId: string;
    saveData: unknown;
    syncId?: unknown;
    mode?: 'merge' | 'replace';
  }):
    | { ok: true; user: PublicUserAccount; deduplicated: boolean }
    | { ok: false; status: number; error: string } {
    const syncId =
      typeof params.syncId === 'string' && params.syncId.trim().length > 0
        ? params.syncId.trim().slice(0, 100)
        : null;
    const mode = params.mode === 'replace' ? 'replace' : 'merge';
    const incoming = sanitizeSavePayload(params.saveData);

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const userRow = this.getJoinedUserById(params.userId);
      if (!userRow) {
        this.db.exec('ROLLBACK');
        return { ok: false, status: 401, error: 'Cuenta no encontrada.' };
      }

      if (syncId) {
        const receipt = this.db
          .prepare('SELECT revision FROM sync_receipts WHERE user_id = ? AND sync_id = ? LIMIT 1')
          .get(params.userId, syncId);
        if (receipt) {
          this.db.exec('COMMIT');
          return {
            ok: true,
            user: rowToPublicUser(userRow),
            deduplicated: true,
          };
        }
      }

      let existingSave: Record<string, unknown> = {};
      if (userRow.save_json) {
        try {
          existingSave = sanitizeSavePayload(JSON.parse(userRow.save_json));
        } catch {
          existingSave = {};
        }
      }

      const nextSave =
        mode === 'replace' ? incoming : mergeMonotonicServerSave(existingSave, incoming);
      const nextRevision = (typeof userRow.revision === 'number' ? userRow.revision : 0) + 1;
      const now = new Date().toISOString();
      nextSave.updatedAt = now;

      this.db
        .prepare(`
          INSERT INTO player_saves (user_id, revision, save_json, updated_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET
            revision = excluded.revision,
            save_json = excluded.save_json,
            updated_at = excluded.updated_at
        `)
        .run(params.userId, nextRevision, JSON.stringify(nextSave), now);

      this.db.prepare('UPDATE users SET updated_at = ? WHERE id = ?').run(now, params.userId);

      if (syncId) {
        this.db
          .prepare(
            'INSERT OR IGNORE INTO sync_receipts (user_id, sync_id, revision, created_at) VALUES (?, ?, ?, ?)',
          )
          .run(params.userId, syncId, nextRevision, now);
      }

      this.db.exec('COMMIT');
      const updatedRow = this.getJoinedUserById(params.userId);
      if (!updatedRow) {
        return { ok: false, status: 500, error: 'Error al confirmar guardado.' };
      }
      return {
        ok: true,
        user: rowToPublicUser(updatedRow),
        deduplicated: false,
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  private buildRowWithRecord(
    base: { username: string; bestDistance: number; bestScore0To100: number; updatedAt: string },
    recordObj: unknown,
  ): PublicLeaderboardRow {
    const row: PublicLeaderboardRow = {
      username: base.username,
      bestDistance: base.bestDistance,
      bestScore0To100: base.bestScore0To100,
      updatedAt: base.updatedAt,
    };
    if (!recordObj || typeof recordObj !== 'object' || Array.isArray(recordObj)) {
      return row;
    }
    const rec = recordObj as Record<string, unknown>;
    if (typeof rec.coins === 'number' && Number.isFinite(rec.coins)) {
      row.recordCoins = Math.max(0, Math.floor(rec.coins));
    }
    if (typeof rec.isInfinito === 'boolean') {
      row.recordIsInfinito = rec.isInfinito;
    }
    if (typeof rec.stickerId === 'string' && rec.stickerId.trim()) {
      row.recordStickerId = rec.stickerId.trim();
    }
    if (typeof rec.stickerImage === 'string' && rec.stickerImage.startsWith('/')) {
      row.recordStickerImage = rec.stickerImage;
    }
    if (typeof rec.stickerRankLabel === 'string' && rec.stickerRankLabel.trim()) {
      row.recordStickerRankLabel = rec.stickerRankLabel.trim();
    }
    if (typeof rec.runId === 'string' && rec.runId.trim()) {
      row.recordRunId = rec.runId.trim();
    }
    if (typeof rec.durationSeconds === 'number' && Number.isFinite(rec.durationSeconds)) {
      row.recordDurationSeconds = Math.max(0, Math.round(rec.durationSeconds));
    }
    if (typeof rec.scenarioId === 'string' && rec.scenarioId.trim()) {
      row.recordScenario = rec.scenarioId.trim();
    }
    if (typeof rec.achievedAt === 'string' && rec.achievedAt.trim()) {
      row.recordAchievedAt = rec.achievedAt.trim();
    }
    return row;
  }

  publishLeaderboardRecord(params: {
    userId: string;
    candidateDistance?: unknown;
    candidateScore0To100?: unknown;
    bestRunRecord?: unknown;
  }):
    | {
        ok: true;
        status: 'published' | 'updated' | 'not_higher' | 'no_record';
        entry: PublicLeaderboardRow | null;
        leaderboard: PublicLeaderboardRow[];
      }
    | { ok: false; statusCode: number; error: string } {
    const userRow = this.getJoinedUserById(params.userId);
    if (!userRow) {
      return { ok: false, statusCode: 401, error: 'Cuenta no encontrada.' };
    }

    let saveData: Record<string, unknown> = {};
    if (userRow.save_json) {
      try {
        saveData = sanitizeSavePayload(JSON.parse(userRow.save_json));
      } catch {
        saveData = {};
      }
    }

    const savedDist =
      typeof saveData.bestDistance === 'number' && Number.isFinite(saveData.bestDistance)
        ? Math.max(0, Math.floor(saveData.bestDistance))
        : 0;
    const savedScore =
      typeof saveData.bestScore0To100 === 'number' && Number.isFinite(saveData.bestScore0To100)
        ? Math.max(0, Math.min(100, Math.floor(saveData.bestScore0To100)))
        : 0;

    const hasExplicitCandidate =
      typeof params.candidateDistance === 'number' && Number.isFinite(params.candidateDistance);
    const candidateDist = hasExplicitCandidate
      ? Math.max(0, Math.floor(params.candidateDistance as number))
      : savedDist;
    const candidateScore =
      typeof params.candidateScore0To100 === 'number' && Number.isFinite(params.candidateScore0To100)
        ? Math.max(0, Math.min(100, Math.floor(params.candidateScore0To100)))
        : savedScore;

    if (candidateDist <= 0) {
      return {
        ok: true,
        status: 'no_record',
        entry: null,
        leaderboard: this.getPublicLeaderboard(25),
      };
    }

    const existingEntry = this.db
      .prepare(
        'SELECT username, best_distance, best_score, record_json, updated_at FROM leaderboard_entries WHERE user_id = ? LIMIT 1',
      )
      .get(params.userId) as
      | {
          username: string;
          best_distance: number;
          best_score: number;
          record_json: string | null;
          updated_at: string;
        }
      | undefined;

    if (existingEntry) {
      const strictlyHigher =
        candidateDist > existingEntry.best_distance ||
        (candidateDist === existingEntry.best_distance && candidateScore > existingEntry.best_score);

      if (!strictlyHigher) {
        let existingRec: unknown = null;
        if (existingEntry.record_json) {
          try {
            existingRec = JSON.parse(existingEntry.record_json);
          } catch {
            existingRec = null;
          }
        }
        return {
          ok: true,
          status: 'not_higher',
          entry: this.buildRowWithRecord(
            {
              username: existingEntry.username,
              bestDistance: existingEntry.best_distance,
              bestScore0To100: existingEntry.best_score,
              updatedAt: existingEntry.updated_at,
            },
            existingRec,
          ),
          leaderboard: this.getPublicLeaderboard(25),
        };
      }
    }

    // If caller passed a candidate lower than savedDist on first publish (e.g. direct API test), keep candidateDist as requested
    const recordObj =
      params.bestRunRecord && typeof params.bestRunRecord === 'object' && !Array.isArray(params.bestRunRecord)
        ? params.bestRunRecord
        : saveData.bestRunRecord && typeof saveData.bestRunRecord === 'object'
          ? saveData.bestRunRecord
          : null;
    const recordJson = recordObj ? JSON.stringify(recordObj) : null;
    const now = new Date().toISOString();

    this.db
      .prepare(`
        INSERT INTO leaderboard_entries (user_id, username, best_distance, best_score, record_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          username = excluded.username,
          best_distance = excluded.best_distance,
          best_score = excluded.best_score,
          record_json = excluded.record_json,
          updated_at = excluded.updated_at
      `)
      .run(params.userId, userRow.username, candidateDist, candidateScore, recordJson, now);

    const entry = this.buildRowWithRecord(
      {
        username: userRow.username,
        bestDistance: candidateDist,
        bestScore0To100: candidateScore,
        updatedAt: now,
      },
      recordObj,
    );

    return {
      ok: true,
      status: existingEntry ? 'updated' : 'published',
      entry,
      leaderboard: this.getPublicLeaderboard(25),
    };
  }

  getPublicLeaderboard(limit = 25): PublicLeaderboardRow[] {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const rows = this.db
      .prepare(`
        SELECT u.username, u.updated_at, ps.save_json,
               le.best_distance AS pub_distance,
               le.best_score AS pub_score,
               le.record_json AS pub_record_json,
               le.updated_at AS pub_updated_at
        FROM users u
        LEFT JOIN player_saves ps ON ps.user_id = u.id
        LEFT JOIN leaderboard_entries le ON le.user_id = u.id
      `)
      .all() as {
      username: string;
      updated_at: string;
      save_json: string | null;
      pub_distance: number | null;
      pub_score: number | null;
      pub_record_json: string | null;
      pub_updated_at: string | null;
    }[];

    return rows
      .map((row) => {
        if (typeof row.pub_distance === 'number' && Number.isFinite(row.pub_distance)) {
          let pubRecord: unknown = null;
          if (row.pub_record_json) {
            try {
              pubRecord = JSON.parse(row.pub_record_json);
            } catch {
              pubRecord = null;
            }
          }
          return this.buildRowWithRecord(
            {
              username: row.username,
              bestDistance: Math.max(0, Math.floor(row.pub_distance)),
              bestScore0To100:
                typeof row.pub_score === 'number' && Number.isFinite(row.pub_score)
                  ? Math.max(0, Math.min(100, Math.floor(row.pub_score)))
                  : 0,
              updatedAt: row.pub_updated_at ?? row.updated_at,
            },
            pubRecord,
          );
        }

        let saveData: Record<string, unknown> = {};
        if (row.save_json) {
          try {
            saveData = JSON.parse(row.save_json) as Record<string, unknown>;
          } catch {
            saveData = {};
          }
        }
        const dist =
          typeof saveData.bestDistance === 'number' && Number.isFinite(saveData.bestDistance)
            ? Math.max(0, Math.floor(saveData.bestDistance))
            : 0;
        const score =
          typeof saveData.bestScore0To100 === 'number' && Number.isFinite(saveData.bestScore0To100)
            ? Math.max(0, Math.min(100, Math.floor(saveData.bestScore0To100)))
            : 0;
        return this.buildRowWithRecord(
          {
            username: row.username,
            bestDistance: dist,
            bestScore0To100: score,
            updatedAt: row.updated_at,
          },
          saveData.bestRunRecord,
        );
      })
      .sort((a, b) => {
        if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
        if (b.bestScore0To100 !== a.bestScore0To100) return b.bestScore0To100 - a.bestScore0To100;
        return a.username.localeCompare(b.username);
      })
      .slice(0, safeLimit);
  }

  claimLegacyAccount(params: {
    identifier: unknown;
    password: unknown;
  }):
    | {
        ok: true;
        legacyId: string;
        email: string;
        username: string;
        saveData: Record<string, unknown>;
      }
    | { ok: false; status: number; error: string } {
    const identifier =
      typeof params.identifier === 'string' ? params.identifier.trim().toLowerCase() : '';
    const password = typeof params.password === 'string' ? params.password : '';
    if (!identifier || !password) {
      return { ok: false, status: 400, error: 'Ingresa tu correo o usuario y contraseña.' };
    }

    const row = this.db
      .prepare(`
        SELECT u.*, ps.revision, ps.save_json
        FROM users u
        LEFT JOIN player_saves ps ON ps.user_id = u.id
        WHERE u.email = ? OR u.username_lower = ?
        LIMIT 1
      `)
      .get(identifier, identifier) as DbUserRow | undefined;

    if (!row) {
      return { ok: false, status: 401, error: 'Credenciales incorrectas.' };
    }

    const verified = verifyStoredSecret(password, row.password_hash, row.legacy_salt);
    if (!verified.matched) {
      return { ok: false, status: 401, error: 'Credenciales incorrectas.' };
    }

    const pub = rowToPublicUser(row);
    return {
      ok: true,
      legacyId: pub.id,
      email: pub.email,
      username: pub.username,
      saveData: pub.saveData,
    };
  }

  // Diagnostic helper for unit/integration tests
  getPasswordHashForTest(email: string): string | null {
    const row = this.db
      .prepare('SELECT password_hash FROM users WHERE email = ? LIMIT 1')
      .get(email.trim().toLowerCase()) as { password_hash: string } | undefined;
    return row?.password_hash ?? null;
  }

  close(): void {
    this.db.close();
  }
}

export function createAccountsStore(options: AccountsStoreOptions): AccountsStore {
  return new AccountsStore(options);
}
