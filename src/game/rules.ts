import {
  BUILDINGS_PER_ZONE,
  MAX_BUILDING_STAGE,
  STAGE_PRICE_MULTIPLIERS,
  STAGES_PER_ZONE,
  ZONE_BUILDINGS,
} from './ConstructionConfig';
import type {
  ActivePowerUpSlot,
  ActivePowerUpState,
  BestRunRecord,
  Box3Bounds,
  BuildingSpec,
  CatalogItem,
  CharacterId,
  LaneIndex,
  LeaderboardEntry,
  MapAvailabilityStatus,
  MapSelectorCardId,
  ObstacleType,
  PowerUpType,
  PrintedStickerId,
  RunStats,
  SaveData,
  ScenarioConfig,
  ScenarioId,
  SkinId,
  SpawnedObstacleSpec,
  StickerId,
  UaneClassification,
  ZoneProgressInfo,
} from './types';

export const LANE_X: readonly [number, number, number] = [-2.2, 0, 2.2];

// Speed Curve: demanding 0.68x start ramping aggressively up to 1.95x
export const REFERENCE_SPEED = 18.0;
export const START_SPEED_MULTIPLIER = 0.68;
export const MAX_SPEED_MULTIPLIER = 1.95;
export const POWERBANK_SPEED_BONUS = 0; // CHARGY is now exclusively a 1-hit protective blue electric shield

// Initial 5s Speed Boost button (permanently advances speed-curve phase without gifting distance or coins)
export const INITIAL_BOOST_COST = 200;
export const INITIAL_BOOST_WINDOW_SECONDS = 5.0;
export const INITIAL_BOOST_TIME_ADVANCE_SECONDS = 50.0;
export const INITIAL_BOOST_VISUAL_SECONDS = 1.6;

// Power-Up Durations
export const CHARGY_DURATION = 10.0; // Extended to 10s for CHARGY ("PONTE LAS PILAS")
export const POWERBANK_DURATION = CHARGY_DURATION;
export const MAGNET_DURATION = 10.0; // Independent IMÁN power-up
export const EXAMEN_DURATION = 15.0; // >= 15s for normal power-ups
export const EL_100_DURATION = 15.0; // >= 15s flight mode (EL FÉNIX · MODO VUELO)
export const MAX_ACTIVE_POWERUPS = 2;

// EXTRA negative obstacle constants
export const EXTRA_DURATION_SECONDS = 11.0;
export const EXTRA_RECOVER_ANIM_SECONDS = 1.0;
export const EXTRA_MIN_INTERVAL_SECONDS = 58.0;
export const EXTRA_MAX_INTERVAL_SECONDS = 74.0;

export const JUMP_VELOCITY = 13.6;
export const GRAVITY = 34.0;
export const LANE_HOP_DURATION = 0.24;
export const LANE_HOP_HEIGHT = 0.34;
export const SLIDE_DURATION = 0.65;
export const SLIDE_COOLDOWN = 0.35;
export const ELEVATED_DECK_Y = 2.55;
export const ELEVATED_DECK_Y_2 = 4.35;
export const TRUCK_LENGTH = 8.8;
export const TRUCK_HEIGHT = 2.35;
export const SHORT_RAMP_LENGTH = 5.2;
export const DEFAULT_RAMP_LENGTH = 7.2;
export const LONG_RAMP_LENGTH = 10.4;
export const EL_100_FLIGHT_Y = 8.8;
export const EL_100_COIN_CUTOFF_SECONDS = 3.0;

// 2-Hit Wall Impact Mechanic constants
export const WALL_RECOVERY_WINDOW_SECONDS = 3.2;
export const WALL_STAGGER_DURATION_SECONDS = 0.7;
export const WALL_DEBOUNCE_SECONDS = 0.25;

// Minimum reaction separation between major obstacle decisions (seconds)
export const MIN_OBSTACLE_REACTION_SECONDS = 0.85;

export const SPEED_CURVE_POINTS: readonly { timeSec: number; mult: number }[] = [
  { timeSec: 0, mult: 0.68 },
  { timeSec: 15, mult: 0.86 },
  { timeSec: 35, mult: 1.08 },
  { timeSec: 65, mult: 1.32 },
  { timeSec: 110, mult: 1.54 },
  { timeSec: 165, mult: 1.72 },
  { timeSec: 230, mult: 1.85 },
  { timeSec: 300, mult: 1.95 },
];

export const CHEVO_PHRASES: readonly string[] = [
  '¡Soy la mera chucha cuerera!',
  '¡Ponte las pilas en el campus!',
  '¡Vamos por ese 100 en UANE!',
  '¡Nadie detiene al profe en la pista!',
  'La 10 veces poderosa máquina cementera del Cruz Azul',
  'Soy la mera chucha cuerera',
  'Soy muy impredecible',
  'Chamaquetes, vamos a traba- ¿qué?',
  '¿Vas a matar al pollo?',
  'Juegan los Vaqueros de Dallas',
  'Soy una persona muy cuca y chicha',
  'Ahí te veo en el extra',
  'Soy muy tétrico',
];

export interface CollectiblePhraseSpec {
  id: string;
  phrase: string;
  unlockHint: string;
  audioUrl?: string;
  check: (save: SaveData) => boolean;
}

export const COLLECTIBLE_PHRASES: readonly CollectiblePhraseSpec[] = [
  {
    id: 'phrase_chucha',
    phrase: '¡Soy la mera chucha cuerera!',
    unlockHint: 'Completa tu primera partida en UANE',
    check: (s) => s.totalRuns >= 1,
  },
  {
    id: 'phrase_extra',
    phrase: 'Ahí te veo en el extra',
    unlockHint: 'Obtén una calificación de Extraordinario (40–69)',
    check: (s) => s.bestScore0To100 >= 40,
  },
  {
    id: 'phrase_pilas',
    phrase: '¡Ponte las pilas en el campus!',
    unlockHint: 'Recoge 3 baterías CHARGY',
    check: (s) => s.powerBanksCollected >= 3,
  },
  {
    id: 'phrase_100',
    phrase: '¡Vamos por ese 100 en UANE!',
    unlockHint: 'Obtén una calificación de 70/100 o más',
    check: (s) => s.bestScore0To100 >= 70,
  },
  {
    id: 'phrase_tetrico',
    phrase: 'Soy muy tétrico',
    unlockHint: 'Alcanza 450 m en una carrera',
    check: (s) => s.bestDistance >= 450,
  },
  {
    id: 'phrase_leyenda',
    phrase: '¡Nadie detiene al profe en la pista!',
    unlockHint: 'Completa una zona al 15/15 en Construir',
    check: (s) => s.completedZones.length >= 1,
  },
  {
    id: 'phrase_cruz_azul_10',
    phrase: 'La 10 veces poderosa máquina cementera del Cruz Azul',
    unlockHint: 'Alcanza 250 m en una partida',
    check: (s) => s.bestDistance >= 250,
  },
  {
    id: 'phrase_chucha_v2',
    phrase: 'Soy la mera chucha cuerera',
    unlockHint: 'Completa 2 partidas en UANE',
    check: (s) => s.totalRuns >= 2,
  },
  {
    id: 'phrase_impredecible',
    phrase: 'Soy muy impredecible',
    unlockHint: 'Activa El Fénix (Modo Vuelo) al menos 1 vez',
    check: (s) => s.el100Collected >= 1,
  },
  {
    id: 'phrase_chamaquetes',
    phrase: 'Chamaquetes, vamos a traba- ¿qué?',
    unlockHint: 'Construye al menos 1 etapa de cualquier obra en Construir',
    check: (s) => Object.values(s.buildingStages).some((v) => v >= 1),
  },
  {
    id: 'phrase_pollo',
    phrase: '¿Vas a matar al pollo?',
    unlockHint: 'Alcanza 50/100 o más en una carrera',
    check: (s) => s.bestScore0To100 >= 50,
  },
  {
    id: 'phrase_vaqueros',
    phrase: 'Juegan los Vaqueros de Dallas',
    unlockHint: 'Desbloquea 1 skin o personaje adicional en el Vestidor',
    check: (s) => s.unlockedSkins.length >= 2,
  },
  {
    id: 'phrase_cuca_chicha',
    phrase: 'Soy una persona muy cuca y chicha',
    unlockHint: 'Alcanza 600 m en una carrera',
    check: (s) => s.bestDistance >= 600,
  },
];

export function evaluateUnlockedPhrases(save: SaveData): string[] {
  const unlocked = new Set(save.unlockedPhrases ?? []);
  for (const item of COLLECTIBLE_PHRASES) {
    if (item.check(save)) {
      unlocked.add(item.id);
    }
  }
  return Array.from(unlocked);
}

export const PHRASE_COOLDOWN_SECONDS = 6.5;

export const CATALOG_ITEMS: readonly CatalogItem[] = [
  {
    skinId: 'chevo_clasico',
    characterId: 'chevo',
    name: 'Chevo Clásico',
    subtitle: 'Docente UANE',
    price: 0,
    description:
      'Chamarra azul marino capitonada, suéter azul marino en V, camisa rayada, pantalón oscuro, tenis blancos con franjas negras y lentes negros rectangulares.',
    accentColor: '#1e3a8a',
    isIndependentCharacter: false,
  },
  {
    skinId: 'chevo_paleta',
    characterId: 'chevo',
    name: 'Chevo Paleta Payaso',
    subtitle: 'Especial Halloween',
    price: 650,
    description:
      'Chaleco marrón con mangas largas blancas, dos círculos azules en el pecho, boca roja grande en el abdomen (espalda marrón lisa), pantalón oscuro y zapatos rojos de payaso, conservando el rostro y lentes de Chevo.',
    accentColor: '#dc2626',
    isIndependentCharacter: false,
  },
  {
    skinId: 'chevo_loteria',
    characterId: 'chevo',
    name: 'Chevo Lotería',
    subtitle: 'Festividad escolar',
    price: 1100,
    description:
      'Traje festivo inspirado en la Lotería Mexicana con carta decorativa en pecho, colores vivos y el estilo inconfundible de Chevo.',
    accentColor: '#0d9488',
    isIndependentCharacter: false,
  },
  {
    skinId: 'chevo_mazapan',
    characterId: 'chevo',
    name: 'Chevo Mazapán',
    subtitle: 'Dulce mexicano',
    price: 1650,
    description:
      'Disfraz redondeado color beige y crema con detalles del clásico envoltorio de dulce de cacahuate y el rostro de Chevo integrado.',
    accentColor: '#d97706',
    isIndependentCharacter: false,
  },
  {
    skinId: 'chevo_papa',
    characterId: 'chevo',
    name: 'Chevo Papa',
    subtitle: 'El tubérculo',
    price: 2400,
    description:
      'Botarga cómica con forma de gran papa marrón claro, textura irregular con brotes y el rostro y lentes negros de Chevo.',
    accentColor: '#a16207',
    isIndependentCharacter: false,
  },
  {
    skinId: 'chevo_dorado',
    characterId: 'chevo',
    name: 'Chevo Dorado',
    subtitle: 'Edición legendaria',
    price: 6700,
    description:
      'Cuerpo y lentes completamente dorados con acabado metálico brillante, reflejos de estudio y partículas doradas al correr.',
    accentColor: '#facc15',
    isIndependentCharacter: false,
  },
  {
    skinId: 'cementito_default',
    characterId: 'cementito',
    name: 'Cementito Cruz Azul',
    subtitle: 'Personaje independiente',
    price: 3500,
    description:
      'Saco de cemento animado con brazos y piernas pequeños, guantes blancos, zapatos blancos, gorra roja y rostro amistoso.',
    accentColor: '#2563eb',
    isIndependentCharacter: true,
  },
  {
    skinId: 'ratita_default',
    characterId: 'ratita',
    name: 'Ratita Papa',
    subtitle: 'Personaje independiente',
    price: 4800,
    description:
      'Ratita simpática con orejitas, cola y patitas dentro de un disfraz de papa marrón con expresión caricaturesca.',
    accentColor: '#b45309',
    isIndependentCharacter: true,
  },
];

export const SCENARIOS_CATALOG: readonly ScenarioConfig[] = [
  {
    id: 'ruta_uane',
    name: '1. RUTA UANE',
    shortTitle: 'RUTA UANE',
    subtitle: 'El Gran Pasillo',
    order: 1,
    speedBonus: 0,
    spawnTightness: 1.0,
    description:
      'Arranca saliendo de la rotonda de cristal verde UANE, recorre el andador de adoquín rojo junto a los Edificios 1–6, OXXO Smart, Café Azúcar Morena y la escultura de corazón.',
    badgeColor: '#dc2626',
  },
  {
    id: 'oasis_universitario',
    name: '2. OASIS UNIVERSITARIO',
    shortTitle: 'OASIS UNIVERSITARIO',
    subtitle: 'La Zona Verde',
    order: 2,
    speedBonus: 0.65,
    spawnTightness: 0.94,
    description:
      'Patio verde universitario con áreas de pasto, planchetas de adoquín rojo, mesas circulares negras de picnic, expendedoras GA Vending, bancas y rutas elevadas entre árboles.',
    badgeColor: '#16a34a',
  },
  {
    id: 'zona_academica',
    name: '3. ZONA ACADÉMICA',
    shortTitle: 'ZONA ACADÉMICA',
    subtitle: 'El Circuito de los Edificios',
    order: 3,
    speedBonus: 1.25,
    spawnTightness: 0.89,
    description:
      'Recorrido por los edificios blancos y rojos 1–6, atrio con gran tragaluz, pasillos interiores con puertas caoba, escaleras de huella oscura, lockers grises y salones de clase.',
    badgeColor: '#2563eb',
  },
];

export interface MapSelectorCardInfo {
  id: MapSelectorCardId;
  title: string;
  subtitle: string;
  description: string;
  badgeColor: string;
  isComingSoon: boolean;
  isUnlocked: boolean;
  completedStages: number;
  totalStages: number;
  order: number;
}

export function getMapSelectorCards(save: SaveData): MapSelectorCardInfo[] {
  const playable: MapSelectorCardInfo[] = SCENARIOS_CATALOG.map((sc) => {
    const zp = getZoneProgress(sc.id, save.buildingStages);
    return {
      id: sc.id,
      title: sc.shortTitle,
      subtitle: sc.subtitle,
      description: sc.description,
      badgeColor: sc.badgeColor,
      isComingSoon: false,
      isUnlocked: save.unlockedScenarios.includes(sc.id),
      completedStages: zp.completedStages,
      totalStages: zp.totalStages,
      order: sc.order,
    };
  });

  playable.push({
    id: 'proximamente',
    title: 'PRÓXIMAMENTE',
    subtitle: 'EN DESARROLLO',
    description: 'Nueva zona en desarrollo. Llegará en una próxima actualización',
    badgeColor: '#334155',
    isComingSoon: true,
    isUnlocked: false,
    completedStages: 0,
    totalStages: STAGES_PER_ZONE,
    order: 4,
  });

  return playable;
}

export interface ChallengeMilestone {
  id: string;
  title: string;
  reward: number;
  check: (save: SaveData) => boolean;
  progressLabel: (save: SaveData) => string;
}

export const CHUCHACOIN_CHALLENGES: readonly ChallengeMilestone[] = [
  {
    id: 'first_run',
    title: 'Primer recorrido en UANE',
    reward: 250,
    check: (s) => s.totalRuns >= 1,
    progressLabel: (s) => `${Math.min(1, s.totalRuns)}/1 partidas`,
  },
  {
    id: 'dist_300',
    title: 'Alcanzar 300 m en una carrera',
    reward: 500,
    check: (s) => s.bestDistance >= 300,
    progressLabel: (s) => `${Math.min(300, s.bestDistance)}/300 m`,
  },
  {
    id: 'pb_5',
    title: 'Recoger 5 CHARGY en el campus',
    reward: 750,
    check: (s) => s.powerBanksCollected >= 5,
    progressLabel: (s) => `${Math.min(5, s.powerBanksCollected)}/5 cargas`,
  },
  {
    id: 'zone_1_done',
    title: 'Completar 15/15 en una zona UANE',
    reward: 1400,
    check: (s) => s.completedZones.length >= 1,
    progressLabel: (s) => `${Math.min(1, s.completedZones.length)}/1 zonas`,
  },
];

export function getScenarioConfig(id: ScenarioId): ScenarioConfig {
  return SCENARIOS_CATALOG.find((s) => s.id === id) ?? SCENARIOS_CATALOG[0];
}

export function getNextScenarioId(current: ScenarioId): ScenarioId | null {
  const idx = SCENARIOS_CATALOG.findIndex((s) => s.id === current);
  if (idx < 0 || idx + 1 >= SCENARIOS_CATALOG.length) return null;
  return SCENARIOS_CATALOG[idx + 1].id;
}

export function getActiveSkinForSave(save: SaveData): SkinId {
  if (save.selectedCharacter === 'cementito') return 'cementito_default';
  if (save.selectedCharacter === 'ratita') return 'ratita_default';
  return save.selectedChevoSkin;
}

export function getPowerUpDuration(type: PowerUpType): number {
  if (type === 'powerbank') return CHARGY_DURATION;
  if (type === 'magnet') return MAGNET_DURATION;
  if (type === 'el100') return EL_100_DURATION;
  return EXAMEN_DURATION;
}

export function applyPowerUpPickup(
  currentSlots: readonly ActivePowerUpSlot[],
  type: PowerUpType,
): ActivePowerUpSlot[] {
  const duration = getPowerUpDuration(type);
  const next = currentSlots.map((slot) => ({ ...slot }));
  const existingIdx = next.findIndex((s) => s.type === type);
  if (existingIdx >= 0) {
    next[existingIdx] = { type, remaining: duration, duration };
    return next;
  }
  if (next.length < MAX_ACTIVE_POWERUPS) {
    next.push({ type, remaining: duration, duration });
    return next;
  }
  // Replace slot with shortest remaining time
  let shortestIdx = 0;
  for (let i = 1; i < next.length; i++) {
    if (next[i].remaining < next[shortestIdx].remaining) {
      shortestIdx = i;
    }
  }
  next[shortestIdx] = { type, remaining: duration, duration };
  return next;
}

export function tickPowerUpSlots(
  currentSlots: readonly ActivePowerUpSlot[],
  dt: number,
): ActivePowerUpSlot[] {
  const next: ActivePowerUpSlot[] = [];
  for (const slot of currentSlots) {
    const remaining = slot.remaining - dt;
    if (remaining > 0) {
      next.push({ ...slot, remaining });
    }
  }
  return next;
}

export function buildPowerUpHudState(
  slots: readonly ActivePowerUpSlot[],
  extraRemaining = 0,
): ActivePowerUpState {
  const pb = slots.find((s) => s.type === 'powerbank');
  const ex = slots.find((s) => s.type === 'examen');
  const el = slots.find((s) => s.type === 'el100');
  const mg = slots.find((s) => s.type === 'magnet');
  return {
    slots: slots.map((s) => ({ ...s })),
    powerBankRemaining: pb?.remaining ?? 0,
    powerBankDuration: pb?.duration ?? CHARGY_DURATION,
    examenRemaining: ex?.remaining ?? 0,
    examenDuration: ex?.duration ?? EXAMEN_DURATION,
    el100Remaining: el?.remaining ?? 0,
    el100Duration: el?.duration ?? EL_100_DURATION,
    magnetRemaining: mg?.remaining ?? 0,
    magnetDuration: mg?.duration ?? MAGNET_DURATION,
    extraRemaining: Math.max(0, extraRemaining),
    extraDuration: EXTRA_DURATION_SECONDS,
  };
}

export function getNextExtraDelaySeconds(rng: () => number = Math.random): number {
  return EXTRA_MIN_INTERVAL_SECONDS + rng() * (EXTRA_MAX_INTERVAL_SECONDS - EXTRA_MIN_INTERVAL_SECONDS);
}

export function getCoinHalvesValue(hasExamen: boolean, extraActive: boolean): number {
  if (extraActive) {
    return hasExamen ? 2 : 1; // 1.0 or 0.5 Chuchacoin while EXTRA is active
  }
  return hasExamen ? 4 : 2; // 2.0 or 1.0 Chuchacoin normally
}

export function halvesToCoins(halves: number): number {
  return Math.max(0, halves) / 2;
}

export function roundUpCoinsFromHalves(halves: number): number {
  return Math.ceil(Math.max(0, halves) / 2);
}

export function formatCoinsDisplay(coins: number): string {
  const rounded = Math.round(coins * 2) / 2;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

// Independent IMÁN attracts non-aerial coins across all 3 lanes; EL FÉNIX & CHARGY have ZERO magnetism
export function shouldMagnetAttractCoin(
  _coinY: number,
  isAerial: boolean,
  _playerY: number,
  magnetActive: boolean,
  el100Active: boolean,
): boolean {
  if (isAerial || el100Active) return false;
  return magnetActive;
}

// Initial 5-second speed boost helper (deducts exact 200 Chuchacoins once per run)
export function purchaseInitialSpeedBoost(
  save: SaveData,
  alreadyUsed: boolean,
  windowRemainingSec: number,
): { success: boolean; save: SaveData } {
  if (alreadyUsed || windowRemainingSec <= 0 || save.chuchacoins < INITIAL_BOOST_COST) {
    return { success: false, save };
  }
  return {
    success: true,
    save: {
      ...save,
      chuchacoins: save.chuchacoins - INITIAL_BOOST_COST,
    },
  };
}

// Smooth progressive multiplier curve from 0.68x up to 1.95x
export function getSpeedMultiplierAtTime(elapsedRunSeconds: number): number {
  const t = Math.max(0, elapsedRunSeconds);
  const first = SPEED_CURVE_POINTS[0];
  const last = SPEED_CURVE_POINTS[SPEED_CURVE_POINTS.length - 1];
  if (t <= first.timeSec) return first.mult;
  if (t >= last.timeSec) return last.mult;

  for (let i = 0; i < SPEED_CURVE_POINTS.length - 1; i++) {
    const a = SPEED_CURVE_POINTS[i];
    const b = SPEED_CURVE_POINTS[i + 1];
    if (t >= a.timeSec && t <= b.timeSec) {
      const alpha = (t - a.timeSec) / (b.timeSec - a.timeSec);
      return a.mult + (b.mult - a.mult) * alpha;
    }
  }
  return last.mult;
}

export function calculateForwardSpeed(
  elapsedRunSeconds: number,
  _hasPowerBank: boolean,
  scenarioId: ScenarioId = 'ruta_uane',
  distanceMeters = 0,
  boostTimeAdvanceSeconds = 0,
): number {
  const scenario = getScenarioConfig(scenarioId);
  const advanceSec = Math.max(0, boostTimeAdvanceSeconds);
  const effectiveTime = Math.max(elapsedRunSeconds + advanceSec, Math.max(0, distanceMeters) / 16);
  const mult = getSpeedMultiplierAtTime(effectiveTime);
  const base = REFERENCE_SPEED * mult + scenario.speedBonus;
  const maxAllowed = REFERENCE_SPEED * MAX_SPEED_MULTIPLIER + 2.2;
  return Math.min(maxAllowed, base);
}

// Dynamic speed-scaled obstacle spacing: brisk 1.65s down to crisp 0.85s reaction window
export function calculateSpawnSpacing(
  currentSpeed: number,
  elapsedRunSeconds: number,
  scenarioId: ScenarioId = 'ruta_uane',
  _sinEnfoqueActive = false,
): number {
  const scenario = getScenarioConfig(scenarioId);
  const ramp = Math.min(1, Math.max(0, elapsedRunSeconds) / 200);
  const reactionTimeSec = Math.max(
    MIN_OBSTACLE_REACTION_SECONDS,
    (1.65 - ramp * 0.78) * scenario.spawnTightness,
  );
  const baseSpacing = Math.max(
    currentSpeed * MIN_OBSTACLE_REACTION_SECONDS,
    currentSpeed * reactionTimeSec,
  );
  return baseSpacing;
}

export function calculateDistanceBonusCoins(distanceMeters: number): number {
  return Math.floor(Math.max(0, distanceMeters) / 16);
}

// Run Score 0-100, UANE Classification, ∞/100 Secret & Chevostickers Catalog
export interface RunScoreInputs {
  distance: number;
  collectedCoins: number;
  durationSeconds: number;
  itemsCollected?: number;
  powerUpsUsed?: number;
  obstaclesDodged?: number;
  stumbles?: number;
}

export type InfinitoCheckInputs = RunScoreInputs;

export interface StickerCatalogEntry {
  id: StickerId;
  scoreLabel: string;
  bucket: number;
  isSpecial: boolean;
  imageUrl: string;
  rankLabel: string;
  classification: UaneClassification;
  accentColor: string;
  quote: string;
  explanation: string;
  unlockHint: string;
  phraseId: string;
}

export interface PrintedStickerEntry {
  id: PrintedStickerId;
  title: string;
  subtitle: string;
  imageUrl: string;
  unlockHint: string;
  check: (save: SaveData) => boolean;
}

export interface Secret67StickerEntry {
  id: 'secret_67';
  title: '67/100';
  description: '¡Chevosticker desbloqueado!';
  imageUrl: '/assets/stickers_v2/sticker_67.png';
}

export const SECRET_67_STICKER: Secret67StickerEntry = {
  id: 'secret_67',
  title: '67/100',
  description: '¡Chevosticker desbloqueado!',
  imageUrl: '/assets/stickers_v2/sticker_67.png',
};

export const SECRET_67_EXACT_QUOTE = '¡Six seven, chamaquetes! Todavía no pasaste, pero…';

export interface Secret67CheckInputs {
  score0To100: number;
  isInfinito?: boolean;
}

export const STICKER_CATALOG: readonly StickerCatalogEntry[] = [
  {
    id: '0',
    scoreLabel: '0/100',
    bucket: 0,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_0.png',
    rankLabel: 'Intenta de nuevo',
    classification: 'Recursar',
    accentColor: '#a855f7',
    quote: '¡Cuidado! La pantera UANE te vio pasar directo a recursar la materia.',
    explanation: 'Tropezón épico desde el arranque: toca volver a inscribir el parcial.',
    unlockHint: 'Obtén una calificación de 0 a 9 en una partida',
    phraseId: 'stk_phrase_0',
  },
  {
    id: '10',
    scoreLabel: '10/100',
    bucket: 10,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_10.png',
    rankLabel: 'Tú puedes',
    classification: 'Recursar',
    accentColor: '#ef4444',
    quote: 'Ni el confeti rojo salva ese 10, mi chavo. ¡A darle más fuerte en la siguiente!',
    explanation: 'Llegaste apenas al pase de lista, pero todavía falta ritmo para aprobar.',
    unlockHint: 'Obtén una calificación de 10 a 19 en una partida',
    phraseId: 'stk_phrase_10',
  },
  {
    id: '20',
    scoreLabel: '20/100',
    bucket: 20,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_20.png',
    rankLabel: 'Sigue mejorando',
    classification: 'Recursar',
    accentColor: '#f97316',
    quote: 'Me bajo los lentes oscuros para buscar dónde quedó tu examen… en 20.',
    explanation: 'El campus estuvo encendido, pero las llamas te dejaron en recursamiento.',
    unlockHint: 'Obtén una calificación de 20 a 29 en una partida',
    phraseId: 'stk_phrase_20',
  },
  {
    id: '30',
    scoreLabel: '30/100',
    bucket: 30,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_30.png',
    rankLabel: 'Agarrando ritmo',
    classification: 'Recursar',
    accentColor: '#84cc16',
    quote: '¿Y la tarea? ¿Y el proyecto de UANE? Con 30 nos vemos otra vez el próximo ciclo.',
    explanation: 'Buen intento esquivando al inicio, aunque te quedaste corto para el extra.',
    unlockHint: 'Obtén una calificación de 30 a 39 en una partida',
    phraseId: 'stk_phrase_30',
  },
  {
    id: '40',
    scoreLabel: '40/100',
    bucket: 40,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_40.png',
    rankLabel: 'Buen esfuerzo',
    classification: 'Extraordinario',
    accentColor: '#06b6d4',
    quote: 'Puño arriba y mirada seria: todavía no pasas, ¡pero ya alcanzaste extraordinario!',
    explanation: 'Dejaste atrás el recursamiento; ahora toca estudiar para el extraordinario.',
    unlockHint: 'Obtén una calificación de 40 a 49 en una partida',
    phraseId: 'stk_phrase_40',
  },
  {
    id: '50',
    scoreLabel: '50/100',
    bucket: 50,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_50.png',
    rankLabel: '¡Vas por buen camino!',
    classification: 'Extraordinario',
    accentColor: '#2563eb',
    quote: 'Sonrisa nerviosa de medio semestre… con 50 nos vemos en el examen extraordinario.',
    explanation: 'Mitad del camino recorrido: ya sabes correr, falta cerrar con firmeza.',
    unlockHint: 'Obtén una calificación de 50 a 59 en una partida',
    phraseId: 'stk_phrase_50',
  },
  {
    id: '60',
    scoreLabel: '60/100',
    bucket: 60,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_60.png',
    rankLabel: '¡Muy bien!',
    classification: 'Extraordinario',
    accentColor: '#ec4899',
    quote: '¡Un pulgar arriba! Estuviste a nada del 70, pero hoy se define en extraordinario.',
    explanation: 'Buen desempeño en los pasillos de UANE; te faltó un suspiro para aprobar.',
    unlockHint: 'Obtén una calificación de 60 a 69 en una partida',
    phraseId: 'stk_phrase_60',
  },
  {
    id: '70',
    scoreLabel: '70/100',
    bucket: 70,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_70.png',
    rankLabel: '¡Excelente carrera!',
    classification: 'Aprobado',
    accentColor: '#f43f5e',
    quote: '¡Doble pulgar arriba! Con 70 ya libraste la materia en UANE, ¡aprobado!',
    explanation: 'Pasaste limpio sin necesidad de extraordinario. ¡El profe Chevo aprueba!',
    unlockHint: 'Obtén una calificación de 70 a 79 en una partida',
    phraseId: 'stk_phrase_70',
  },
  {
    id: '80',
    scoreLabel: '80/100',
    bucket: 80,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_80.png',
    rankLabel: '¡Nivel maestro!',
    classification: 'Aprobado',
    accentColor: '#f59e0b',
    quote: '¡Puños al aire! Esa carrera de 80 tiene toda la actitud de la máquina cementera.',
    explanation: 'Dominaste obstáculos y objetos con reflejos sólidos en todo el campus.',
    unlockHint: 'Obtén una calificación de 80 a 89 en una partida',
    phraseId: 'stk_phrase_80',
  },
  {
    id: '90',
    scoreLabel: '90/100',
    bucket: 90,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_90.png',
    rankLabel: '¡Casi perfecto!',
    classification: 'Aprobado',
    accentColor: '#eab308',
    quote: '¡Una persona muy cuca! Lentes acomodados y dedo al frente con ese 90 de oro.',
    explanation: 'Rendimiento sobresaliente digno de cuadro de honor en la UANE.',
    unlockHint: 'Obtén una calificación de 90 a 99 en una partida',
    phraseId: 'stk_phrase_90',
  },
  {
    id: '100',
    scoreLabel: '100/100',
    bucket: 100,
    isSpecial: false,
    imageUrl: '/assets/stickers_v2/sticker_100.png',
    rankLabel: '¡Leyenda!',
    classification: 'Aprobado',
    accentColor: '#facc15',
    quote: '¡Soy la mera chucha cuerera! Corona dorada y laureles por ese 100 perfecto.',
    explanation: 'Calificación perfecta de 100/100: maestría total del campus UANE.',
    unlockHint: 'Alcanza la calificación perfecta de 100/100',
    phraseId: 'stk_phrase_100',
  },
  {
    id: 'infinito',
    scoreLabel: '∞/100',
    bucket: 100,
    isSpecial: true,
    imageUrl: '/assets/stickers_v2/sticker_infinito.png',
    rankLabel: '¡Más allá del 100!',
    classification: 'Aprobado',
    accentColor: '#c084fc',
    quote: '¡Rompiste la escala académica de UANE! Nivel ∞/100: ni la calculadora del profe alcanza.',
    explanation: 'Hazaña secreta desbloqueada al obtener al menos 800 Chuchacoins en una sola partida.',
    unlockHint: 'Obtén al menos 800 Chuchacoins en una sola partida',
    phraseId: 'stk_phrase_infinito',
  },
];

export const PRINTED_STICKER_CATALOG: readonly PrintedStickerEntry[] = [
  {
    id: 'printed_01',
    title: 'Muy Buen Trabajo en Esta Semana',
    subtitle: '¡Sigue así! · Ed. Física',
    imageUrl: '/assets/stickers_printed/printed_01.png',
    unlockHint: 'Completa tu primera partida en UANE',
    check: (s) => s.totalRuns >= 1,
  },
  {
    id: 'printed_02',
    title: '100 Felicidades · Humanidades 1',
    subtitle: 'Mtro. Eusebio Solís García',
    imageUrl: '/assets/stickers_printed/printed_02.png',
    unlockHint: 'Consigue al menos 40/100 de calificación',
    check: (s) => s.bestScore0To100 >= 40,
  },
  {
    id: 'printed_03',
    title: 'Peaky Blinders · ESG 2026',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_03.png',
    unlockHint: 'Alcanza 200 m en una carrera',
    check: (s) => s.bestDistance >= 200,
  },
  {
    id: 'printed_04',
    title: 'Patria y Trabajo · ESG',
    subtitle: 'Edición Bandera de México',
    imageUrl: '/assets/stickers_printed/printed_04.png',
    unlockHint: 'Recoge al menos 1 batería CHARGY',
    check: (s) => s.powerBanksCollected >= 1,
  },
  {
    id: 'printed_05',
    title: 'Semana 4 · Mtro. Eusebio Solís',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_05.png',
    unlockHint: 'Mejora 1 etapa en el modo Construir',
    check: (s) => Object.values(s.buildingStages).some((v) => v >= 1),
  },
  {
    id: 'printed_06',
    title: 'Paloma Verde · ESG 2026',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_06.png',
    unlockHint: 'Consigue 2 Chevostickers de calificación',
    check: (s) => (s.unlockedStickers ?? []).length >= 2,
  },
  {
    id: 'printed_07',
    title: 'ESG ∞ · Llama Púrpura',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_07.png',
    unlockHint: 'Activa El Fénix (Modo Vuelo) 1 vez',
    check: (s) => s.el100Collected >= 1,
  },
  {
    id: 'printed_08',
    title: 'Lazo Rosa · ESG',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_08.png',
    unlockHint: 'Completa 3 partidas en el campus UANE',
    check: (s) => s.totalRuns >= 3,
  },
  {
    id: 'printed_09',
    title: 'Estrella Azul · ESG 2026',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_09.png',
    unlockHint: 'Alcanza 500 m en una carrera',
    check: (s) => s.bestDistance >= 500,
  },
  {
    id: 'printed_10',
    title: 'Estallido Dorado · ESG 2026',
    subtitle: 'Muy Buen Trabajo en la Semana',
    imageUrl: '/assets/stickers_printed/printed_10.png',
    unlockHint: 'Obtén 70/100 o más de calificación',
    check: (s) => s.bestScore0To100 >= 70,
  },
  {
    id: 'printed_11',
    title: 'Pantera Negra · ESG 2026',
    subtitle: 'Muy Buen Trabajo en Esta Semana',
    imageUrl: '/assets/stickers_printed/printed_11.png',
    unlockHint: 'Completa una zona 15/15 o construye 5 etapas',
    check: (s) =>
      s.completedZones.length >= 1 ||
      Object.values(s.buildingStages).reduce((acc, v) => acc + v, 0) >= 5,
  },
  {
    id: 'printed_12',
    title: 'Muy Buen Trabajo · ESG 2026',
    subtitle: 'Edición GTA VI · Mtro. Eusebio Solís García',
    imageUrl: '/assets/stickers_printed/printed_12.png',
    unlockHint: 'Alcanza 350 m en una carrera o consigue 6 stickers impresos',
    check: (s) => s.bestDistance >= 350 || (s.unlockedPrintedStickers ?? []).length >= 6,
  },
  {
    id: 'printed_13',
    title: 'CHEVOPAPAS',
    subtitle: '¡VIVA MÉXICO! Papás PREPARADAS',
    imageUrl: '/assets/aistudio/IMG_20261208_114249_603_9854cd36.png',
    unlockHint: 'Alcanza 800 m en una partida o desbloquea Chevo Papa',
    check: (s) => s.bestDistance >= 800 || s.unlockedSkins.includes('chevo_papa'),
  },
  {
    id: 'printed_14',
    title: '100 DE CALIFICACIÓN',
    subtitle: 'Calificación examen segundo parcial 100 · ¡Felicidades! Mtro. Eusebio Solís García',
    imageUrl: '/assets/aistudio/IMG-20260918-WA0000_1__0874f48c.jpg',
    unlockHint: 'Consigue una calificación final exacta de 100/100 en una partida',
    check: (s) =>
      s.lastScore0To100 === 100 ||
      s.bestScore0To100 === 100 ||
      (s.unlockedStickers ?? []).includes('100'),
  },
];

export function evaluateUnlockedPrintedStickers(save: SaveData): PrintedStickerId[] {
  const unlocked = new Set<PrintedStickerId>(save.unlockedPrintedStickers ?? []);
  for (const item of PRINTED_STICKER_CATALOG) {
    if (item.check(save)) {
      unlocked.add(item.id);
    }
  }
  return Array.from(unlocked);
}

export function getUaneClassification(score0To100: number): UaneClassification {
  const clamped = Math.max(0, Math.min(100, Math.round(score0To100)));
  if (clamped <= 39) return 'Recursar';
  if (clamped <= 69) return 'Extraordinario';
  return 'Aprobado';
}

export function calculateRunScore0To100(input: RunScoreInputs): number {
  const dist = Math.max(0, input.distance);
  const coins = Math.max(0, input.collectedCoins);
  const secs = Math.max(0, input.durationSeconds);

  // Simultaneous 100/100 gate: >= 2,000m AND >= 700 Chuchacoins AND >= 120s (2 min)
  const meets100 = dist >= 2000 && coins >= 700 && secs >= 120;
  if (meets100) return 100;

  const dRatio = Math.min(1, dist / 2000);
  const cRatio = Math.min(1, coins / 700);
  const tRatio = Math.min(1, secs / 120);

  // Geometric mean + weighted average prevents high distance alone from carrying low coins/time
  const weighted = 0.36 * dRatio + 0.34 * cRatio + 0.30 * tRatio;
  const geoMean = Math.cbrt(dRatio * cRatio * tRatio);
  const stumblePenalty = Math.min(6, Math.max(0, input.stumbles ?? 0) * 2);
  const raw = (0.4 * weighted + 0.6 * geoMean) * 100 - stumblePenalty;
  return Math.max(0, Math.min(99, Math.round(raw)));
}

// Secret ∞/100 sticker unlocks exclusively upon reaching at least 800 Chuchacoins in a run
export function qualifiesForInfinitoSticker(input: InfinitoCheckInputs): boolean {
  return input.collectedCoins >= 800;
}

// Secret 67/100: unlocks strictly when final calculated score is exact 67
export function qualifiesForSecret67Sticker(input: Secret67CheckInputs): boolean {
  if (input.isInfinito) return false;
  return Math.round(input.score0To100) === 67;
}

export interface StickerGradeInfo {
  stickerId: StickerId;
  score: number;
  bucket: number;
  imageUrl: string;
  rankLabel: string;
  classification: UaneClassification;
  quote: string;
  explanation: string;
  isInfinito: boolean;
}

export function getStickerInfoForScore(
  score0To100: number,
  isInfinito = false,
): StickerGradeInfo {
  // Always preserve the exact integer score (e.g. 67 stays 67, never 60)
  const clamped = Math.max(0, Math.min(100, Math.round(score0To100)));
  const bucket = Math.min(100, Math.floor(clamped / 10) * 10);
  const stickerId: StickerId = isInfinito ? 'infinito' : (String(bucket) as StickerId);
  const entry =
    STICKER_CATALOG.find((s) => s.id === stickerId) ?? STICKER_CATALOG[0];

  // If the exact grade is 67, show the 67/100 artwork and custom phrase instead of the 60/100 default quote
  const isExactSecret67 = !isInfinito && clamped === 67;
  const imageUrl = isExactSecret67 ? SECRET_67_STICKER.imageUrl : entry.imageUrl;
  const quote = isExactSecret67 ? SECRET_67_EXACT_QUOTE : entry.quote;

  return {
    stickerId,
    score: clamped,
    bucket,
    imageUrl,
    rankLabel: entry.rankLabel,
    classification: isInfinito ? 'Aprobado' : getUaneClassification(clamped),
    quote,
    explanation: entry.explanation,
    isInfinito,
  };
}

export function getUnlockedStickerPhraseIds(unlockedStickers: readonly StickerId[]): string[] {
  const set = new Set<string>();
  for (const id of unlockedStickers) {
    const entry = STICKER_CATALOG.find((s) => s.id === id);
    if (entry) set.add(entry.phraseId);
  }
  return Array.from(set);
}

// Construction Pricing & Zone Progression Pure Rules
export function getUpgradeStagePrice(basePrice: number, targetStage: number): number {
  if (targetStage < 1 || targetStage > MAX_BUILDING_STAGE) return 0;
  const mult = STAGE_PRICE_MULTIPLIERS[targetStage - 1];
  return Math.round((basePrice * mult) / 10) * 10;
}

export function getBuildingStage(save: SaveData, buildingId: string): number {
  const raw = save.buildingStages[buildingId] ?? 0;
  return Math.max(0, Math.min(MAX_BUILDING_STAGE, Math.floor(raw)));
}

export function getZoneProgress(
  zoneId: ScenarioId,
  buildingStages: Record<string, number>,
): ZoneProgressInfo {
  const buildings = ZONE_BUILDINGS[zoneId];
  let completedStages = 0;
  for (const b of buildings) {
    const stage = Math.max(0, Math.min(MAX_BUILDING_STAGE, Math.floor(buildingStages[b.id] ?? 0)));
    completedStages += stage;
  }
  const totalStages = BUILDINGS_PER_ZONE * MAX_BUILDING_STAGE;
  return {
    zoneId,
    completedStages,
    totalStages,
    percentage: Math.round((completedStages / totalStages) * 100),
    isComplete: completedStages >= totalStages,
  };
}

export interface PurchaseBuildingResult {
  success: boolean;
  reason?: 'max_stage' | 'insufficient_coins' | 'invalid_building';
  save: SaveData;
  newStage: number;
  pricePaid: number;
  completedBuilding: boolean;
  completedZone: boolean;
  unlockedNextScenario: ScenarioId | null;
}

export function purchaseBuildingStage(
  save: SaveData,
  zoneId: ScenarioId,
  buildingId: string,
): PurchaseBuildingResult {
  const buildings = ZONE_BUILDINGS[zoneId];
  const spec: BuildingSpec | undefined = buildings.find((b) => b.id === buildingId);
  if (!spec) {
    return {
      success: false,
      reason: 'invalid_building',
      save,
      newStage: 0,
      pricePaid: 0,
      completedBuilding: false,
      completedZone: false,
      unlockedNextScenario: null,
    };
  }

  const currentStage = getBuildingStage(save, buildingId);
  if (currentStage >= MAX_BUILDING_STAGE) {
    return {
      success: false,
      reason: 'max_stage',
      save,
      newStage: currentStage,
      pricePaid: 0,
      completedBuilding: false,
      completedZone: false,
      unlockedNextScenario: null,
    };
  }

  const nextStage = currentStage + 1;
  const price = getUpgradeStagePrice(spec.basePrice, nextStage);
  if (save.chuchacoins < price) {
    return {
      success: false,
      reason: 'insufficient_coins',
      save,
      newStage: currentStage,
      pricePaid: price,
      completedBuilding: false,
      completedZone: false,
      unlockedNextScenario: null,
    };
  }

  const nextStages: Record<string, number> = {
    ...save.buildingStages,
    [buildingId]: nextStage,
  };
  const progress = getZoneProgress(zoneId, nextStages);
  const completedZones = new Set<ScenarioId>(save.completedZones);
  const unlockedScenarios = new Set<ScenarioId>(save.unlockedScenarios);
  let unlockedNextScenario: ScenarioId | null = null;
  let completedZone = false;

  if (progress.isComplete) {
    if (!completedZones.has(zoneId)) {
      completedZones.add(zoneId);
      completedZone = true;
    }
    const nextZone = getNextScenarioId(zoneId);
    if (nextZone && !unlockedScenarios.has(nextZone)) {
      unlockedScenarios.add(nextZone);
      unlockedNextScenario = nextZone;
    }
  }

  return {
    success: true,
    save: {
      ...save,
      chuchacoins: Math.max(0, save.chuchacoins - price),
      buildingStages: nextStages,
      completedZones: Array.from(completedZones),
      unlockedScenarios: Array.from(unlockedScenarios),
    },
    newStage: nextStage,
    pricePaid: price,
    completedBuilding: nextStage === MAX_BUILDING_STAGE,
    completedZone,
    unlockedNextScenario,
  };
}

export interface SlideState {
  slideTimer: number;
  cooldownTimer: number;
}

export function canTriggerSlide(state: SlideState): boolean {
  return state.slideTimer <= 0 && state.cooldownTimer <= 0;
}

export function startSlide(state: SlideState): SlideState {
  if (!canTriggerSlide(state)) return state;
  return { slideTimer: SLIDE_DURATION, cooldownTimer: 0 };
}

export function tickSlideState(state: SlideState, dt: number): SlideState {
  let { slideTimer, cooldownTimer } = state;
  if (slideTimer > 0) {
    const nextSlide = slideTimer - dt;
    if (nextSlide <= 0) {
      slideTimer = 0;
      cooldownTimer = SLIDE_COOLDOWN;
    } else {
      slideTimer = nextSlide;
    }
  } else if (cooldownTimer > 0) {
    cooldownTimer = Math.max(0, cooldownTimer - dt);
  }
  return { slideTimer, cooldownTimer };
}

export function shouldSpawnEl100AerialCoins(el100RemainingSeconds: number): boolean {
  return el100RemainingSeconds > EL_100_COIN_CUTOFF_SECONDS;
}

export function getPlayerBounds(x: number, y: number, isSliding: boolean): Box3Bounds {
  const halfWidth = 0.36;
  const halfDepth = 0.32;
  const height = isSliding ? 0.72 : 1.72;
  return {
    minX: x - halfWidth,
    maxX: x + halfWidth,
    minY: y,
    maxY: y + height,
    minZ: -halfDepth,
    maxZ: halfDepth,
  };
}

export function getObstacleBounds(
  lane: LaneIndex,
  z: number,
  type: ObstacleType,
  elevatedLength = 18,
  baseY = 0,
  rampLength = DEFAULT_RAMP_LENGTH,
): Box3Bounds {
  const x = LANE_X[lane];
  switch (type) {
    case 'log':
      return {
        minX: x - 0.78,
        maxX: x + 0.78,
        minY: baseY,
        maxY: baseY + 0.78,
        minZ: z - 0.34,
        maxZ: z + 0.34,
      };
    case 'cone':
      return {
        minX: x - 0.32,
        maxX: x + 0.32,
        minY: baseY,
        maxY: baseY + 0.84,
        minZ: z - 0.32,
        maxZ: z + 0.32,
      };
    case 'box':
      return {
        minX: x - 0.52,
        maxX: x + 0.52,
        minY: baseY,
        maxY: baseY + 1.0,
        minZ: z - 0.48,
        maxZ: z + 0.48,
      };
    case 'bench':
      return {
        minX: x - 0.70,
        maxX: x + 0.70,
        minY: baseY,
        maxY: baseY + 0.86,
        minZ: z - 0.40,
        maxZ: z + 0.40,
      };
    case 'barrier':
      return {
        minX: x - 0.76,
        maxX: x + 0.76,
        minY: baseY + 0.94,
        maxY: baseY + 2.02,
        minZ: z - 0.24,
        maxZ: z + 0.24,
      };
    case 'desk':
      return {
        minX: x - 0.70,
        maxX: x + 0.70,
        minY: baseY,
        maxY: baseY + 2.12,
        minZ: z - 0.52,
        maxZ: z + 0.52,
      };
    case 'truck':
      return {
        minX: x - 0.80,
        maxX: x + 0.80,
        minY: baseY,
        maxY: baseY + TRUCK_HEIGHT,
        minZ: z - TRUCK_LENGTH * 0.5,
        maxZ: z + TRUCK_LENGTH * 0.5,
      };
    case 'tree_ramp': {
      const halfRamp = Math.max(2.0, rampLength * 0.5);
      return {
        minX: x - 0.85,
        maxX: x + 0.85,
        minY: 0,
        maxY: Math.max(ELEVATED_DECK_Y, baseY),
        minZ: z - halfRamp,
        maxZ: z + halfRamp,
      };
    }
    case 'tree_deck':
      return {
        minX: x - 0.88,
        maxX: x + 0.88,
        minY: 0,
        maxY: baseY > 0 ? baseY : ELEVATED_DECK_Y,
        minZ: z - elevatedLength,
        maxZ: z,
      };
  }
}

export function boxesIntersect(a: Box3Bounds, b: Box3Bounds): boolean {
  return (
    a.minX <= b.maxX &&
    a.maxX >= b.minX &&
    a.minY <= b.maxY &&
    a.maxY >= b.minY &&
    a.minZ <= b.maxZ &&
    a.maxZ >= b.minZ
  );
}

export function boundsOverlapWithPadding(
  a: Box3Bounds,
  b: Box3Bounds,
  padX = 0.08,
  padY = 0.08,
  padZ = 0.9,
): boolean {
  return (
    a.minX - padX <= b.maxX &&
    a.maxX + padX >= b.minX &&
    a.minY - padY <= b.maxY &&
    a.maxY + padY >= b.minY &&
    a.minZ - padZ <= b.maxZ &&
    a.maxZ + padZ >= b.minZ
  );
}

export function getRampSurfaceYAtProgress(startY: number, endY: number, progress: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  return startY + (endY - startY) * clamped;
}

export interface CoinCoord {
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
}

// Places coins cleanly along ascending or descending ramp slopes
export function computeRampCoinPositions(
  lane: LaneIndex,
  centerZ: number,
  rampLength: number,
  startY: number,
  endY: number,
  count = 4,
): CoinCoord[] {
  const out: CoinCoord[] = [];
  const x = LANE_X[lane];
  const halfLen = rampLength * 0.5;
  for (let i = 0; i < count; i++) {
    const progress = (i + 0.5) / count;
    const z = centerZ + halfLen - progress * rampLength;
    const y = getRampSurfaceYAtProgress(startY, endY, progress) + 0.78;
    out.push({ lane, x, y, z });
  }
  return out;
}

// Parabolic jump arc over a log ('tronco') aligned with JUMP_VELOCITY=13.6, GRAVITY=34.0
export function computeLogJumpCoinArc(
  lane: LaneIndex,
  logZ: number,
  speed: number,
  baseY = 0,
): CoinCoord[] {
  const x = LANE_X[lane];
  const arcSpanZ = Math.max(5.6, Math.min(14.5, speed * 0.62));
  const peakOffset = 2.25; // player feet peak at 2.72m; player center reaches 3.57m
  const us = [0.18, 0.34, 0.5, 0.66, 0.82];
  return us.map((u) => ({
    lane,
    x,
    y: baseY + 0.95 + 4 * peakOffset * u * (1 - u),
    z: logZ + (0.5 - u) * arcSpanZ,
  }));
}

// Guides the player cleanly into ramp entrances with ground coin trails
export function computeRampLeadInCoins(
  lane: LaneIndex,
  rampCenterZ: number,
  rampLength: number,
  count = 4,
): CoinCoord[] {
  const out: CoinCoord[] = [];
  const x = LANE_X[lane];
  const entranceZ = rampCenterZ + rampLength * 0.5 + 1.8;
  for (let i = 0; i < count; i++) {
    out.push({
      lane,
      x,
      y: 0.78,
      z: entranceZ + i * 1.9,
    });
  }
  return out;
}

// Curved roof coin arc connecting two parallel UANE trucks in adjacent lanes
export function computeDoubleTruckArcCoins(
  fromLane: LaneIndex,
  toLane: LaneIndex,
  truckCenterZ: number,
): CoinCoord[] {
  const startX = LANE_X[fromLane];
  const endX = LANE_X[toLane];
  const steps = [0.15, 0.38, 0.62, 0.85];
  return steps.map((u, idx) => ({
    lane: u < 0.5 ? fromLane : toLane,
    x: startX + (endX - startX) * u,
    y: TRUCK_HEIGHT + 0.85 + Math.sin(u * Math.PI) * 1.45,
    z: truckCenterZ + TRUCK_LENGTH * 0.28 - idx * 1.85,
  }));
}

// Side ground coin trail running cleanly alongside a UANE truck
export function computeTruckSideCoins(
  lane: LaneIndex,
  truckCenterZ: number,
  truckLength = TRUCK_LENGTH,
): CoinCoord[] {
  const x = LANE_X[lane];
  const count = 4;
  const startZ = truckCenterZ + truckLength * 0.36;
  const stepZ = (truckLength * 0.72) / (count - 1);
  return Array.from({ length: count }, (_, idx) => ({
    lane,
    x,
    y: 0.82,
    z: startZ - idx * stepZ,
  }));
}

export function pickRampLength(rng: () => number = Math.random): number {
  const roll = rng();
  if (roll < 0.30) return SHORT_RAMP_LENGTH;
  if (roll < 0.70) return DEFAULT_RAMP_LENGTH;
  return LONG_RAMP_LENGTH;
}

// Chooses the next coin lane cleanly without jumping across disconnected lanes in one pattern
export function chooseProgressiveCoinLane(
  currentLane: LaneIndex,
  candidateLanes: readonly LaneIndex[],
  rng: () => number = Math.random,
): LaneIndex {
  const unique = Array.from(new Set(candidateLanes)) as LaneIndex[];
  if (unique.length === 0) return currentLane;
  const smooth = unique.filter((l) => Math.abs(l - currentLane) <= 1);
  const pool = smooth.length > 0 ? smooth : unique;
  if (pool.length === 1) return pool[0];
  // Prefer a gentle ±1 shift rather than staying pinned forever when an adjacent safe lane is available
  const adjacent = pool.filter((l) => l !== currentLane);
  if (adjacent.length > 0 && rng() < 0.65) {
    return adjacent[Math.floor(rng() * adjacent.length)] as LaneIndex;
  }
  return pool[Math.floor(rng() * pool.length)] as LaneIndex;
}

// Generates long, continuous, variable-length elevated road tracks across 1, 2, or 3 parallel lanes
// Never places an immediate climb directly after a descent (clean post-descent separation is enforced)
export function generateRampRouteSpecs(
  lanesOrSingle: LaneIndex | readonly LaneIndex[],
  difficultyTime: number,
  rng: () => number = Math.random,
): SpawnedObstacleSpec[] {
  const targetLanes: LaneIndex[] = Array.isArray(lanesOrSingle)
    ? (Array.from(new Set(lanesOrSingle)).sort((a, b) => a - b) as LaneIndex[])
    : [lanesOrSingle as LaneIndex];
  const rLen = pickRampLength(rng);
  const roll = rng();

  // Variant 1: Two-tier continuous ascending elevated track + smooth step-down descent (no ground touch in the middle)
  if (difficultyTime > 38 && roll < 0.34) {
    const d1 = Math.round(16 + rng() * 10);
    const d2 = Math.round(16 + rng() * 12);
    const rLenTop = pickRampLength(rng);
    const specs: SpawnedObstacleSpec[] = [];
    for (let li = 0; li < targetLanes.length; li++) {
      const lane = targetLanes[li];
      specs.push(
        { lane, type: 'tree_ramp', zOffset: 0, startY: 0, endY: ELEVATED_DECK_Y, rampLength: rLen },
        { lane, type: 'tree_deck', zOffset: -rLen * 0.5, elevatedLength: d1, baseY: ELEVATED_DECK_Y },
        {
          lane,
          type: 'tree_ramp',
          zOffset: -rLen * 0.5 - d1 - rLenTop * 0.5,
          startY: ELEVATED_DECK_Y,
          endY: ELEVATED_DECK_Y_2,
          rampLength: rLenTop,
        },
        {
          lane,
          type: 'tree_deck',
          zOffset: -rLen * 0.5 - d1 - rLenTop,
          elevatedLength: d2,
          baseY: ELEVATED_DECK_Y_2,
        },
        {
          lane,
          type: 'tree_ramp',
          zOffset: -rLen * 0.5 - d1 - rLenTop - d2 - rLenTop * 0.5,
          startY: ELEVATED_DECK_Y_2,
          endY: ELEVATED_DECK_Y,
          rampLength: rLenTop,
        },
        {
          lane,
          type: 'tree_ramp',
          zOffset: -rLen * 0.5 - d1 - rLenTop - d2 - rLenTop * 1.5,
          startY: ELEVATED_DECK_Y,
          endY: 0,
          rampLength: rLen,
        },
      );
      if (targetLanes.length === 1 && rng() < 0.55) {
        specs.push({
          lane,
          type: 'log',
          zOffset: -rLen * 0.5 - d1 * 0.5,
          baseY: ELEVATED_DECK_Y,
        });
      } else if (targetLanes.length > 1 && li === 0 && rng() < 0.5) {
        specs.push({
          lane,
          type: 'log',
          zOffset: -rLen * 0.5 - d1 - rLenTop - d2 * 0.5,
          baseY: ELEVATED_DECK_Y_2,
        });
      }
    }
    return specs;
  }

  // Variant 2: Two elevated sections separated by a WIDE flat recovery road (>= 18m after landing, never tight back-to-back)
  if (difficultyTime > 20 && roll < 0.64) {
    const dLen1 = Math.round(16 + rng() * 10);
    const dLen2 = Math.round(16 + rng() * 12);
    const flatGapBetweenRamps = Math.round(18 + rng() * 6);
    const rLen2 = pickRampLength(rng);
    const secondStartZ = -rLen * 0.5 - dLen1 - rLen - flatGapBetweenRamps - rLen2 * 0.5;
    const specs: SpawnedObstacleSpec[] = [];
    for (let li = 0; li < targetLanes.length; li++) {
      const lane = targetLanes[li];
      specs.push(
        { lane, type: 'tree_ramp', zOffset: 0, startY: 0, endY: ELEVATED_DECK_Y, rampLength: rLen },
        { lane, type: 'tree_deck', zOffset: -rLen * 0.5, elevatedLength: dLen1, baseY: ELEVATED_DECK_Y },
        {
          lane,
          type: 'tree_ramp',
          zOffset: -rLen * 0.5 - dLen1 - rLen * 0.5,
          startY: ELEVATED_DECK_Y,
          endY: 0,
          rampLength: rLen,
        },
        {
          lane,
          type: 'tree_ramp',
          zOffset: secondStartZ,
          startY: 0,
          endY: ELEVATED_DECK_Y,
          rampLength: rLen2,
        },
        {
          lane,
          type: 'tree_deck',
          zOffset: secondStartZ - rLen2 * 0.5,
          elevatedLength: dLen2,
          baseY: ELEVATED_DECK_Y,
        },
        {
          lane,
          type: 'tree_ramp',
          zOffset: secondStartZ - rLen2 * 0.5 - dLen2 - rLen2 * 0.5,
          startY: ELEVATED_DECK_Y,
          endY: 0,
          rampLength: rLen2,
        },
      );
    }
    return specs;
  }

  // Variant 3: Continuous elevated track with varied length (16–44m) + smooth descent ramp
  const dLen = Math.round(16 + rng() * 28);
  const specs: SpawnedObstacleSpec[] = [];
  for (let li = 0; li < targetLanes.length; li++) {
    const lane = targetLanes[li];
    specs.push(
      { lane, type: 'tree_ramp', zOffset: 0, startY: 0, endY: ELEVATED_DECK_Y, rampLength: rLen },
      { lane, type: 'tree_deck', zOffset: -rLen * 0.5, elevatedLength: dLen, baseY: ELEVATED_DECK_Y },
      {
        lane,
        type: 'tree_ramp',
        zOffset: -rLen * 0.5 - dLen - rLen * 0.5,
        startY: ELEVATED_DECK_Y,
        endY: 0,
        rampLength: rLen,
      },
    );
    if (difficultyTime > 26 && targetLanes.length === 1 && rng() < 0.55) {
      specs.push({
        lane,
        type: 'log',
        zOffset: -rLen * 0.5 - dLen * (dLen >= 32 ? 0.36 : 0.5),
        baseY: ELEVATED_DECK_Y,
      });
    } else if (difficultyTime > 28 && targetLanes.length > 1 && li === targetLanes.length - 1 && rng() < 0.45) {
      specs.push({
        lane,
        type: 'log',
        zOffset: -rLen * 0.5 - dLen * 0.55,
        baseY: ELEVATED_DECK_Y,
      });
    }
  }
  return specs;
}

// Demanding, progressive obstacle pattern generator: brisk from the start, intense & varied later
export function generateObstaclePattern(
  elapsedRunSeconds: number,
  rng: () => number = Math.random,
  scenarioId: ScenarioId = 'ruta_uane',
  _sinEnfoqueActive = false,
  allowRamps = true,
): SpawnedObstacleSpec[] {
  const lanes: LaneIndex[] = [0, 1, 2];
  const openLane = lanes[Math.floor(rng() * 3)] as LaneIndex;
  const blockedLanes = lanes.filter((l) => l !== openLane);

  const scenario = getScenarioConfig(scenarioId);
  const difficultyTime = elapsedRunSeconds + (scenario.order - 1) * 18;

  // Periodic Truck formations (1 truck, 2 simultaneous trucks, or 2-3 trucks with optional walkable roof ramps)
  const allowTruckFormation = difficultyTime > 4 && rng() < Math.min(0.32, 0.16 + difficultyTime / 280);
  if (allowTruckFormation) {
    const truckRoll = rng();
    // 3-lane truck wall — ONLY when ramps are unlocked (never during post-descent ramp cooldown)
    if (allowRamps && difficultyTime > 20 && truckRoll < 0.24) {
      const rampCountRoll = rng();
      const rampLanes: LaneIndex[] =
        rampCountRoll < 0.5
          ? [lanes[Math.floor(rng() * 3)] as LaneIndex]
          : rampCountRoll < 0.85
            ? (rng() < 0.5 ? [0, 1] : [1, 2])
            : [0, 1, 2];
      const rampLen = pickRampLength(rng);
      const truckZOffset = -rampLen * 0.5 - TRUCK_LENGTH * 0.5;
      const specs: SpawnedObstacleSpec[] = rampLanes.map((rl) => ({
        lane: rl,
        type: 'tree_ramp' as const,
        zOffset: 0,
        startY: 0,
        endY: TRUCK_HEIGHT,
        rampLength: rampLen,
      }));
      for (const lane of lanes) {
        specs.push({
          lane,
          type: 'truck',
          zOffset: truckZOffset,
          walkableRoof: rampLanes.includes(lane),
        });
      }
      return specs;
    }

    // 2 trucks simultaneously in 2 lanes (leaving 1 lane open or with ramp on 1-2 trucks)
    if (truckRoll < 0.72) {
      const rampOnTrucks = allowRamps && rng() < 0.48;
      const specs: SpawnedObstacleSpec[] = [];
      if (rampOnTrucks) {
        const rampLen = pickRampLength(rng);
        const truckZOffset = -rampLen * 0.5 - TRUCK_LENGTH * 0.5;
        const rampBoth = rng() < 0.45;
        const rampTargets = rampBoth ? blockedLanes : [blockedLanes[0]];
        for (const rLane of rampTargets) {
          specs.push({
            lane: rLane,
            type: 'tree_ramp',
            zOffset: 0,
            startY: 0,
            endY: TRUCK_HEIGHT,
            rampLength: rampLen,
          });
        }
        for (const tLane of blockedLanes) {
          specs.push({
            lane: tLane,
            type: 'truck',
            zOffset: truckZOffset,
            walkableRoof: rampTargets.includes(tLane),
          });
        }
      } else {
        for (const lane of blockedLanes) {
          specs.push({
            lane,
            type: 'truck',
            zOffset: -TRUCK_LENGTH * 0.5,
            walkableRoof: false,
          });
        }
      }
      return specs;
    }

    // Single truck in 1 lane + optional ground obstacle on the other blocked lane
    const truckLane = blockedLanes[0];
    const otherBlocked = blockedLanes[1];
    const specs: SpawnedObstacleSpec[] = [
      { lane: truckLane, type: 'truck', zOffset: -TRUCK_LENGTH * 0.5, walkableRoof: false },
    ];
    if (otherBlocked !== undefined && rng() < 0.6) {
      const sideRoll = rng();
      const sideType: ObstacleType = sideRoll < 0.38 ? 'log' : sideRoll < 0.7 ? 'barrier' : 'bench';
      specs.push({ lane: otherBlocked, type: sideType, zOffset: -2.5 });
    }
    return specs;
  }

  // Periodic Elevated Tree & Ramp Route (1, 2, or 3 parallel lanes; strictly blocked during rampCooldownMeters)
  const allowTreeRoute = allowRamps && difficultyTime > 4 && rng() < 0.30;
  if (allowTreeRoute) {
    const parallelRoll = rng();
    let routeLanes: LaneIndex[];
    if (parallelRoll < 0.45) {
      routeLanes = [blockedLanes[Math.floor(rng() * blockedLanes.length)] as LaneIndex];
    } else if (parallelRoll < 0.80) {
      const pairRoll = rng();
      routeLanes = pairRoll < 0.42 ? [0, 1] : pairRoll < 0.84 ? [1, 2] : [0, 2];
    } else {
      routeLanes = [0, 1, 2];
    }

    const specs = generateRampRouteSpecs(routeLanes, difficultyTime, rng);
    const remainingBlocked = blockedLanes.filter((l) => !routeLanes.includes(l));
    const otherBlocked = remainingBlocked[0];
    if (rng() < 0.55 && otherBlocked !== undefined) {
      const sideRoll = rng();
      const sideType: ObstacleType = sideRoll < 0.4 ? 'log' : sideRoll < 0.7 ? 'barrier' : 'bench';
      specs.push({ lane: otherBlocked, type: sideType, zOffset: -4 });
    }
    return specs;
  }

  // Multi-lane pressure right from the opening seconds while preserving a passable path
  const allowDoubleBlock = rng() < Math.min(0.78, 0.36 + difficultyTime / 140);
  const allowFullJumpOrSlideRow =
    difficultyTime > 16 && rng() < Math.min(0.36, 0.08 + (difficultyTime - 16) / 140);

  if (allowFullJumpOrSlideRow) {
    const rowRoll = rng();
    const verticalType: ObstacleType =
      rowRoll < 0.45 ? 'log' : rowRoll < 0.78 ? 'barrier' : 'bench';
    return lanes.map((lane) => ({ lane, type: verticalType, zOffset: 0 }));
  }

  const pickType = (): ObstacleType => {
    const roll = rng();
    if (difficultyTime < 10) {
      if (roll < 0.3) return 'log';
      if (roll < 0.52) return 'cone';
      if (roll < 0.7) return 'box';
      if (roll < 0.85) return 'bench';
      return 'barrier';
    }
    if (roll < 0.28) return 'log';
    if (roll < 0.42) return 'cone';
    if (roll < 0.56) return 'box';
    if (roll < 0.7) return 'bench';
    if (roll < 0.85) return 'barrier';
    return 'desk';
  };

  if (allowDoubleBlock) {
    return blockedLanes.map((lane, idx) => ({
      lane,
      type: idx === 0 && rng() < 0.4 ? 'log' : pickType(),
      zOffset: 0,
    }));
  }

  const chosenLane = blockedLanes[Math.floor(rng() * blockedLanes.length)] as LaneIndex;
  return [{ lane: chosenLane, type: pickType(), zOffset: 0 }];
}

export function canUnlockSkin(save: SaveData, skinId: SkinId): boolean {
  if (save.unlockedSkins.includes(skinId)) return false;
  const item = CATALOG_ITEMS.find((s) => s.skinId === skinId);
  if (!item) return false;
  return save.chuchacoins >= item.price;
}

export function equipOrBuyCatalogItem(save: SaveData, skinId: SkinId): SaveData {
  const item = CATALOG_ITEMS.find((s) => s.skinId === skinId);
  if (!item) return save;

  const equipOnSave = (base: SaveData): SaveData => {
    if (item.characterId === 'chevo') {
      return { ...base, selectedCharacter: 'chevo', selectedChevoSkin: item.skinId };
    }
    return { ...base, selectedCharacter: item.characterId as CharacterId };
  };

  if (save.unlockedSkins.includes(skinId)) {
    return equipOnSave(save);
  }
  if (save.chuchacoins < item.price) {
    return save;
  }
  return equipOnSave({
    ...save,
    chuchacoins: Math.max(0, save.chuchacoins - item.price),
    unlockedSkins: [...save.unlockedSkins, skinId],
  });
}

export function pickChevoPhrase(
  lastIndex: number,
  rng: () => number = Math.random,
): { phrase: string; index: number } {
  if (CHEVO_PHRASES.length <= 1) {
    return { phrase: CHEVO_PHRASES[0] ?? '', index: 0 };
  }
  let idx = Math.floor(rng() * CHEVO_PHRASES.length);
  if (idx === lastIndex) {
    idx = (idx + 1) % CHEVO_PHRASES.length;
  }
  return { phrase: CHEVO_PHRASES[idx], index: idx };
}

export function buildBestRunRecordFromStats(
  stats: Pick<
    RunStats,
    | 'runId'
    | 'distance'
    | 'collectedCoins'
    | 'score0To100'
    | 'isInfinito'
    | 'stickerId'
    | 'stickerImage'
    | 'stickerRankLabel'
    | 'durationSeconds'
    | 'scenarioId'
  >,
  achievedAt: string = new Date().toISOString(),
): BestRunRecord {
  return {
    runId: stats.runId,
    distance: Math.max(0, Math.floor(stats.distance)),
    coins: Math.max(0, Math.floor(stats.collectedCoins)),
    score0To100: Math.max(0, Math.min(100, Math.round(stats.score0To100))),
    isInfinito: Boolean(stats.isInfinito),
    stickerId: stats.stickerId,
    stickerImage: stats.stickerImage,
    stickerRankLabel: stats.stickerRankLabel,
    durationSeconds: Math.max(0, Math.round(stats.durationSeconds)),
    scenarioId: stats.scenarioId,
    achievedAt,
  };
}

export function pickWinningBestRunRecord(
  a: BestRunRecord | undefined,
  b: BestRunRecord | undefined,
  resolvedBestDistance: number,
): BestRunRecord | undefined {
  if (!a && !b) return undefined;
  if (!a) return b;
  if (!b) return a;
  if (a.distance !== b.distance) return a.distance > b.distance ? a : b;
  if (a.score0To100 !== b.score0To100) return a.score0To100 > b.score0To100 ? a : b;
  if (a.coins !== b.coins) return a.coins > b.coins ? a : b;
  return a.distance >= resolvedBestDistance ? a : b;
}

// Reconcile local offline save and server profile save without duplicating coins or losing building stages
export function mergeSaveProgress(localSave: SaveData, remoteSave: SaveData): SaveData {
  const unlockedSkins = Array.from(
    new Set<SkinId>([...remoteSave.unlockedSkins, ...localSave.unlockedSkins, 'chevo_clasico']),
  );

  const mergedStages: Record<string, number> = {};
  const allBuildingIds = Object.values(ZONE_BUILDINGS)
    .flat()
    .map((b) => b.id);
  for (const id of allBuildingIds) {
    const lVal = Math.max(0, Math.min(MAX_BUILDING_STAGE, localSave.buildingStages[id] ?? 0));
    const rVal = Math.max(0, Math.min(MAX_BUILDING_STAGE, remoteSave.buildingStages[id] ?? 0));
    const best = Math.max(lVal, rVal);
    if (best > 0) mergedStages[id] = best;
  }

  const completedZones: ScenarioId[] = [];
  const unlockedScenarios = new Set<ScenarioId>(['ruta_uane']);
  for (const sc of SCENARIOS_CATALOG) {
    const zp = getZoneProgress(sc.id, mergedStages);
    if (zp.isComplete) {
      completedZones.push(sc.id);
      const next = getNextScenarioId(sc.id);
      if (next) unlockedScenarios.add(next);
    }
  }
  for (const sc of remoteSave.unlockedScenarios) unlockedScenarios.add(sc);
  for (const sc of localSave.unlockedScenarios) unlockedScenarios.add(sc);

  const localTime = Date.parse(localSave.updatedAt ?? '') || 0;
  const remoteTime = Date.parse(remoteSave.updatedAt ?? '') || 0;
  const latest = remoteTime >= localTime ? remoteSave : localSave;
  const bestDistance = Math.max(remoteSave.bestDistance, localSave.bestDistance);
  const bestRunRecord = pickWinningBestRunRecord(
    remoteSave.bestRunRecord,
    localSave.bestRunRecord,
    bestDistance,
  );

  return {
    ...latest,
    chuchacoins: Math.max(remoteSave.chuchacoins, localSave.chuchacoins),
    bestDistance,
    bestScore0To100: Math.max(remoteSave.bestScore0To100, localSave.bestScore0To100),
    lastScore0To100: latest.lastScore0To100,
    bestRunRecord,
    unlockedSkins,
    buildingStages: mergedStages,
    completedZones,
    unlockedScenarios: Array.from(unlockedScenarios),
    claimedMilestones: Array.from(
      new Set([...remoteSave.claimedMilestones, ...localSave.claimedMilestones]),
    ),
    unlockedPhrases: Array.from(
      new Set([...(remoteSave.unlockedPhrases ?? []), ...(localSave.unlockedPhrases ?? [])]),
    ),
    unlockedStickers: Array.from(
      new Set<StickerId>([
        ...(remoteSave.unlockedStickers ?? []),
        ...(localSave.unlockedStickers ?? []),
      ]),
    ),
    unlockedPrintedStickers: Array.from(
      new Set<PrintedStickerId>([
        ...(remoteSave.unlockedPrintedStickers ?? []),
        ...(localSave.unlockedPrintedStickers ?? []),
      ]),
    ),
    unlockedSecret67: Boolean(remoteSave.unlockedSecret67 || localSave.unlockedSecret67),
    unlockedStickerPhrases: Array.from(
      new Set([
        ...(remoteSave.unlockedStickerPhrases ?? []),
        ...(localSave.unlockedStickerPhrases ?? []),
      ]),
    ),
    hasSeenStickerUpdateIntro: Boolean(
      remoteSave.hasSeenStickerUpdateIntro || localSave.hasSeenStickerUpdateIntro,
    ),
    hasSeenChevoObjetosIntro: Boolean(
      remoteSave.hasSeenChevoObjetosIntro ||
        localSave.hasSeenChevoObjetosIntro ||
        remoteSave.confirmedUpdateVersions?.includes('chevoobjetos_v1') ||
        localSave.confirmedUpdateVersions?.includes('chevoobjetos_v1'),
    ),
    confirmedUpdateVersions: Array.from(
      new Set([
        ...(remoteSave.confirmedUpdateVersions ?? []),
        ...(localSave.confirmedUpdateVersions ?? []),
        ...(remoteSave.hasSeenChevoObjetosIntro || localSave.hasSeenChevoObjetosIntro
          ? ['chevoobjetos_v1']
          : []),
      ]),
    ),
    appliedResetVersions: Array.from(
      new Set([
        ...(remoteSave.appliedResetVersions ?? []),
        ...(localSave.appliedResetVersions ?? []),
      ]),
    ),
    vestidorNoticeVersion: Math.max(
      remoteSave.vestidorNoticeVersion ?? 0,
      localSave.vestidorNoticeVersion ?? 0,
    ),
    totalRuns: Math.max(remoteSave.totalRuns, localSave.totalRuns),
    powerBanksCollected: Math.max(remoteSave.powerBanksCollected, localSave.powerBanksCollected),
    el100Collected: Math.max(remoteSave.el100Collected, localSave.el100Collected),
    selectedScenario: unlockedScenarios.has(latest.selectedScenario)
      ? latest.selectedScenario
      : 'ruta_uane',
    lateralGallopEnabled:
      typeof latest.lateralGallopEnabled === 'boolean' ? latest.lateralGallopEnabled : true,
    updatedAt: new Date(Math.max(localTime, remoteTime, Date.now())).toISOString(),
  };
}

// =====================================================
// LATERAL HOP MOVEMENT (Visual hop + athletic bank while keeping collision physics clean)
// =====================================================
export interface LateralHopStepInput {
  active: boolean;
  timer: number;
  duration?: number;
  fromX: number;
  targetX: number;
  direction: -1 | 0 | 1;
  dt: number;
}

export interface LateralHopStepResult {
  active: boolean;
  timer: number;
  x: number;
  hopArc: number;
  progress: number;
  tilt: number;
  direction: -1 | 0 | 1;
}

export function computeLateralHopState(input: LateralHopStepInput): LateralHopStepResult {
  if (!input.active || input.direction === 0) {
    return {
      active: false,
      timer: 0,
      x: input.targetX,
      hopArc: 0,
      progress: 0,
      tilt: 0,
      direction: 0,
    };
  }

  const duration = Math.max(0.05, input.duration ?? LANE_HOP_DURATION);
  const nextTimer = Math.min(duration, Math.max(0, input.timer + Math.max(0, input.dt)));
  const progress = nextTimer / duration;
  // Snappy takeoff with smooth cushioned landing curve
  const easeX = 1 - Math.pow(1 - progress, 2.25);
  const x = input.fromX + (input.targetX - input.fromX) * easeX;
  const hopArc = Math.sin(progress * Math.PI);
  const finished = nextTimer >= duration - 1e-6;

  if (finished) {
    return {
      active: false,
      timer: 0,
      x: input.targetX,
      hopArc: 0,
      progress: 1,
      tilt: 0,
      direction: 0,
    };
  }

  return {
    active: true,
    timer: nextTimer,
    x,
    hopArc,
    progress,
    tilt: input.direction * hopArc,
    direction: input.direction,
  };
}

// =====================================================
// SIDE GALLOP KINEMATICS (CHEVODESPLAZAMIENTO pure biomechanics)
// =====================================================
export interface SideGallopPose {
  cycleU: number;
  pivotRotY: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotY: number;
  hopY: number;
  leadLegRotZ: number;
  trailLegRotZ: number;
  leadLegRotX: number;
  trailLegRotX: number;
  leadShinX: number;
  trailShinX: number;
  leadFootX: number;
  trailFootX: number;
  leadArm: [number, number, number];
  trailArm: [number, number, number];
  leadForearmX: number;
  trailForearmX: number;
}

export function computeSideGallopPose(
  runCycleDistance: number,
  side: -1 | 1,
): SideGallopPose {
  const rawU = (runCycleDistance * 0.22) % 1;
  const cycleU = rawU < 0 ? rawU + 1 : rawU;
  const theta = cycleU * Math.PI * 2;

  // Rhythmic airborne hop arc (peaks ~0.30m between supports; light forefoot bounce in stance)
  const hopWave = Math.max(0, Math.sin(theta - Math.PI * 0.55));
  const hopNorm = Math.pow(hopWave, 0.9);
  const stanceCushion = Math.abs(Math.sin(theta * 0.5)) * 0.032 * (1 - hopNorm);
  const hopY = hopNorm * 0.3 + stanceCushion;

  // Non-crossing gallop leg spreads in world travel plane (leadSpread - trailSpread >= 0.26 rad always):
  // - Lead leg steps wide forward along travel (+0.18..+0.66 rad) and lands first
  // - Trail leg closes briskly toward lead (-0.40..0.00 rad), pushes off into hop, and lands behind
  const leadSpread = 0.42 + 0.24 * Math.cos(theta - 0.45);
  const trailSpread = -0.2 + 0.2 * Math.cos(theta - 2.35);

  const leadLegRotZ = -side * leadSpread;
  const trailLegRotZ = -side * trailSpread;

  // Slightly flexed knees with dynamic airborne tuck & staggered landing preparation
  const leadLegRotX = -0.18 - hopNorm * 0.14;
  const trailLegRotX = -0.22 - hopNorm * 0.18;
  const leadShinX = 0.32 + hopNorm * 0.3;
  const trailShinX = 0.4 + hopNorm * 0.36;

  // Light ball-of-foot / raised-heel ankle pitch (> 0 drops toes slightly and keeps heels lifted)
  const pushDrive = Math.max(0, Math.sin(theta - 0.8));
  const leadFootX = 0.16 + hopNorm * 0.18;
  const trailFootX = 0.18 + pushDrive * 0.16 + hopNorm * 0.16;

  // Whole-body ~90deg sideways orientation (inverted: Left lane -> +X world, Right lane -> -X world)
  const pivotRotY = side * (Math.PI * 0.48);
  const torsoRotX = 0.07 + hopNorm * 0.03;
  const torsoRotY = 0;
  const torsoRotZ = side * (0.04 + hopNorm * 0.05);
  const headRotY = -side * 0.04;

  // Compact bent arms close to torso, subtly opening and lifting during the hop for balance
  const armOpen = 0.18 + hopNorm * 0.22;
  const armSwing = Math.sin(theta) * 0.15;
  const leadArm: [number, number, number] = [
    -0.28 - hopNorm * 0.26 + armSwing,
    0,
    -side * armOpen,
  ];
  const trailArm: [number, number, number] = [
    -0.18 - hopNorm * 0.24 - armSwing,
    0,
    side * armOpen,
  ];
  const leadForearmX = -1.08 - hopNorm * 0.14;
  const trailForearmX = -1.05 - hopNorm * 0.14;

  return {
    cycleU,
    pivotRotY,
    torsoRotX,
    torsoRotY,
    torsoRotZ,
    headRotY,
    hopY,
    leadLegRotZ,
    trailLegRotZ,
    leadLegRotX,
    trailLegRotX,
    leadShinX,
    trailShinX,
    leadFootX,
    trailFootX,
    leadArm,
    trailArm,
    leadForearmX,
    trailForearmX,
  };
}

// =====================================================
// VERSIONED UPDATE ANNOUNCEMENT & IDEMPOTENT RESET TRACKING
// =====================================================
export interface UpdateReleaseSpec {
  version: string;
  title: string;
  requiresAnnouncement: boolean;
  requiresReset: boolean;
}

export interface UpdateMetaRecord {
  confirmedUpdateVersions: string[];
  appliedResetVersions: string[];
  pendingResetVersion: string | null;
  updatedAt: string;
}

export const CHEVOOBJETOS_UPDATE_VERSION = 'chevoobjetos_v1';
export const CHEVOCORRECCION_UPDATE_VERSION = 'chevocorreccion_v1';
export const CHEVOSIMPLIFICACION_UPDATE_VERSION = 'chevosimplificacion_v1';
export const CHEVODESPLAZAMIENTO_UPDATE_VERSION = 'CHEVODESPLAZAMIENTO';
export const CHEVOMAPAS_CUENTAS_UPDATE_VERSION = 'CHEVOMAPAS Y CUENTAS';
export const CHEVOAJUSTE_UPDATE_VERSION = 'CHEVO_AJUSTE_V1';
export const ACTIVE_UPDATE_VERSION = CHEVOAJUSTE_UPDATE_VERSION;

export const UPDATE_RELEASES: readonly UpdateReleaseSpec[] = [
  {
    version: CHEVOOBJETOS_UPDATE_VERSION,
    title: 'CHEVOOBJETOS',
    requiresAnnouncement: true,
    requiresReset: false,
  },
  {
    version: CHEVOCORRECCION_UPDATE_VERSION,
    title: 'CHEVOCORRECCIÓN',
    requiresAnnouncement: false,
    requiresReset: false,
  },
  {
    version: CHEVOSIMPLIFICACION_UPDATE_VERSION,
    title: 'CHEVOSIMPLIFICACIÓN',
    requiresAnnouncement: false,
    requiresReset: false,
  },
  {
    version: CHEVODESPLAZAMIENTO_UPDATE_VERSION,
    title: 'CHEVODESPLAZAMIENTO',
    requiresAnnouncement: true,
    requiresReset: false,
  },
  {
    version: CHEVOMAPAS_CUENTAS_UPDATE_VERSION,
    title: 'CHEVOMAPAS Y CUENTAS',
    requiresAnnouncement: false,
    requiresReset: false,
  },
  {
    version: CHEVOAJUSTE_UPDATE_VERSION,
    title: 'ACTUALIZACIÓN DE AJUSTE',
    requiresAnnouncement: true,
    requiresReset: false,
  },
];

export function collectConfirmedVersions(
  save: Pick<SaveData, 'hasSeenChevoObjetosIntro' | 'confirmedUpdateVersions'>,
  meta?: Pick<UpdateMetaRecord, 'confirmedUpdateVersions'> | null,
): string[] {
  const set = new Set<string>([
    ...(save.confirmedUpdateVersions ?? []),
    ...(meta?.confirmedUpdateVersions ?? []),
  ]);
  if (save.hasSeenChevoObjetosIntro) {
    set.add(CHEVOOBJETOS_UPDATE_VERSION);
  }
  return Array.from(set);
}

export function collectAppliedResetVersions(
  save: Pick<SaveData, 'appliedResetVersions'>,
  meta?: Pick<UpdateMetaRecord, 'appliedResetVersions'> | null,
): string[] {
  return Array.from(
    new Set<string>([
      ...(save.appliedResetVersions ?? []),
      ...(meta?.appliedResetVersions ?? []),
    ]),
  );
}

export function getPendingUpdateAnnouncement(
  save: Pick<SaveData, 'hasSeenChevoObjetosIntro' | 'confirmedUpdateVersions'>,
  meta?: Pick<UpdateMetaRecord, 'confirmedUpdateVersions'> | null,
  releases: readonly UpdateReleaseSpec[] = UPDATE_RELEASES,
): UpdateReleaseSpec | null {
  const confirmed = new Set(collectConfirmedVersions(save, meta));
  for (let i = releases.length - 1; i >= 0; i--) {
    const rel = releases[i];
    if (rel.requiresAnnouncement && !confirmed.has(rel.version)) {
      return rel;
    }
  }
  return null;
}

export interface ConfirmUpdateResult {
  save: SaveData;
  meta: UpdateMetaRecord;
  didApplyReset: boolean;
}

export function confirmUpdateVersion(
  save: SaveData,
  version: string,
  meta?: UpdateMetaRecord | null,
  releases: readonly UpdateReleaseSpec[] = UPDATE_RELEASES,
  resetSaveBuilder?: (base: SaveData) => SaveData,
): ConfirmUpdateResult {
  const releaseIdx = releases.findIndex((r) => r.version === version);
  const release = releaseIdx >= 0 ? releases[releaseIdx] : undefined;
  const confirmedSet = new Set(collectConfirmedVersions(save, meta));
  confirmedSet.add(version);
  // Supersede earlier non-reset announcements when confirming a newer non-reset release
  if (release && !release.requiresReset) {
    for (let i = 0; i < releaseIdx; i++) {
      if (!releases[i].requiresReset) {
        confirmedSet.add(releases[i].version);
      }
    }
  }
  const confirmedUpdateVersions = Array.from(confirmedSet);

  const appliedResetSet = new Set(collectAppliedResetVersions(save, meta));
  const shouldExecuteReset = Boolean(
    release?.requiresReset && !appliedResetSet.has(version),
  );

  let nextSave = save;
  if (shouldExecuteReset) {
    nextSave = resetSaveBuilder ? resetSaveBuilder(save) : save;
    appliedResetSet.add(version);
  }

  const appliedResetVersions = Array.from(appliedResetSet);
  const nowIso = new Date().toISOString();

  nextSave = {
    ...nextSave,
    hasSeenStickerUpdateIntro:
      nextSave.hasSeenStickerUpdateIntro ||
      confirmedSet.has(CHEVOOBJETOS_UPDATE_VERSION),
    hasSeenChevoObjetosIntro:
      nextSave.hasSeenChevoObjetosIntro ||
      confirmedSet.has(CHEVOOBJETOS_UPDATE_VERSION),
    confirmedUpdateVersions,
    appliedResetVersions,
    updatedAt: nowIso,
  };

  return {
    save: nextSave,
    meta: {
      confirmedUpdateVersions,
      appliedResetVersions,
      pendingResetVersion: null,
      updatedAt: nowIso,
    },
    didApplyReset: shouldExecuteReset,
  };
}

export function reconcileUpdateMeta(
  save: SaveData,
  meta?: UpdateMetaRecord | null,
  releases: readonly UpdateReleaseSpec[] = UPDATE_RELEASES,
  resetSaveBuilder?: (base: SaveData) => SaveData,
): ConfirmUpdateResult {
  const confirmedSet = new Set(collectConfirmedVersions(save, meta));
  const appliedResetSet = new Set(collectAppliedResetVersions(save, meta));
  const pendingVersion = meta?.pendingResetVersion ?? null;
  let nextSave = save;
  let didApplyReset = false;

  if (pendingVersion) {
    const spec = releases.find((r) => r.version === pendingVersion);
    confirmedSet.add(pendingVersion);
    if (spec?.requiresReset && !appliedResetSet.has(pendingVersion)) {
      nextSave = resetSaveBuilder ? resetSaveBuilder(save) : save;
      appliedResetSet.add(pendingVersion);
      didApplyReset = true;
    }
  }

  const confirmedUpdateVersions = Array.from(confirmedSet);
  const appliedResetVersions = Array.from(appliedResetSet);
  const nowIso = new Date().toISOString();

  nextSave = {
    ...nextSave,
    hasSeenStickerUpdateIntro:
      nextSave.hasSeenStickerUpdateIntro ||
      confirmedSet.has(CHEVOOBJETOS_UPDATE_VERSION),
    hasSeenChevoObjetosIntro:
      nextSave.hasSeenChevoObjetosIntro ||
      confirmedSet.has(CHEVOOBJETOS_UPDATE_VERSION),
    confirmedUpdateVersions,
    appliedResetVersions,
  };

  return {
    save: nextSave,
    meta: {
      confirmedUpdateVersions,
      appliedResetVersions,
      pendingResetVersion: null,
      updatedAt: nowIso,
    },
    didApplyReset,
  };
}

// =====================================================
// VESTIDOR NOTICE BADGE & PUBLIC LEADERBOARD HELPERS
// =====================================================
export const CURRENT_VESTIDOR_NOTICE_VERSION = 1;

export function shouldShowVestidorBadge(
  save: Pick<SaveData, 'vestidorNoticeVersion'>,
  currentVersion: number = CURRENT_VESTIDOR_NOTICE_VERSION,
): boolean {
  return (save.vestidorNoticeVersion ?? 0) < currentVersion;
}

export function dismissVestidorBadge(
  save: SaveData,
  currentVersion: number = CURRENT_VESTIDOR_NOTICE_VERSION,
): SaveData {
  if ((save.vestidorNoticeVersion ?? 0) >= currentVersion) {
    return save;
  }
  return {
    ...save,
    vestidorNoticeVersion: currentVersion,
  };
}

// =====================================================
// 2-HIT OUTER WALL IMPACT STATE MACHINE
// =====================================================
export interface WallImpactState {
  recoveryTimer: number;
  staggerTimer: number;
  debounceTimer: number;
}

export function createWallImpactState(): WallImpactState {
  return { recoveryTimer: 0, staggerTimer: 0, debounceTimer: 0 };
}

export function canAttemptWallImpact(
  currentLane: LaneIndex,
  delta: -1 | 1,
  isPlaying: boolean,
  hasEl100: boolean,
): boolean {
  if (!isPlaying || hasEl100) return false;
  return (currentLane === 0 && delta === -1) || (currentLane === 2 && delta === 1);
}

export interface WallImpactResolution {
  outcome: 'ignored' | 'rebound' | 'gameover';
  nextState: WallImpactState;
  reboundLane: LaneIndex;
}

export function resolveWallImpact(
  state: WallImpactState,
  currentLane: LaneIndex,
  side: -1 | 1,
): WallImpactResolution {
  if (!((currentLane === 0 && side === -1) || (currentLane === 2 && side === 1))) {
    return { outcome: 'ignored', nextState: state, reboundLane: currentLane };
  }
  if (state.debounceTimer > 0) {
    return { outcome: 'ignored', nextState: state, reboundLane: currentLane };
  }
  if (state.recoveryTimer > 0) {
    return {
      outcome: 'gameover',
      nextState: { recoveryTimer: 0, staggerTimer: 0, debounceTimer: 0 },
      reboundLane: currentLane,
    };
  }
  return {
    outcome: 'rebound',
    nextState: {
      recoveryTimer: WALL_RECOVERY_WINDOW_SECONDS,
      staggerTimer: WALL_STAGGER_DURATION_SECONDS,
      debounceTimer: WALL_DEBOUNCE_SECONDS,
    },
    reboundLane: 1,
  };
}

export function tickWallImpactState(state: WallImpactState, dt: number): WallImpactState {
  const safeDt = Math.max(0, dt);
  if (state.recoveryTimer <= 0 && state.staggerTimer <= 0 && state.debounceTimer <= 0) {
    return state;
  }
  return {
    recoveryTimer: Math.max(0, state.recoveryTimer - safeDt),
    staggerTimer: Math.max(0, state.staggerTimer - safeDt),
    debounceTimer: Math.max(0, state.debounceTimer - safeDt),
  };
}

export interface LeaderboardSourceAccount {
  userId?: string;
  username: string;
  saveData: Partial<SaveData> | null | undefined;
  updatedAt?: string;
}

export function buildPublicLeaderboard(
  accounts: readonly LeaderboardSourceAccount[],
  limit = 25,
): LeaderboardEntry[] {
  return accounts
    .map((acc) => {
      const rawDist = acc.saveData?.bestDistance;
      const rawScore = acc.saveData?.bestScore0To100;
      const rec = acc.saveData?.bestRunRecord;
      const bestDistance =
        typeof rawDist === 'number' && Number.isFinite(rawDist) && rawDist > 0
          ? Math.floor(rawDist)
          : 0;
      const bestScore0To100 =
        typeof rawScore === 'number' && Number.isFinite(rawScore) && rawScore > 0
          ? Math.min(100, Math.floor(rawScore))
          : 0;
      const entry: LeaderboardEntry = {
        username: acc.username,
        bestDistance,
        bestScore0To100,
        updatedAt: acc.updatedAt ?? '',
      };
      if (acc.userId) {
        entry.userId = acc.userId;
      }
      if (rec && typeof rec === 'object' && rec.distance >= bestDistance && bestDistance > 0) {
        entry.recordCoins = rec.coins;
        entry.recordIsInfinito = rec.isInfinito;
        entry.recordStickerId = rec.stickerId;
        entry.recordStickerImage = rec.stickerImage;
        entry.recordStickerRankLabel = rec.stickerRankLabel;
        entry.recordRunId = rec.runId;
        entry.recordDurationSeconds = rec.durationSeconds;
        entry.recordScenario = rec.scenarioId;
        entry.recordAchievedAt = rec.achievedAt;
      }
      return entry;
    })
    .sort((a, b) => {
      if (b.bestDistance !== a.bestDistance) return b.bestDistance - a.bestDistance;
      if (b.bestScore0To100 !== a.bestScore0To100) return b.bestScore0To100 - a.bestScore0To100;
      return a.username.localeCompare(b.username);
    })
    .slice(0, limit);
}

// =====================================================
// MAIN MENU MAP AVAILABILITY, SCALABLE CAROUSEL & MIGRATION HELPERS
// =====================================================
export function stepMapIndex(currentIndex: number, delta: -1 | 1, totalMaps: number): number {
  if (totalMaps <= 0) return 0;
  const safeCurrent = ((currentIndex % totalMaps) + totalMaps) % totalMaps;
  return (safeCurrent + delta + totalMaps) % totalMaps;
}

export function getContextualMapArrows(
  mapIndex: number,
  totalMaps: number,
): { showPrev: boolean; showNext: boolean } {
  if (totalMaps <= 1) {
    return { showPrev: false, showNext: false };
  }
  return {
    showPrev: mapIndex > 0,
    showNext: mapIndex < totalMaps - 1,
  };
}

export function getMapAvailabilityStatus(
  scenarioId: ScenarioId,
  save: SaveData,
  catalog: readonly ScenarioConfig[] = SCENARIOS_CATALOG,
): MapAvailabilityStatus {
  const idx = catalog.findIndex((s) => s.id === scenarioId);
  const sc = idx >= 0 ? catalog[idx] : catalog[0];
  const progress = getZoneProgress(sc.id, save.buildingStages);
  const isUnlocked = save.unlockedScenarios.includes(sc.id);
  const prev = idx > 0 ? catalog[idx - 1] : null;
  const prevProgress = prev ? getZoneProgress(prev.id, save.buildingStages) : null;

  return {
    id: sc.id,
    order: sc.order,
    title: sc.shortTitle,
    subtitle: sc.subtitle,
    description: sc.description,
    badgeColor: sc.badgeColor,
    isUnlocked,
    isComplete: progress.isComplete,
    canPlay: isUnlocked,
    canBuild: isUnlocked && !progress.isComplete,
    completedStages: progress.completedStages,
    totalStages: progress.totalStages,
    percentage: progress.percentage,
    unlockRequirementText:
      !isUnlocked && prev && prevProgress
        ? `Completa ${prev.shortTitle} (${prevProgress.completedStages}/${prevProgress.totalStages}) para desbloquear`
        : null,
  };
}

export function getAllMapsAvailability(
  save: SaveData,
  catalog: readonly ScenarioConfig[] = SCENARIOS_CATALOG,
): MapAvailabilityStatus[] {
  return catalog.map((sc) => getMapAvailabilityStatus(sc.id, save, catalog));
}

export function getNextBuildableZoneId(
  save: SaveData,
  catalog: readonly ScenarioConfig[] = SCENARIOS_CATALOG,
): ScenarioId | null {
  const preferred = getMapAvailabilityStatus(save.selectedScenario, save, catalog);
  if (preferred.canBuild) return preferred.id;
  for (const sc of catalog) {
    const status = getMapAvailabilityStatus(sc.id, save, catalog);
    if (status.canBuild) return status.id;
  }
  return null;
}

export function hasMeaningfulSaveProgress(save: SaveData): boolean {
  if (save.bestDistance > 0) return true;
  if (save.chuchacoins > 0) return true;
  if (save.totalRuns > 0) return true;
  if ((save.unlockedStickers?.length ?? 0) > 0) return true;
  if ((save.unlockedSkins?.length ?? 1) > 1) return true;
  if (Object.values(save.buildingStages ?? {}).some((stage) => stage > 0)) return true;
  return false;
}

export type LocalMigrationChoice = 'merge' | 'keep_remote' | 'use_local';

export function reconcileLocalMigrationChoice(
  localSave: SaveData,
  remoteSave: SaveData,
  choice: LocalMigrationChoice,
): SaveData {
  if (choice === 'keep_remote') {
    return { ...remoteSave };
  }
  if (choice === 'use_local') {
    return { ...localSave };
  }
  return mergeSaveProgress(localSave, remoteSave);
}

