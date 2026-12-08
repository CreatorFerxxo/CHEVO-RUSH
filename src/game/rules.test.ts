import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES_PER_ZONE, ZONE_BUILDINGS } from './ConstructionConfig';
import {
  ACTIVE_UPDATE_VERSION,
  CATALOG_ITEMS,
  CHARGY_DURATION,
  CHEVOAJUSTE_UPDATE_VERSION,
  CHEVODESPLAZAMIENTO_UPDATE_VERSION,
  CHEVOMAPAS_CUENTAS_UPDATE_VERSION,
  CHEVOOBJETOS_UPDATE_VERSION,
  COLLECTIBLE_PHRASES,
  CURRENT_VESTIDOR_NOTICE_VERSION,
  ELEVATED_DECK_Y,
  ELEVATED_DECK_Y_2,
  EL_100_DURATION,
  EL_100_FLIGHT_Y,
  EXAMEN_DURATION,
  EXTRA_DURATION_SECONDS,
  GRAVITY,
  INITIAL_BOOST_COST,
  INITIAL_BOOST_TIME_ADVANCE_SECONDS,
  INITIAL_BOOST_WINDOW_SECONDS,
  JUMP_VELOCITY,
  LANE_HOP_DURATION,
  MAGNET_DURATION,
  MAX_ACTIVE_POWERUPS,
  MIN_OBSTACLE_REACTION_SECONDS,
  POWERBANK_SPEED_BONUS,
  PRINTED_STICKER_CATALOG,
  REFERENCE_SPEED,
  SCENARIOS_CATALOG,
  SECRET_67_EXACT_QUOTE,
  SECRET_67_STICKER,
  SLIDE_COOLDOWN,
  SLIDE_DURATION,
  STICKER_CATALOG,
  TRUCK_HEIGHT,
  TRUCK_LENGTH,
  UPDATE_RELEASES,
  applyPowerUpPickup,
  boundsOverlapWithPadding,
  boxesIntersect,
  buildBestRunRecordFromStats,
  buildPublicLeaderboard,
  calculateDistanceBonusCoins,
  calculateForwardSpeed,
  calculateRunScore0To100,
  calculateSpawnSpacing,
  canAttemptWallImpact,
  canTriggerSlide,
  chooseProgressiveCoinLane,
  computeDoubleTruckArcCoins,
  computeLateralHopState,
  computeLogJumpCoinArc,
  computeRampCoinPositions,
  computeRampLeadInCoins,
  computeSideGallopPose,
  computeTruckSideCoins,
  confirmUpdateVersion,
  createWallImpactState,
  dismissVestidorBadge,
  equipOrBuyCatalogItem,
  evaluateUnlockedPhrases,
  evaluateUnlockedPrintedStickers,
  formatCoinsDisplay,
  generateObstaclePattern,
  generateRampRouteSpecs,
  getCoinHalvesValue,
  getContextualMapArrows,
  getMapAvailabilityStatus,
  getMapSelectorCards,
  getNextBuildableZoneId,
  getObstacleBounds,
  getPendingUpdateAnnouncement,
  getPlayerBounds,
  getRampSurfaceYAtProgress,
  getSpeedMultiplierAtTime,
  getStickerInfoForScore,
  getUaneClassification,
  getUnlockedStickerPhraseIds,
  getUpgradeStagePrice,
  getZoneProgress,
  halvesToCoins,
  hasMeaningfulSaveProgress,
  mergeSaveProgress,
  pickChevoPhrase,
  pickRampLength,
  pickWinningBestRunRecord,
  purchaseBuildingStage,
  purchaseInitialSpeedBoost,
  qualifiesForInfinitoSticker,
  qualifiesForSecret67Sticker,
  reconcileLocalMigrationChoice,
  reconcileUpdateMeta,
  resolveWallImpact,
  roundUpCoinsFromHalves,
  shouldMagnetAttractCoin,
  shouldShowVestidorBadge,
  shouldSpawnEl100AerialCoins,
  startSlide,
  stepMapIndex,
  tickPowerUpSlots,
  tickSlideState,
  tickWallImpactState,
} from './rules';
import { createDefaultSave, sanitizeSave } from './SaveManager';
import type { SaveData } from './types';

test('catalog enforces Chuchacoins pricing with lowered skins and Chevo Dorado at exact 6,700', () => {
  const prices = Object.fromEntries(CATALOG_ITEMS.map((item) => [item.skinId, item.price]));
  assert.equal(prices.chevo_clasico, 0);
  assert.equal(prices.chevo_dorado, 6700);
  assert.equal(prices.chevo_paleta < 3000, true);
  assert.equal(prices.chevo_loteria < 4500, true);
  assert.equal(prices.chevo_mazapan < 6000, true);
  assert.equal(prices.chevo_papa < 9000, true);
  assert.equal(prices.cementito_default < 15000, true);
  assert.equal(prices.ratita_default < 20000, true);
});

test('buying skins and independent characters validates Chuchacoins and equips cleanly', () => {
  const base = createDefaultSave();
  const poorAttempt = equipOrBuyCatalogItem(base, 'chevo_paleta');
  assert.equal(poorAttempt.unlockedSkins.includes('chevo_paleta'), false);

  const rich = { ...base, chuchacoins: 7000 };
  const boughtDorado = equipOrBuyCatalogItem(rich, 'chevo_dorado');
  assert.equal(boughtDorado.chuchacoins, 300);
  assert.equal(boughtDorado.selectedChevoSkin, 'chevo_dorado');

  const richRat = { ...base, chuchacoins: 5500 };
  const boughtRatita = equipOrBuyCatalogItem(richRat, 'ratita_default');
  assert.equal(boughtRatita.chuchacoins, 700);
  assert.equal(boughtRatita.selectedCharacter, 'ratita');
});

test('power-ups enforce CHARGY 10s shield (0 speed bonus), IMÁN 10s, Examen >=15s, El Fénix >=15s, and 2-slot stacking', () => {
  assert.equal(CHARGY_DURATION, 10.0);
  assert.equal(MAGNET_DURATION, 10.0);
  assert.equal(POWERBANK_SPEED_BONUS, 0);
  assert.equal(EXAMEN_DURATION >= 15.0, true);
  assert.equal(EL_100_DURATION >= 15.0, true);
  assert.equal(EXTRA_DURATION_SECONDS, 11.0);
  assert.equal(MAX_ACTIVE_POWERUPS, 2);

  let slots = applyPowerUpPickup([], 'powerbank');
  assert.equal(slots.length, 1);
  assert.equal(slots[0].remaining, 10.0);

  slots = tickPowerUpSlots(slots, 1.2);
  slots = applyPowerUpPickup(slots, 'magnet');
  assert.equal(slots.length, 2);
  assert.equal(slots[1].type, 'magnet');
  assert.equal(slots[1].remaining, 10.0);

  // Picking a 3rd replaces the shortest remaining slot ('powerbank') keeping max 2 active
  slots = applyPowerUpPickup(slots, 'el100');
  assert.equal(slots.length, 2);
  assert.equal(slots.some((s) => s.type === 'el100'), true);
  assert.equal(slots.some((s) => s.type === 'magnet'), true);
});

test('IMÁN attracts non-aerial coins across all lanes while EL FÉNIX and CHARGY have zero magnetism', () => {
  // Independent IMÁN attracts ground/ramp coins across all 3 lanes
  assert.equal(shouldMagnetAttractCoin(0.95, false, 0, true, false), true);
  // Aerial coins never auto-attract
  assert.equal(shouldMagnetAttractCoin(5.65, true, 5.65, true, false), false);
  // Under EL FÉNIX, automatic coin magnetism is strictly disabled (even if IMÁN is active)
  assert.equal(shouldMagnetAttractCoin(0.95, false, 5.65, true, true), false);
  assert.equal(shouldMagnetAttractCoin(0.95, false, 5.65, false, true), false);
  assert.equal(shouldMagnetAttractCoin(5.65, true, 5.65, false, true), false);
  // Without IMÁN (e.g. CHARGY shield active alone), no coin attraction occurs
  assert.equal(shouldMagnetAttractCoin(0.95, false, 0, false, false), false);
});

test('initial 5s speed boost validates 200 Chuchacoins, single use, and permanently advances speed curve', () => {
  assert.equal(INITIAL_BOOST_COST, 200);
  assert.equal(INITIAL_BOOST_WINDOW_SECONDS, 5.0);
  assert.equal(INITIAL_BOOST_TIME_ADVANCE_SECONDS > 0, true);

  const poorSave = { ...createDefaultSave(), chuchacoins: 199 };
  const poorAttempt = purchaseInitialSpeedBoost(poorSave, false, 3.5);
  assert.equal(poorAttempt.success, false);
  assert.equal(poorAttempt.save.chuchacoins, 199);

  const richSave = { ...createDefaultSave(), chuchacoins: 350 };
  const usedAttempt = purchaseInitialSpeedBoost(richSave, true, 3.5);
  assert.equal(usedAttempt.success, false);
  assert.equal(usedAttempt.save.chuchacoins, 350);

  const expiredAttempt = purchaseInitialSpeedBoost(richSave, false, 0);
  assert.equal(expiredAttempt.success, false);
  assert.equal(expiredAttempt.save.chuchacoins, 350);

  const okAttempt = purchaseInitialSpeedBoost(richSave, false, 4.2);
  assert.equal(okAttempt.success, true);
  assert.equal(okAttempt.save.chuchacoins, 150);

  const normalSpeedAt2s = calculateForwardSpeed(2, false, 'ruta_uane', 20, 0);
  const boostedSpeedAt2s = calculateForwardSpeed(
    2,
    false,
    'ruta_uane',
    20,
    INITIAL_BOOST_TIME_ADVANCE_SECONDS,
  );
  const boostedSpeedAt15s = calculateForwardSpeed(
    15,
    false,
    'ruta_uane',
    260,
    INITIAL_BOOST_TIME_ADVANCE_SECONDS,
  );
  const boostedSpeedAt40s = calculateForwardSpeed(
    40,
    false,
    'ruta_uane',
    820,
    INITIAL_BOOST_TIME_ADVANCE_SECONDS,
  );
  assert.equal(boostedSpeedAt2s > normalSpeedAt2s + 6, true);
  assert.equal(boostedSpeedAt15s > boostedSpeedAt2s, true);
  assert.equal(boostedSpeedAt40s > boostedSpeedAt15s, true);
});

test('EXTRA halves coin values (0.5 normal, 1.0 with Examen) and final run total rounds .5 up', () => {
  assert.equal(getCoinHalvesValue(false, false), 2);
  assert.equal(getCoinHalvesValue(true, false), 4);
  assert.equal(getCoinHalvesValue(false, true), 1);
  assert.equal(getCoinHalvesValue(true, true), 2);

  assert.equal(halvesToCoins(111), 55.5);
  assert.equal(formatCoinsDisplay(55.5), '55.5');
  assert.equal(formatCoinsDisplay(56), '56');
  assert.equal(roundUpCoinsFromHalves(111), 56);
  assert.equal(roundUpCoinsFromHalves(112), 56);
  assert.equal(roundUpCoinsFromHalves(1), 1);
});

test('speed curve starts at 0.68x and ramps aggressively up to 1.95x', () => {
  assert.equal(getSpeedMultiplierAtTime(0), 0.68);
  assert.equal(getSpeedMultiplierAtTime(110), 1.54);
  assert.equal(getSpeedMultiplierAtTime(300), 1.95);
  assert.equal(getSpeedMultiplierAtTime(600), 1.95);

  const s0 = calculateForwardSpeed(0, false, 'ruta_uane', 0);
  const s35 = calculateForwardSpeed(35, false, 'ruta_uane', 0);
  const sDist = calculateForwardSpeed(20, false, 'ruta_uane', 2400);
  const sPeak = calculateForwardSpeed(300, false, 'ruta_uane', 0);
  assert.equal(Math.abs(s0 - REFERENCE_SPEED * 0.68) < 0.01, true);
  assert.equal(s35 > s0 && sDist > s35 && sPeak > s35, true);
});

test('obstacle spacing scales dynamically with speed and remains normal during CHEVO SIN ENFOQUE', () => {
  const lowSpeed = calculateForwardSpeed(0, false, 'ruta_uane');
  const highSpeed = calculateForwardSpeed(300, false, 'ruta_uane');
  const lowSpacing = calculateSpawnSpacing(lowSpeed, 0, 'ruta_uane');
  const highSpacing = calculateSpawnSpacing(highSpeed, 300, 'ruta_uane');
  const sinEnfoqueSpacing = calculateSpawnSpacing(highSpeed, 300, 'ruta_uane', true);
  assert.equal(highSpacing > lowSpacing, true);
  assert.equal(sinEnfoqueSpacing, highSpacing);
  assert.equal(lowSpacing / lowSpeed >= MIN_OBSTACLE_REACTION_SECONDS - 0.001, true);
  assert.equal(highSpacing / highSpeed >= MIN_OBSTACLE_REACTION_SECONDS - 0.001, true);

  let seed = 42;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  let sawMultiOrAdvanced = false;
  for (let i = 0; i < 60; i++) {
    const pattern = generateObstaclePattern(90 + i, rng, 'zona_academica', true);
    if (
      pattern.length > 1 ||
      pattern.some((p) => p.type === 'truck' || p.type === 'tree_ramp' || p.type === 'barrier')
    ) {
      sawMultiOrAdvanced = true;
    }
  }
  assert.equal(sawMultiOrAdvanced, true);
});

test('3 playable maps + 4th locked card and sequential 15/15 construction unlocks work cleanly', () => {
  assert.equal(SCENARIOS_CATALOG.length, 3);
  const initialSave = createDefaultSave();
  assert.deepEqual(initialSave.unlockedScenarios, ['ruta_uane']);

  const cards = getMapSelectorCards(initialSave);
  assert.equal(cards.length, 4);
  assert.equal(cards[3].id, 'proximamente');
  assert.equal(cards[3].isComingSoon, true);
  assert.equal(cards[3].isUnlocked, false);

  const b1 = ZONE_BUILDINGS.ruta_uane[0];
  const p1 = getUpgradeStagePrice(b1.basePrice, 1);
  const p5 = getUpgradeStagePrice(b1.basePrice, 5);
  assert.equal(p5 > p1, true);

  let save = { ...initialSave, chuchacoins: 50000 };
  let unlockedNext: string | null = null;
  for (const building of ZONE_BUILDINGS.ruta_uane) {
    for (let stage = 1; stage <= 5; stage++) {
      const res = purchaseBuildingStage(save, 'ruta_uane', building.id);
      assert.equal(res.success, true);
      save = res.save;
      if (res.unlockedNextScenario) unlockedNext = res.unlockedNextScenario;
    }
  }

  const progress = getZoneProgress('ruta_uane', save.buildingStages);
  assert.equal(progress.completedStages, STAGES_PER_ZONE);
  assert.equal(progress.isComplete, true);
  assert.equal(unlockedNext, 'oasis_universitario');
  assert.equal(save.unlockedScenarios.includes('oasis_universitario'), true);
  assert.equal(save.unlockedScenarios.includes('zona_academica'), false);
});

test('0-100 run scoring, 14 printed stickers, ∞/100, and secret 67/100 work accurately', () => {
  assert.equal(STICKER_CATALOG.length, 12);
  assert.equal(PRINTED_STICKER_CATALOG.length, 14);
  assert.equal(SECRET_67_STICKER.title, '67/100');
  assert.equal(SECRET_67_STICKER.description, '¡Chevosticker desbloqueado!');

  assert.equal(getUaneClassification(0), 'Recursar');
  assert.equal(getUaneClassification(39), 'Recursar');
  assert.equal(getUaneClassification(40), 'Extraordinario');
  assert.equal(getUaneClassification(69), 'Extraordinario');
  assert.equal(getUaneClassification(70), 'Aprobado');
  assert.equal(getUaneClassification(100), 'Aprobado');

  const zeroScore = calculateRunScore0To100({
    distance: 0,
    collectedCoins: 0,
    durationSeconds: 0,
    stumbles: 2,
  });
  assert.equal(zeroScore, 0);
  const s0 = getStickerInfoForScore(zeroScore);
  assert.equal(s0.stickerId, '0');
  assert.equal(s0.bucket, 0);
  assert.equal(s0.classification, 'Recursar');
  assert.equal(s0.imageUrl, '/assets/stickers_v2/sticker_0.png');
  assert.equal(s0.rankLabel, 'Intenta de nuevo');

  // 100/100 requires ALL 3 simultaneously: >= 2000m, >= 700 Chuchacoins, >= 120s
  assert.equal(
    calculateRunScore0To100({ distance: 2500, collectedCoins: 699, durationSeconds: 150, stumbles: 0 }) <= 99,
    true,
  );
  assert.equal(
    calculateRunScore0To100({ distance: 2500, collectedCoins: 900, durationSeconds: 119, stumbles: 0 }) <= 99,
    true,
  );
  assert.equal(
    calculateRunScore0To100({ distance: 1999, collectedCoins: 900, durationSeconds: 180, stumbles: 0 }) <= 99,
    true,
  );

  const perfectScore = calculateRunScore0To100({
    distance: 2000,
    collectedCoins: 700,
    durationSeconds: 120,
    stumbles: 0,
  });
  assert.equal(perfectScore, 100);
  const s100 = getStickerInfoForScore(100);
  assert.equal(s100.stickerId, '100');
  assert.equal(s100.bucket, 100);
  assert.equal(s100.classification, 'Aprobado');
  assert.equal(s100.imageUrl, '/assets/stickers_v2/sticker_100.png');
  assert.equal(s100.rankLabel, '¡Leyenda!');

  // Exact numeric grades (e.g. 67, 54, 83) are NEVER rounded down to tens
  const s67 = getStickerInfoForScore(67);
  assert.equal(s67.score, 67);
  assert.equal(s67.classification, 'Extraordinario');
  assert.equal(s67.imageUrl, '/assets/stickers_v2/sticker_67.png');
  assert.equal(s67.quote, SECRET_67_EXACT_QUOTE);
  assert.equal(getStickerInfoForScore(66).quote === SECRET_67_EXACT_QUOTE, false);
  assert.equal(getStickerInfoForScore(68).quote === SECRET_67_EXACT_QUOTE, false);
  assert.equal(getStickerInfoForScore(60).quote === SECRET_67_EXACT_QUOTE, false);
  assert.equal(getStickerInfoForScore(57).score, 57);
  assert.equal(getStickerInfoForScore(57).bucket, 50);
  assert.equal(getStickerInfoForScore(57).classification, 'Extraordinario');
  assert.equal(getStickerInfoForScore(95).score, 95);
  assert.equal(getStickerInfoForScore(95).bucket, 90);
  assert.equal(getStickerInfoForScore(95).classification, 'Aprobado');

  // CHEVO INFINITO unlocks exclusively by reaching >= 800 Chuchacoins in a single run
  assert.equal(
    qualifiesForInfinitoSticker({
      durationSeconds: 300,
      distance: 6000,
      collectedCoins: 799,
    }),
    false,
  );
  assert.equal(
    qualifiesForInfinitoSticker({
      durationSeconds: 10,
      distance: 50,
      collectedCoins: 800,
    }),
    true,
  );
  assert.equal(
    qualifiesForInfinitoSticker({
      durationSeconds: 240,
      distance: 5000,
      collectedCoins: 1500,
    }),
    true,
  );
  const infInfo = getStickerInfoForScore(100, true);
  assert.equal(infInfo.stickerId, 'infinito');
  assert.equal(infInfo.isInfinito, true);
  assert.equal(infInfo.imageUrl, '/assets/stickers_v2/sticker_infinito.png');

  // Secret 67/100 unlocks STRICTLY when final calculated score is exact 67 (and not Infinito)
  assert.equal(qualifiesForSecret67Sticker({ score0To100: 66 }), false);
  assert.equal(qualifiesForSecret67Sticker({ score0To100: 68 }), false);
  assert.equal(qualifiesForSecret67Sticker({ score0To100: 60 }), false);
  assert.equal(qualifiesForSecret67Sticker({ score0To100: 67, isInfinito: true }), false);
  assert.equal(qualifiesForSecret67Sticker({ score0To100: 67, isInfinito: false }), true);
  assert.equal(qualifiesForSecret67Sticker({ score0To100: 67 }), true);

  // Printed official stickers unlock progressively from player milestones
  const progressedSave: SaveData = {
    ...createDefaultSave(),
    totalRuns: 3,
    bestDistance: 520,
    bestScore0To100: 75,
    powerBanksCollected: 2,
    el100Collected: 1,
    unlockedStickers: ['20', '70'],
    buildingStages: { ruta_rotonda: 5 },
  };
  const printed = evaluateUnlockedPrintedStickers(progressedSave);
  assert.equal(printed.length, 12);
  assert.equal(printed.includes('printed_12'), true);
});

test('legacy save migration and cloud progress merge preserve Chuchacoins and stages without duplication', () => {
  const legacySanitized = sanitizeSave({
    chucacoins: 2500,
    unlockedScenarios: ['uane_entrada', 'uane_vestibulo'] as unknown as SaveData['unlockedScenarios'],
    buildingStages: { entrada_rotonda: 4 },
    unlockedSecret67: true,
  });
  assert.equal(legacySanitized.chuchacoins, 2500);
  assert.equal(legacySanitized.buildingStages.ruta_rotonda, 4);
  assert.equal(legacySanitized.unlockedScenarios.includes('oasis_universitario'), true);
  assert.equal(legacySanitized.unlockedSecret67, true);

  const localSave: SaveData = {
    ...createDefaultSave(),
    chuchacoins: 1200,
    bestDistance: 420,
    unlockedSkins: ['chevo_clasico', 'chevo_paleta'],
    buildingStages: { ruta_rotonda: 3 },
    unlockedSecret67: true,
  };
  const remoteSave: SaveData = {
    ...createDefaultSave(),
    chuchacoins: 1800,
    bestDistance: 350,
    unlockedSkins: ['chevo_clasico', 'chevo_loteria'],
    buildingStages: { ruta_rotonda: 2, ruta_andador: 4 },
  };
  const merged = mergeSaveProgress(localSave, remoteSave);
  assert.equal(merged.chuchacoins, 1800);
  assert.equal(merged.bestDistance, 420);
  assert.equal(merged.buildingStages.ruta_rotonda, 3);
  assert.equal(merged.buildingStages.ruta_andador, 4);
  assert.equal(merged.unlockedSkins.includes('chevo_paleta'), true);
  assert.equal(merged.unlockedSkins.includes('chevo_loteria'), true);
  assert.equal(merged.unlockedSecret67, true);
});

test('jump clears bench obstacle while slide clears overhead barrier', () => {
  const standing = getPlayerBounds(0, 0, false);
  const jumping = getPlayerBounds(0, 1.3, false);
  const sliding = getPlayerBounds(0, 0, true);

  const bench = getObstacleBounds(1, 0, 'bench');
  const barrier = getObstacleBounds(1, 0, 'barrier');

  assert.equal(boxesIntersect(standing, bench), true);
  assert.equal(boxesIntersect(jumping, bench), false);
  assert.equal(boxesIntersect(standing, barrier), true);
  assert.equal(boxesIntersect(sliding, barrier), false);
});

test('obstacle pattern generator spawns 1/2/3 truck formations fairly and always leaves a passable path', () => {
  const truckBounds = getObstacleBounds(1, 0, 'truck');
  assert.equal(truckBounds.maxZ - truckBounds.minZ, TRUCK_LENGTH);
  assert.equal(truckBounds.maxY, TRUCK_HEIGHT);
  assert.equal(
    boundsOverlapWithPadding(truckBounds, getObstacleBounds(1, -2, 'log'), 0.1, 0.1, 5.5),
    true,
  );
  assert.equal(
    boundsOverlapWithPadding(truckBounds, getObstacleBounds(0, 0, 'log'), 0.1, 0.1, 5.5),
    false,
  );

  let twoTruckPatterns = 0;
  let threeTruckPatterns = 0;

  for (const sc of SCENARIOS_CATALOG) {
    let seed = 1337 + sc.order * 97;
    const rng = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 140; i++) {
      const pattern = generateObstaclePattern(i * 1.4, rng, sc.id);
      const uniqueLanes = new Set(pattern.map((p) => p.lane));
      assert.equal(uniqueLanes.size >= 1 && uniqueLanes.size <= 3, true);
      if (uniqueLanes.size === 3) {
        assert.equal(pattern.every((p) => p.type !== 'desk'), true);
      }

      const trucks = pattern.filter((p) => p.type === 'truck');
      if (trucks.length === 2) twoTruckPatterns++;
      if (trucks.length === 3) {
        threeTruckPatterns++;
        const ramps = pattern.filter((p) => p.type === 'tree_ramp');
        assert.equal(ramps.length >= 1, true);
        assert.equal(
          trucks.some((t) => t.walkableRoof === true && ramps.some((r) => r.lane === t.lane)),
          true,
        );
      }
    }
  }

  assert.equal(twoTruckPatterns > 0, true);
  assert.equal(threeTruckPatterns > 0, true);
});

test('distance bonus Chuchacoins and phrase selection work deterministically', () => {
  assert.equal(calculateDistanceBonusCoins(320), 20);
  const p1 = pickChevoPhrase(0, () => 0.1);
  assert.notEqual(p1.index, 0);
});

test('log (tronco) obstacle is jumpable and appears frequently across all 3 scenarios', () => {
  const standing = getPlayerBounds(0, 0, false);
  const jumping = getPlayerBounds(0, 1.15, false);
  const logBounds = getObstacleBounds(1, 0, 'log');
  assert.equal(boxesIntersect(standing, logBounds), true);
  assert.equal(boxesIntersect(jumping, logBounds), false);

  for (const sc of SCENARIOS_CATALOG) {
    let logCount = 0;
    let seed = 7;
    const rng = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 120; i++) {
      const pattern = generateObstaclePattern(i * 1.5, rng, sc.id);
      for (const spec of pattern) {
        if (spec.type === 'log') logCount++;
      }
      const uniqueLanes = new Set(pattern.map((p) => p.lane));
      if (uniqueLanes.size === 3) {
        assert.equal(pattern.every((p) => p.type !== 'desk'), true);
      }
    }
    assert.equal(logCount >= 18, true);
  }
});

test('slide anti-camping enforces finite duration, cooldown lock, and automatic return to run', () => {
  let state = { slideTimer: 0, cooldownTimer: 0 };
  assert.equal(canTriggerSlide(state), true);

  state = startSlide(state);
  assert.equal(state.slideTimer, SLIDE_DURATION);
  assert.equal(canTriggerSlide(state), false);

  state = tickSlideState(state, 0.3);
  const beforeAttempt = state.slideTimer;
  state = startSlide(state);
  assert.equal(state.slideTimer, beforeAttempt);

  state = tickSlideState(state, SLIDE_DURATION);
  assert.equal(state.slideTimer, 0);
  assert.equal(state.cooldownTimer, SLIDE_COOLDOWN);
  assert.equal(canTriggerSlide(state), false);

  state = startSlide(state);
  assert.equal(state.slideTimer, 0);

  state = tickSlideState(state, SLIDE_COOLDOWN + 0.05);
  assert.equal(state.cooldownTimer, 0);
  assert.equal(canTriggerSlide(state), true);
});

test('EL FÉNIX aerial coin spawning stops cleanly before descent cutoff and building purchase rejects insufficient/max', () => {
  assert.equal(shouldSpawnEl100AerialCoins(10.0), true);
  assert.equal(shouldSpawnEl100AerialCoins(3.0), false);
  assert.equal(shouldSpawnEl100AerialCoins(0.5), false);

  const poorSave = { ...createDefaultSave(), chuchacoins: 10 };
  const buildingId = ZONE_BUILDINGS.ruta_uane[0].id;
  const rejected = purchaseBuildingStage(poorSave, 'ruta_uane', buildingId);
  assert.equal(rejected.success, false);
  assert.equal(rejected.reason, 'insufficient_coins');
  assert.equal(rejected.save.chuchacoins, 10);
  assert.equal(rejected.save.buildingStages[buildingId] ?? 0, 0);
});

test('collectible phrases remove cementera/cuca and include new Chevo phrases with progressive unlock', () => {
  const fresh = createDefaultSave();
  assert.equal(fresh.chuchacoins, 0);
  assert.equal(fresh.bestDistance, 0);
  assert.deepEqual(fresh.unlockedSkins, ['chevo_clasico']);
  assert.deepEqual(fresh.unlockedScenarios, ['ruta_uane']);
  assert.deepEqual(fresh.buildingStages, {});
  assert.deepEqual(fresh.claimedMilestones, []);
  assert.deepEqual(fresh.unlockedPhrases, []);
  assert.equal(evaluateUnlockedPhrases(fresh).length, 0);

  const ids = new Set(COLLECTIBLE_PHRASES.map((p) => p.id));
  assert.equal(ids.has('phrase_cementera'), false);
  assert.equal(ids.has('phrase_cuca'), false);
  assert.equal(ids.has('phrase_cruz_azul_10'), true);
  assert.equal(ids.has('phrase_cuca_chicha'), true);
  assert.equal(ids.has('phrase_extra'), true);
  assert.equal(ids.has('phrase_tetrico'), true);

  const expectedPhrases = [
    'Ahí te veo en el extra',
    'Soy muy tétrico',
    'La 10 veces poderosa máquina cementera del Cruz Azul',
    'Soy la mera chucha cuerera',
    'Soy muy impredecible',
    'Chamaquetes, vamos a traba- ¿qué?',
    '¿Vas a matar al pollo?',
    'Juegan los Vaqueros de Dallas',
    'Soy una persona muy cuca y chicha',
  ];
  const texts = new Set(COLLECTIBLE_PHRASES.map((p) => p.phrase));
  for (const phrase of expectedPhrases) {
    assert.equal(texts.has(phrase), true);
  }
  assert.equal(COLLECTIBLE_PHRASES.length, 13);

  const afterRun = {
    ...fresh,
    totalRuns: 1,
    bestDistance: 460,
    bestScore0To100: 55,
    powerBanksCollected: 3,
  };
  const unlocked = evaluateUnlockedPhrases(afterRun);
  assert.equal(unlocked.includes('phrase_chucha'), true);
  assert.equal(unlocked.includes('phrase_extra'), true);
  assert.equal(unlocked.includes('phrase_tetrico'), true);
  assert.equal(unlocked.includes('phrase_pilas'), true);
  assert.equal(unlocked.length < COLLECTIBLE_PHRASES.length, true);
});

test('multi-ramp routes connect smoothly with ramp coins and elevated obstacles', () => {
  const tier2 = generateRampRouteSpecs(1, 60, () => 0.1);
  const ramps2 = tier2.filter((s) => s.type === 'tree_ramp');
  assert.equal(ramps2.length, 4);
  assert.equal(ramps2[0].startY, 0);
  assert.equal(ramps2[0].endY, ELEVATED_DECK_Y);
  assert.equal(ramps2[1].startY, ELEVATED_DECK_Y);
  assert.equal(ramps2[1].endY, ELEVATED_DECK_Y_2);
  assert.equal(ramps2[3].endY, 0);

  const doubleHill = generateRampRouteSpecs(1, 30, () => 0.5);
  assert.equal(doubleHill.filter((s) => s.type === 'tree_ramp').length, 4);
  assert.equal(doubleHill.filter((s) => s.type === 'tree_deck').length, 2);

  assert.equal(getRampSurfaceYAtProgress(0, 2.55, 0), 0);
  assert.equal(getRampSurfaceYAtProgress(0, 2.55, 1), 2.55);
  assert.equal(getRampSurfaceYAtProgress(2.55, 0, 0), 2.55);
  assert.equal(getRampSurfaceYAtProgress(2.55, 0, 1), 0);

  const slopeCoins = computeRampCoinPositions(1, -40, 7.2, 0, ELEVATED_DECK_Y, 4);
  assert.equal(slopeCoins.length, 4);
  assert.equal(slopeCoins[3].y > slopeCoins[0].y, true);
});

test('parabolic coin arcs over logs match real jump physics and stay above standing reach', () => {
  const arc = computeLogJumpCoinArc(1, -50, 16, 0);
  assert.equal(arc.length, 5);
  const peakCoin = arc[2];
  assert.equal(peakCoin.z, -50);
  const jumpApexFeet = (JUMP_VELOCITY * JUMP_VELOCITY) / (2 * GRAVITY);
  const playerCenterAtApex = jumpApexFeet + 0.85;
  assert.equal(Math.abs(playerCenterAtApex - peakCoin.y) < 0.6, true);
  assert.equal(peakCoin.y - 0.85 > 1.8, true);
});

test('non-destructive sanitizeSave preserves existing progress while initializing sticker collection and phrases', () => {
  const existingPreUpdateSave = sanitizeSave({
    chuchacoins: 4320,
    bestDistance: 910,
    unlockedSkins: ['chevo_clasico', 'chevo_paleta', 'chevo_dorado'],
    unlockedScenarios: ['ruta_uane', 'oasis_universitario'],
    buildingStages: { ruta_rotonda: 5, ruta_andador: 5, ruta_edificios: 5 },
    totalRuns: 14,
  });
  assert.equal(existingPreUpdateSave.chuchacoins, 4320);
  assert.equal(existingPreUpdateSave.bestDistance, 910);
  assert.equal(existingPreUpdateSave.unlockedSkins.includes('chevo_dorado'), true);
  assert.equal(existingPreUpdateSave.unlockedScenarios.includes('oasis_universitario'), true);
  assert.equal(existingPreUpdateSave.hasSeenChevoObjetosIntro, false);
  assert.deepEqual(existingPreUpdateSave.unlockedStickers, []);
  assert.deepEqual(existingPreUpdateSave.unlockedPrintedStickers, [
    'printed_01',
    'printed_03',
    'printed_05',
    'printed_08',
    'printed_09',
    'printed_11',
    'printed_12',
    'printed_13',
  ]);
  assert.equal(existingPreUpdateSave.unlockedSecret67, false);
  assert.deepEqual(createDefaultSave().unlockedPrintedStickers, []);

  const unlockedPhraseIds = getUnlockedStickerPhraseIds(['60', 'infinito']);
  assert.equal(unlockedPhraseIds.includes('stk_phrase_60'), true);
  assert.equal(unlockedPhraseIds.includes('stk_phrase_infinito'), true);
  assert.equal(unlockedPhraseIds.includes('stk_phrase_100'), false);
});

test('lateral hop interpolator produces smooth arc mid-hop and settles cleanly to target lane', () => {
  const midRight = computeLateralHopState({
    active: true,
    timer: 0,
    duration: LANE_HOP_DURATION,
    fromX: 0,
    targetX: 2.2,
    direction: 1,
    dt: LANE_HOP_DURATION * 0.5,
  });
  assert.equal(midRight.active, true);
  assert.equal(midRight.x > 1.1 && midRight.x < 2.2, true);
  assert.equal(midRight.hopArc > 0.95, true);
  assert.equal(midRight.tilt > 0.95, true);

  const endRight = computeLateralHopState({
    active: true,
    timer: midRight.timer,
    duration: LANE_HOP_DURATION,
    fromX: 0,
    targetX: 2.2,
    direction: 1,
    dt: LANE_HOP_DURATION * 0.55,
  });
  assert.equal(endRight.active, false);
  assert.equal(endRight.x, 2.2);
  assert.equal(endRight.hopArc, 0);
  assert.equal(endRight.tilt, 0);

  const midLeft = computeLateralHopState({
    active: true,
    timer: 0,
    duration: LANE_HOP_DURATION,
    fromX: 0,
    targetX: -2.2,
    direction: -1,
    dt: LANE_HOP_DURATION * 0.5,
  });
  assert.equal(midLeft.x < -1.1, true);
  assert.equal(midLeft.hopArc > 0.95, true);
  assert.equal(midLeft.tilt < -0.95, true);
});

test('versioned update confirmations and resets never repeat and CHEVO_AJUSTE_V1 performs zero reset', () => {
  const activeRelease = UPDATE_RELEASES.find((r) => r.version === ACTIVE_UPDATE_VERSION);
  assert.equal(ACTIVE_UPDATE_VERSION, CHEVOAJUSTE_UPDATE_VERSION);
  assert.equal(Boolean(activeRelease), true);
  assert.equal(activeRelease?.requiresReset, false);
  assert.equal(activeRelease?.requiresAnnouncement, true);

  // Existing player who already confirmed older updates gets CHEVO_AJUSTE_V1 announcement once while keeping 100% progress
  const existingSave: SaveData = {
    ...createDefaultSave(),
    chuchacoins: 3450,
    bestDistance: 1200,
    hasSeenChevoObjetosIntro: true,
    confirmedUpdateVersions: [
      CHEVOOBJETOS_UPDATE_VERSION,
      CHEVODESPLAZAMIENTO_UPDATE_VERSION,
      CHEVOMAPAS_CUENTAS_UPDATE_VERSION,
    ],
    unlockedStickers: ['40', '80'],
    buildingStages: { ruta_rotonda: 5 },
  };
  assert.equal(
    getPendingUpdateAnnouncement(existingSave, null)?.version,
    CHEVOAJUSTE_UPDATE_VERSION,
  );

  const confirmedExisting = confirmUpdateVersion(
    existingSave,
    CHEVOAJUSTE_UPDATE_VERSION,
    null,
  );
  assert.equal(confirmedExisting.didApplyReset, false);
  assert.equal(confirmedExisting.save.chuchacoins, 3450);
  assert.equal(confirmedExisting.save.bestDistance, 1200);
  assert.deepEqual(confirmedExisting.save.buildingStages, { ruta_rotonda: 5 });
  assert.equal(getPendingUpdateAnnouncement(confirmedExisting.save, confirmedExisting.meta), null);

  // Fresh save shows active CHEVO_AJUSTE_V1 announcement until user clicks OK, never stacking old intros
  const fresh = createDefaultSave();
  const pendingBeforeOk = getPendingUpdateAnnouncement(fresh, null);
  assert.equal(pendingBeforeOk?.version, CHEVOAJUSTE_UPDATE_VERSION);

  const confirmed = confirmUpdateVersion(fresh, CHEVOAJUSTE_UPDATE_VERSION, null);
  assert.equal(confirmed.save.hasSeenChevoObjetosIntro, true);
  assert.equal(
    confirmed.save.confirmedUpdateVersions?.includes(CHEVOAJUSTE_UPDATE_VERSION),
    true,
  );
  assert.equal(
    confirmed.save.confirmedUpdateVersions?.includes(CHEVODESPLAZAMIENTO_UPDATE_VERSION),
    true,
  );
  assert.equal(
    confirmed.save.confirmedUpdateVersions?.includes(CHEVOOBJETOS_UPDATE_VERSION),
    true,
  );
  assert.equal(getPendingUpdateAnnouncement(confirmed.save, confirmed.meta), null);

  // Even if SaveData is later wiped by a future reset, persisted UpdateMeta prevents re-showing or re-resetting
  const wipedSave = createDefaultSave();
  assert.equal(getPendingUpdateAnnouncement(wipedSave, confirmed.meta), null);

  // Future release with requiresReset: true executes at most ONCE and recovers idempotently from crash
  const customReleases = [
    ...UPDATE_RELEASES,
    {
      version: 'future_reset_v9',
      title: 'FUTURE RESET',
      requiresAnnouncement: true,
      requiresReset: true,
    },
  ];
  const progressed: SaveData = {
    ...confirmed.save,
    chuchacoins: 9999,
    bestDistance: 2500,
  };
  let resetCalls = 0;
  const resetBuilder = (base: SaveData): SaveData => {
    resetCalls += 1;
    return {
      ...createDefaultSave(),
      musicEnabled: base.musicEnabled,
    };
  };

  const firstConfirm = confirmUpdateVersion(
    progressed,
    'future_reset_v9',
    confirmed.meta,
    customReleases,
    resetBuilder,
  );
  assert.equal(resetCalls, 1);
  assert.equal(firstConfirm.didApplyReset, true);
  assert.equal(firstConfirm.save.chuchacoins, 0);
  assert.equal(
    firstConfirm.meta.confirmedUpdateVersions.includes(CHEVOOBJETOS_UPDATE_VERSION),
    true,
  );
  assert.equal(firstConfirm.meta.confirmedUpdateVersions.includes('future_reset_v9'), true);
  assert.equal(firstConfirm.meta.appliedResetVersions.includes('future_reset_v9'), true);

  // Second confirmation or reopen must NOT reset again
  const newProgress: SaveData = { ...firstConfirm.save, chuchacoins: 450 };
  const secondConfirm = confirmUpdateVersion(
    newProgress,
    'future_reset_v9',
    firstConfirm.meta,
    customReleases,
    resetBuilder,
  );
  assert.equal(resetCalls, 1);
  assert.equal(secondConfirm.didApplyReset, false);
  assert.equal(secondConfirm.save.chuchacoins, 450);

  // Interrupted mid-process (pendingResetVersion set) reconciles once and clears
  const interruptedMeta = {
    confirmedUpdateVersions: [CHEVOOBJETOS_UPDATE_VERSION, 'future_reset_v9'],
    appliedResetVersions: [],
    pendingResetVersion: 'future_reset_v9',
    updatedAt: new Date().toISOString(),
  };
  const recovered = reconcileUpdateMeta(
    { ...progressed },
    interruptedMeta,
    customReleases,
    resetBuilder,
  );
  assert.equal(resetCalls, 2);
  assert.equal(recovered.didApplyReset, true);
  assert.equal(recovered.meta.pendingResetVersion, null);
  assert.equal(recovered.meta.appliedResetVersions.includes('future_reset_v9'), true);
  assert.equal(getPendingUpdateAnnouncement(recovered.save, recovered.meta, customReleases), null);

  // Cloud merge preserves confirmation, Vestidor notice dismissal, and reset history across devices
  const dismissedLocal = dismissVestidorBadge(confirmed.save);
  assert.equal(shouldShowVestidorBadge(createDefaultSave()), true);
  assert.equal(shouldShowVestidorBadge(dismissedLocal), false);
  assert.equal(dismissedLocal.vestidorNoticeVersion, CURRENT_VESTIDOR_NOTICE_VERSION);

  const merged = mergeSaveProgress(
    { ...createDefaultSave(), chuchacoins: 500, vestidorNoticeVersion: CURRENT_VESTIDOR_NOTICE_VERSION },
    confirmed.save,
  );
  assert.equal(merged.hasSeenChevoObjetosIntro, true);
  assert.equal(merged.confirmedUpdateVersions?.includes(CHEVOOBJETOS_UPDATE_VERSION), true);
  assert.equal(merged.chuchacoins, 500);
  assert.equal(merged.vestidorNoticeVersion, CURRENT_VESTIDOR_NOTICE_VERSION);
  assert.equal(shouldShowVestidorBadge(merged), false);
});

test('public leaderboard ranks players descending by bestDistance and omits sensitive fields', () => {
  const board = buildPublicLeaderboard([
    {
      username: 'ChevoB',
      saveData: { ...createDefaultSave(), bestDistance: 450, bestScore0To100: 78 },
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
    {
      username: 'ChevoTop',
      saveData: { ...createDefaultSave(), bestDistance: 1240, bestScore0To100: 98 },
      updatedAt: '2026-12-01T12:00:00.000Z',
    },
    {
      username: 'ChevoZero',
      saveData: { ...createDefaultSave(), bestDistance: 0, bestScore0To100: 15 },
      updatedAt: '2026-12-01T09:00:00.000Z',
    },
  ]);

  assert.equal(board.length, 3);
  assert.equal(board[0].username, 'ChevoTop');
  assert.equal(board[0].bestDistance, 1240);
  assert.equal(board[1].username, 'ChevoB');
  assert.equal(board[2].username, 'ChevoZero');
  assert.deepEqual(Object.keys(board[0]).sort(), ['bestDistance', 'bestScore0To100', 'updatedAt', 'username']);
});

test('computeSideGallopPose keeps non-crossing feet, rhythmic hop, inverted ~90deg sideways orientation, and flexed posture', () => {
  for (const side of [-1, 1] as const) {
    let minSpreadGap = Number.POSITIVE_INFINITY;
    let maxHopY = 0;
    let minHopY = Number.POSITIVE_INFINITY;

    for (let i = 0; i < 120; i++) {
      const dist = (i / 120) * 18.0;
      const pose = computeSideGallopPose(dist, side);

      // Lead leg spread along travel direction must always stay strictly ahead of trailing leg (never cross)
      const leadForward = -side * pose.leadLegRotZ;
      const trailForward = -side * pose.trailLegRotZ;
      const gap = leadForward - trailForward;
      minSpreadGap = Math.min(minSpreadGap, gap);
      assert.equal(gap >= 0.2, true, `Expected non-crossing foot gap >= 0.2 rad, got ${gap}`);

      // Inverted orientation: Left lane (-1) -> -0.48pi (+X world), Right lane (+1) -> +0.48pi (-X world)
      assert.equal(Math.abs(pose.pivotRotY) > 1.45, true);
      assert.equal(Math.sign(pose.pivotRotY), side);

      // Knees stay bent, heels stay lightly lifted (ball-of-foot bounce), arms stay bent close to torso
      assert.equal(pose.leadShinX >= 0.3 && pose.trailShinX >= 0.3, true);
      assert.equal(pose.leadFootX > 0.1 && pose.trailFootX > 0.1, true);
      assert.equal(pose.leadForearmX < -0.9 && pose.trailForearmX < -0.9, true);

      maxHopY = Math.max(maxHopY, pose.hopY);
      minHopY = Math.min(minHopY, pose.hopY);
    }

    assert.equal(minSpreadGap >= 0.2, true);
    assert.equal(maxHopY >= 0.2, true, `Expected clear rhythmic hop peak >= 0.20, got ${maxHopY}`);
    assert.equal(minHopY <= 0.04, true, `Expected grounded stance rebound <= 0.04, got ${minHopY}`);
  }
});

test('lateralGallopEnabled defaults to true and persists across sanitizeSave and cloud merge', () => {
  const def = createDefaultSave();
  assert.equal(def.lateralGallopEnabled, true);

  const sanitizedDefault = sanitizeSave({});
  assert.equal(sanitizedDefault.lateralGallopEnabled, true);

  const disabled = sanitizeSave({ ...def, lateralGallopEnabled: false });
  assert.equal(disabled.lateralGallopEnabled, false);

  const localNewer: SaveData = {
    ...disabled,
    updatedAt: '2026-12-04T10:00:00.000Z',
  };
  const remoteOlder: SaveData = {
    ...def,
    chuchacoins: 500,
    updatedAt: '2026-12-03T10:00:00.000Z',
  };
  const merged = mergeSaveProgress(localNewer, remoteOlder);
  assert.equal(merged.lateralGallopEnabled, false);
  assert.equal(merged.chuchacoins, 500);
});

test('stepMapIndex scales cleanly across 3+ maps in both directions', () => {
  assert.equal(stepMapIndex(0, 1, 3), 1);
  assert.equal(stepMapIndex(2, 1, 3), 0);
  assert.equal(stepMapIndex(0, -1, 3), 2);
  // Scalable to >3 future maps
  assert.equal(stepMapIndex(3, 1, 5), 4);
  assert.equal(stepMapIndex(4, 1, 5), 0);
  assert.equal(stepMapIndex(0, -1, 5), 4);
});

test('getMapAvailabilityStatus and getNextBuildableZoneId enforce exact Play and Build locking rules', () => {
  const base = createDefaultSave();

  // Map 1 unlocked & incomplete -> Play enabled, Build enabled
  const map1Status = getMapAvailabilityStatus('ruta_uane', base);
  assert.equal(map1Status.canPlay, true);
  assert.equal(map1Status.canBuild, true);
  assert.equal(map1Status.completedStages, 0);

  // Map 2 locked -> Play disabled, Build disabled, synopsis & unlock text present
  const map2Locked = getMapAvailabilityStatus('oasis_universitario', base);
  assert.equal(map2Locked.isUnlocked, false);
  assert.equal(map2Locked.canPlay, false);
  assert.equal(map2Locked.canBuild, false);
  assert.equal(Boolean(map2Locked.description), true);
  assert.equal(Boolean(map2Locked.unlockRequirementText), true);
  assert.equal(getNextBuildableZoneId(base), 'ruta_uane');

  // Complete all 3 buildings of Ruta UANE to stage 5 (15/15) -> Play stays enabled on Ruta UANE, Build becomes DISABLED
  const zone1CompleteSave: SaveData = {
    ...base,
    unlockedScenarios: ['ruta_uane', 'oasis_universitario'],
    completedZones: ['ruta_uane'],
    buildingStages: {
      ruta_rotonda: 5,
      ruta_andador: 5,
      ruta_portico: 5,
    },
  };
  const map1Done = getMapAvailabilityStatus('ruta_uane', zone1CompleteSave);
  assert.equal(map1Done.isComplete, true);
  assert.equal(map1Done.completedStages, 15);
  assert.equal(map1Done.canPlay, true);
  assert.equal(map1Done.canBuild, false);

  const map2Ready = getMapAvailabilityStatus('oasis_universitario', zone1CompleteSave);
  assert.equal(map2Ready.canPlay, true);
  assert.equal(map2Ready.canBuild, true);
  assert.equal(getNextBuildableZoneId(zone1CompleteSave), 'oasis_universitario');

  // All 3 zones 15/15 -> no buildable zone remains
  const allCompleteSave: SaveData = {
    ...zone1CompleteSave,
    unlockedScenarios: ['ruta_uane', 'oasis_universitario', 'zona_academica'],
    completedZones: ['ruta_uane', 'oasis_universitario', 'zona_academica'],
    buildingStages: {
      ruta_rotonda: 5,
      ruta_andador: 5,
      ruta_portico: 5,
      oasis_plazoleta: 5,
      oasis_vending: 5,
      oasis_arboleda: 5,
      academica_atrio: 5,
      academica_circulacion: 5,
      academica_aulas: 5,
    },
  };
  assert.equal(getNextBuildableZoneId(allCompleteSave), null);
});

test('hasMeaningfulSaveProgress and reconcileLocalMigrationChoice prevent leakage and duplication', () => {
  const empty = createDefaultSave();
  assert.equal(hasMeaningfulSaveProgress(empty), false);

  const localProgressed: SaveData = {
    ...empty,
    chuchacoins: 320,
    bestDistance: 410,
    totalRuns: 2,
    unlockedSkins: ['chevo_clasico', 'chevo_paleta'],
  };
  assert.equal(hasMeaningfulSaveProgress(localProgressed), true);

  const remoteSave: SaveData = {
    ...empty,
    chuchacoins: 150,
    bestDistance: 615,
    totalRuns: 3,
    unlockedSkins: ['chevo_clasico', 'chevo_loteria'],
  };

  const merged = reconcileLocalMigrationChoice(localProgressed, remoteSave, 'merge');
  assert.equal(merged.chuchacoins, 320); // max without blind sum duplication
  assert.equal(merged.bestDistance, 615);
  assert.equal(merged.unlockedSkins.includes('chevo_paleta'), true);
  assert.equal(merged.unlockedSkins.includes('chevo_loteria'), true);

  const keepRemote = reconcileLocalMigrationChoice(localProgressed, remoteSave, 'keep_remote');
  assert.equal(keepRemote.chuchacoins, 150);
  assert.equal(keepRemote.bestDistance, 615);
  assert.equal(keepRemote.unlockedSkins.includes('chevo_paleta'), false);

  const useLocal = reconcileLocalMigrationChoice(localProgressed, remoteSave, 'use_local');
  assert.equal(useLocal.chuchacoins, 320);
  assert.equal(useLocal.bestDistance, 410);
});

test('getContextualMapArrows hides prev on first map and next on last map', () => {
  assert.deepEqual(getContextualMapArrows(0, 3), { showPrev: false, showNext: true });
  assert.deepEqual(getContextualMapArrows(1, 3), { showPrev: true, showNext: true });
  assert.deepEqual(getContextualMapArrows(2, 3), { showPrev: true, showNext: false });
  assert.deepEqual(getContextualMapArrows(0, 1), { showPrev: false, showNext: false });
});

test('EL_100_FLIGHT_Y clears trucks cleanly and long elevated decks + coin patterns generate cleanly', () => {
  assert.equal(EL_100_FLIGHT_Y, 8.8);
  assert.equal(EL_100_FLIGHT_Y > TRUCK_HEIGHT + 4.5, true);

  let sawLongDeck = false;
  let sawElevatedLog = false;
  let seed = 91;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 40; i++) {
    const specs = generateRampRouteSpecs(1, 60, rng);
    for (const s of specs) {
      if (s.type === 'tree_deck' && (s.elevatedLength ?? 0) >= 20) sawLongDeck = true;
      if (s.type === 'log' && (s.baseY ?? 0) >= ELEVATED_DECK_Y) sawElevatedLog = true;
    }
  }
  assert.equal(sawLongDeck, true);
  assert.equal(sawElevatedLog, true);

  const leadIn = computeRampLeadInCoins(1, -20, 7.2, 4);
  assert.equal(leadIn.length, 4);
  assert.equal(leadIn[0].z > -20 + 3.6, true);

  const dblArc = computeDoubleTruckArcCoins(0, 1, -30);
  assert.equal(dblArc.length, 4);
  assert.equal(dblArc.every((c) => c.y > TRUCK_HEIGHT), true);

  const sideTrail = computeTruckSideCoins(2, -30);
  assert.equal(sideTrail.length, 4);
  assert.equal(sideTrail.every((c) => c.lane === 2 && c.y < 1.5), true);
});

test('printed_13 CHEVOPAPAS and printed_14 100 DE CALIFICACIÓN unlock rules are exact and exclusive', () => {
  const p13 = PRINTED_STICKER_CATALOG.find((p) => p.id === 'printed_13');
  const p14 = PRINTED_STICKER_CATALOG.find((p) => p.id === 'printed_14');
  assert.equal(p13?.title, 'CHEVOPAPAS');
  assert.equal(p13?.imageUrl, '/assets/aistudio/IMG_20261208_114249_603_9854cd36.png');
  assert.equal(p14?.title, '100 DE CALIFICACIÓN');
  assert.equal(p14?.imageUrl, '/assets/aistudio/IMG-20260918-WA0000_1__0874f48c.jpg');

  const belowScoreSave: SaveData = {
    ...createDefaultSave(),
    bestDistance: 799,
    lastScore0To100: 99,
    bestScore0To100: 99,
    unlockedStickers: ['90', 'infinito'],
  };
  const unlockedBelow = evaluateUnlockedPrintedStickers(belowScoreSave);
  assert.equal(unlockedBelow.includes('printed_13'), false);
  assert.equal(unlockedBelow.includes('printed_14'), false);

  const exact100Save: SaveData = {
    ...belowScoreSave,
    bestDistance: 800,
    lastScore0To100: 100,
    bestScore0To100: 100,
  };
  const unlockedExact = evaluateUnlockedPrintedStickers(exact100Save);
  assert.equal(unlockedExact.includes('printed_13'), true);
  assert.equal(unlockedExact.includes('printed_14'), true);
});

test('parallel/variable ramps enforce post-descent separation, accurate bounds, and single progressive coin lanes', () => {
  const lengths = new Set([
    pickRampLength(() => 0.1),
    pickRampLength(() => 0.5),
    pickRampLength(() => 0.9),
  ]);
  assert.equal(lengths.size, 3);

  // Parallel 2-lane route keeps lanes aligned and respects Variant 2 >= 18m separation between hills
  const parallel = generateRampRouteSpecs([0, 2], 30, () => 0.5);
  const lane0Down = parallel.find(
    (s) => s.lane === 0 && s.type === 'tree_ramp' && (s.endY ?? 0) === 0,
  );
  const lane0SecondUp = parallel.filter(
    (s) => s.lane === 0 && s.type === 'tree_ramp' && (s.startY ?? 0) === 0,
  )[1];
  assert.ok(lane0Down && lane0SecondUp);
  const downBackZ = lane0Down.zOffset - (lane0Down.rampLength ?? 7.2) * 0.5;
  const secondFrontZ = lane0SecondUp.zOffset + (lane0SecondUp.rampLength ?? 7.2) * 0.5;
  assert.equal(downBackZ - secondFrontZ >= 18, true);

  // Variable ramp bounds scale cleanly with rampLength
  const longRampBounds = getObstacleBounds(1, 0, 'tree_ramp', 18, 0, 10.4);
  const shortRampBounds = getObstacleBounds(1, 0, 'tree_ramp', 18, 0, 5.2);
  assert.equal(longRampBounds.maxZ - longRampBounds.minZ > shortRampBounds.maxZ - shortRampBounds.minZ, true);

  // Progressive coin lane moves at most 1 lane per step and always picks an open lane
  let lane: 0 | 1 | 2 = 0;
  for (let i = 0; i < 30; i++) {
    const roll = (i * 0.37) % 1;
    const next = chooseProgressiveCoinLane(lane, [0, 1, 2], () => roll);
    assert.equal(Math.abs(next - lane) <= 1, true);
    lane = next;
  }
  assert.equal(chooseProgressiveCoinLane(0, [2], () => 0.5), 2);
});

test('outer wall 2-hit mechanic rebounds on first impact, crashes on second dizzy impact, and recovers after window', () => {
  let state = createWallImpactState();
  assert.equal(canAttemptWallImpact(0, -1, true, false), true);
  assert.equal(canAttemptWallImpact(1, -1, true, false), false);
  assert.equal(canAttemptWallImpact(0, -1, true, true), false); // El Fénix ignores walls

  // 1st hit in left outer lane -> non-lethal rebound to Lane 1 + recovery window
  const firstHit = resolveWallImpact(state, 0, -1);
  assert.equal(firstHit.outcome, 'rebound');
  assert.equal(firstHit.reboundLane, 1);
  assert.equal(firstHit.nextState.recoveryTimer > 3.0, true);
  assert.equal(firstHit.nextState.staggerTimer > 0.5, true);

  // Within debounce, rapid bounce back on left wall is ignored
  const debouncedHit = resolveWallImpact(firstHit.nextState, 0, -1);
  assert.equal(debouncedHit.outcome, 'ignored');

  // After debounce expires (0.3s) while recovery window still active -> 2nd hit triggers Game Over
  const afterDebounce = tickWallImpactState(firstHit.nextState, 0.3);
  assert.equal(afterDebounce.debounceTimer, 0);
  assert.equal(afterDebounce.recoveryTimer > 0, true);
  const secondHit = resolveWallImpact(afterDebounce, 2, 1);
  assert.equal(secondHit.outcome, 'gameover');

  // If recovery window expires cleanly, a later wall impact is again non-lethal
  const fullyRecovered = tickWallImpactState(firstHit.nextState, 4.0);
  assert.equal(fullyRecovered.recoveryTimer, 0);
  const freshHit = resolveWallImpact(fullyRecovered, 2, 1);
  assert.equal(freshHit.outcome, 'rebound');
  assert.equal(freshHit.reboundLane, 1);
});

test('bestRunRecord snapshot captures winning record without lower-score overwrite and attaches leaderboard details', () => {
  const highRec = buildBestRunRecordFromStats({
    runId: 'run-best-900',
    distance: 900,
    collectedCoins: 420,
    score0To100: 85,
    isInfinito: false,
    stickerId: '80',
    stickerImage: '/assets/stickers_v2/sticker_80.png',
    stickerRankLabel: 'Sobresaliente UANE',
    durationSeconds: 95,
    scenarioId: 'ruta_uane',
  }, '2026-12-08T10:00:00.000Z');

  const lowRec = buildBestRunRecordFromStats({
    runId: 'run-low-150',
    distance: 150,
    collectedCoins: 40,
    score0To100: 25,
    isInfinito: false,
    stickerId: '20',
    stickerImage: '/assets/stickers_v2/sticker_20.png',
    stickerRankLabel: 'En camino',
    durationSeconds: 20,
    scenarioId: 'ruta_uane',
  }, '2026-12-08T10:05:00.000Z');

  const winner = pickWinningBestRunRecord(highRec, lowRec, 900);
  assert.equal(winner?.runId, 'run-best-900');
  assert.equal(winner?.coins, 420);

  const board = buildPublicLeaderboard([
    {
      userId: 'u1',
      username: 'ChevoStar',
      saveData: {
        ...createDefaultSave(),
        bestDistance: 900,
        bestScore0To100: 85,
        bestRunRecord: winner,
      },
      updatedAt: '2026-12-08T10:00:00.000Z',
    },
  ]);
  assert.equal(board[0].recordCoins, 420);
  assert.equal(board[0].recordRunId, 'run-best-900');
  assert.equal(board[0].recordStickerId, '80');
});
