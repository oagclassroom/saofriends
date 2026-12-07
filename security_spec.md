# SAO Friends Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin RBAC Gate**: Only verified HR administrators (`oagclassroom@gmail.com` with `email_verified == true` or UIDs listed in `/admins/{uid}`) may create, update, or delete CMS collections (`settings`, `units`, `queue`, `documents`, `videos`, `guides`, `faqs`, `announcements`, `admins`) or read/delete `analytics`.
2. **Public Onboarding Read**: Newcomers on `/` (mobile/LINE OA) and the `/tv` queue display need read access to public non-PII onboarding CMS collections (`settings`, `units`, `queue`, `documents`, `videos`, `guides`, `faqs`, `announcements`) without requiring Google login.
3. **PDPA-Safe Analytics Isolation**: `/analytics/{recordId}` stores zero personal identifiers (no name, email, phone, or national ID). Only HR Admins can list/read/delete `/analytics`. Newcomers may submit or update their own strictly schema-validated anonymous record (`user-<anonymousId>`).
4. **Strict Keys & Volumetric Guards**: Every write validates document ID regex `^[a-zA-Z0-9_\-]+$`, exact `hasAll`/`hasOnly` keys, data types, enum allowlists, bounded string lengths, bounded array lengths, and server timestamp integrity (`request.time`) on admin writes.
5. **Default Deny**: Catch-all `match /{document=**} { allow read, write: if false; }` is declared first.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated CMS Write**: Non-admin attempts `create` on `/units/unit-hack`.
2. **Spoofed Unverified Admin Email**: User with `email == 'oagclassroom@gmail.com'` and `email_verified == false` attempts `update` on `/settings/app`.
3. **Self-Assigned Admin Escalation**: Regular authenticated user attempts `create` on `/admins/{ownUid}`.
4. **Shadow Field Injection**: Admin sends extra ghost key `isSuperAdmin: true` in `/documents/doc-1`.
5. **ID Poisoning**: Admin attempts `create` with 200-char or slash/space invalid ID on `/queue/bad id!`.
6. **Oversized Image Bomb**: Admin sends `imageDataUrl` > 450,000 bytes on `/announcements/ann-1`.
7. **Invalid Enum Injection**: Admin sends `housingStatus: 'free_mansion'` on `/units/unit-1`.
8. **Invalid Queue Status**: Admin sends `status: 'vip_skip'` on `/queue/q-1`.
9. **Unbounded Array Flood**: Admin sends 50 strings in `preparationSteps` (limit 20) on `/documents/doc-1`.
10. **Unauthorized Analytics Read**: Unauthenticated or non-admin user attempts `list` or `get` on `/analytics`.
11. **Analytics Score Tampering**: Client sends `docsCompletionPct: 999` or `satisfactionRating: 10` on `/analytics/user-1`.
12. **Client Timestamp Forgery**: Admin writes `updatedAt` not matching `request.time` on `/settings/app`.
