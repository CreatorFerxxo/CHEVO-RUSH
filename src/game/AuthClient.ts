import { FirebaseAccountService, fromFirebaseOwnerId } from './FirebaseAccountService';
import { SaveManager, sanitizeSave } from './SaveManager';
import { type RestoreSessionResult, mergeLeaderboardEntries } from './sessionRestoration';
import type { AccountProfile, LeaderboardEntry, SaveData } from './types';

function getBearerToken(): string | null {
  return SaveManager.loadSessionToken();
}

function buildHeaders(includeJson = true): HeadersInit {
  const headers: Record<string, string> = {
    'X-Requested-With': 'ChevoRush',
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getBearerToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

interface RawServerUser {
  id: string;
  email: string;
  username: string;
  updatedAt: string;
  revision?: number;
  saveData: Record<string, unknown>;
}

function hydrateProfile(raw: RawServerUser): AccountProfile {
  return {
    id: raw.id,
    email: raw.email,
    username: raw.username,
    updatedAt: raw.updatedAt,
    revision: typeof raw.revision === 'number' ? raw.revision : undefined,
    provider: 'server',
    saveData: sanitizeSave(raw.saveData as Partial<SaveData>),
  };
}

export type SaveProfileResult =
  | { ok: true; profile: AccountProfile; deduplicated: boolean }
  | { ok: false; status: number; unauthorized: boolean; offline: boolean; error: string };

export type PublishLeaderboardResult =
  | {
      ok: true;
      status: 'published' | 'updated' | 'not_higher' | 'no_record';
      entry: LeaderboardEntry | null;
      leaderboard: LeaderboardEntry[];
    }
  | { ok: false; requiresAuth?: boolean; error: string };

export class AuthClient {
  static async fetchProviders(): Promise<{
    googleEnabled: boolean;
    emailPasswordEnabled: boolean;
    mode: string;
  }> {
    try {
      const res = await fetch('/api/auth/providers', { credentials: 'include' });
      if (!res.ok) {
        return { googleEnabled: true, emailPasswordEnabled: true, mode: 'firebase-and-server' };
      }
      const data = (await res.json()) as {
        googleEnabled?: boolean;
        emailPasswordEnabled?: boolean;
        mode?: string;
      };
      return {
        googleEnabled: Boolean(data.googleEnabled ?? true),
        emailPasswordEnabled: Boolean(data.emailPasswordEnabled ?? true),
        mode: data.mode ?? 'firebase-and-server',
      };
    } catch {
      return { googleEnabled: true, emailPasswordEnabled: true, mode: 'offline' };
    }
  }

  static async signInWithGoogle(): Promise<{
    profile: AccountProfile;
    isNewAccount: boolean;
  }> {
    return FirebaseAccountService.signInWithGoogle();
  }

  static async checkUsernameAvailability(
    username: string,
  ): Promise<{ available: boolean; error?: string }> {
    const res = await fetch(
      `/api/auth/username-available?username=${encodeURIComponent(username.trim())}`,
      { credentials: 'include' },
    );
    const data = (await res.json()) as { available: boolean; error?: string };
    return data;
  }

  static async restoreSession(): Promise<RestoreSessionResult> {
    const activeOwner = SaveManager.getActiveOwner();
    const isFirebaseOwner = Boolean(fromFirebaseOwnerId(activeOwner));

    // Check Firebase Auth session first (always check if activeOwner is fb: or no server token exists)
    const fbResult = await FirebaseAccountService.restoreSession();
    if (fbResult.status === 'authenticated') {
      return fbResult;
    }
    if (isFirebaseOwner && fbResult.status === 'transient_error') {
      return fbResult;
    }

    // Check server-backed session (using persistent Bearer token + cookie)
    try {
      const res = await fetch('/api/profile/me', {
        method: 'GET',
        credentials: 'include',
        headers: buildHeaders(false),
      });
      if (res.status >= 500) {
        return {
          status: 'transient_error',
          httpStatus: res.status,
          error: `Error temporal del servidor (${res.status}).`,
        };
      }
      if (res.status === 401 || res.status === 403) {
        SaveManager.saveSessionToken(null);
        return { status: 'unauthenticated' };
      }
      if (!res.ok) {
        return {
          status: 'transient_error',
          httpStatus: res.status,
          error: `Respuesta inesperada (${res.status}).`,
        };
      }
      const data = (await res.json()) as { user?: RawServerUser | null };
      if (!data.user) {
        if (isFirebaseOwner && fbResult.status === 'unauthenticated') {
          return { status: 'unauthenticated' };
        }
        if (!getBearerToken()) {
          return { status: 'unauthenticated' };
        }
        SaveManager.saveSessionToken(null);
        return { status: 'unauthenticated' };
      }
      return { status: 'authenticated', profile: hydrateProfile(data.user) };
    } catch (error) {
      return {
        status: 'transient_error',
        httpStatus: 0,
        error: error instanceof Error ? error.message : 'Sin conexión con el servidor.',
      };
    }
  }

  static async register(params: {
    email: string;
    username: string;
    password: string;
    initialSave: SaveData;
  }): Promise<{ profile: AccountProfile; recoveryCode: string }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true),
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as {
      token?: string;
      recoveryCode?: string;
      error?: string;
      user?: RawServerUser;
    };
    if (!res.ok || !data.user) {
      throw new Error(data.error ?? 'No se pudo crear la cuenta.');
    }
    if (data.token) SaveManager.saveSessionToken(data.token);
    return {
      profile: hydrateProfile(data.user),
      recoveryCode: data.recoveryCode ?? '',
    };
  }

  static async login(params: {
    identifier: string;
    password: string;
  }): Promise<AccountProfile> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true),
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as {
      token?: string;
      error?: string;
      user?: RawServerUser;
    };
    if (!res.ok || !data.user) {
      throw new Error(data.error ?? 'No se pudo iniciar sesión.');
    }
    if (data.token) SaveManager.saveSessionToken(data.token);
    return hydrateProfile(data.user);
  }

  static async resetPassword(params: {
    email: string;
    recoveryCode: string;
    newPassword: string;
  }): Promise<{ newRecoveryCode: string; message: string }> {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true),
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as {
      newRecoveryCode?: string;
      message?: string;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error ?? 'No se pudo restablecer la contraseña.');
    }
    return {
      newRecoveryCode: data.newRecoveryCode ?? '',
      message: data.message ?? 'Contraseña actualizada.',
    };
  }

  static async claimLegacyAccount(params: {
    identifier: string;
    password: string;
  }): Promise<{
    legacyId: string;
    email: string;
    username: string;
    saveData: SaveData;
  }> {
    const res = await fetch('/api/migration/legacy-claim', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true),
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as {
      legacyId?: string;
      email?: string;
      username?: string;
      saveData?: Record<string, unknown>;
      error?: string;
    };
    if (!res.ok || !data.saveData || !data.email || !data.username) {
      throw new Error(data.error ?? 'No se encontró una cuenta anterior con esas credenciales.');
    }
    return {
      legacyId: data.legacyId ?? data.email,
      email: data.email,
      username: data.username,
      saveData: sanitizeSave(data.saveData as Partial<SaveData>),
    };
  }

  static async saveProfile(
    saveData: SaveData,
    options?: {
      syncId?: string;
      mode?: 'merge' | 'replace';
      profile?: AccountProfile | null;
      legacyMigratedFrom?: string;
    },
  ): Promise<SaveProfileResult> {
    const targetProfile = options?.profile ?? null;
    if (targetProfile && (targetProfile.provider === 'firebase' || fromFirebaseOwnerId(targetProfile.id))) {
      return FirebaseAccountService.saveProgress({
        profile: targetProfile,
        saveData,
        syncId: options?.syncId,
        mode: options?.mode,
        legacyMigratedFrom: options?.legacyMigratedFrom,
      });
    }

    try {
      const res = await fetch('/api/profile/save', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          saveData,
          syncId: options?.syncId,
          mode: options?.mode ?? 'merge',
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        user?: RawServerUser;
        deduplicated?: boolean;
        error?: string;
      };
      if (!res.ok || !payload.user) {
        return {
          ok: false,
          status: res.status,
          unauthorized: res.status === 401 || res.status === 403,
          offline: false,
          error: payload.error ?? 'No se pudo guardar en el servidor.',
        };
      }
      return {
        ok: true,
        profile: hydrateProfile(payload.user),
        deduplicated: Boolean(payload.deduplicated),
      };
    } catch {
      return {
        ok: false,
        status: 0,
        unauthorized: false,
        offline: true,
        error: 'Sin conexión con el servidor.',
      };
    }
  }

  static async fetchLeaderboard(): Promise<LeaderboardEntry[]> {
    const [firestoreBoard, serverBoard] = await Promise.all([
      FirebaseAccountService.fetchLeaderboard(25).catch(() => [] as LeaderboardEntry[]),
      (async () => {
        try {
          const res = await fetch('/api/leaderboard', {
            method: 'GET',
            credentials: 'include',
          });
          if (!res.ok) return [] as LeaderboardEntry[];
          const data = (await res.json()) as { entries?: LeaderboardEntry[] };
          return Array.isArray(data.entries) ? data.entries : [];
        } catch {
          return [] as LeaderboardEntry[];
        }
      })(),
    ]);
    return mergeLeaderboardEntries(firestoreBoard, serverBoard, 25);
  }

  static async publishLeaderboardRecord(
    saveData: SaveData,
    profile: AccountProfile | null,
  ): Promise<PublishLeaderboardResult> {
    if (!profile) {
      return {
        ok: false,
        requiresAuth: true,
        error: 'Inicia sesión para publicar tu récord en la clasificación global.',
      };
    }

    const sanitized = sanitizeSave(saveData);
    if (sanitized.bestDistance < 1) {
      return {
        ok: true,
        status: 'no_record',
        entry: null,
        leaderboard: await this.fetchLeaderboard(),
      };
    }

    if (profile.provider === 'firebase' || fromFirebaseOwnerId(profile.id)) {
      await this.saveProfile(sanitized, { mode: 'merge', profile }).catch(() => null);
      const res = await FirebaseAccountService.publishLeaderboardRecord({
        profile,
        saveData: sanitized,
      });
      if (!res.ok) return res;
      const merged = await this.fetchLeaderboard();
      return {
        ok: true,
        status: res.status,
        entry: res.entry,
        leaderboard: merged,
      };
    }

    try {
      await this.saveProfile(sanitized, { mode: 'merge', profile }).catch(() => null);
      const res = await fetch('/api/leaderboard/publish', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          bestDistance: sanitized.bestDistance,
          bestScore0To100: sanitized.bestScore0To100,
          bestRunRecord: sanitized.bestRunRecord ?? null,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        status?: 'published' | 'updated' | 'not_higher' | 'no_record';
        entry?: LeaderboardEntry | null;
        entries?: LeaderboardEntry[];
        error?: string;
      };
      if (!res.ok || !payload.status) {
        return {
          ok: false,
          error: payload.error ?? 'No se pudo publicar tu récord en este momento.',
        };
      }
      const merged = await this.fetchLeaderboard();
      return {
        ok: true,
        status: payload.status,
        entry: payload.entry ?? null,
        leaderboard: merged.length > 0 ? merged : payload.entries ?? [],
      };
    } catch {
      return {
        ok: false,
        error: 'Sin conexión con el servidor. Intenta de nuevo en unos segundos.',
      };
    }
  }

  static saveProfileKeepalive(
    saveData: SaveData,
    options?: {
      syncId?: string;
      mode?: 'merge' | 'replace';
      profile?: AccountProfile | null;
    },
  ): void {
    const targetProfile = options?.profile ?? null;
    if (targetProfile && (targetProfile.provider === 'firebase' || fromFirebaseOwnerId(targetProfile.id))) {
      void FirebaseAccountService.saveProgress({
        profile: targetProfile,
        saveData,
        syncId: options?.syncId,
        mode: options?.mode,
      }).catch(() => {
        // Ignore unload failures; pending sync remains in localStorage
      });
      return;
    }

    try {
      void fetch('/api/profile/save', {
        method: 'PUT',
        credentials: 'include',
        keepalive: true,
        headers: buildHeaders(true),
        body: JSON.stringify({
          saveData,
          syncId: options?.syncId,
          mode: options?.mode ?? 'merge',
        }),
      });
    } catch {
      // Ignore keepalive unload errors
    }
  }

  static async logout(): Promise<void> {
    const token = getBearerToken();
    SaveManager.saveSessionToken(null);
    SaveManager.saveAccountCache(null);
    try {
      await FirebaseAccountService.signOut();
    } catch {
      // Ignore Firebase signOut errors
    }
    try {
      const headers: Record<string, string> = {
        'X-Requested-With': 'ChevoRush',
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers,
      });
    } catch {
      // Ignore network errors on logout
    }
  }
}
