# Security Specification & Rules Audit

## 1. Data Invariants
1. `pro_waitlist/{signupId}` documents represent personally identifiable email addresses and MUST NOT be readable, listable, updatable, or deletable by non-admin visitors.
2. Any public visitor may submit (`create`) a waitlist signup document ONLY if:
   - `signupId` matches `^[a-zA-Z0-9_-]{1,128}$`.
   - Keys strictly match allowed fields (`email`, `source`, `createdAt`, optional `planInterest`).
   - `email` is a valid email string between 5 and 160 characters matching the blueprint regex.
   - `source` is a non-empty string up to 80 characters.
   - `planInterest`, if provided, is one of `pro_monthly`, `pro_annual`, or `team_api`.
   - `createdAt` equals `request.time` (server timestamp).
3. All other collections and paths default to `allow read, write: if false;`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow/Ghost Field on Create**: `{ email: "user@example.com", source: "/pro", createdAt: request.time, isAdmin: true }` -> Rejected by `keys().hasOnly(...)`.
2. **Oversized Email (Resource Poisoning)**: `{ email: "<200 chars>@example.com", source: "/pro", createdAt: request.time }` -> Rejected by `size() <= 160`.
3. **Malformed Email String**: `{ email: "not-an-email", source: "/pro", createdAt: request.time }` -> Rejected by regex `.matches(...)`.
4. **Spoofed Client Timestamp**: `{ email: "user@example.com", source: "/pro", createdAt: "2020-01-01T00:00:00Z" }` -> Rejected by `createdAt == request.time`.
5. **Invalid planInterest Enum**: `{ email: "user@example.com", source: "/pro", planInterest: "free_forever_hack", createdAt: request.time }` -> Rejected by enum check.
6. **Public `get` of Waitlist Doc (PII Leak)**: Unauthenticated or non-admin `get(/pro_waitlist/abc)` -> Rejected because `isAdmin()` is false.
7. **Public `list` Query Scraping**: Unauthenticated or non-admin `list(/pro_waitlist)` -> Rejected because `isAdmin()` is false.
8. **Public `update` Tampering**: Unauthenticated `update(/pro_waitlist/abc)` -> Rejected because `isAdmin()` is false.
9. **Public `delete`**: Unauthenticated `delete(/pro_waitlist/abc)` -> Rejected because `isAdmin()` is false.
10. **Unverified Admin Email Spoof**: Signed-in user with `email == 'hafizmehran735@gmail.com'` and `email_verified == false` -> Rejected by `email_verified == true`.
11. **Path ID Poisoning**: Creating `/pro_waitlist/bad$id/extra` or oversized ID -> Rejected by `isValidId(signupId)`.
12. **Arbitrary Collection Write**: Writing to `/users/123` or `/settings/global` -> Rejected by catch-all deny rule.
