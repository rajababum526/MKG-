# MKG Cyber Security — Firestore Security Specification

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`enrollments`, `quiz_results`, `bookmarks`, `assessments`, `tool_history`, `notifications`, `ai_conversations`, `comments`, `audit_logs`) MUST carry a `userId` / `authorId` / `actorId` strictly equal to `request.auth.uid` on creation and immutable on update.
2. **PII Isolation**: User email addresses and private preferences live exclusively in `/users/{userId}/private/{docId}` (readable only by owner or verified Admin), `/support_tickets` (readable only by ticket owner or Admin), and `/newsletter_subscribers` (readable only by Admin).
3. **Zero Privilege Escalation**: Regular users cannot create or modify `/roles/{userId}` documents or change their `role` field on `/users/{userId}`. Only verified Super Admins / Admins can assign roles.
4. **Temporal & Schema Integrity**: Every document write validates required keys (`hasAll`), exact allowed keys (`hasOnly`), strict types and `.size()` bounds on every string and array, and `request.time` server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
5. **No Client-Delegated Queries**: Every `allow list` rule enforces ownership or published status directly on `resource.data`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Role Escalation**: `POST /users/{uid}` with `role: "super_admin"` or `isAdmin: true`.
2. **Shadow Ghost Field Injection**: `POST /assessments/{id}` with valid fields plus `isVerified: true`.
3. **Email Spoofing Admin Bypass**: Token with `email: "rajababum526@gmail.com"` and `email_verified: false` attempting admin write.
4. **PII Blanket Read**: Authenticated non-owner reading `/users/{otherUid}/private/profile`.
5. **Cross-User Enrollment Forgery**: User A creating `/enrollments/{id}` with `userId: "userB"`.
6. **ID Poisoning**: Creating `/courses/` with a 500-char doc ID or `/` / `$` special characters.
7. **Denial of Wallet Payload**: Creating `/articles/{id}` with a 50KB `summary` string or 500-element array.
8. **Timestamp Spoofing**: Creating `/audit_logs/{id}` with backdated client `createdAt` instead of `request.time`.
9. **Immutable Owner Tampering**: Updating `/assessments/{id}` to reassign `userId` to another user.
10. **Terminal State Override**: Non-admin updating `/support_tickets/{id}` once `status == "resolved"`.
11. **Query Scraping**: Unauthenticated or non-admin `list` query on `/newsletter_subscribers` or `/audit_logs`.
12. **Audit Log Tampering**: Any user attempting `update` or `delete` on `/audit_logs/{id}`.
