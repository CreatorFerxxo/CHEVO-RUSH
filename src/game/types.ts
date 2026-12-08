export type GameState =
  | 'title'
  | 'vestidor'
  | 'construir'
  | 'collection'
  | 'shop'
  | 'settings'
  | 'starting'
  | 'playing'
  | 'paused'
  | 'crashing'
  | 'gameover';

export type MenuModal =
  | 'none'
  | 'scenarios'
  | 'uane'
  | 'account';

export type StickerId =
  | '0'
  | '10'
  | '20'
  | '30'
  | '40'
  | '50'
  | '60'
  | '70'
  | '80'
  | '90'
  | '100'
  | 'infinito';

export type PrintedStickerId =
  | 'printed_01'
  | 'printed_02'
  | 'printed_03'
  | 'printed_04'
  | 'printed_05'
  | 'printed_06'
  | 'printed_07'
  | 'printed_08'
  | 'printed_09'
  | 'printed_10'
  | 'printed_11'
  | 'printed_12'
  | 'printed_13'
  | 'printed_14';

export type UaneClassification = 'Recursar' | 'Extraordinario' | 'Aprobado';

export type CharacterId = 'chevo' | 'cementito' | 'ratita';

export type SkinId =
  | 'chevo_clasico'
  | 'chevo_paleta'
  | 'chevo_loteria'
  | 'chevo_mazapan'
  | 'chevo_papa'
  | 'chevo_dorado'
  | 'cementito_default'
  | 'ratita_default';

export type ScenarioId = 'ruta_uane' | 'oasis_universitario' | 'zona_academica';

export type MapSelectorCardId = ScenarioId | 'proximamente';

export type LaneIndex = 0 | 1 | 2;

export type ObstacleType =
  | 'log'
  | 'box'
  | 'bench'
  | 'cone'
  | 'barrier'
  | 'desk'
  | 'truck'
  | 'tree_ramp'
  | 'tree_deck';

export type PowerUpType = 'powerbank' | 'examen' | 'el100' | 'magnet';

export type QualityMode = 'high' | 'balanced';

export type AnimationState =
  | 'idle'
  | 'prep'
  | 'lean'
  | 'run'
  | 'jump'
  | 'slide'
  | 'fly'
  | 'crash'
  | 'recover'
  | 'recover_glasses'
  | 'wall_stagger'
  | 'celebrate'
  | 'inspect_collection';

export interface CatalogItem {
  skinId: SkinId;
  characterId: CharacterId;
  name: string;
  subtitle: string;
  price: number;
  description: string;
  accentColor: string;
  isIndependentCharacter: boolean;
}

export interface ScenarioConfig {
  id: ScenarioId;
  name: string;
  shortTitle: string;
  subtitle: string;
  order: number;
  speedBonus: number;
  spawnTightness: number;
  description: string;
  badgeColor: string;
}

export interface BuildingSpec {
  id: string;
  zoneId: ScenarioId;
  slotIndex: 0 | 1 | 2;
  name: string;
  basePrice: number;
  accentColor: string;
  stageDescriptions: readonly [string, string, string, string, string];
}

export interface ZoneProgressInfo {
  zoneId: ScenarioId;
  completedStages: number;
  totalStages: number;
  percentage: number;
  isComplete: boolean;
}

export interface BestRunRecord {
  runId: string;
  distance: number;
  coins: number;
  score0To100: number;
  isInfinito: boolean;
  stickerId: StickerId;
  stickerImage: string;
  stickerRankLabel: string;
  durationSeconds: number;
  scenarioId: ScenarioId;
  achievedAt: string;
}

export interface SaveData {
  chuchacoins: number;
  bestDistance: number;
  bestScore0To100: number;
  lastScore0To100: number;
  bestRunRecord?: BestRunRecord;
  unlockedSkins: SkinId[];
  selectedCharacter: CharacterId;
  selectedChevoSkin: SkinId;
  unlockedScenarios: ScenarioId[];
  completedZones: ScenarioId[];
  buildingStages: Record<string, number>;
  selectedScenario: ScenarioId;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  masterVolume: number;
  qualityMode: QualityMode;
  totalRuns: number;
  powerBanksCollected: number;
  el100Collected: number;
  claimedMilestones: string[];
  unlockedPhrases: string[];
  unlockedStickers: StickerId[];
  unlockedPrintedStickers: PrintedStickerId[];
  unlockedSecret67: boolean;
  unlockedStickerPhrases: string[];
  hasSeenStickerUpdateIntro: boolean;
  hasSeenChevoObjetosIntro: boolean;
  confirmedUpdateVersions?: string[];
  appliedResetVersions?: string[];
  vestidorNoticeVersion?: number;
  skipBuildAnimations: boolean;
  lateralGallopEnabled?: boolean;
  updatedAt?: string;
}

export interface RunStats {
  runId: string;
  scenarioId: ScenarioId;
  distance: number;
  durationSeconds: number;
  collectedCoins: number;
  distanceBonusCoins: number;
  totalCoinsEarned: number;
  bestDistance: number;
  isNewRecord: boolean;
  itemsCollected: number;
  powerUpsUsed: number;
  powerBanksUsed: number;
  examsCollected: number;
  el100Collected: number;
  obstaclesDodged: number;
  stumbles: number;
  score0To100: number;
  stickerId: StickerId;
  stickerBucket: number;
  stickerImage: string;
  stickerRankLabel: string;
  uaneClassification: UaneClassification;
  stickerQuote: string;
  stickerExplanation: string;
  isInfinito: boolean;
  isNewSticker: boolean;
  unlockedSecret67ThisRun: boolean;
  newlyUnlockedScenarios: ScenarioConfig[];
}

export interface ActivePowerUpSlot {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface ActivePowerUpState {
  slots: ActivePowerUpSlot[];
  powerBankRemaining: number;
  powerBankDuration: number;
  examenRemaining: number;
  examenDuration: number;
  el100Remaining: number;
  el100Duration: number;
  magnetRemaining: number;
  magnetDuration: number;
  extraRemaining: number;
  extraDuration: number;
  wallRecoveryRemaining?: number;
  wallRecoveryDuration?: number;
}

export interface Box3Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface SpawnedObstacleSpec {
  lane: LaneIndex;
  type: ObstacleType;
  zOffset: number;
  elevatedLength?: number;
  startY?: number;
  endY?: number;
  rampLength?: number;
  baseY?: number;
  walkableRoof?: boolean;
}

export interface MapAvailabilityStatus {
  id: ScenarioId;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  badgeColor: string;
  isUnlocked: boolean;
  isComplete: boolean;
  canPlay: boolean;
  canBuild: boolean;
  completedStages: number;
  totalStages: number;
  percentage: number;
  unlockRequirementText: string | null;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline_queued' | 'error';

export interface AccountProfile {
  id: string;
  email: string;
  username: string;
  updatedAt: string;
  revision?: number;
  provider?: 'firebase' | 'server';
  saveData: SaveData;
}

export interface LeaderboardEntry {
  userId?: string;
  username: string;
  bestDistance: number;
  bestScore0To100: number;
  updatedAt: string;
  recordCoins?: number;
  recordIsInfinito?: boolean;
  recordStickerId?: StickerId;
  recordStickerImage?: string;
  recordStickerRankLabel?: string;
  recordRunId?: string;
  recordDurationSeconds?: number;
  recordScenario?: ScenarioId;
  recordAchievedAt?: string;
}
