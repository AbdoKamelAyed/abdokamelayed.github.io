# Firestore Security Specification

## 1. Data Invariants
1. `visit_events/{eventId}` documents are strictly non-PII page telemetry (no email, phone, IP, name, or private tokens).
2. Document IDs `{eventId}`, `id`, and `sessionId` must match `^[a-zA-Z0-9_\-]+$` and stay within strict byte/length caps (`<= 80` or `<= 128`).
3. Incoming `visit_events` writes are strictly allowlisted via `hasAll(...) && hasOnly(...)` to block any ghost/shadow fields (such as `isAdmin`, `email`, or oversized payloads).
4. `createdAt` on `visit_events` must equal `request.time` (server timestamp integrity).
5. `visit_events` are immutable after creation (`allow update: if false`), and only verified admins (`isAdmin()`) may delete documents.
6. `/admins/{adminId}` is readable only by the matching authenticated user (`request.auth.uid == adminId`) and never writable or listable from clients.
7. `/test/{docId}` permits only single-document `get` (for connection validation) and denies `list` and `write`.

## 2. Adversarial Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection**: Creating a `visit_events` doc containing `{ ..., isAdmin: true }`.
2. **PII Leak Attempt**: Creating a `visit_events` doc containing `{ ..., email: "user@example.com" }`.
3. **Invalid Document ID Poisoning**: Creating `/visit_events/bad$id..with..spaces` or a 500-char doc ID.
4. **Spoofed Client Timestamp**: Creating a `visit_events` doc with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
5. **Oversized Path / Denial of Wallet**: Creating a `visit_events` doc with a 5KB `path` or `title` string.
6. **Invalid Browser Enum**: Creating a `visit_events` doc with `browser: "MaliciousBot<script>"`.
7. **Invalid Device Enum**: Creating a `visit_events` doc with `device: "mainframe"`.
8. **Invalid Language Enum**: Creating a `visit_events` doc with `lang: "fr"`.
9. **Malformed DateKey**: Creating a `visit_events` doc with `dateKey: "not-a-date"`.
10. **Immutable Event Tampering**: Calling `update` on any existing `/visit_events/{eventId}` document.
11. **Unauthorized Telemetry Wipe**: Unauthenticated or non-admin user calling `delete` on `/visit_events/{eventId}`.
12. **Privilege Escalation on `/admins`**: Authenticated user attempting to write `/admins/{uid}` with `{ role: "admin" }`, or reading another UID's `/admins/{otherUid}`.
