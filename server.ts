import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { SESSION_TTL_MS, createAccountsStore } from './src/server/accountsStore';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_COOKIE_NAME = 'chevo_session';
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.resolve(DATA_DIR, 'chevo-rush.db');
const LEGACY_JSON_PATH = path.resolve(DATA_DIR, 'chevo-accounts.json');

const store = createAccountsStore({
  dbPath: DB_PATH,
  legacyJsonPath: LEGACY_JSON_PATH,
});

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  if (IS_PROD || req.secure) return true;
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.startsWith('https://')) {
    return true;
  }
  return false;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const securePart = isHttpsRequest(req)
    ? '; Secure; SameSite=None; Partitioned'
    : '; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}; HttpOnly${securePart}`,
  );
}

function clearSessionCookie(req: Request, res: Response): void {
  const securePart = isHttpsRequest(req)
    ? '; Secure; SameSite=None; Partitioned'
    : '; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly${securePart}`,
  );
}

function extractRawToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  return cookieToken ? cookieToken.trim() : null;
}

function verifyMutationOrigin(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  if (req.headers['x-requested-with'] === 'ChevoRush') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
    .toString()
    .split(',')[0]
    .trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  res.status(403).json({ error: 'Solicitud no autorizada desde este origen.' });
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));
  app.use('/api', verifyMutationOrigin);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, db: 'sqlite', cloud: 'firebase' });
  });

  app.get('/api/auth/providers', (_req: Request, res: Response) => {
    res.json({
      googleEnabled: true,
      emailPasswordEnabled: true,
      mode: 'firebase-and-server',
    });
  });

  app.get('/api/auth/username-available', (req: Request, res: Response) => {
    const result = store.isUsernameAvailable(req.query.username);
    if (!result.normalized && result.error) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = store.registerUser({
      email: body.email,
      username: body.username,
      password: body.password,
      initialSave: body.initialSave,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    setSessionCookie(req, res, result.token);
    res.status(201).json({
      token: result.token,
      recoveryCode: result.recoveryCode,
      user: result.user,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = store.loginUser({
      identifier: body.identifier,
      password: body.password,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    setSessionCookie(req, res, result.token);
    res.json({
      token: result.token,
      user: result.user,
    });
  });

  app.post('/api/auth/reset-password', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = store.resetPassword({
      email: body.email,
      recoveryCode: body.recoveryCode,
      newPassword: body.newPassword,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    clearSessionCookie(req, res);
    res.json({
      ok: true,
      newRecoveryCode: result.newRecoveryCode,
      message: result.message,
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractRawToken(req);
    if (token) {
      store.logoutSession(token);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/profile/me', (req: Request, res: Response) => {
    const token = extractRawToken(req);
    if (!token) {
      res.json({ user: null });
      return;
    }
    const user = store.getUserBySessionToken(token);
    if (!user) {
      clearSessionCookie(req, res);
      res.json({ user: null });
      return;
    }
    res.json({ user });
  });

  app.get('/api/leaderboard', (_req: Request, res: Response) => {
    res.json({ entries: store.getPublicLeaderboard(25) });
  });

  app.post('/api/leaderboard/publish', (req: Request, res: Response) => {
    const token = extractRawToken(req);
    const authedUser = token ? store.getUserBySessionToken(token) : null;
    if (!authedUser) {
      res.status(401).json({ error: 'Debes iniciar sesión para publicar tu récord.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const result = store.publishLeaderboardRecord({
      userId: authedUser.id,
      candidateDistance: body.bestDistance,
      candidateScore0To100: body.bestScore0To100,
      bestRunRecord: body.bestRunRecord,
    });
    if (!result.ok) {
      res.status(result.statusCode).json({ error: result.error });
      return;
    }
    res.json({
      status: result.status,
      entry: result.entry,
      entries: result.leaderboard,
    });
  });

  app.put('/api/profile/save', (req: Request, res: Response) => {
    const token = extractRawToken(req);
    const authedUser = token ? store.getUserBySessionToken(token) : null;
    if (!authedUser) {
      res.status(401).json({ error: 'Debes iniciar sesión para guardar en la nube.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const mode = body.mode === 'replace' ? 'replace' : 'merge';
    const result = store.saveUserProgress({
      userId: authedUser.id,
      saveData: body.saveData,
      syncId: body.syncId,
      mode,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      user: result.user,
      deduplicated: result.deduplicated,
    });
  });

  app.post('/api/migration/legacy-claim', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = store.claimLegacyAccount({
      identifier: body.identifier,
      password: body.password,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      legacyId: result.legacyId,
      email: result.email,
      username: result.username,
      saveData: result.saveData,
    });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CHEVO RUSH server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
