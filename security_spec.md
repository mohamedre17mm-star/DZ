# DZ Booking Security Specification

## 1. Data Invariants
- Public users may ONLY read (`get`, `list`) listings whose `status == 'approved'`. Pending and rejected listings (and their contact numbers) are strictly readable only by `isAdmin()`.
- Public property submissions (`create` on `/listings/{listingId}`) MUST enforce `status == 'pending'`, `isVip == false`, `isVerified == false`, `rating == 0`, `reviewCount == 0`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
- Only verified admins (`request.auth.token.email_verified == true` and bootstrapped admin email or `admins/{uid}` document) may update moderation status, toggle `isVip` / `isVerified`, edit listings, or delete listings.
- Guest reviews (`/listings/{listingId}/reviews/{reviewId}`) may only be read or created when the parent listing exists and has `status == 'approved'`.
- Analytics events (`/analyticsEvents/{eventId}`) are strictly write-only for visitors (`type` in `['visit', 'pwa_install']`) and strictly read-only for `isAdmin()`.
- `/stats/{docId}` is strictly read/write by `isAdmin()` so the frontend never embeds the admin email address.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Approval Attack**: Public `create` on `/listings/bad1` with `status: "approved"` -> `PERMISSION_DENIED`.
2. **Self-VIP Escalation**: Public `create` on `/listings/bad2` with `isVip: true` -> `PERMISSION_DENIED`.
3. **Self-Verified Escalation**: Public `create` on `/listings/bad3` with `isVerified: true` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Public `create` on `/listings/bad4` adding `extraField: "hack"` -> `PERMISSION_DENIED`.
5. **Unverified Admin Email Spoof**: Request with matching admin email but `email_verified: false` -> `PERMISSION_DENIED`.
6. **Invalid Wilaya Code**: Listing with `wilayaCode: "99"` -> `PERMISSION_DENIED`.
7. **JavaScript Scheme Image Injection**: Listing with `images: ["javascript:alert(1)"]` -> `PERMISSION_DENIED`.
8. **Oversized Description / Poisoned ID**: Listing ID > 128 chars or `description` > 2000 chars -> `PERMISSION_DENIED`.
9. **Pending Listing Read Scraping**: Unauthenticated `list` on `/listings` without `where('status', '==', 'approved')` -> `PERMISSION_DENIED`.
10. **Visitor Analytics Snooping**: Non-admin `list` or `get` on `/analyticsEvents` -> `PERMISSION_DENIED`.
11. **Review on Pending Listing**: `create` on `/listings/pendingId/reviews/r1` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `create` on `/analyticsEvents/e1` with forged `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
