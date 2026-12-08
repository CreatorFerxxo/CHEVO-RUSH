import {
  LEGACY_BUILDING_MIGRATION,
  MAX_BUILDING_STAGE,
  getAllBuildings,
} from './ConstructionConfig';
import {
  CHEVOOBJETOS_UPDATE_VERSION,
  UPDATE_RELEASES,
  type UpdateMetaRecord,
  confirmUpdateVersion,
  evaluateUnlockedPrintedStickers,
  getNextScenarioId,
  getZoneProgress,
  reconcileUpdateMeta,
} from './rules';
import type {
  BestRunRecord,
  CharacterId,
  PrintedStickerId,
  QualityMode,
  SaveData,
  ScenarioId,
  SkinId,
  StickerId,
} from './types';

const STORAGE_KEY = 'chevo_rush_save_v5';
const UPDATE_META_KEY = 'chevo_rush_update_meta_v1';
const ACTIVE_OWNER_KEY = 'chevo_rush_owner_v1';
const GUEST_BACKUP_KEY = 'chevo_rush_guest_backup_v1';
const PENDING_SYNC_KEY = 'chevo_rush_pending_sync_v1';
const SESSION_TOKEN_KEY = 'chevo_rush_session_token_v1';
const ACCOUNT_CACHE_KEY = 'chevo_rush_account_cache_v1';
const OWNER_BACKUP_PREFIX = 'chevo_rush_owner_backup_v1:';

export interface StoredAccountCache {
  id: string;
  email: string;
  username: string;
  updatedAt: string;
  revision?: number;
  provider: 'firebase' | 'server';
}

export interface PendingSyncItem {
  ownerId: string;
  syncId: string;
  mode: 'merge' | 'replace';
  saveData: SaveData;
  queuedAt: string;
}

const LEGACY_KEYS = [
  'chevo_rush_save_v5',
  'chevo_rush_save_v4',
  'chevo_rush_save_v3',
  'chevo_rush_save_v2',
  'chevo_rush_save_v1',
];

const VALID_SKINS: ReadonlySet<string> = new Set<SkinId>([
  'chevo_clasico',
  'chevo_paleta',
  'chevo_loteria',
  'chevo_mazapan',
  'chevo_papa',
  'chevo_dorado',
  'cementito_default',
  'ratita_default',
]);

const VALID_SCENARIOS: ReadonlySet<string> = new Set<ScenarioId>([
  'ruta_uane',
  'oasis_universitario',
  'zona_academica',
]);

const VALID_BUILDINGS: ReadonlySet<string> = new Set<string>(
  getAllBuildings().map((b) => b.id),
);

const VALID_STICKERS: ReadonlySet<string> = new Set<StickerId>([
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

const VALID_PRINTED_STICKERS: ReadonlySet<string> = new Set<PrintedStickerId>([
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

export function sanitizeBestRunRecord(raw: unknown): BestRunRecord | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<BestRunRecord>;
  if (typeof r.distance !== 'number' || !Number.isFinite(r.distance) || r.distance < 0) {
    return undefined;
  }
  const stickerId: StickerId =
    typeof r.stickerId === 'string' && VALID_STICKERS.has(r.stickerId)
      ? (r.stickerId as StickerId)
      : '0';
  const scenarioId: ScenarioId =
    typeof r.scenarioId === 'string' && VALID_SCENARIOS.has(r.scenarioId)
      ? (r.scenarioId as ScenarioId)
      : 'ruta_uane';
  return {
    runId:
      typeof r.runId === 'string' && r.runId.trim().length > 0
        ? r.runId.trim().slice(0, 80)
        : 'legacy_record',
    distance: Math.floor(r.distance),
    coins:
      typeof r.coins === 'number' && Number.isFinite(r.coins) && r.coins >= 0
        ? Math.floor(r.coins)
        : 0,
    score0To100:
      typeof r.score0To100 === 'number' && Number.isFinite(r.score0To100)
        ? Math.max(0, Math.min(100, Math.round(r.score0To100)))
        : 0,
    isInfinito: Boolean(r.isInfinito),
    stickerId,
    stickerImage:
      typeof r.stickerImage === 'string' && r.stickerImage.startsWith('/')
        ? r.stickerImage.slice(0, 180)
        : `/assets/stickers_v2/sticker_${stickerId}.png`,
    stickerRankLabel:
      typeof r.stickerRankLabel === 'string' && r.stickerRankLabel.trim().length > 0
        ? r.stickerRankLabel.trim().slice(0, 80)
        : 'Récord UANE',
    durationSeconds:
      typeof r.durationSeconds === 'number' &&
      Number.isFinite(r.durationSeconds) &&
      r.durationSeconds >= 0
        ? Math.round(r.durationSeconds)
        : 0,
    scenarioId,
    achievedAt:
      typeof r.achievedAt === 'string' && r.achievedAt.trim().length > 0
        ? r.achievedAt.trim().slice(0, 64)
        : '',
  };
}

function mapLegacyScenario(raw: unknown): ScenarioId | null {
  if (typeof raw !== 'string') return null;
  if (VALID_SCENARIOS.has(raw)) return raw as ScenarioId;
  switch (raw) {
    case 'uane_entrada':
      return 'ruta_uane';
    case 'uane_vestibulo':
    case 'uane_deportivo':
      return 'oasis_universitario';
    case 'uane_pasillos':
    case 'uane_escaleras':
    case 'uane_salones':
      return 'zona_academica';
    default:
      return null;
  }
}

export function createDefaultSave(): SaveData {
  return {
    chuchacoins: 0,
    bestDistance: 0,
    bestScore0To100: 0,
    lastScore0To100: 0,
    unlockedSkins: ['chevo_clasico'],
    selectedCharacter: 'chevo',
    selectedChevoSkin: 'chevo_clasico',
    unlockedScenarios: ['ruta_uane'],
    completedZones: [],
    buildingStages: {},
    selectedScenario: 'ruta_uane',
    musicEnabled: true,
    sfxEnabled: true,
    masterVolume: 0.75,
    qualityMode: 'high',
    totalRuns: 0,
    powerBanksCollected: 0,
    el100Collected: 0,
    claimedMilestones: [],
    unlockedPhrases: [],
    unlockedStickers: [],
    unlockedPrintedStickers: [],
    unlockedSecret67: false,
    unlockedStickerPhrases: [],
    hasSeenStickerUpdateIntro: false,
    hasSeenChevoObjetosIntro: false,
    confirmedUpdateVersions: [],
    appliedResetVersions: [],
    vestidorNoticeVersion: 0,
    skipBuildAnimations: false,
    lateralGallopEnabled: true,
  };
}

export function sanitizeSave(
  parsed: Partial<SaveData> & { chucacoins?: number },
): SaveData {
  const unlockedSkins = Array.isArray(parsed.unlockedSkins)
    ? (parsed.unlockedSkins.filter((s): s is SkinId => VALID_SKINS.has(s)) as SkinId[])
    : (['chevo_clasico'] as SkinId[]);
  if (!unlockedSkins.includes('chevo_clasico')) unlockedSkins.unshift('chevo_clasico');

  const selectedCharacter: CharacterId =
    parsed.selectedCharacter === 'cementito' && unlockedSkins.includes('cementito_default')
      ? 'cementito'
      : parsed.selectedCharacter === 'ratita' && unlockedSkins.includes('ratita_default')
        ? 'ratita'
        : 'chevo';

  const selectedChevoSkin: SkinId =
    parsed.selectedChevoSkin &&
    parsed.selectedChevoSkin.startsWith('chevo_') &&
    unlockedSkins.includes(parsed.selectedChevoSkin)
      ? parsed.selectedChevoSkin
      : 'chevo_clasico';

  const buildingStages: Record<string, number> = {};
  if (parsed.buildingStages && typeof parsed.buildingStages === 'object') {
    for (const [k, v] of Object.entries(parsed.buildingStages)) {
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      const mappedId = VALID_BUILDINGS.has(k) ? k : LEGACY_BUILDING_MIGRATION[k];
      if (mappedId && VALID_BUILDINGS.has(mappedId)) {
        const clamped = Math.max(0, Math.min(MAX_BUILDING_STAGE, Math.floor(v)));
        buildingStages[mappedId] = Math.max(buildingStages[mappedId] ?? 0, clamped);
      }
    }
  }

  const unlockedScenariosSet = new Set<ScenarioId>(['ruta_uane']);
  if (Array.isArray(parsed.unlockedScenarios)) {
    for (const raw of parsed.unlockedScenarios) {
      const mapped = mapLegacyScenario(raw);
      if (mapped) unlockedScenariosSet.add(mapped);
    }
  }

  const completedZonesSet = new Set<ScenarioId>();
  if (Array.isArray(parsed.completedZones)) {
    for (const raw of parsed.completedZones) {
      const mapped = mapLegacyScenario(raw);
      if (mapped && getZoneProgress(mapped, buildingStages).isComplete) {
        completedZonesSet.add(mapped);
      }
    }
  }

  for (const zoneId of ['ruta_uane', 'oasis_universitario', 'zona_academica'] as ScenarioId[]) {
    if (getZoneProgress(zoneId, buildingStages).isComplete) {
      completedZonesSet.add(zoneId);
      const next = getNextScenarioId(zoneId);
      if (next) unlockedScenariosSet.add(next);
    }
  }

  const unlockedScenarios = Array.from(unlockedScenariosSet);
  const completedZones = Array.from(completedZonesSet);

  const mappedSelectedScenario = mapLegacyScenario(parsed.selectedScenario);
  const selectedScenario: ScenarioId =
    mappedSelectedScenario && unlockedScenarios.includes(mappedSelectedScenario)
      ? mappedSelectedScenario
      : 'ruta_uane';

  const rawCoins =
    typeof parsed.chuchacoins === 'number'
      ? parsed.chuchacoins
      : typeof parsed.chucacoins === 'number'
        ? parsed.chucacoins
        : 0;

  const qualityMode: QualityMode =
    parsed.qualityMode === 'balanced' ? 'balanced' : 'high';

  const draft: SaveData = {
    chuchacoins: Number.isFinite(rawCoins) && rawCoins >= 0 ? Math.floor(rawCoins) : 0,
    bestDistance:
      typeof parsed.bestDistance === 'number' && parsed.bestDistance >= 0
        ? Math.floor(parsed.bestDistance)
        : 0,
    bestScore0To100:
      typeof parsed.bestScore0To100 === 'number' && parsed.bestScore0To100 >= 0
        ? Math.min(100, Math.floor(parsed.bestScore0To100))
        : 0,
    lastScore0To100:
      typeof parsed.lastScore0To100 === 'number' && parsed.lastScore0To100 >= 0
        ? Math.min(100, Math.floor(parsed.lastScore0To100))
        : 0,
    bestRunRecord: sanitizeBestRunRecord(parsed.bestRunRecord),
    unlockedSkins,
    selectedCharacter,
    selectedChevoSkin,
    unlockedScenarios,
    completedZones,
    buildingStages,
    selectedScenario,
    musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
    sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
    masterVolume:
      typeof parsed.masterVolume === 'number'
        ? Math.min(1, Math.max(0, parsed.masterVolume))
        : 0.75,
    qualityMode,
    totalRuns:
      typeof parsed.totalRuns === 'number' && parsed.totalRuns >= 0
        ? Math.floor(parsed.totalRuns)
        : 0,
    powerBanksCollected:
      typeof parsed.powerBanksCollected === 'number' && parsed.powerBanksCollected >= 0
        ? Math.floor(parsed.powerBanksCollected)
        : 0,
    el100Collected:
      typeof parsed.el100Collected === 'number' && parsed.el100Collected >= 0
        ? Math.floor(parsed.el100Collected)
        : 0,
    claimedMilestones: Array.isArray(parsed.claimedMilestones)
      ? parsed.claimedMilestones.filter((m): m is string => typeof m === 'string')
      : [],
    unlockedPhrases: Array.isArray(parsed.unlockedPhrases)
      ? Array.from(new Set(parsed.unlockedPhrases.filter((p): p is string => typeof p === 'string')))
      : [],
    unlockedStickers: Array.isArray(parsed.unlockedStickers)
      ? Array.from(
          new Set(parsed.unlockedStickers.filter((s): s is StickerId => VALID_STICKERS.has(s))),
        )
      : [],
    unlockedPrintedStickers: Array.isArray(parsed.unlockedPrintedStickers)
      ? Array.from(
          new Set(
            parsed.unlockedPrintedStickers.filter((s): s is PrintedStickerId =>
              VALID_PRINTED_STICKERS.has(s),
            ),
          ),
        )
      : [],
    unlockedSecret67:
      typeof parsed.unlockedSecret67 === 'boolean' ? parsed.unlockedSecret67 : false,
    unlockedStickerPhrases: Array.isArray(parsed.unlockedStickerPhrases)
      ? Array.from(
          new Set(parsed.unlockedStickerPhrases.filter((p): p is string => typeof p === 'string')),
        )
      : [],
    hasSeenStickerUpdateIntro:
      typeof parsed.hasSeenStickerUpdateIntro === 'boolean'
        ? parsed.hasSeenStickerUpdateIntro
        : false,
    hasSeenChevoObjetosIntro:
      typeof parsed.hasSeenChevoObjetosIntro === 'boolean'
        ? parsed.hasSeenChevoObjetosIntro
        : Array.isArray(parsed.confirmedUpdateVersions) &&
          parsed.confirmedUpdateVersions.includes(CHEVOOBJETOS_UPDATE_VERSION),
    confirmedUpdateVersions: Array.isArray(parsed.confirmedUpdateVersions)
      ? Array.from(
          new Set([
            ...parsed.confirmedUpdateVersions.filter((v): v is string => typeof v === 'string'),
            ...(parsed.hasSeenChevoObjetosIntro ? [CHEVOOBJETOS_UPDATE_VERSION] : []),
          ]),
        )
      : parsed.hasSeenChevoObjetosIntro
        ? [CHEVOOBJETOS_UPDATE_VERSION]
        : [],
    appliedResetVersions: Array.isArray(parsed.appliedResetVersions)
      ? Array.from(
          new Set(parsed.appliedResetVersions.filter((v): v is string => typeof v === 'string')),
        )
      : [],
    vestidorNoticeVersion:
      typeof parsed.vestidorNoticeVersion === 'number' &&
      Number.isFinite(parsed.vestidorNoticeVersion) &&
      parsed.vestidorNoticeVersion >= 0
        ? Math.floor(parsed.vestidorNoticeVersion)
        : 0,
    skipBuildAnimations:
      typeof parsed.skipBuildAnimations === 'boolean' ? parsed.skipBuildAnimations : false,
    lateralGallopEnabled:
      typeof parsed.lateralGallopEnabled === 'boolean' ? parsed.lateralGallopEnabled : true,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
  };
  return {
    ...draft,
    unlockedPrintedStickers: evaluateUnlockedPrintedStickers(draft),
  };
}

export class SaveManager {
  static loadUpdateMeta(): UpdateMetaRecord | null {
    try {
      const raw = window.localStorage.getItem(UPDATE_META_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<UpdateMetaRecord>;
      return {
        confirmedUpdateVersions: Array.isArray(parsed.confirmedUpdateVersions)
          ? Array.from(
              new Set(parsed.confirmedUpdateVersions.filter((v): v is string => typeof v === 'string')),
            )
          : [],
        appliedResetVersions: Array.isArray(parsed.appliedResetVersions)
          ? Array.from(
              new Set(parsed.appliedResetVersions.filter((v): v is string => typeof v === 'string')),
            )
          : [],
        pendingResetVersion:
          typeof parsed.pendingResetVersion === 'string' ? parsed.pendingResetVersion : null,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }

  static saveUpdateMeta(meta: UpdateMetaRecord): void {
    try {
      window.localStorage.setItem(UPDATE_META_KEY, JSON.stringify(meta));
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static confirmUpdate(currentSave: SaveData, version: string): SaveData {
    const existingMeta = SaveManager.loadUpdateMeta();
    const release = UPDATE_RELEASES.find((r) => r.version === version);
    const preApplied = new Set(existingMeta?.appliedResetVersions ?? currentSave.appliedResetVersions ?? []);

    // Persist pending confirmation + reset intent synchronously BEFORE any reset step so crashes cannot repeat
    if (release?.requiresReset && !preApplied.has(version)) {
      const preConfirmed = Array.from(
        new Set([
          ...(existingMeta?.confirmedUpdateVersions ?? []),
          ...(currentSave.confirmedUpdateVersions ?? []),
          version,
        ]),
      );
      SaveManager.saveUpdateMeta({
        confirmedUpdateVersions: preConfirmed,
        appliedResetVersions: Array.from(preApplied),
        pendingResetVersion: version,
        updatedAt: new Date().toISOString(),
      });
    }

    const result = confirmUpdateVersion(
      currentSave,
      version,
      existingMeta,
      UPDATE_RELEASES,
      (base) => ({
        ...createDefaultSave(),
        musicEnabled: base.musicEnabled,
        sfxEnabled: base.sfxEnabled,
        masterVolume: base.masterVolume,
        qualityMode: base.qualityMode,
      }),
    );

    SaveManager.saveUpdateMeta(result.meta);
    SaveManager.save(result.save);
    return result.save;
  }

  static load(): SaveData {
    const meta = SaveManager.loadUpdateMeta();
    try {
      const rawV5 = window.localStorage.getItem(STORAGE_KEY);
      if (rawV5) {
        const sanitized = sanitizeSave(JSON.parse(rawV5) as Partial<SaveData>);
        const reconciled = reconcileUpdateMeta(
          sanitized,
          meta,
          UPDATE_RELEASES,
          (base) => ({
            ...createDefaultSave(),
            musicEnabled: base.musicEnabled,
            sfxEnabled: base.sfxEnabled,
            masterVolume: base.masterVolume,
            qualityMode: base.qualityMode,
          }),
        );
        SaveManager.saveUpdateMeta(reconciled.meta);
        if (
          reconciled.didApplyReset ||
          (meta?.confirmedUpdateVersions.length ?? 0) > (sanitized.confirmedUpdateVersions?.length ?? 0) ||
          (sanitized.hasSeenChevoObjetosIntro && !(meta?.confirmedUpdateVersions.includes(CHEVOOBJETOS_UPDATE_VERSION)))
        ) {
          SaveManager.save(reconciled.save);
        }
        return reconciled.save;
      }

      // Clean any legacy v1..v4 keys so old progress never resurrects in this fresh release
      for (const key of LEGACY_KEYS) {
        if (key !== STORAGE_KEY) {
          window.localStorage.removeItem(key);
        }
      }
      const baseFresh = createDefaultSave();
      const reconciled = reconcileUpdateMeta(baseFresh, meta, UPDATE_RELEASES);
      SaveManager.saveUpdateMeta(reconciled.meta);
      SaveManager.save(reconciled.save);
      return reconciled.save;
    } catch {
      const baseFresh = createDefaultSave();
      return reconcileUpdateMeta(baseFresh, meta, UPDATE_RELEASES).save;
    }
  }

  static save(data: SaveData): void {
    try {
      const existingMeta = SaveManager.loadUpdateMeta();
      const confirmedUpdateVersions = Array.from(
        new Set([
          ...(existingMeta?.confirmedUpdateVersions ?? []),
          ...(data.confirmedUpdateVersions ?? []),
          ...(data.hasSeenChevoObjetosIntro ? [CHEVOOBJETOS_UPDATE_VERSION] : []),
        ]),
      );
      const appliedResetVersions = Array.from(
        new Set([
          ...(existingMeta?.appliedResetVersions ?? []),
          ...(data.appliedResetVersions ?? []),
        ]),
      );
      const nowIso = new Date().toISOString();
      const stamped: SaveData = {
        ...data,
        hasSeenChevoObjetosIntro:
          data.hasSeenChevoObjetosIntro || confirmedUpdateVersions.includes(CHEVOOBJETOS_UPDATE_VERSION),
        confirmedUpdateVersions,
        appliedResetVersions,
        updatedAt: nowIso,
      };
      SaveManager.saveUpdateMeta({
        confirmedUpdateVersions,
        appliedResetVersions,
        pendingResetVersion: existingMeta?.pendingResetVersion ?? null,
        updatedAt: nowIso,
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static replaceActiveSave(data: SaveData): SaveData {
    const sanitized = sanitizeSave(data);
    SaveManager.save(sanitized);
    return sanitized;
  }

  static getActiveOwner(): string | null {
    try {
      const raw = window.localStorage.getItem(ACTIVE_OWNER_KEY);
      return raw && raw.trim().length > 0 ? raw.trim() : null;
    } catch {
      return null;
    }
  }

  static setActiveOwner(ownerId: string | null): void {
    try {
      if (!ownerId) {
        window.localStorage.removeItem(ACTIVE_OWNER_KEY);
      } else {
        window.localStorage.setItem(ACTIVE_OWNER_KEY, ownerId);
      }
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static loadGuestBackup(): SaveData | null {
    try {
      const raw = window.localStorage.getItem(GUEST_BACKUP_KEY);
      if (!raw) return null;
      return sanitizeSave(JSON.parse(raw) as Partial<SaveData>);
    } catch {
      return null;
    }
  }

  static saveGuestBackup(data: SaveData): void {
    try {
      window.localStorage.setItem(GUEST_BACKUP_KEY, JSON.stringify(sanitizeSave(data)));
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static clearGuestBackup(): void {
    try {
      window.localStorage.removeItem(GUEST_BACKUP_KEY);
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static loadPendingSync(): PendingSyncItem | null {
    try {
      const raw = window.localStorage.getItem(PENDING_SYNC_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<PendingSyncItem>;
      if (!parsed.ownerId || !parsed.syncId || !parsed.saveData) return null;
      return {
        ownerId: parsed.ownerId,
        syncId: parsed.syncId,
        mode: parsed.mode === 'replace' ? 'replace' : 'merge',
        saveData: sanitizeSave(parsed.saveData),
        queuedAt: typeof parsed.queuedAt === 'string' ? parsed.queuedAt : new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }

  static savePendingSync(item: PendingSyncItem | null): void {
    try {
      if (!item) {
        window.localStorage.removeItem(PENDING_SYNC_KEY);
      } else {
        window.localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(item));
      }
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static loadSessionToken(): string | null {
    try {
      const raw = window.localStorage.getItem(SESSION_TOKEN_KEY);
      return raw && raw.trim().length > 0 ? raw.trim() : null;
    } catch {
      return null;
    }
  }

  static saveSessionToken(token: string | null): void {
    try {
      if (!token || !token.trim()) {
        window.localStorage.removeItem(SESSION_TOKEN_KEY);
      } else {
        window.localStorage.setItem(SESSION_TOKEN_KEY, token.trim());
      }
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static loadAccountCache(): StoredAccountCache | null {
    try {
      const raw = window.localStorage.getItem(ACCOUNT_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<StoredAccountCache>;
      if (!parsed.id || !parsed.username) return null;
      return {
        id: String(parsed.id),
        email: typeof parsed.email === 'string' ? parsed.email : '',
        username: String(parsed.username),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        revision: typeof parsed.revision === 'number' ? parsed.revision : undefined,
        provider: parsed.provider === 'firebase' ? 'firebase' : 'server',
      };
    } catch {
      return null;
    }
  }

  static saveAccountCache(cache: StoredAccountCache | null): void {
    try {
      if (!cache) {
        window.localStorage.removeItem(ACCOUNT_CACHE_KEY);
      } else {
        window.localStorage.setItem(ACCOUNT_CACHE_KEY, JSON.stringify(cache));
      }
    } catch {
      // Ignore storage quota restrictions
    }
  }

  static loadOwnerBackup(ownerId: string): SaveData | null {
    try {
      if (!ownerId) return null;
      const raw = window.localStorage.getItem(`${OWNER_BACKUP_PREFIX}${ownerId}`);
      if (!raw) return null;
      return sanitizeSave(JSON.parse(raw) as Partial<SaveData>);
    } catch {
      return null;
    }
  }

  static saveOwnerBackup(ownerId: string, data: SaveData | null): void {
    try {
      if (!ownerId) return;
      const key = `${OWNER_BACKUP_PREFIX}${ownerId}`;
      if (!data) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(sanitizeSave(data)));
      }
    } catch {
      // Ignore storage quota restrictions
    }
  }
}
