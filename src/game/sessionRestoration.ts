import { getAllBuildings } from './ConstructionConfig';
import { createDefaultSave, sanitizeSave } from './SaveManager';
import { mergeSaveProgress } from './rules';
import type {
  AccountProfile,
  LeaderboardEntry,
  PrintedStickerId,
  SaveData,
  ScenarioId,
  SkinId,
  StickerId,
} from './types';

export type RestoreSessionResult =
  | { status: 'authenticated'; profile: AccountProfile }
  | { status: 'unauthenticated' }
  | { status: 'transient_error'; httpStatus: number; error: string };

export interface CachedAccountSummary {
  id: string;
  email: string;
  username: string;
  updatedAt: string;
  revision?: number;
  provider: 'firebase' | 'server';
}

export type StartupSessionDecision =
  | {
      action: 'apply_authenticated';
      profile: AccountProfile;
    }
  | {
      action: 'preserve_cached_on_transient';
      profile: AccountProfile | null;
      keepLocalSaveIntact: true;
      keepActiveOwnerIntact: true;
    }
  | {
      action: 'clear_unauthenticated_to_guest';
      stashedOwnerId: string | null;
      stashedOwnerSave: SaveData | null;
      nextGuestSave: SaveData;
    }
  | {
      action: 'stay_guest';
    };

const ALLOWED_SKINS: ReadonlySet<SkinId> = new Set<SkinId>([
  'chevo_clasico',
  'chevo_paleta',
  'chevo_loteria',
  'chevo_mazapan',
  'chevo_papa',
  'chevo_dorado',
  'cementito_default',
  'ratita_default',
]);

const ALLOWED_CHEVO_SKINS: ReadonlySet<SkinId> = new Set<SkinId>([
  'chevo_clasico',
  'chevo_paleta',
  'chevo_loteria',
  'chevo_mazapan',
  'chevo_papa',
  'chevo_dorado',
]);

const ALLOWED_SCENARIOS: ReadonlySet<ScenarioId> = new Set<ScenarioId>([
  'ruta_uane',
  'oasis_universitario',
  'zona_academica',
]);

const ALLOWED_STICKERS: ReadonlySet<StickerId> = new Set<StickerId>([
  '0',
  '10',
  '20',
  '30',
  '40',
  '50',
  '60',
  '70',
  '80',
  '90',
  '100',
  'infinito',
]);

const ALLOWED_PRINTED_STICKERS: ReadonlySet<PrintedStickerId> = new Set<PrintedStickerId>([
  'printed_01',
  'printed_02',
  'printed_03',
  'printed_04',
  'printed_05',
  'printed_06',
  'printed_07',
  'printed_08',
  'printed_09',
  'printed_10',
  'printed_11',
  'printed_12',
  'printed_13',
  'printed_14',
]);

const ALLOWED_BUILDING_IDS: ReadonlySet<string> = new Set<string>(
  getAllBuildings().map((b) => b.id),
);

function clampInt(raw: unknown, min: number, max: number, fallback = 0): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(raw)));
}

function clampStringList(
  raw: readonly string[],
  maxItems: number,
  maxItemLen: number,
  allowSet?: ReadonlySet<string>,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxItemLen);
    if (!trimmed || seen.has(trimmed)) continue;
    if (allowSet && !allowSet.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeIdForRule(raw: string, fallback = 'sync_default'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function deriveFirebaseUsername(params: {
  displayName?: string | null;
  email?: string | null;
  uid: string;
}): string {
  const candidateSource =
    (params.displayName && params.displayName.trim()) ||
    (params.email && params.email.split('@')[0]) ||
    `Chevo_${params.uid.slice(0, 6)}`;
  const normalized = candidateSource
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  if (normalized.length >= 3) {
    return normalized;
  }
  const suffix = sanitizeIdForRule(params.uid, 'uane').slice(0, 8);
  return `Chevo_${suffix}`.slice(0, 20);
}

export interface FirestoreSavePayloadFields {
  userId: string;
  revision: number;
  lastSyncId: string;
  chuchacoins: number;
  bestDistance: number;
  bestScore0To100: number;
  lastScore0To100: number;
  unlockedSkins: string[];
  selectedCharacter: 'chevo' | 'cementito' | 'ratita';
  selectedChevoSkin: string;
  unlockedScenarios: string[];
  completedZones: string[];
  buildingStages: Record<string, number>;
  selectedScenario: ScenarioId;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  masterVolume: number;
  qualityMode: 'high' | 'balanced';
  totalRuns: number;
  powerBanksCollected: number;
  el100Collected: number;
  claimedMilestones: string[];
  unlockedPhrases: string[];
  unlockedStickers: string[];
  unlockedPrintedStickers: string[];
  unlockedSecret67: boolean;
  unlockedStickerPhrases: string[];
  hasSeenStickerUpdateIntro: boolean;
  hasSeenChevoObjetosIntro: boolean;
  confirmedUpdateVersions: string[];
  appliedResetVersions: string[];
  vestidorNoticeVersion: number;
  skipBuildAnimations: boolean;
  lateralGallopEnabled: boolean;
  bestRunRecord: SaveData['bestRunRecord'] | null;
  clientUpdatedAt: string;
}

export function buildFirestoreSavePayload(params: {
  uid: string;
  revision: number;
  syncId: string;
  saveData: SaveData;
}): FirestoreSavePayloadFields {
  const sanitized = sanitizeSave(params.saveData);
  const safeStages: Record<string, number> = {};
  for (const [key, val] of Object.entries(sanitized.buildingStages)) {
    if (ALLOWED_BUILDING_IDS.has(key)) {
      safeStages[key] = clampInt(val, 0, 5, 0);
    }
  }
  const selectedChevoSkin = ALLOWED_CHEVO_SKINS.has(sanitized.selectedChevoSkin)
    ? sanitized.selectedChevoSkin
    : 'chevo_clasico';
  const selectedScenario = ALLOWED_SCENARIOS.has(sanitized.selectedScenario)
    ? sanitized.selectedScenario
    : 'ruta_uane';

  const unlockedSkins = clampStringList(sanitized.unlockedSkins, 20, 40, ALLOWED_SKINS);
  if (!unlockedSkins.includes('chevo_clasico')) unlockedSkins.unshift('chevo_clasico');

  const unlockedScenarios = clampStringList(
    sanitized.unlockedScenarios,
    10,
    40,
    ALLOWED_SCENARIOS,
  );
  if (!unlockedScenarios.includes('ruta_uane')) unlockedScenarios.unshift('ruta_uane');

  return {
    userId: sanitizeIdForRule(params.uid),
    revision: clampInt(params.revision, 1, 100000000, 1),
    lastSyncId: sanitizeIdForRule(params.syncId),
    chuchacoins: clampInt(sanitized.chuchacoins, 0, 100000000, 0),
    bestDistance: clampInt(sanitized.bestDistance, 0, 10000000, 0),
    bestScore0To100: clampInt(sanitized.bestScore0To100, 0, 100, 0),
    lastScore0To100: clampInt(sanitized.lastScore0To100, 0, 100, 0),
    unlockedSkins,
    selectedCharacter: sanitized.selectedCharacter,
    selectedChevoSkin,
    unlockedScenarios,
    completedZones: clampStringList(sanitized.completedZones, 10, 40, ALLOWED_SCENARIOS),
    buildingStages: safeStages,
    selectedScenario,
    musicEnabled: Boolean(sanitized.musicEnabled),
    sfxEnabled: Boolean(sanitized.sfxEnabled),
    masterVolume:
      typeof sanitized.masterVolume === 'number' && Number.isFinite(sanitized.masterVolume)
        ? Math.max(0, Math.min(1, sanitized.masterVolume))
        : 0.75,
    qualityMode: sanitized.qualityMode === 'balanced' ? 'balanced' : 'high',
    totalRuns: clampInt(sanitized.totalRuns, 0, 10000000, 0),
    powerBanksCollected: clampInt(sanitized.powerBanksCollected, 0, 10000000, 0),
    el100Collected: clampInt(sanitized.el100Collected, 0, 10000000, 0),
    claimedMilestones: clampStringList(sanitized.claimedMilestones, 50, 64),
    unlockedPhrases: clampStringList(sanitized.unlockedPhrases, 40, 64),
    unlockedStickers: clampStringList(sanitized.unlockedStickers, 30, 32, ALLOWED_STICKERS),
    unlockedPrintedStickers: clampStringList(
      sanitized.unlockedPrintedStickers,
      30,
      32,
      ALLOWED_PRINTED_STICKERS,
    ),
    unlockedSecret67: Boolean(sanitized.unlockedSecret67),
    unlockedStickerPhrases: clampStringList(sanitized.unlockedStickerPhrases, 30, 64),
    hasSeenStickerUpdateIntro: Boolean(sanitized.hasSeenStickerUpdateIntro),
    hasSeenChevoObjetosIntro: Boolean(sanitized.hasSeenChevoObjetosIntro),
    confirmedUpdateVersions: clampStringList(sanitized.confirmedUpdateVersions ?? [], 30, 64),
    appliedResetVersions: clampStringList(sanitized.appliedResetVersions ?? [], 30, 64),
    vestidorNoticeVersion: clampInt(sanitized.vestidorNoticeVersion, 0, 1000, 0),
    skipBuildAnimations: Boolean(sanitized.skipBuildAnimations),
    lateralGallopEnabled: sanitized.lateralGallopEnabled !== false,
    bestRunRecord: sanitized.bestRunRecord ?? null,
    clientUpdatedAt: (sanitized.updatedAt ?? new Date().toISOString()).slice(0, 64),
  };
}

export function parseFirestoreSaveRecord(raw: Record<string, unknown> | null | undefined): SaveData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultSave();
  }
  const clientUpdatedAt =
    typeof raw.clientUpdatedAt === 'string' && raw.clientUpdatedAt.length > 0
      ? raw.clientUpdatedAt
      : undefined;
  return sanitizeSave({
    ...(raw as Partial<SaveData>),
    updatedAt: clientUpdatedAt ?? (typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined),
  });
}

export function resolveStartupSessionDecision(params: {
  restoreResult: RestoreSessionResult;
  activeOwner: string | null;
  cachedProfile: CachedAccountSummary | null;
  currentLocalSave: SaveData;
  guestBackup: SaveData | null;
}): StartupSessionDecision {
  const { restoreResult, activeOwner, cachedProfile, currentLocalSave, guestBackup } = params;

  if (restoreResult.status === 'authenticated') {
    return {
      action: 'apply_authenticated',
      profile: restoreResult.profile,
    };
  }

  // CRITICAL INVARIANT:
  // Transient network errors, timeouts, offline mode, or 5xx responses MUST NEVER
  // revert an authenticated session to Guest or overwrite chevo_rush_save_v5!
  if (restoreResult.status === 'transient_error') {
    let preservedProfile: AccountProfile | null = null;
    if (activeOwner && cachedProfile && cachedProfile.id === activeOwner) {
      preservedProfile = {
        id: cachedProfile.id,
        email: cachedProfile.email,
        username: cachedProfile.username,
        updatedAt: cachedProfile.updatedAt,
        revision: cachedProfile.revision,
        provider: cachedProfile.provider,
        saveData: sanitizeSave(currentLocalSave),
      };
    }
    return {
      action: 'preserve_cached_on_transient',
      profile: preservedProfile,
      keepLocalSaveIntact: true,
      keepActiveOwnerIntact: true,
    };
  }

  // Confirmed unauthenticated (explicit 200 { user: null } or 401):
  if (activeOwner !== null) {
    return {
      action: 'clear_unauthenticated_to_guest',
      stashedOwnerId: activeOwner,
      stashedOwnerSave: sanitizeSave(currentLocalSave),
      nextGuestSave: guestBackup ? sanitizeSave(guestBackup) : createDefaultSave(),
    };
  }

  return { action: 'stay_guest' };
}

export function mergeLeaderboardEntries(
  primary: readonly LeaderboardEntry[],
  secondary: readonly LeaderboardEntry[],
  maxEntries = 25,
): LeaderboardEntry[] {
  const byUsername = new Map<string, LeaderboardEntry>();
  for (const entry of [...primary, ...secondary]) {
    if (!entry || typeof entry.username !== 'string' || !entry.username.trim()) continue;
    const key = entry.username.trim().toLowerCase();
    const clean: LeaderboardEntry = {
      username: entry.username.trim(),
      bestDistance: clampInt(entry.bestDistance, 0, 10000000, 0),
      bestScore0To100: clampInt(entry.bestScore0To100, 0, 100, 0),
      updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
    };
    if (entry.userId) clean.userId = entry.userId;
    if (typeof entry.recordCoins === 'number' && Number.isFinite(entry.recordCoins)) {
      clean.recordCoins = Math.max(0, Math.floor(entry.recordCoins));
    }
    if (typeof entry.recordIsInfinito === 'boolean') {
      clean.recordIsInfinito = entry.recordIsInfinito;
    }
    if (entry.recordStickerId && ALLOWED_STICKERS.has(entry.recordStickerId)) {
      clean.recordStickerId = entry.recordStickerId;
    }
    if (typeof entry.recordStickerImage === 'string' && entry.recordStickerImage.startsWith('/')) {
      clean.recordStickerImage = entry.recordStickerImage;
    }
    if (typeof entry.recordStickerRankLabel === 'string' && entry.recordStickerRankLabel.trim()) {
      clean.recordStickerRankLabel = entry.recordStickerRankLabel.trim();
    }
    if (typeof entry.recordRunId === 'string' && entry.recordRunId.trim()) {
      clean.recordRunId = entry.recordRunId.trim();
    }
    if (typeof entry.recordDurationSeconds === 'number' && Number.isFinite(entry.recordDurationSeconds)) {
      clean.recordDurationSeconds = Math.max(0, Math.round(entry.recordDurationSeconds));
    }
    if (entry.recordScenario && ALLOWED_SCENARIOS.has(entry.recordScenario)) {
      clean.recordScenario = entry.recordScenario;
    }
    if (typeof entry.recordAchievedAt === 'string' && entry.recordAchievedAt.trim()) {
      clean.recordAchievedAt = entry.recordAchievedAt.trim();
    }

    const existing = byUsername.get(key);
    if (!existing) {
      byUsername.set(key, clean);
    } else if (
      clean.bestDistance > existing.bestDistance ||
      (clean.bestDistance === existing.bestDistance &&
        clean.bestScore0To100 > existing.bestScore0To100) ||
      (clean.bestDistance === existing.bestDistance &&
        clean.bestScore0To100 === existing.bestScore0To100 &&
        clean.recordRunId &&
        !existing.recordRunId)
    ) {
      byUsername.set(key, clean);
    }
  }
  return Array.from(byUsername.values())
    .sort((a, b) => {
      if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
      if (b.bestScore0To100 !== a.bestScore0To100) return b.bestScore0To100 - a.bestScore0To100;
      return a.username.localeCompare(b.username);
    })
    .slice(0, maxEntries);
}

export function mergeLocalAndRemoteProfileSave(
  localSave: SaveData,
  remoteSave: SaveData,
): SaveData {
  return mergeSaveProgress(localSave, remoteSave);
}
