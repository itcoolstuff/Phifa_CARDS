# Security Specification & Payload-First Verification (`cardDesigns`)

## 1. Data Invariants
1. Every document in `/cardDesigns/{designId}` belongs strictly to the authenticated, email-verified user matching `ownerId == request.auth.uid`.
2. `ownerId` and `createdAt` are immutable once created (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`).
3. `createdAt` and `updatedAt` are strictly validated against `request.time`.
4. All 36 fields are explicitly allowlisted on create via `keys().hasAll(...) && keys().hasOnly(...)` and on update via `affectedKeys().hasOnly(...)`.
5. `coverImage` only accepts verified static app assets (`/src/assets/images/...`) or sanitized inline SVG artwork (`data:image/svg+xml;charset=utf-8,...` bounded to 200,000 chars), blocking `javascript:` or external arbitrary URLs.
6. All hex palette fields match `^#[0-9A-Fa-f]{6}$`, enums match fixed sets, and every string has explicit length bounds.

## 2. Adversarial ("Dirty Dozen") Payloads Verified Denied
1. Unauthenticated read/write to `/cardDesigns/{designId}` -> Denied (`isSignedIn()` fails).
2. Unverified email create/update (`email_verified: false`) -> Denied (`isEmailVerified()` fails).
3. Spoofed `ownerId` belonging to another user on create -> Denied (`incoming().ownerId == request.auth.uid` fails).
4. Reassigning `ownerId` on update -> Denied (`incoming().ownerId == existing().ownerId` fails).
5. List query without `ownerId == request.auth.uid` filter -> Denied (`allow list` enforces `existing().ownerId == request.auth.uid`).
6. Injecting shadow field (`isAdmin: true` or `extra: "foo"`) -> Denied (`hasOnly(...)` fails).
7. Forging client-supplied `createdAt` / `updatedAt` timestamp -> Denied (`== request.time` fails).
8. Modifying `createdAt` on update -> Denied (`incoming().createdAt == existing().createdAt` fails).
9. Oversized document ID (`> 128` chars or special characters like `../`) -> Denied (`isValidId(designId)` fails).
10. Invalid hex color (`"red"` or `"#123"`) -> Denied (`isValidHex()` fails).
11. `javascript:alert(1)` or `https://evil.example/x.png` in `coverImage` -> Denied (`isValidCoverImage()` fails).
12. `artworkScale: 999` or negative number -> Denied (`artworkScale >= 1.0 && artworkScale <= 1.45` fails).
