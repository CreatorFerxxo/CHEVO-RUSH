import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createDefaultSave, sanitizeSave } from './SaveManager';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isTransientFirestoreError,
} from './firebase';
import { mergeSaveProgress } from './rules';
import {
  type RestoreSessionResult,
  buildFirestoreSavePayload,
  deriveFirebaseUsername,
  parseFirestoreSaveRecord,
  sanitizeIdForRule,
} from './sessionRestoration';
import type { AccountProfile, LeaderboardEntry, SaveData } from './types';

function makeClientSyncId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return sanitizeIdForRule(crypto.randomUUID());
  }
  return sanitizeIdForRule(`sync_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
}

function userPath(uid: string): string {
  return `users/${uid}`;
}

function savePath(uid: string): string {
  return `users/${uid}/player_saves/current`;
}

function receiptPath(uid: string, syncId: string): string {
  return `users/${uid}/sync_receipts/${syncId}`;
}

function leaderboardPath(uid: string): string {
  return `leaderboard/${uid}`;
}

export function toFirebaseOwnerId(uid: string): string {
  return `fb:${uid}`;
}

export function fromFirebaseOwnerId(ownerId: string | null): string | null {
  if (!ownerId || !ownerId.startsWith('fb:')) return null;
  const raw = ownerId.slice(3).trim();
  return raw.length > 0 ? raw : null;
}

export class FirebaseAccountService {
  static waitForInitialAuthUser(timeoutMs = 5000): Promise<User | null> {
    if (auth.currentUser) {
      return Promise.resolve(auth.currentUser);
    }
    return new Promise((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        unsubscribe();
        resolve(auth.currentUser);
      }, timeoutMs);

      const unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          unsubscribe();
          resolve(user);
        },
        () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          unsubscribe();
          resolve(auth.currentUser);
        },
      );
    });
  }

  private static async loadOrProvisionUserDocs(
    user: User,
    initialSaveForNewUser: SaveData,
  ): Promise<{ profile: AccountProfile; isNewAccount: boolean }> {
    const uid = sanitizeIdForRule(user.uid);
    const email = (user.email ?? '').trim().toLowerCase();
    if (!email) {
      throw new Error('Tu cuenta de Google no proporcionó un correo electrónico verificado.');
    }

    const userRef = doc(db, 'users', uid);
    const saveRef = doc(db, 'users', uid, 'player_saves', 'current');

    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (error) {
      if (isTransientFirestoreError(error)) throw error;
      handleFirestoreError(error, OperationType.GET, userPath(uid));
    }

    let saveSnap = null;
    if (userSnap.exists()) {
      try {
        saveSnap = await getDoc(saveRef);
      } catch (error) {
        if (isTransientFirestoreError(error)) throw error;
        handleFirestoreError(error, OperationType.GET, savePath(uid));
      }
    }

    if (!userSnap.exists() || !saveSnap || !saveSnap.exists()) {
      const username = userSnap.exists()
        ? String(userSnap.data().username ?? deriveFirebaseUsername({ displayName: user.displayName, email, uid }))
        : deriveFirebaseUsername({ displayName: user.displayName, email, uid });
      const syncId = makeClientSyncId();
      const baseSave = sanitizeSave(initialSaveForNewUser);
      const savePayload = buildFirestoreSavePayload({
        uid,
        revision: 1,
        syncId,
        saveData: baseSave,
      });

      const batch = writeBatch(db);
      if (!userSnap.exists()) {
        batch.set(userRef, {
          userId: uid,
          email,
          username,
          usernameLower: username.toLowerCase(),
          authProvider: 'google',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(saveRef, {
        ...savePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'sync_receipts', syncId), {
        userId: uid,
        syncId,
        revision: 1,
        mode: 'replace',
        createdAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (error) {
        if (isTransientFirestoreError(error)) throw error;
        handleFirestoreError(error, OperationType.WRITE, savePath(uid));
      }

      return {
        isNewAccount: !userSnap.exists(),
        profile: {
          id: toFirebaseOwnerId(uid),
          email,
          username,
          updatedAt: savePayload.clientUpdatedAt,
          revision: 1,
          provider: 'firebase',
          saveData: baseSave,
        },
      };
    }

    const userData = userSnap.data();
    const rawSave = saveSnap.data() as Record<string, unknown>;
    const hydratedSave = parseFirestoreSaveRecord(rawSave);
    const username = String(
      userData.username ?? deriveFirebaseUsername({ displayName: user.displayName, email, uid }),
    );
    const revision = typeof rawSave.revision === 'number' ? rawSave.revision : 1;
    const updatedAt =
      typeof rawSave.clientUpdatedAt === 'string' && rawSave.clientUpdatedAt
        ? rawSave.clientUpdatedAt
        : new Date().toISOString();

    return {
      isNewAccount: false,
      profile: {
        id: toFirebaseOwnerId(uid),
        email: String(userData.email ?? email),
        username,
        updatedAt,
        revision,
        provider: 'firebase',
        saveData: hydratedSave,
      },
    };
  }

  static async signInWithGoogle(): Promise<{
    profile: AccountProfile;
    isNewAccount: boolean;
  }> {
    const cred = await signInWithPopup(auth, googleProvider);
    const user = cred.user;
    if (!user.emailVerified) {
      throw new Error('Tu cuenta de Google requiere correo verificado.');
    }
    return this.loadOrProvisionUserDocs(user, createDefaultSave());
  }

  static async restoreSession(): Promise<RestoreSessionResult> {
    try {
      const user = await this.waitForInitialAuthUser(5000);
      if (!user) {
        return { status: 'unauthenticated' };
      }
      const { profile } = await this.loadOrProvisionUserDocs(user, createDefaultSave());
      return { status: 'authenticated', profile };
    } catch (error) {
      if (isTransientFirestoreError(error)) {
        return {
          status: 'transient_error',
          httpStatus: 503,
          error: error instanceof Error ? error.message : 'Sin conexión con Firestore.',
        };
      }
      return {
        status: 'transient_error',
        httpStatus: 500,
        error: error instanceof Error ? error.message : 'Error temporal al restaurar sesión Firebase.',
      };
    }
  }

  static async saveProgress(params: {
    profile: AccountProfile;
    saveData: SaveData;
    syncId?: string;
    mode?: 'merge' | 'replace';
    legacyMigratedFrom?: string;
  }): Promise<
    | { ok: true; profile: AccountProfile; deduplicated: boolean }
    | { ok: false; status: number; unauthorized: boolean; offline: boolean; error: string }
  > {
    const user = auth.currentUser;
    const uidFromProfile = fromFirebaseOwnerId(params.profile.id);
    if (!user || !uidFromProfile || sanitizeIdForRule(user.uid) !== uidFromProfile) {
      return {
        ok: false,
        status: 401,
        unauthorized: true,
        offline: false,
        error: 'Sesión de Google no activa en este navegador.',
      };
    }

    const uid = sanitizeIdForRule(user.uid);
    const syncId = sanitizeIdForRule(params.syncId ?? makeClientSyncId());
    const mode = params.mode === 'replace' ? 'replace' : 'merge';

    const userRef = doc(db, 'users', uid);
    const saveRef = doc(db, 'users', uid, 'player_saves', 'current');
    const receiptRef = doc(db, 'users', uid, 'sync_receipts', syncId);
    const boardRef = doc(db, 'leaderboard', uid);

    try {
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (error) {
        if (isTransientFirestoreError(error)) throw error;
        handleFirestoreError(error, OperationType.GET, userPath(uid));
      }

      let saveSnap = null;
      let boardSnap = null;
      if (userSnap.exists()) {
        try {
          const existingReceipt = await getDoc(receiptRef);
          if (existingReceipt.exists()) {
            const currentSaveSnap = await getDoc(saveRef);
            const existingData = currentSaveSnap.exists()
              ? parseFirestoreSaveRecord(currentSaveSnap.data() as Record<string, unknown>)
              : sanitizeSave(params.saveData);
            const existingRev =
              currentSaveSnap.exists() && typeof currentSaveSnap.data().revision === 'number'
                ? (currentSaveSnap.data().revision as number)
                : params.profile.revision ?? 1;
            return {
              ok: true,
              deduplicated: true,
              profile: {
                ...params.profile,
                revision: existingRev,
                updatedAt: existingData.updatedAt ?? new Date().toISOString(),
                saveData: existingData,
              },
            };
          }
        } catch (error) {
          if (isTransientFirestoreError(error)) throw error;
          handleFirestoreError(error, OperationType.GET, receiptPath(uid, syncId));
        }

        try {
          saveSnap = await getDoc(saveRef);
        } catch (error) {
          if (isTransientFirestoreError(error)) throw error;
          handleFirestoreError(error, OperationType.GET, savePath(uid));
        }
      }

      try {
        boardSnap = await getDoc(boardRef);
      } catch (error) {
        if (isTransientFirestoreError(error)) throw error;
        handleFirestoreError(error, OperationType.GET, leaderboardPath(uid));
      }

      const remoteSave =
        saveSnap && saveSnap.exists()
          ? parseFirestoreSaveRecord(saveSnap.data() as Record<string, unknown>)
          : createDefaultSave();
      const prevRevision =
        saveSnap && saveSnap.exists() && typeof saveSnap.data().revision === 'number'
          ? (saveSnap.data().revision as number)
          : 0;

      const resolvedSave =
        mode === 'replace'
          ? sanitizeSave(params.saveData)
          : mergeSaveProgress(sanitizeSave(params.saveData), remoteSave);
      const nextRevision = prevRevision + 1;
      const payload = buildFirestoreSavePayload({
        uid,
        revision: nextRevision,
        syncId,
        saveData: resolvedSave,
      });

      const username = userSnap.exists()
        ? String(userSnap.data().username ?? params.profile.username)
        : deriveFirebaseUsername({
            displayName: user.displayName,
            email: user.email ?? params.profile.email,
            uid,
          });

      const saveBatch = writeBatch(db);
      if (!userSnap.exists()) {
        const email = (user.email ?? params.profile.email).trim().toLowerCase();
        saveBatch.set(userRef, {
          userId: uid,
          email,
          username,
          usernameLower: username.toLowerCase(),
          authProvider: 'google',
          ...(params.legacyMigratedFrom ? { legacyMigratedFrom: params.legacyMigratedFrom.slice(0, 120) } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (params.legacyMigratedFrom) {
        saveBatch.update(userRef, {
          legacyMigratedFrom: params.legacyMigratedFrom.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      }

      if (!saveSnap || !saveSnap.exists()) {
        saveBatch.set(saveRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        saveBatch.update(saveRef, {
          revision: payload.revision,
          lastSyncId: payload.lastSyncId,
          chuchacoins: payload.chuchacoins,
          bestDistance: payload.bestDistance,
          bestScore0To100: payload.bestScore0To100,
          lastScore0To100: payload.lastScore0To100,
          unlockedSkins: payload.unlockedSkins,
          selectedCharacter: payload.selectedCharacter,
          selectedChevoSkin: payload.selectedChevoSkin,
          unlockedScenarios: payload.unlockedScenarios,
          completedZones: payload.completedZones,
          buildingStages: payload.buildingStages,
          selectedScenario: payload.selectedScenario,
          musicEnabled: payload.musicEnabled,
          sfxEnabled: payload.sfxEnabled,
          masterVolume: payload.masterVolume,
          qualityMode: payload.qualityMode,
          totalRuns: payload.totalRuns,
          powerBanksCollected: payload.powerBanksCollected,
          el100Collected: payload.el100Collected,
          claimedMilestones: payload.claimedMilestones,
          unlockedPhrases: payload.unlockedPhrases,
          unlockedStickers: payload.unlockedStickers,
          unlockedPrintedStickers: payload.unlockedPrintedStickers,
          unlockedSecret67: payload.unlockedSecret67,
          unlockedStickerPhrases: payload.unlockedStickerPhrases,
          hasSeenStickerUpdateIntro: payload.hasSeenStickerUpdateIntro,
          hasSeenChevoObjetosIntro: payload.hasSeenChevoObjetosIntro,
          confirmedUpdateVersions: payload.confirmedUpdateVersions,
          appliedResetVersions: payload.appliedResetVersions,
          vestidorNoticeVersion: payload.vestidorNoticeVersion,
          skipBuildAnimations: payload.skipBuildAnimations,
          lateralGallopEnabled: payload.lateralGallopEnabled,
          bestRunRecord: payload.bestRunRecord,
          clientUpdatedAt: payload.clientUpdatedAt,
          updatedAt: serverTimestamp(),
        });
      }

      saveBatch.set(receiptRef, {
        userId: uid,
        syncId,
        revision: nextRevision,
        mode,
        createdAt: serverTimestamp(),
      });

      try {
        await saveBatch.commit();
      } catch (error) {
        if (isTransientFirestoreError(error)) throw error;
        handleFirestoreError(error, OperationType.WRITE, savePath(uid));
      }

      // Only update already-published leaderboard docs if the score strictly improves (never auto-publish 0m or downgrade)
      if (boardSnap && boardSnap.exists()) {
        const existingBoardData = boardSnap.data();
        const existingDist =
          typeof existingBoardData.bestDistance === 'number' && Number.isFinite(existingBoardData.bestDistance)
            ? Math.max(0, Math.floor(existingBoardData.bestDistance))
            : 0;
        const existingScore =
          typeof existingBoardData.bestScore0To100 === 'number' && Number.isFinite(existingBoardData.bestScore0To100)
            ? Math.max(0, Math.min(100, Math.floor(existingBoardData.bestScore0To100)))
            : 0;

        const isStrictlyHigher =
          payload.bestDistance >= 1 &&
          (payload.bestDistance > existingDist ||
            (payload.bestDistance === existingDist && payload.bestScore0To100 > existingScore));

        if (isStrictlyHigher) {
          const detailFields = this.buildLeaderboardDetailFields(payload.bestRunRecord);
          const boardBatch = writeBatch(db);
          boardBatch.update(boardRef, {
            username,
            bestDistance: payload.bestDistance,
            bestScore0To100: payload.bestScore0To100,
            ...detailFields,
            updatedAt: serverTimestamp(),
          });
          try {
            await boardBatch.commit();
          } catch (error) {
            if (isTransientFirestoreError(error)) throw error;
            handleFirestoreError(error, OperationType.WRITE, leaderboardPath(uid));
          }
        }
      }

      return {
        ok: true,
        deduplicated: false,
        profile: {
          ...params.profile,
          username,
          revision: nextRevision,
          updatedAt: payload.clientUpdatedAt,
          provider: 'firebase',
          saveData: resolvedSave,
        },
      };
    } catch (error) {
      if (isTransientFirestoreError(error)) {
        return {
          ok: false,
          status: 503,
          unauthorized: false,
          offline: true,
          error: 'Sin conexión temporal con Firestore. Tu progreso sigue guardado localmente.',
        };
      }
      throw error;
    }
  }

  private static buildLeaderboardDetailFields(
    record: SaveData['bestRunRecord'] | null | undefined,
  ): Record<string, unknown> {
    if (!record) return {};
    return {
      recordCoins: Math.max(0, Math.floor(record.coins)),
      recordIsInfinito: Boolean(record.isInfinito),
      recordStickerId: String(record.stickerId).slice(0, 32),
      recordStickerImage: String(record.stickerImage).slice(0, 200),
      recordStickerRankLabel: String(record.stickerRankLabel).slice(0, 80),
      recordRunId: String(record.runId).slice(0, 120),
      recordDurationSeconds: Math.max(0, Math.round(record.durationSeconds)),
      recordScenario: String(record.scenarioId).slice(0, 40),
      recordAchievedAt: String(record.achievedAt).slice(0, 64),
    };
  }

  private static mapLeaderboardDoc(docId: string, data: Record<string, unknown>): LeaderboardEntry {
    const entry: LeaderboardEntry = {
      userId: typeof data.userId === 'string' ? data.userId : docId,
      username: typeof data.username === 'string' ? data.username : 'Jugador',
      bestDistance:
        typeof data.bestDistance === 'number' && Number.isFinite(data.bestDistance)
          ? Math.max(0, Math.floor(data.bestDistance))
          : 0,
      bestScore0To100:
        typeof data.bestScore0To100 === 'number' && Number.isFinite(data.bestScore0To100)
          ? Math.max(0, Math.min(100, Math.floor(data.bestScore0To100)))
          : 0,
      updatedAt:
        data.updatedAt && typeof (data.updatedAt as { toDate?: () => Date }).toDate === 'function'
          ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
          : '',
    };
    if (typeof data.recordCoins === 'number' && Number.isFinite(data.recordCoins)) {
      entry.recordCoins = Math.max(0, Math.floor(data.recordCoins));
    }
    if (typeof data.recordIsInfinito === 'boolean') {
      entry.recordIsInfinito = data.recordIsInfinito;
    }
    if (typeof data.recordStickerId === 'string' && data.recordStickerId.trim()) {
      entry.recordStickerId = data.recordStickerId as LeaderboardEntry['recordStickerId'];
    }
    if (typeof data.recordStickerImage === 'string' && data.recordStickerImage.startsWith('/')) {
      entry.recordStickerImage = data.recordStickerImage;
    }
    if (typeof data.recordStickerRankLabel === 'string' && data.recordStickerRankLabel.trim()) {
      entry.recordStickerRankLabel = data.recordStickerRankLabel;
    }
    if (typeof data.recordRunId === 'string' && data.recordRunId.trim()) {
      entry.recordRunId = data.recordRunId;
    }
    if (typeof data.recordDurationSeconds === 'number' && Number.isFinite(data.recordDurationSeconds)) {
      entry.recordDurationSeconds = Math.max(0, Math.round(data.recordDurationSeconds));
    }
    if (typeof data.recordScenario === 'string' && data.recordScenario.trim()) {
      entry.recordScenario = data.recordScenario as LeaderboardEntry['recordScenario'];
    }
    if (typeof data.recordAchievedAt === 'string' && data.recordAchievedAt.trim()) {
      entry.recordAchievedAt = data.recordAchievedAt;
    }
    return entry;
  }

  static async publishLeaderboardRecord(params: {
    profile: AccountProfile;
    saveData: SaveData;
  }): Promise<
    | {
        ok: true;
        status: 'published' | 'updated' | 'not_higher' | 'no_record';
        entry: LeaderboardEntry | null;
        leaderboard: LeaderboardEntry[];
      }
    | { ok: false; error: string }
  > {
    const user = auth.currentUser;
    const uidFromProfile = fromFirebaseOwnerId(params.profile.id);
    if (!user || !uidFromProfile || sanitizeIdForRule(user.uid) !== uidFromProfile) {
      return { ok: false, error: 'Inicia sesión con tu cuenta de Google para publicar tu récord.' };
    }

    const sanitized = sanitizeSave(params.saveData);
    const bestDistance = Math.max(0, Math.floor(sanitized.bestDistance));
    const bestScore0To100 = Math.max(0, Math.min(100, Math.floor(sanitized.bestScore0To100)));

    if (bestDistance < 1) {
      return {
        ok: true,
        status: 'no_record',
        entry: null,
        leaderboard: await this.fetchLeaderboard(25),
      };
    }

    const uid = sanitizeIdForRule(user.uid);
    const boardRef = doc(db, 'leaderboard', uid);

    try {
      const boardSnap = await getDoc(boardRef);
      const username = String(params.profile.username || deriveFirebaseUsername({
        displayName: user.displayName,
        email: user.email ?? params.profile.email,
        uid,
      }));

      if (boardSnap.exists()) {
        const existingData = boardSnap.data() as Record<string, unknown>;
        const existingDist =
          typeof existingData.bestDistance === 'number' && Number.isFinite(existingData.bestDistance)
            ? Math.max(0, Math.floor(existingData.bestDistance))
            : 0;
        const existingScore =
          typeof existingData.bestScore0To100 === 'number' && Number.isFinite(existingData.bestScore0To100)
            ? Math.max(0, Math.min(100, Math.floor(existingData.bestScore0To100)))
            : 0;

        const isStrictlyHigher =
          bestDistance > existingDist ||
          (bestDistance === existingDist && bestScore0To100 > existingScore);

        if (!isStrictlyHigher) {
          return {
            ok: true,
            status: 'not_higher',
            entry: this.mapLeaderboardDoc(boardSnap.id, existingData),
            leaderboard: await this.fetchLeaderboard(25),
          };
        }

        const detailFields = this.buildLeaderboardDetailFields(sanitized.bestRunRecord);
        await updateDoc(boardRef, {
          username,
          bestDistance,
          bestScore0To100,
          ...detailFields,
          updatedAt: serverTimestamp(),
        });
        const leaderboard = await this.fetchLeaderboard(25);
        return {
          ok: true,
          status: 'updated',
          entry: leaderboard.find((e) => e.userId === uid) ?? null,
          leaderboard,
        };
      }

      const detailFields = this.buildLeaderboardDetailFields(sanitized.bestRunRecord);
      await setDoc(boardRef, {
        userId: uid,
        username,
        bestDistance,
        bestScore0To100,
        ...detailFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const leaderboard = await this.fetchLeaderboard(25);
      return {
        ok: true,
        status: 'published',
        entry: leaderboard.find((e) => e.userId === uid) ?? null,
        leaderboard,
      };
    } catch (error) {
      if (isTransientFirestoreError(error)) {
        return { ok: false, error: 'Sin conexión con Firestore. Intenta de nuevo en unos segundos.' };
      }
      handleFirestoreError(error, OperationType.WRITE, leaderboardPath(uid));
    }
  }

  static async fetchLeaderboard(limitCount = 25): Promise<LeaderboardEntry[]> {
    const path = 'leaderboard';
    try {
      const q = query(
        collection(db, path),
        where('bestDistance', '>=', 1),
        orderBy('bestDistance', 'desc'),
        limit(Math.max(1, Math.min(50, limitCount))),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) =>
        this.mapLeaderboardDoc(d.id, d.data() as Record<string, unknown>),
      );
    } catch (error) {
      if (isTransientFirestoreError(error)) {
        return [];
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  static async signOut(): Promise<void> {
    await signOut(auth);
  }
}
