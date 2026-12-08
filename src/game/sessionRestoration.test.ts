import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultSave } from './SaveManager';
import {
  buildFirestoreSavePayload,
  deriveFirebaseUsername,
  mergeLeaderboardEntries,
  parseFirestoreSaveRecord,
  resolveStartupSessionDecision,
} from './sessionRestoration';

test('transient 5xx or offline network errors NEVER revert an authenticated user to Guest or overwrite chevo_rush_save_v5', () => {
  const localProgress = {
    ...createDefaultSave(),
    chuchacoins: 777,
    bestDistance: 910,
    bestScore0To100: 80,
    unlockedStickers: ['80' as const],
  };

  for (const restoreResult of [
    { status: 'transient_error' as const, httpStatus: 503, error: 'Service Unavailable' },
    { status: 'transient_error' as const, httpStatus: 500, error: 'Internal Server Error' },
    { status: 'transient_error' as const, httpStatus: 0, error: 'NetworkError when attempting to fetch resource' },
  ]) {
    const decision = resolveStartupSessionDecision({
      restoreResult,
      activeOwner: 'fb:user_123',
      cachedProfile: {
        id: 'fb:user_123',
        email: 'profe@uane.edu.mx',
        username: 'ChevoPro',
        updatedAt: '2026-12-07T15:00:00.000Z',
        revision: 4,
        provider: 'firebase',
      },
      currentLocalSave: localProgress,
      guestBackup: createDefaultSave(),
    });

    assert.equal(decision.action, 'preserve_cached_on_transient');
    if (decision.action !== 'preserve_cached_on_transient') return;
    assert.equal(decision.keepLocalSaveIntact, true);
    assert.equal(decision.keepActiveOwnerIntact, true);
    assert.equal(decision.profile?.id, 'fb:user_123');
    assert.equal(decision.profile?.username, 'ChevoPro');
    assert.equal(decision.profile?.saveData.chuchacoins, 777);
    assert.equal(decision.profile?.saveData.bestDistance, 910);
  }
});

test('confirmed unauthenticated status clears active session to guest while stashing owner snapshot safely', () => {
  const ownerSave = {
    ...createDefaultSave(),
    chuchacoins: 420,
    bestDistance: 615,
  };
  const guestSave = {
    ...createDefaultSave(),
    chuchacoins: 35,
    bestDistance: 90,
  };

  const decision = resolveStartupSessionDecision({
    restoreResult: { status: 'unauthenticated' },
    activeOwner: 'user-a-uuid',
    cachedProfile: null,
    currentLocalSave: ownerSave,
    guestBackup: guestSave,
  });

  assert.equal(decision.action, 'clear_unauthenticated_to_guest');
  if (decision.action !== 'clear_unauthenticated_to_guest') return;
  assert.equal(decision.stashedOwnerId, 'user-a-uuid');
  assert.equal(decision.stashedOwnerSave?.bestDistance, 615);
  assert.equal(decision.nextGuestSave.bestDistance, 90);
});

test('buildFirestoreSavePayload enforces strict schema bounds and round-trips through parseFirestoreSaveRecord', () => {
  const save = {
    ...createDefaultSave(),
    chuchacoins: 880,
    bestDistance: 1245,
    bestScore0To100: 95,
    unlockedSkins: ['chevo_clasico' as const, 'chevo_paleta' as const],
    buildingStages: {
      ruta_rotonda: 4,
      unknown_corrupt_building: 99,
    },
    unlockedStickers: ['90' as const, 'infinito' as const],
  };

  const payload = buildFirestoreSavePayload({
    uid: 'google-uid-abc',
    revision: 3,
    syncId: 'sync-xyz',
    saveData: save,
  });

  assert.equal(payload.userId, 'google-uid-abc');
  assert.equal(payload.revision, 3);
  assert.equal(payload.lastSyncId, 'sync-xyz');
  assert.deepEqual(payload.buildingStages, { ruta_rotonda: 4 });
  assert.equal(payload.chuchacoins, 880);
  assert.equal(payload.bestDistance, 1245);

  const parsed = parseFirestoreSaveRecord(payload as unknown as Record<string, unknown>);
  assert.equal(parsed.chuchacoins, 880);
  assert.equal(parsed.bestDistance, 1245);
  assert.deepEqual(parsed.buildingStages, { ruta_rotonda: 4 });
  assert.equal(parsed.unlockedStickers.includes('infinito'), true);
});

test('deriveFirebaseUsername and mergeLeaderboardEntries avoid PII and deduplicate entries cleanly', () => {
  assert.equal(
    deriveFirebaseUsername({ displayName: 'Chevo Saltillo!', email: 'c@uane.edu.mx', uid: 'u1' }),
    'Chevo_Saltillo',
  );

  const merged = mergeLeaderboardEntries(
    [
      { username: 'DiagUno', bestDistance: 540, bestScore0To100: 20, updatedAt: '2026-12-07' },
      { username: 'ProfeUANE', bestDistance: 1200, bestScore0To100: 90, updatedAt: '2026-12-07' },
    ],
    [
      { username: 'diaguno', bestDistance: 300, bestScore0To100: 10, updatedAt: '2026-12-06' },
      { username: 'DiagDos', bestDistance: 0, bestScore0To100: 0, updatedAt: '2026-12-07' },
    ],
    25,
  );

  assert.equal(merged.length, 3);
  assert.equal(merged[0].username, 'ProfeUANE');
  assert.equal(merged[1].username, 'DiagUno');
  assert.equal(merged[1].bestDistance, 540);
  assert.equal(merged[2].username, 'DiagDos');
});

test('firestore.rules keys and allowlists stay 100% synchronized with buildFirestoreSavePayload and game catalogs', async () => {
  const fs = await import('node:fs');
  const rulesText = fs.readFileSync('firestore.rules', 'utf8');
  const payload = buildFirestoreSavePayload({
    uid: '28fEpXdqftVvPqYDtP4L9j4iNd33',
    revision: 2,
    syncId: 'sync-123e4567',
    saveData: createDefaultSave(),
  });
  const payloadKeys = Object.keys(payload);
  const fullDocKeys = [...payloadKeys, 'createdAt', 'updatedAt'].sort();

  const hasAllMatch = rulesText.match(
    /function isValidPlayerSaveRecord\(data\) \{\s*return data\.keys\(\)\.hasAll\(\[([\s\S]*?)\]\)\s*&& data\.keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/,
  );
  assert.ok(hasAllMatch, 'isValidPlayerSaveRecord must declare hasAll and hasOnly');
  const extractStrings = (block: string) =>
    Array.from(block.matchAll(/'([^']+)'/g)).map((m) => m[1]);

  assert.deepEqual(extractStrings(hasAllMatch[1]).sort(), fullDocKeys);
  assert.deepEqual(extractStrings(hasAllMatch[2]).sort(), fullDocKeys);

  const affectedMatch = rulesText.match(
    /match \/player_saves\/\{saveId\}[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/,
  );
  assert.ok(affectedMatch, 'player_saves allow update must declare affectedKeys().hasOnly');
  const expectedUpdateKeys = payloadKeys
    .filter((k) => k !== 'userId')
    .concat('updatedAt')
    .sort();
  assert.deepEqual(extractStrings(affectedMatch[1]).sort(), expectedUpdateKeys);

  assert.equal(rulesText.includes('getAfter(/databases/$(database)/documents/users/$(userId)/player_saves/current)'), false);
});

