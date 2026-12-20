# Dallara Spec Series — Security Specification

## 1. Data Invariants
1. **Fantasy Squad Ownership**: A `/fantasyTeams/{ownerId}` document can only be created, updated, or deleted when `ownerId == request.auth.uid` (or deleted by verified admin). `ownerId` and `createdAt` are immutable after creation.
2. **Fantasy Squad Integrity**: Every squad must contain **exactly 3 driver IDs** (string array bounded to size 3), a valid `constructorId`, a `captainDriverId` strictly present inside `driverIds`, and a manager handle (no PII/email stored).
3. **Zero Client Score Spoofing**: Fantasy points are never stored in client-writable documents; standings are computed dynamically from published `/raceResults/{roundId}` records.
4. **Admin Authority**: Only verified `eonixsrt@gmail.com` (`request.auth.token.email_verified == true`) or UIDs registered in `/admins/{uid}` may publish, edit, or delete `/newsArticles` and `/raceResults`.
5. **Public Query Guarding**: All `allow list` rules explicitly evaluate `resource.data` (`status == 'published'`, `published == true`, or `publicLeaderboard == true`).
6. **Strict Timestamps**: `createdAt` on create and `updatedAt` on update must equal `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Shadow Field Injection** on `/fantasyTeams/{uid}`: adding `isAdmin: true` or `bonusPoints: 500` — blocked by `hasOnly(...)`.
2. **Identity Spoofing** on `/fantasyTeams/{otherUid}`: setting `ownerId: otherUid` — blocked by `ownerId == request.auth.uid`.
3. **Unverified Admin Email Spoof**: token with `email == 'eonixsrt@gmail.com'` and `email_verified == false` — blocked by `email_verified == true`.
4. **ID Poisoning** on `/newsArticles/{1500-char-junk}`: rejected by `isValidId()`.
5. **Captain Outside Squad** on `/fantasyTeams/{uid}`: `captainDriverId` not in `driverIds` — blocked by `data.captainDriverId in data.driverIds`.
6. **Oversized Roster Array**: 10 drivers in `driverIds` — blocked by `data.driverIds.size() == 3`.
7. **Timestamp Backdating**: `createdAt` set to client date instead of `request.time` — blocked.
8. **Immutable Field Overwrite**: changing `ownerId` or `createdAt` on update — blocked.
9. **Unauthorized News Publish**: non-admin creating `/newsArticles/{id}` — blocked by `isAdmin()`.
10. **Unauthorized Race Result Edit**: non-admin modifying `/raceResults/round-1` — blocked by `isAdmin()`.
11. **Draft News Enumeration**: non-admin listing unpublished news drafts — blocked by `resource.data.status == 'published'`.
12. **Private Squad Read Leak**: reading another user's squad where `publicLeaderboard == false` — blocked.
