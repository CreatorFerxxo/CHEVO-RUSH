# CHEVO RUSH — Security Specification & Payload-First TDD

## 1. Data Invariants

1. **PII Isolation**: Email addresses (`email`) and migration origins (`legacyMigratedFrom`) exist ONLY in `/users/{userId}` and NEVER in `/leaderboard/{userId}`. Collection listing (`list`) on `/users` is unconditionally `false`.
2. **Owner-Only Private Access**: Only an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`) can read or write `/users/{userId}`, `/users/{userId}/player_saves/{saveId}`, and `/users/{userId}/sync_receipts/{syncId}`.
3. **Master Gate Relational Integrity**: Subcollections `/player_saves/{saveId}` and `/sync_receipts/{syncId}` verify parent existence via `get(/databases/$(database)/documents/users/$(userId))` before permitting reads or writes.
4. **Canonical Save Document Key**: `player_saves` only permits `saveId == 'current'` and forbids listing (`allow list: if false;`), preventing orphaned extra save documents.
5. **Atomic Sync Receipts (`existsAfter`)**: Creating `/users/{userId}/sync_receipts/{syncId}` requires parent `/users/{userId}` and `/users/{userId}/player_saves/current` to exist before or after the batch (`exists` / `existsAfter`). Receipts are immutable (`update: false, delete: false`).
6. **Temporal Integrity & Immortality**: `createdAt == request.time` on create and `createdAt == existing().createdAt` on update; `updatedAt == request.time` on both create and update. `userId` is immutable after creation.
7. **Strict Key & Size Governance**: Every document validates exact `hasAll` and `hasOnly` keys on create, `affectedKeys().hasOnly(...)` on update, bounded string lengths, and bounded list sizes with first-element type validation.
8. **Public Leaderboard Non-PII, Minimum Threshold & Anti-Downgrade**: `/leaderboard/{userId}` exposes zero PII, verifies `userId == request.auth.uid`, requires `bestDistance >= 1` on creation, enforces valid bounded scores (`0 <= bestScore0To100 <= 100`, `1 <= bestDistance <= 10000000`) plus bounded optional record snapshot fields (`record*`), and strictly rejects updates that do not improve `bestDistance` (or `bestScore0To100` on distance tie).
9. **Best Run Record Integrity**: `PlayerSaveRecord.bestRunRecord` is nullable and strictly validated against bounded fields (`runId`, `distance`, `coins`, `score0To100`, `isInfinito`, `stickerId`, `stickerImage`, `stickerRankLabel`, `durationSeconds`, `scenarioId`, `achievedAt`), while `unlockedPrintedStickers` permits only official IDs `printed_01` through `printed_14`.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)

1. **Identity Spoofing on `/users/{otherUid}`**: Authenticated User A attempts `setDoc` on `/users/userB` with `{ userId: "userA", ... }` -> Denied by `isOwner(userId)`.
2. **Spoofed Owner Field inside Own Path `/users/{uid}`**: User A writes `/users/userA` with `{ userId: "userB", ... }` -> Denied by `data.userId == request.auth.uid`.
3. **Unverified Email Bypass**: User with `request.auth.token.email_verified == false` attempts to create `/users/{uid}` or `/leaderboard/{uid}` -> Denied by `isVerifiedUser()`.
4. **Ghost / Shadow Field Injection**: User A creates `/users/{uid}` or `/leaderboard/{uid}` including an extra field `isAdmin: true` or `isVerified: true` -> Denied by `keys().hasOnly(...)`.
5. **PII Leak Attempt via `/users` List Query**: User A runs `getDocs(collection(db, 'users'))` -> Denied by `allow list: if false;`.
6. **Cross-Account Save Tampering**: User A tries `getDoc` or `setDoc` on `/users/userB/player_saves/current` -> Denied by `isOwner(userId)` + parent gate.
7. **Orphaned Save Creation (Missing Parent `/users/{uid}`)**: Authenticated User A tries writing `/users/userA/player_saves/current` before creating `/users/userA` -> Denied by `exists(/databases/.../users/$(userId))`.
8. **Arbitrary `saveId` Path Injection / Giant ID**: User A tries creating `/users/userA/player_saves/evil_1500char_id...` -> Denied by `isValidId(saveId)` and `saveId == 'current'`.
9. **Client Timestamp Tampering**: User A creates `/users/userA` with `createdAt: Timestamp.fromMillis(1000)` instead of `serverTimestamp()` -> Denied by `incoming().createdAt == request.time`.
10. **Immutable Field Mutation**: User A updates `/users/userA` attempting to alter `createdAt` or `authProvider` or `email` -> Denied by `affectedKeys().hasOnly(...)` and immortality guards.
11. **Unbounded Array / Type Poisoning on `player_saves/current`**: User A tries updating `unlockedSkins` with a 50-element list or `[123]` instead of strings, or `bestScore0To100: 999` -> Denied by `isValidPlayerSaveRecord()`.
12. **Non-Atomic / Orphaned Sync Receipt**: User A creates `/users/userA/sync_receipts/r1` when `/users/userA/player_saves/current` does not exist -> Denied by `exists(...) || existsAfter(...)`.
