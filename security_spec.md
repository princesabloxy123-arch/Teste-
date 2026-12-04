# Security Specification — HostBR Firestore Rules

## 1. Data Invariants
- All user-owned documents (`config`, `dnsRecords`, `items`, `steps`) reside strictly under `/users/{userId}/...`.
- Only verified Google-authenticated users (`request.auth != null && request.auth.token.email_verified == true`) may read or write their own `userId` subtree (`request.auth.uid == userId`).
- Every document stores an immutable `ownerId == request.auth.uid` and server-verified timestamps (`createdAt == request.time`, `updatedAt == request.time`).
- All document IDs must match `^[a-zA-Z0-9_-]+$` (`<= 128` chars) and all string fields enforce bounded `.size()` limits.
- Every `allow list` validates `resource.data.ownerId == request.auth.uid` directly without extra `get()`/`exists()` reads.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1/items/i1` -> denied (`isSignedIn()` false).
2. Unverified email user writing `/users/u1/items/i1` (`email_verified: false`) -> denied.
3. Cross-user read/write (`uid = u2` accessing `/users/u1/config/main`) -> denied (`isOwner(userId)` false).
4. Identity spoofing on create (`/users/u1/items/i1` with `ownerId: "u2"`) -> denied.
5. Shadow field injection on create (`/users/u1/items/i1` with extra `isAdmin: true`) -> denied (`keys().hasOnly(...)`).
6. Oversized document ID (`1500` chars) on `/users/u1/items/{id}` -> denied (`isValidId()`).
7. Oversized `details` string (`> 400` chars) on `DatabaseItem` -> denied.
8. Invalid enum `status: "Hackeado"` on `DatabaseItem` -> denied.
9. Client-forged `createdAt` timestamp (`!= request.time`) on create -> denied.
10. Mutating immutable `ownerId` or `createdAt` on update -> denied.
11. Invalid `port: 99999` or `port: 22` on `SiteConfig` -> denied.
12. Invalid `record_type: "SRV"` on `DnsRecord` -> denied.
