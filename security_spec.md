# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Owner-Only User Profile (`/users/{uid}`)**: A user profile can only be read (`get`), created, or updated by the authenticated owner (`request.auth.uid == uid`), with PII (`email`, `birthday`, `gender`, `recoveryPhone`, `recoveryGoogleEmail`) never exposed to `list` queries or other users.
2. **Non-PII Public Profile & Presence (`/publicProfiles/{uid}`)**: Stores only `{ uid, username, displayName, avatarColor, shirtColor, isOnline, lastSeenAt, updatedAt }` with zero PII; single-doc `get` is permitted for signed-in users (`allow list: if false`) and writes are restricted strictly to `isOwner(uid)`.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, `fromUid`, `senderId`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
4. **Bounded Arrays & Strict Schemas**: `unlockedAvatarItems` (`<= 100`), `redeemedPromoCodes` (`<= 25`), `participants` (`== 2`), `robuxBalance` (`0..100000000`), `maxPlayers` (`1..100`), and `thumbnailUrl` (`<= 80000` chars) are bounded and shadow fields are rejected via `hasOnly()`.
5. **Global Experiences & Votes (`/experiences/{experienceId}`, `/experiences/{experienceId}/votes/{uid}`)**: `list` requires `isPublic == true || ownerId == request.auth.uid`. Creators own full edits/deletes; signed-in players can only adjust bounded vote counters (`likes`/`dislikes` +/- 1) or active session counts (`activePlayers`/`visits` +/- 1) on public experiences, with per-user votes isolated to `/votes/{uid}`.
6. **Real-Time Friend Requests & Mutual Friendships (`/friendRequests/{requestId}`, `/friendships/{pairId}`)**: Only `fromUid` or `toUid` can read/list requests; `status` transitions strictly from `'pending'` to `'accepted'` or `'declined'` by `toUid` (terminal state lock). Mutual friendships enforce bounded 2-UID `participants` arrays.
7. **Master-Gated Direct Messages (`/conversations/{pairId}/messages/{messageId}`)**: Reads, queries, and message creation require an existing `/friendships/{pairId}` document containing `request.auth.uid in participants` and enforce `senderId == request.auth.uid` and `pairId == path pairId`.
8. **Immutable Transaction Receipts (`/transactions/{txId}`)**: Transactions can only be read (`get`/`list`) and created by their owning `uid == request.auth.uid`, require an existing `/users/{uid}` profile, and cannot be updated or deleted.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Profile Read**: `get(/users/userA)` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read (PII Leak)**: `get(/users/userA)` as `userB` -> `PERMISSION_DENIED`.
3. **Collection-Wide Public Profile Scraping**: `list(/publicProfiles)` as `userA` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Profile/Experience Create**: `create(/experiences/exp1, { ownerId: "userB", ... })` as `userA` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: `update(/users/userA, { isAdmin: true, updatedAt: serverTimestamp() })` as `userA` -> `PERMISSION_DENIED`.
6. **Negative Robux Balance / Overflow Thumbnail Poisoning**: `update(/users/userA, { robuxBalance: -500 })` or `create(/experiences/exp1, { thumbnailUrl: "<200KB string>" })` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: `create(/friendRequests/req1, { ..., createdAt: "2020-01-01T00:00:00Z" })` -> `PERMISSION_DENIED`.
8. **Path ID Poisoning (>128 chars or invalid chars)**: `create(/experiences/bad$id!, ...)` -> `PERMISSION_DENIED`.
9. **Unauthorized Direct Message Without Friendship**: `create(/conversations/userA_userC/messages/m1, ...)` when `/friendships/userA_userC` does not exist -> `PERMISSION_DENIED`.
10. **Friend Request Terminal State Bypass**: `update(/friendRequests/req1, { status: "pending" })` after `status` is already `'accepted'` -> `PERMISSION_DENIED`.
11. **Experience Vote Manipulation**: Non-owner `update(/experiences/exp1, { likes: 999999 })` -> `PERMISSION_DENIED`.
12. **Message Sender Impersonation**: `create(/conversations/userA_userB/messages/m2, { senderId: "userB", ... })` as `userA` -> `PERMISSION_DENIED`.
