# BriefReady Firestore Security Specification

## Data Invariants
1. **Default Deny**: Any path not explicitly matched is denied for both read and write.
2. **Owner-Only PII Isolation**: `/users/{userId}` holds private email/profile fields and is readable/writable strictly by `request.auth.uid == userId`.
3. **Strict Ownership & Subcollection Scoping**: Every brief under `/users/{userId}/briefs/{briefId}` requires `ownerId == userId == request.auth.uid`. No cross-user reads or list scraping.
4. **Master Gate on Snapshots**: Every snapshot under `/users/{userId}/briefs/{briefId}/snapshots/{snapshotId}` verifies the parent brief exists and belongs to `request.auth.uid`.
5. **Immutable Identity & Temporal Integrity**: `uid`, `ownerId`, `id`, `briefId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Bounds**: Exact key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), bounded string lengths, bounded list sizes (<= 150), regex-validated IDs (`^[a-zA-Z0-9_\-]+$`), and `email_verified == true` for writes.

## Dirty Dozen Adversarial Payloads (all must return PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice/briefs/b1`.
2. Authenticated `bob` reading `/users/alice` (PII leak attempt).
3. Authenticated `bob` listing `/users/alice/briefs`.
4. Creating a brief with `ownerId: "alice"` while signed in as `bob`.
5. Creating a brief with unverified email token (`email_verified: false`).
6. Creating a brief with a 500-char junk `briefId` (`isValidId` poisoning).
7. Shadow update injecting `{ role: "admin" }` or `{ isVerified: true }` on `/users/alice`.
8. Updating a brief with a mutated `createdAt` or `ownerId`.
9. Updating a brief with a client-forged `updatedAt` not equal to `request.time`.
10. Creating a brief with `originalRequest` exceeding 50,000 characters.
11. Creating a snapshot whose parent brief does not exist (orphaned write).
12. Passing `activeStep: 99` or a 200-item `confirmed` array (value poisoning).
