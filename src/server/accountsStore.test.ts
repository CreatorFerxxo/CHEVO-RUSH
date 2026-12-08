import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAccountsStore } from './accountsStore';

function makeTempDbPath(): { dir: string; dbPath: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chevo-sqlite-test-'));
  return { dir, dbPath: path.join(dir, 'test.db') };
}

test('SQLite AccountsStore hashes passwords with bcryptjs, persists sessions across DB reopen, and isolates accounts', () => {
  const { dir, dbPath } = makeTempDbPath();
  try {
    let store = createAccountsStore({ dbPath });

    // Empty leaderboard initially — zero hardcoded fake records
    assert.deepEqual(store.getPublicLeaderboard(25), []);

    // Register Account A
    const regA = store.registerUser({
      email: 'alice@uane.edu.mx',
      username: 'AliceUane',
      password: 'password123',
      initialSave: { chuchacoins: 100, bestDistance: 250, bestScore0To100: 55 },
    });
    assert.equal(regA.ok, true);
    if (!regA.ok) return;

    // Password must be hashed with bcrypt ($2a$/$2b$) and never plaintext
    const storedHash = store.getPasswordHashForTest('alice@uane.edu.mx');
    assert.equal(Boolean(storedHash && storedHash.startsWith('$2')), true);
    assert.notEqual(storedHash, 'password123');

    // Register Account B with completely clean state
    const regB = store.registerUser({
      email: 'bob@uane.edu.mx',
      username: 'BobUane',
      password: 'password456',
      initialSave: { chuchacoins: 0, bestDistance: 0, bestScore0To100: 0 },
    });
    assert.equal(regB.ok, true);
    if (!regB.ok) return;

    // Save progress for Account A using syncId idempotency
    const save1 = store.saveUserProgress({
      userId: regA.user.id,
      syncId: 'sync-001',
      saveData: { chuchacoins: 340, bestDistance: 620, bestScore0To100: 84 },
    });
    assert.equal(save1.ok, true);
    if (!save1.ok) return;
    assert.equal(save1.deduplicated, false);
    assert.equal(save1.user.revision, 2);

    // Duplicate retry with same syncId must be deduplicated without incrementing revision
    const retrySave = store.saveUserProgress({
      userId: regA.user.id,
      syncId: 'sync-001',
      saveData: { chuchacoins: 999, bestDistance: 9999, bestScore0To100: 100 },
    });
    assert.equal(retrySave.ok, true);
    if (!retrySave.ok) return;
    assert.equal(retrySave.deduplicated, true);
    assert.equal(retrySave.user.revision, 2);
    assert.equal(retrySave.user.saveData.bestDistance, 620);

    // Close and reopen SQLite DB to simulate full server restart
    store.close();
    store = createAccountsStore({ dbPath });

    // Session token for Account A must STILL be valid after restart
    const restoredA = store.getUserBySessionToken(regA.token);
    assert.equal(restoredA?.id, regA.user.id);
    assert.equal(restoredA?.saveData.bestDistance, 620);
    assert.equal(restoredA?.saveData.chuchacoins, 340);

    // Account B session must ONLY see Account B's isolated save (zero leakage from A)
    const restoredB = store.getUserBySessionToken(regB.token);
    assert.equal(restoredB?.id, regB.user.id);
    assert.equal(restoredB?.saveData.bestDistance, 0);
    assert.equal(restoredB?.saveData.chuchacoins, 0);

    // Real leaderboard contains AliceUane first, BobUane second, and zero emails/PII
    const board = store.getPublicLeaderboard(25);
    assert.equal(board.length, 2);
    assert.equal(board[0].username, 'AliceUane');
    assert.equal(board[0].bestDistance, 620);
    assert.equal(board[1].username, 'BobUane');
    assert.equal(board[1].bestDistance, 0);
    assert.deepEqual(Object.keys(board[0]).sort(), [
      'bestDistance',
      'bestScore0To100',
      'updatedAt',
      'username',
    ]);

    // Password reset revokes old sessions
    const reset = store.resetPassword({
      email: 'alice@uane.edu.mx',
      recoveryCode: regA.recoveryCode,
      newPassword: 'newpassword789',
    });
    assert.equal(reset.ok, true);
    assert.equal(store.getUserBySessionToken(regA.token), null);

    const loginNew = store.loginUser({
      identifier: 'AliceUane',
      password: 'newpassword789',
    });
    assert.equal(loginNew.ok, true);

    store.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AccountsStore hydrates missing rows non-destructively from backup JSON and supports claimLegacyAccount', () => {
  const { dir, dbPath } = makeTempDbPath();
  try {
    const store1 = createAccountsStore({ dbPath });
    const reg = store1.registerUser({
      email: 'diag_uno@uane.edu.mx',
      username: 'DiagUno',
      password: 'secret123',
      initialSave: { chuchacoins: 258, bestDistance: 540, bestScore0To100: 20 },
    });
    assert.equal(reg.ok, true);
    if (!reg.ok) return;

    const claimOk = store1.claimLegacyAccount({
      identifier: 'DiagUno',
      password: 'secret123',
    });
    assert.equal(claimOk.ok, true);
    if (claimOk.ok) {
      assert.equal(claimOk.username, 'DiagUno');
      assert.equal(claimOk.saveData.bestDistance, 540);
      assert.equal(claimOk.saveData.chuchacoins, 258);
    }

    const claimBad = store1.claimLegacyAccount({
      identifier: 'DiagUno',
      password: 'wrong-password',
    });
    assert.equal(claimBad.ok, false);

    // Simulate container restart into empty DB path alongside backup JSON exported from SQLite
    const passwordHash = store1.getPasswordHashForTest('diag_uno@uane.edu.mx');
    assert.ok(passwordHash);
    store1.close();

    const freshDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chevo-sqlite-backup-hydrate-'));
    try {
      const backupPayload = {
        backedUpAt: '2026-12-07T15:00:00.000Z',
        users: [
          {
            id: reg.user.id,
            email: 'diag_uno@uane.edu.mx',
            username: 'DiagUno',
            username_lower: 'diaguno',
            password_hash: passwordHash,
            recovery_code_hash: passwordHash,
            legacy_salt: null,
            created_at: '2026-12-07T14:50:00.000Z',
            updated_at: '2026-12-07T14:55:00.000Z',
          },
        ],
        player_saves: [
          {
            user_id: reg.user.id,
            revision: 7,
            save_json: JSON.stringify({ chuchacoins: 258, bestDistance: 540, bestScore0To100: 20 }),
            updated_at: '2026-12-07T14:55:00.000Z',
          },
        ],
        sessions: [],
        sync_receipts: [],
      };
      fs.writeFileSync(
        path.join(freshDir, 'chevo-rush.backup-2026-12-07T15-00-00-000Z.json'),
        JSON.stringify(backupPayload),
        'utf8',
      );
      const hydratedStore = createAccountsStore({ dbPath: path.join(freshDir, 'chevo-rush.db') });
      const loginAfterHydrate = hydratedStore.loginUser({
        identifier: 'DiagUno',
        password: 'secret123',
      });
      assert.equal(loginAfterHydrate.ok, true);
      if (loginAfterHydrate.ok) {
        assert.equal(loginAfterHydrate.user.saveData.bestDistance, 540);
      }
      hydratedStore.close();
    } finally {
      fs.rmSync(freshDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AccountsStore publishLeaderboardRecord rejects 0m, blocks lower-score overwrites, and stores record snapshot details', () => {
  const { dir, dbPath } = makeTempDbPath();
  try {
    const store = createAccountsStore({ dbPath });
    const reg = store.registerUser({
      email: 'record@uane.edu.mx',
      username: 'RecordPro',
      password: 'password123',
      initialSave: { chuchacoins: 0, bestDistance: 0, bestScore0To100: 0 },
    });
    assert.equal(reg.ok, true);
    if (!reg.ok) return;

    // Cannot publish 0m record
    const zeroPub = store.publishLeaderboardRecord({ userId: reg.user.id });
    assert.equal(zeroPub.ok, true);
    if (zeroPub.ok) assert.equal(zeroPub.status, 'no_record');

    // Sync a 720m record run with snapshot details
    store.saveUserProgress({
      userId: reg.user.id,
      syncId: 'sync-rec-1',
      saveData: {
        chuchacoins: 310,
        bestDistance: 720,
        bestScore0To100: 82,
        bestRunRecord: {
          runId: 'run-720',
          distance: 720,
          coins: 310,
          score0To100: 82,
          isInfinito: false,
          stickerId: '80',
          stickerImage: '/assets/stickers_v2/sticker_80.png',
          stickerRankLabel: 'Sobresaliente UANE',
          durationSeconds: 74,
          scenarioId: 'ruta_uane',
          achievedAt: '2026-12-08T12:00:00.000Z',
        },
      },
    });

    const firstPub = store.publishLeaderboardRecord({ userId: reg.user.id });
    assert.equal(firstPub.ok, true);
    if (!firstPub.ok) return;
    assert.equal(firstPub.status, 'published');
    assert.equal(firstPub.entry?.bestDistance, 720);
    assert.equal(firstPub.entry?.recordCoins, 310);
    assert.equal(firstPub.entry?.recordRunId, 'run-720');

    // Attempting to publish a lower mark (350m) must NOT overwrite or downgrade
    const lowerPub = store.publishLeaderboardRecord({
      userId: reg.user.id,
      candidateDistance: 350,
      candidateScore0To100: 40,
    });
    assert.equal(lowerPub.ok, true);
    if (!lowerPub.ok) return;
    assert.equal(lowerPub.status, 'not_higher');
    assert.equal(lowerPub.entry?.bestDistance, 720);

    // Higher mark (1050m) updates leaderboard cleanly
    const higherPub = store.publishLeaderboardRecord({
      userId: reg.user.id,
      candidateDistance: 1050,
      candidateScore0To100: 100,
      bestRunRecord: {
        runId: 'run-1050',
        distance: 1050,
        coins: 640,
        score0To100: 100,
        isInfinito: false,
        stickerId: '100',
        stickerImage: '/assets/stickers_v2/sticker_100.png',
        stickerRankLabel: 'Calificación Perfecta',
        durationSeconds: 122,
        scenarioId: 'ruta_uane',
        achievedAt: '2026-12-08T12:10:00.000Z',
      },
    });
    assert.equal(higherPub.ok, true);
    if (!higherPub.ok) return;
    assert.equal(higherPub.status, 'updated');
    assert.equal(higherPub.entry?.bestDistance, 1050);
    assert.equal(higherPub.entry?.recordCoins, 640);
    assert.equal(higherPub.entry?.recordStickerId, '100');

    store.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

