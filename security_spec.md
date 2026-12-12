# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Owner-Only User Profile (`/users/{uid}`)**: A user profile can only be read (`get`), created, or updated by the authenticated owner (`request.auth.uid == uid`), with PII (`email`, `birthday`, `gender`) never exposed to `list` queries or other users.
2. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
3. **Bounded Arrays & Strict Schemas**: `unlockedAvatarItems` and `redeemedPromoCodes` are bounded to `<= 25` string entries, `robuxBalance` is bounded `0..100000000`, and unknown shadow fields are rejected via `hasOnly()`.
4. **Master Gate on Subcollections (`/users/{uid}/experiences/{experienceId}`, `/users/{uid}/friends/{friendId}`)**: Subcollection writes require the parent `/users/{uid}` document to exist (`exists(...)`), enforce matching `ownerId == uid == request.auth.uid` and `id == pathId`, and enforce `resource.data.ownerId == request.auth.uid` on `list`.
5. **Immutable Transaction Receipts (`/transactions/{txId}`)**: Transactions can only be read (`get`/`list`) and created by their owning `uid == request.auth.uid`, require an existing `/users/{uid}` profile, and cannot be updated or deleted.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Profile Read**: `get(/users/userA)` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read (PII Leak)**: `get(/users/userA)` as `userB` -> `PERMISSION_DENIED`.
3. **Collection-Wide User Scraping**: `list(/users)` as `userA` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Profile Create**: `create(/users/userA, { uid: "userB", ... })` as `userA` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Profile**: `update(/users/userA, { isAdmin: true, updatedAt: serverTimestamp() })` as `userA` -> `PERMISSION_DENIED`.
6. **Negative Robux Balance Poisoning**: `update(/users/userA, { robuxBalance: -500, updatedAt: serverTimestamp() })` as `userA` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: `create(/users/userA, { ..., createdAt: "2020-01-01T00:00:00Z" })` -> `PERMISSION_DENIED`.
8. **Path ID Poisoning (>128 chars or invalid chars)**: `create(/users/userA/experiences/bad$id!, ...)` -> `PERMISSION_DENIED`.
9. **Orphaned Subcollection Write (No Parent User Doc)**: `create(/users/userC/friends/f1, ...)` when `/users/userC` does not exist -> `PERMISSION_DENIED`.
10. **Cross-User Experience List**: `list(/users/userA/experiences)` as `userB` -> `PERMISSION_DENIED`.
11. **Transaction Tampering (Update/Delete)**: `update(/transactions/tx1, { robuxAmount: 999999 })` or `delete(/transactions/tx1)` as `userA` -> `PERMISSION_DENIED`.
12. **Transaction UID Impersonation**: `create(/transactions/tx2, { uid: "userB", ... })` as `userA` -> `PERMISSION_DENIED`.
