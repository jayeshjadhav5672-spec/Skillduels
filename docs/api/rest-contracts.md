# SkillDuels REST API Contract — v0.1

## 1. Contract Version and Status

| Field                       | Value                                                                             |
| --------------------------- | --------------------------------------------------------------------------------- |
| Contract version            | `0.1.0` (Draft)                                                                   |
| Status                      | **DRAFT — NOT APPROVED (pending Shravan and Roshan review)**                      |
| Author / Owner              | Prashik Ahire (`@prashikahire7-byte`) — Backend Domain 1                          |
| Frontend reviewer           | Shravan (`@jayeshjadhav5672-spec`) — Team Lead / Frontend & Integration Owner     |
| Backend / Realtime reviewer | Roshan (`@roshanthorat2208-hash`) — Backend Engineer 2 (Match Engine & Socket.IO) |
| Tracking issue              | [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2)                |
| Branch                      | `feature/2-rest-api-contract-v0-1`                                                |
| Last updated                | `2026-12-24`                                                                      |
| Target shared types package | `packages/contracts` (planned after #2, #3, #4 approval)                          |

> **Governance notice:** This document is a **Draft** contract proposal produced under contract-first development. Do **not** merge or treat any endpoint, error code, token rule, or schema as approved until the sign-off table in [Section 14](#14-team-sign-off-table) is completed via reviewed PR on Issue [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2). No backend implementation is included in this change.

### 1.1 Findings from Existing Repository Baseline

Before drafting v0.1, the following gaps and alignment items were identified across `docs/api/`, `docs/architecture/`, `.github/CODEOWNERS`, and Issues [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2), [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3), [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4), [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10), and [#11](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/11):

1. `docs/api/rest-contracts.md` previously contained only capability requirements with `TBD` contract entries.
2. `docs/api/README.md` offered a candidate error envelope (`{ error: { code, message, details, requestId } }`) without a standardized success/pagination envelope.
3. The original capability list did not explicitly enumerate `logout-all`, admin category listing (`GET /admin/categories`), earned badges vs. full achievements catalogue, or progression/XP history — all are now explicitly specified in v0.1.
4. `docs/api/socket-contracts.md` (#3) and Issue #12 depend on the JWT format, issuer, audience, `sub`/`userId` representation, and session validation contract defined here; these are explicitly documented for Roshan's review.
5. `docs/api/match-completion-integration.md` (#4) leaves the match-completion mechanism, canonical `MatchCompleted` payload, and XP eligibility rules open; REST v0.1 strictly treats those as upstream dependencies and never duplicates Roshan's match logic.
6. Proposed backend module paths under `apps/api/src/` remain provisional until confirmed in Issue [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10).

---

## 2. API Conventions

| Convention              | Specification (Proposed v0.1)                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Protocol                | HTTPS in staging/production; HTTP allowed only on `localhost` during local development.                                                                                                                                                                                                                                             |
| Base URL                | Configured via `VITE_API_BASE_URL` on frontend (no trailing slash). Example local: `http://localhost:4000/api/v1`. Production example: `https://api.skillduels.example/api/v1`.                                                                                                                                                     |
| API versioning          | URL path prefix `/api/v1`. Breaking changes require `/api/v2`, migration notes, and coordinated PRs across `apps/api`, `packages/contracts`, and `apps/web`. Additive backward-compatible changes stay within `v1` with a minor contract version bump.                                                                              |
| Content-Type            | Requests with a body: `Content-Type: application/json; charset=utf-8`. Responses: `Content-Type: application/json; charset=utf-8`. Reject non-JSON request bodies on JSON endpoints with `415 Unsupported Media Type` (`UNSUPPORTED_MEDIA_TYPE`).                                                                                   |
| Character encoding      | UTF-8 across all requests, responses, and headers.                                                                                                                                                                                                                                                                                  |
| HTTP methods            | `GET` (safe, idempotent reads), `POST` (create or non-RESTful actions such as login/refresh/logout), `PATCH` (partial resource updates and state transitions), `DELETE` (soft archive on content resources to preserve historical integrity). `PUT` is reserved for future full-replacement endpoints and not used in v0.1.         |
| Naming                  | Lowercase kebab-case URL segments; plural nouns for collections (`/categories`, `/admin/questions`, `/leaderboards/global`); `camelCase` JSON keys and query parameters.                                                                                                                                                            |
| Correlation ID          | Server accepts an optional client `X-Request-Id` header matching `^[A-Za-z0-9_-]{8,64}$`; otherwise generates a UUIDv4. Echoes it in both the `X-Request-Id` response header and `error.requestId` on errors.                                                                                                                       |
| Timestamps              | **ISO 8601 UTC** strings with millisecond precision, always suffixed with `Z` (e.g., `"2026-12-24T09:15:30.421Z"`). Never Unix seconds/ms in REST JSON bodies (JWT numeric claims `iat`/`exp` follow RFC 7519 Unix seconds).                                                                                                        |
| ID serialization        | MongoDB `ObjectId` values are serialized as lowercase 24-character hexadecimal strings (`^[a-f0-9]{24}$`). Field names are `id` on primary resources and `<entity>Id` for references (`userId`, `categoryId`, `questionId`, `matchId`, `badgeId`, `achievementId`). Internal MongoDB fields `_id` and `__v` are **never** returned. |
| Empty/missing values    | Optional fields that are intentionally empty are serialized as `null` (documented per schema) rather than omitted inconsistently. Collection fields return `[]`, never `null`.                                                                                                                                                      |
| Body size limit         | Maximum JSON request body size: `64 KiB` (`65536` bytes) for v0.1. Oversized payloads return `413 Payload Too Large` (`PAYLOAD_TOO_LARGE`).                                                                                                                                                                                         |
| Strict input validation | Unknown/unexpected body fields are rejected (strict allowlist schema validation) with `400 Bad Request` (`VALIDATION_ERROR`) so mass-assignment attacks (`role`, `xp`, `rank`, `status`, etc.) fail loudly.                                                                                                                         |
| Cache-Control           | All `/auth/*`, `/users/me/*`, `/progression/*`, and `/admin/*` responses send `Cache-Control: no-store`. Public `/categories` and `/leaderboards/*` may use short `public, max-age=30` only when no user-specific `currentUserEntry` is attached; otherwise `private, no-store`.                                                    |

### 2.1 Standard Response Envelopes (Proposed)

> **Status:** Proposed format consistent with Issue #2 and `docs/api/README.md` §4. Pending Shravan's final confirmation.

#### Single-resource success envelope

```json
{
  "data": {
    "id": "676a8c1e2f4b3a001c8e4d12",
    "username": "player123"
  }
}
```

#### Paginated collection success envelope

```json
{
  "data": [
    {
      "id": "676a8c1e2f4b3a001c8e4d12",
      "username": "player123"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 134,
    "totalPages": 7
  }
}
```

When a collection endpoint carries endpoint-specific envelope metadata (for example leaderboard `period` and `currentUserEntry`), it is placed under a top-level `meta` object alongside `data` and `pagination`:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  },
  "meta": {
    "period": {
      "key": "2026-W52",
      "startsAt": "2026-12-21T00:00:00.000Z",
      "endsAt": "2026-12-28T00:00:00.000Z",
      "timezone": "UTC"
    },
    "currentUserEntry": null
  }
}
```

#### Standard error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address."
      }
    ],
    "requestId": "8f1d4a7c-2e91-4b68-9f02-6c7e8b4a1029"
  }
}
```

- `error.code`: Stable `UPPER_SNAKE_CASE` machine-readable identifier (see [Section 7](#7-error-catalogue)). Frontend maps codes to localized/accessible messages.
- `error.message`: Safe, user-friendly English summary. Never contains stack traces, SQL/Mongo queries, secrets, internal hostnames, or raw exception messages.
- `error.details`: Always present as an array (may be `[]` when no field-level errors apply). For body/query/path validation failures, each item contains `{ "field": string, "message": string, "rule"?: string }`.
- `error.requestId`: Correlation ID matching the `X-Request-Id` response header.

### 2.2 Standard HTTP Status Codes

| Status                       | Meaning in SkillDuels REST v0.1                                                                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200 OK`                     | Successful read, update, status transition, logout, token refresh, or soft-archive.                                                                                     |
| `201 Created`                | Resource successfully created (`register`, `admin category create`, `admin question create`).                                                                           |
| `400 Bad Request`            | Malformed JSON, invalid path/query/body validation, invalid pagination, invalid ObjectId format, invalid state transition (if syntactic; semantic conflicts use `409`). |
| `401 Unauthorized`           | Missing, malformed, expired, revoked, or invalid access/refresh token, invalid credentials, or refresh reuse detected.                                                  |
| `403 Forbidden`              | Authenticated user lacks required role (`admin`), or account is `suspended`/`disabled`/`pending_verification`, or CSRF origin validation failed.                        |
| `404 Not Found`              | Unknown route or requested resource does not exist (or is not visible to non-admin caller).                                                                             |
| `409 Conflict`               | Duplicate unique resource (email, username, category slug), disallowed workflow state transition, or concurrent version conflict.                                       |
| `413 Payload Too Large`      | Request body exceeds `64 KiB`.                                                                                                                                          |
| `415 Unsupported Media Type` | Missing or non-JSON `Content-Type` on request expecting JSON body.                                                                                                      |
| `429 Too Many Requests`      | Rate limit exceeded; response includes `Retry-After` (seconds).                                                                                                         |
| `500 Internal Server Error`  | Unexpected server error; returns generic `INTERNAL_ERROR` with `requestId` only.                                                                                        |
| `503 Service Unavailable`    | Service or critical dependency unavailable (e.g., MongoDB unreachable on `/health`).                                                                                    |

---

## 3. Authentication Architecture

This design is coordinated with **Roshan** (Socket.IO handshake and session validation in [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) / [#12](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/12)) and **Shravan** (frontend `AuthProvider`, `apiClient`, and route guards in [#7](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/7) / [#8](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/8)).

### 3.1 Token Model Overview

SkillDuels uses a **dual-token architecture**:

1. **Short-lived Access Token (JWT)** — Sent on protected REST calls in `Authorization: Bearer <accessToken>` and supplied to Socket.IO via `socket.handshake.auth.token` (never in URL query parameters). Held **only in JavaScript memory** on the frontend.
2. **Opaque Rotating Refresh Token (`HttpOnly` Cookie)** — Cryptographically random 256-bit (32-byte) base64url token, stored **SHA-256 hashed** in MongoDB (`auth_sessions`). Never returned in JSON bodies, never readable by frontend JavaScript, never logged.

| Property              | Access Token                                                                                                               | Refresh Token                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Format                | Signed JWT (RFC 7519)                                                                                                      | Opaque 32-byte CSPRNG token (base64url, 43 chars)                                           |
| Signing / Hashing     | `HS256` with >=256-bit `JWT_ACCESS_SECRET` (algorithm pinned server-side; `RS256`/`EdDSA` upgrade noted in Open Decisions) | Stored as `SHA-256` hex digest in `auth_sessions.refreshTokenHash`                          |
| Lifetime (TTL)        | **15 minutes** (`900` seconds) — configurable via `JWT_ACCESS_TTL_SECONDS`                                                 | **7 days** (`604800` seconds) sliding/absolute max **30 days** (`sessionAbsoluteExpiresAt`) |
| Transport (REST)      | `Authorization: Bearer <token>` header                                                                                     | `Set-Cookie: sd_rt=<token>` scoped to `Path=/api/v1/auth`                                   |
| Transport (Socket.IO) | `socket.handshake.auth.token` (proposed for #3 — Roshan confirms)                                                          | Not sent to Socket.IO                                                                       |
| Frontend storage      | **In-memory only** (React state/ref inside `AuthProvider`)                                                                 | Browser cookie jar (`HttpOnly`, inaccessible to JS)                                         |
| Revocation            | Immediate via `sid` lookup in `auth_sessions` + user `status` check                                                        | Immediate via DB deletion/revocation flag (`revokedAt`, `revokedReason`)                    |

### 3.2 JWT Format and Required Claims

Access tokens carry **zero PII** (no email, display name, or password hash). Every verified access token MUST match the following schema:

```json
{
  "sub": "676a8c1e2f4b3a001c8e4d12",
  "sid": "d3f2a9c4-71b8-4e65-9c12-1b8f0a4e93c1",
  "jti": "6b41f8e2-903a-4c11-b44a-f3159b82a702",
  "typ": "access",
  "role": "player",
  "iss": "skillduels-api",
  "aud": "skillduels-clients",
  "iat": 1766567730,
  "exp": 1766568630
}
```

| Claim  | Type                       | Required | Description & Verification Rule                                                                                                                                          |
| ------ | -------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sub`  | `string` (24-hex ObjectId) | Yes      | Canonical `userId`. Identical across REST, Socket.IO, and `MatchCompleted`.                                                                                              |
| `sid`  | `string` (UUIDv4)          | Yes      | Session document ID (`auth_sessions.sessionId`). Checked against active, non-revoked session state.                                                                      |
| `jti`  | `string` (UUIDv4)          | Yes      | Unique token identifier for audit logging and future denylist support.                                                                                                   |
| `typ`  | `"access"`                 | Yes      | Explicit token type guard; server rejects any token where `typ !== "access"`.                                                                                            |
| `role` | `"player" \| "admin"`      | Yes      | Informational claim matching DB role at issuance. **Authoritative check** verifies against the current user record in MongoDB so role demotions take effect immediately. |
| `iss`  | `string`                   | Yes      | Must match `JWT_ISSUER` (default: `"skillduels-api"`).                                                                                                                   |
| `aud`  | `string`                   | Yes      | Must match `JWT_AUDIENCE` (default: `"skillduels-clients"`).                                                                                                             |
| `iat`  | `number`                   | Yes      | Issued-at Unix timestamp (seconds).                                                                                                                                      |
| `exp`  | `number`                   | Yes      | Expiration Unix timestamp (seconds). Reject expired tokens with `401` (`TOKEN_EXPIRED`).                                                                                 |

**Verification rules enforced on every protected REST request (and exposed to Socket.IO via `AuthSessionValidator`):**

1. Verify `Authorization` header matches `^Bearer ([A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+)$`.
2. Verify JWT signature using pinned algorithm (`algorithms: ['HS256']`; reject `none` or unexpected `alg`).
3. Verify `iss`, `aud`, `exp` (clock tolerance: max `5` seconds), and `typ === 'access'`.
4. Verify `sub`, `sid`, and `jti` are present and syntactically valid.
5. Lookup session by `sid` in `auth_sessions`: must exist, `userId === sub`, `revokedAt === null`, and `expiresAt > now`.
6. Lookup user by `sub` in `users`: must exist and `status === 'active'`; use DB `user.role` as the authoritative role for RBAC checks (never trust token `role` alone after a demotion).
7. Attach `{ userId, sessionId, role, accountStatus }` to request context (`req.auth`).

### 3.3 Session Management, Refresh Rotation & Reuse Detection

Each login (or registration with auto-login) creates one **session record** (`auth_sessions`) representing a device/browser login:

- `sessionId` (UUIDv4, unique)
- `familyId` (UUIDv4, groups all rotated refresh tokens belonging to one login lineage)
- `userId` (ObjectId ref `users`)
- `refreshTokenHash` (SHA-256 hex digest of the _current_ active refresh token)
- `previousTokenHashes` (array of superseded hashes with expiry window, or dedicated `refresh_token_records` — unique index on hash recommended for atomic rotation and reuse detection)
- `createdAt`, `lastRefreshedAt`, `expiresAt` (7d sliding), `absoluteExpiresAt` (30d hard cap)
- `revokedAt` (`Date | null`), `revokedReason` (`"logout" | "logout_all" | "reuse_detected" | "account_suspended" | "password_changed" | null`)
- `userAgent` (truncated, sanitized, max 256 chars) and `ipHash` (salted SHA-256 for abuse telemetry — never returned to other users)

**Rotation algorithm (`POST /api/v1/auth/refresh`):**

1. Read `sd_rt` cookie. If missing → `401` (`REFRESH_TOKEN_MISSING`).
2. Validate CSRF `Origin` / `Referer` header (Section 3.7).
3. Compute `hash = sha256(sd_rt)`.
4. Atomically find the matching token record/session:
   - **Not found** → clear cookie, return `401` (`INVALID_REFRESH_TOKEN`).
   - **Found, already revoked or superseded (reuse detected)** → revoke the **entire `familyId`** with `revokedReason = "reuse_detected"`, clear cookie, emit security audit log, return `401` (`REFRESH_TOKEN_REUSE_DETECTED`).
   - **Found, expired (`now >= expiresAt` or `now >= absoluteExpiresAt`)** → mark revoked, clear cookie, return `401` (`REFRESH_TOKEN_EXPIRED`).
   - **Found, valid** → verify user exists and `status === "active"` (otherwise revoke family and return `403` `ACCOUNT_DISABLED`/`ACCOUNT_SUSPENDED`).
5. **Grace window for concurrent tabs (30 seconds?):** Multi-tab browsers may fire two simultaneous refreshes on page load. **Recommended frontend mitigation:** serialize refresh calls per browser via single-flight promise (and `BroadcastChannel` across tabs if desired) so the backend enforces strict rotation without weakening reuse detection. Do **not** add a server grace window in v0.1 unless Shravan confirms multi-tab races require one (see Open Decision `OD-03`).
6. Generate new 32-byte opaque refresh token, store its hash as the active token on the same `sessionId`/`familyId`, mark the old hash superseded, extend `expiresAt = min(now + 7d, absoluteExpiresAt)`, issue a fresh 15-minute access JWT with the same `sid` and current DB `role`.
7. Set rotated `Set-Cookie: sd_rt=...` and return `200 OK` with `{ data: { accessToken, expiresAt, expiresInSeconds, user } }`.

### 3.4 Logout and Logout-All Behavior

- **`POST /api/v1/auth/logout` (single session):** Revokes the session identified by the `sd_rt` cookie (or `req.auth.sessionId` if Bearer header is present and valid). Always clears the `sd_rt` cookie (`Max-Age=0`, matching `Path`, `SameSite`, `Secure`). Idempotent: returns `200 OK` even if the session was already revoked or cookie was missing.
- **`POST /api/v1/auth/logout-all` (all sessions):** Requires a valid Bearer access token. Sets `revokedAt = now` and `revokedReason = "logout_all"` on **all** active `auth_sessions` belonging to `req.auth.userId`, clears the `sd_rt` cookie, and returns `{ data: { revokedSessions: <count> } }`. Also triggers an internal notification hook so Roshan's Socket.IO gateway can disconnect active sockets for revoked sessions (coordinated in #3/#4).

### 3.5 Password Policy and Hashing

- **Hashing algorithm:** `Argon2id` (OWASP recommended baseline: `memoryCost = 19456 KiB` (19 MiB), `timeCost = 2`, `parallelism = 1`, unique 16-byte random salt per password, `hashLength = 32`). Package binding (e.g., `argon2` vs Node.js `crypto.scrypt` fallback if native builds fail on deployment target) is confirmed in Issue [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10)/[#11](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/11).
- **Password validation rules (registration):**
  - Length: minimum `10` characters, maximum `128` characters (reject `> 128` to prevent DoS).
  - Must contain at least: 1 uppercase letter (`A-Z`), 1 lowercase letter (`a-z`), 1 digit (`0-9`), and 1 symbol/special character (or printable non-alphanumeric ASCII).
  - Must NOT equal or contain the user's `username` or email local-part (case-insensitive check).
  - Leading/trailing whitespace is **not** trimmed (passphrases preserved as entered).
  - Timing-safe verification: when login email is not found, perform a dummy hash verification to reduce user-enumeration timing side channels.

### 3.6 Frontend Token Storage & Session Restore Recommendations

1. **Access token:** Store strictly in **JavaScript memory** (React `AuthProvider` ref/state). **Never** store in `localStorage`, `sessionStorage`, IndexedDB, URL query strings, or `console.log`.
2. **Refresh token:** Never touched by frontend JS; automatically sent by browser on `credentials: 'include'` requests to `/api/v1/auth/*`.
3. **App boot / session restore:** On initial mount, `AuthProvider` calls `POST /api/v1/auth/refresh` (with `credentials: 'include'`). If `200`, store the returned `accessToken` in memory and populate `user`. If `401`, treat as logged-out (`status = 'unauthenticated'`) without showing an error banner on public routes.
4. **Mid-session expiry:** When a REST request receives `401` with `error.code === 'TOKEN_EXPIRED'`, `apiClient` executes a **single-flight** `POST /api/v1/auth/refresh`, retries the original request **once** with the new access token, and if refresh fails, clears auth state + TanStack Query cache + disconnects Socket.IO + redirects to login.
5. **Logout:** Call `POST /api/v1/auth/logout`, immediately clear in-memory access token, clear TanStack Query cache, and disconnect Socket.IO cleanly.

### 3.7 Cookie Security & CSRF Considerations

`Set-Cookie` attributes for `sd_rt`:

| Attribute  | Local Dev (`http://localhost`)                                     | Staging / Production (`https://`)                                                                                                        |
| ---------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `HttpOnly` | `true`                                                             | `true`                                                                                                                                   |
| `Secure`   | `false` (only when `NODE_ENV=development` and non-HTTPS localhost) | **`true` (mandatory)**                                                                                                                   |
| `SameSite` | `Lax`                                                              | `Lax` (if same-site) — see `OD-02` if API & Web sit on different registrable domains (`None; Secure` + mandatory Origin + custom header) |
| `Path`     | `/api/v1/auth`                                                     | `/api/v1/auth`                                                                                                                           |
| `Max-Age`  | `604800` (7 days)                                                  | `604800` (7 days)                                                                                                                        |

**CSRF mitigations on cookie-authenticated endpoints (`POST /auth/refresh`, `POST /auth/logout`, `POST /auth/logout-all`):**

1. `SameSite=Lax` blocks cross-site POST requests from sending `sd_rt` on same-site deployments.
2. **Strict `Origin` check:** Server inspects `Origin` header (falling back to `Referer` origin only when `Origin` is absent on same-origin requests) and verifies an **exact match** against `CORS_ALLOWED_ORIGINS`. Missing or disallowed origin on cookie-bearing state-changing requests returns `403` (`CSRF_ORIGIN_REJECTED`).
3. **JSON Content-Type requirement:** Endpoints do not accept `application/x-www-form-urlencoded`, `multipart/form-data`, or `text/plain` (prevents simple HTML form CSRF without preflight).
4. Protected non-auth endpoints rely solely on `Authorization: Bearer <token>`, which browsers never attach automatically — immune to classic CSRF.

### 3.8 CORS Configuration

- `Access-Control-Allow-Origin`: Exact match from `CORS_ALLOWED_ORIGINS` env allowlist (never `*`).
- `Access-Control-Allow-Credentials`: `true` (required for `sd_rt` refresh cookie).
- `Access-Control-Allow-Methods`: `GET, POST, PATCH, DELETE, OPTIONS`.
- `Access-Control-Allow-Headers`: `Authorization, Content-Type, X-Request-Id`.
- `Access-Control-Expose-Headers`: `X-Request-Id, Retry-After`.
- `Access-Control-Max-Age`: `600` (10 minutes).

### 3.9 Authentication & API Rate Limiting

All rate-limit windows return `429 Too Many Requests` with `Retry-After: <seconds>` and `error.code: "RATE_LIMITED"`. Rate-limit headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`) are recommended per IETF standard.

| Scope                                                 | Key                           | Limit (Proposed v0.1)                                       | Window     |
| ----------------------------------------------------- | ----------------------------- | ----------------------------------------------------------- | ---------- |
| `POST /auth/login`                                    | IP + normalized `email`       | 5 failed attempts / account; 20 requests / IP               | 15 minutes |
| `POST /auth/register`                                 | IP                            | 5 requests                                                  | 1 hour     |
| `POST /auth/refresh`                                  | IP + session (`sid` if known) | 30 requests                                                 | 15 minutes |
| `POST /auth/logout` & `logout-all`                    | IP / `userId`                 | 30 requests                                                 | 15 minutes |
| Authenticated player reads/writes                     | `userId`                      | 120 requests                                                | 1 minute   |
| Public reads (`categories`, `leaderboards`, `health`) | IP                            | 60 requests (`/health` excluded from strict cap or 120/min) | 1 minute   |
| Admin mutation endpoints                              | `userId`                      | 60 requests                                                 | 1 minute   |

> Note: v0.1 modular monolith may start with an in-memory store for single-instance dev/MVP, behind a pluggable limiter interface so Redis-backed shared limits can be dropped in for horizontal scaling.

### 3.10 Account Status Handling

| `status`                 | Can login?                                            | Can refresh?         | Protected REST / Socket access? | HTTP error & code          |
| ------------------------ | ----------------------------------------------------- | -------------------- | ------------------------------- | -------------------------- |
| `"active"`               | Yes                                                   | Yes                  | Yes                             | —                          |
| `"suspended"`            | No (temporary moderation hold)                        | No (session revoked) | No                              | `403` `ACCOUNT_SUSPENDED`  |
| `"disabled"`             | No (deactivated/banned)                               | No (session revoked) | No                              | `403` `ACCOUNT_DISABLED`   |
| `"pending_verification"` | No _(reserved — email verification deferred in v0.1)_ | No                   | No                              | `403` `ACCOUNT_UNVERIFIED` |

- Newly registered users default to `"active"` in v0.1 (email verification explicitly deferred — see `OD-01`).
- Changing an account's status to `"suspended"` or `"disabled"` immediately revokes all active `auth_sessions` for that user.

---

## 4. Authorization Matrix

Role model:

- `guest`: Unauthenticated caller (no valid access token).
- `player`: Authenticated user with `role === "player"` and `status === "active"`.
- `admin`: Authenticated user with `role === "admin"` and `status === "active"`.

All authorization checks run **server-side**. Frontend route guards are strictly UX conveniences. Admins retain access to all player endpoints unless noted.

| Endpoint ID       | Method & Path                                       | `guest` | `player` | `admin` | Ownership / Extra Rule                               |
| ----------------- | --------------------------------------------------- | ------- | -------- | ------- | ---------------------------------------------------- |
| `EP-SYS-01`       | `GET /api/v1/health`                                | Allow   | Allow    | Allow   | Public health check; no secrets exposed              |
| `EP-AUTH-01`      | `POST /api/v1/auth/register`                        | Allow   | Allow*   | Allow*  | Always assigns `role: "player"`; ignores client role |
| `EP-AUTH-02`      | `POST /api/v1/auth/login`                           | Allow   | Allow    | Allow   | Requires `status === "active"`                       |
| `EP-AUTH-03`      | `POST /api/v1/auth/logout`                          | Allow** | Allow    | Allow   | Revokes cookie/Bearer session idempotently           |
| `EP-AUTH-04`      | `POST /api/v1/auth/refresh`                         | Cookie  | Cookie   | Cookie  | Valid `sd_rt` cookie + CSRF Origin check             |
| `EP-AUTH-05`      | `POST /api/v1/auth/logout-all`                      | `401`   | Allow    | Allow   | Revokes all sessions of `req.auth.userId`            |
| `EP-AUTH-06`      | `GET /api/v1/auth/me`                               | `401`   | Allow    | Allow   | Returns own auth identity only                       |
| `EP-USER-01`      | `GET /api/v1/users/me/profile`                      | `401`   | Allow    | Allow   | Own profile only                                     |
| `EP-USER-02`      | `GET /api/v1/users/:userId/profile`                 | `401`   | Allow    | Allow   | Public-safe fields only; active users only           |
| `EP-USER-03`      | `PATCH /api/v1/users/me/profile`                    | `401`   | Allow    | Allow   | Allowlisted profile fields only                      |
| `EP-USER-04`      | `GET /api/v1/users/me/matches`                      | `401`   | Allow    | Allow   | Own match history only (via `MatchHistoryReader`)    |
| `EP-CAT-01`       | `GET /api/v1/categories`                            | Allow   | Allow    | Allow   | Active categories only (`status === "active"`)       |
| `EP-CAT-02`       | `GET /api/v1/categories/:categoryId`                | Allow   | Allow    | Allow   | Active categories only (`404` otherwise)             |
| `EP-ADMIN-CAT-01` | `POST /api/v1/admin/categories`                     | `401`   | `403`    | Allow   | Server-verified `admin` role                         |
| `EP-ADMIN-CAT-02` | `PATCH /api/v1/admin/categories/:categoryId`        | `401`   | `403`    | Allow   | Server-verified `admin` role                         |
| `EP-ADMIN-CAT-03` | `PATCH /api/v1/admin/categories/:categoryId/status` | `401`   | `403`    | Allow   | Valid status transitions enforced                    |
| `EP-ADMIN-CAT-04` | `GET /api/v1/admin/categories`                      | `401`   | `403`    | Allow   | Lists all statuses including inactive/archived       |
| `EP-ADMIN-Q-01`   | `GET /api/v1/admin/questions`                       | `401`   | `403`    | Allow   | Full admin fields incl. `correctOptionId`            |
| `EP-ADMIN-Q-02`   | `POST /api/v1/admin/questions`                      | `401`   | `403`    | Allow   | Defaults to `status: "draft"`                        |
| `EP-ADMIN-Q-03`   | `GET /api/v1/admin/questions/:questionId`           | `401`   | `403`    | Allow   | `Cache-Control: no-store`                            |
| `EP-ADMIN-Q-04`   | `PATCH /api/v1/admin/questions/:questionId`         | `401`   | `403`    | Allow   | Blocked on archived questions (`409`)                |
| `EP-ADMIN-Q-05`   | `PATCH /api/v1/admin/questions/:questionId/status`  | `401`   | `403`    | Allow   | Enforces question state machine                      |
| `EP-ADMIN-Q-06`   | `DELETE /api/v1/admin/questions/:questionId`        | `401`   | `403`    | Allow   | Soft archive (never hard delete)                     |
| `EP-PROG-01`      | `GET /api/v1/progression/summary`                   | `401`   | Allow    | Allow   | Own progression summary only                         |
| `EP-PROG-02`      | `GET /api/v1/progression/badges`                    | `401`   | Allow    | Allow   | Own earned badges only                               |
| `EP-PROG-03`      | `GET /api/v1/progression/achievements`              | `401`   | Allow    | Allow   | Catalogue merged with own progress/earned state      |
| `EP-PROG-04`      | `GET /api/v1/progression/history`                   | `401`   | Allow    | Allow   | Own immutable XP transaction ledger                  |
| `EP-LB-01`        | `GET /api/v1/leaderboards/global`                   | Allow   | Allow    | Allow   | Optional Bearer attaches `meta.currentUserEntry`     |
| `EP-LB-02`        | `GET /api/v1/leaderboards/weekly`                   | Allow   | Allow    | Allow   | Optional Bearer attaches `meta.currentUserEntry`     |

_\*Note: If an already authenticated client calls `POST /auth/register`, the frontend normally redirects away; backend still treats it as a new account creation with valid CSRF/rate limits._  
_\*\*`POST /auth/logout` returns `200` idempotently if called with no cookie/token so logout buttons never get stuck on expired sessions._

---

## 5. Complete Endpoint Catalogue

### 5.1 Capability Traceability Summary

| Capability ID          | Endpoint ID(s)                   | Method & Path                                       | Auth / Role               | Status                    |
| ---------------------- | -------------------------------- | --------------------------------------------------- | ------------------------- | ------------------------- |
| `REST-SYS-01`          | `EP-SYS-01`                      | `GET /api/v1/health`                                | Public                    | Draft v0.1                |
| `REST-AUTH-01`         | `EP-AUTH-01`                     | `POST /api/v1/auth/register`                        | Public                    | Draft v0.1                |
| `REST-AUTH-02`         | `EP-AUTH-02`                     | `POST /api/v1/auth/login`                           | Public                    | Draft v0.1                |
| `REST-AUTH-03`         | `EP-AUTH-03`                     | `POST /api/v1/auth/logout`                          | Cookie / Bearer           | Draft v0.1                |
| `REST-AUTH-04`         | `EP-AUTH-06`                     | `GET /api/v1/auth/me`                               | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-AUTH-05`         | `EP-AUTH-04`                     | `POST /api/v1/auth/refresh`                         | Refresh Cookie            | Draft v0.1                |
| `REST-AUTH-06` _(new)_ | `EP-AUTH-05`                     | `POST /api/v1/auth/logout-all`                      | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-PROFILE-01`      | `EP-USER-01`                     | `GET /api/v1/users/me/profile`                      | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-PROFILE-02`      | `EP-USER-02`                     | `GET /api/v1/users/:userId/profile`                 | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-PROFILE-03`      | `EP-USER-03`                     | `PATCH /api/v1/users/me/profile`                    | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-PROFILE-04`      | `EP-USER-04`                     | `GET /api/v1/users/me/matches`                      | Bearer (`player`/`admin`) | Draft v0.1 (coord. #4)    |
| `REST-CAT-01`          | `EP-CAT-01`                      | `GET /api/v1/categories`                            | Public                    | Draft v0.1                |
| `REST-CAT-02`          | `EP-CAT-02`                      | `GET /api/v1/categories/:categoryId`                | Public                    | Draft v0.1                |
| `REST-ADMIN-01`        | `EP-ADMIN-Q-01`                  | `GET /api/v1/admin/questions`                       | Admin                     | Draft v0.1                |
| `REST-ADMIN-02`        | `EP-ADMIN-Q-02`                  | `POST /api/v1/admin/questions`                      | Admin                     | Draft v0.1                |
| `REST-ADMIN-03`        | `EP-ADMIN-Q-03`, `EP-ADMIN-Q-04` | `GET` / `PATCH /api/v1/admin/questions/:questionId` | Admin                     | Draft v0.1                |
| `REST-ADMIN-04`        | `EP-ADMIN-Q-05`                  | `PATCH /api/v1/admin/questions/:questionId/status`  | Admin                     | Draft v0.1                |
| `REST-ADMIN-05`        | `EP-ADMIN-Q-06`                  | `DELETE /api/v1/admin/questions/:questionId`        | Admin                     | Draft v0.1 (soft archive) |
| `REST-ADMIN-06`        | `EP-ADMIN-CAT-01..04`            | `GET`/`POST`/`PATCH` `/api/v1/admin/categories...`  | Admin                     | Draft v0.1                |
| `REST-PROG-01`         | `EP-PROG-01`                     | `GET /api/v1/progression/summary`                   | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-PROG-02`         | `EP-PROG-02`, `EP-PROG-03`       | `GET /api/v1/progression/badges`, `/achievements`   | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-PROG-03` _(new)_ | `EP-PROG-04`                     | `GET /api/v1/progression/history`                   | Bearer (`player`/`admin`) | Draft v0.1                |
| `REST-LB-01`           | `EP-LB-01`                       | `GET /api/v1/leaderboards/global`                   | Public (opt. Bearer)      | Draft v0.1                |
| `REST-LB-02`           | `EP-LB-02`                       | `GET /api/v1/leaderboards/weekly`                   | Public (opt. Bearer)      | Draft v0.1                |

### 5.2 Explicitly Deferred Capabilities (Out of Scope for v0.1)

| Capability                                                            | Reason Deferred                                                                                                                       | Target Phase / Owner       |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Email verification & resend verification link                         | Keeps M1 auth vertical slice focused; `accountStatus: "pending_verification"` enum reserved in schema.                                | Post-M1 (see `OD-01`)      |
| Password reset / forgot password flow                                 | Requires transactional email provider not yet selected.                                                                               | Post-M1 / M2               |
| Avatar file upload (multipart/object storage)                         | v0.1 accepts validated HTTPS URL from allowlisted sources or `null` (default initials avatar).                                        | Optional / M5+             |
| Public match history for other players (`GET /users/:userId/matches`) | Needs privacy review and Roshan's `MatchHistoryReader` agreement.                                                                     | Post-M2 / #4               |
| Individual match detail REST view (`GET /matches/:matchId`)           | Official match result payload owned by Roshan (#3 / #4).                                                                              | Roshan to define if needed |
| Public question retrieval endpoint                                    | **Never allowed by design.** Questions are served exclusively via Roshan's Socket.IO engine without correct answers until resolution. | Prohibited                 |
| Admin user management (suspend/ban/promote API)                       | Initial admin seeded via env/CLI bootstrap (Issue #11). Admin moderation UI for users is out of M2 scope.                             | Post-M2                    |
| Hard delete of questions or categories                                | Violates match-history referential integrity; soft archive used instead.                                                              | Prohibited                 |
| Matchmaking / answer submission / scoring REST endpoints              | Owned by Roshan via Socket.IO (#3).                                                                                                   | Out of scope (#3)          |

---

### 5.3 System Endpoints

#### `EP-SYS-01` — Health Check

- **Endpoint ID:** `EP-SYS-01` (`REST-SYS-01`)
- **Endpoint name:** Service health check
- **HTTP method:** `GET`
- **URL path:** `/api/v1/health` _(Note: Issue #10 may optionally mount a platform liveness alias at `/health` if required by hosting.)_
- **Authentication requirement:** None
- **Required role:** Public (`guest`, `player`, `admin`)
- **Request headers:** Optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** Validate `X-Request-Id` if provided (`^[A-Za-z0-9_-]{8,64}$`).
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": {
    "status": "ok",
    "service": "skillduels-api",
    "version": "0.1.0",
    "timestamp": "2026-12-24T09:15:30.421Z",
    "checks": {
      "database": "up"
    }
  }
}
```

- **Error HTTP status codes:** `503 Service Unavailable`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Database dependency is currently unavailable.",
    "details": [
      {
        "field": "database",
        "message": "Health probe did not respond."
      }
    ],
    "requestId": "8f1d4a7c-2e91-4b68-9f02-6c7e8b4a1029"
  }
}
```

- **Security considerations:** Never return MongoDB URI, hostnames, credentials, environment variables, Node memory internals, or stack traces.
- **Database/module ownership:** Shared backend infrastructure (Prashik lead + Roshan review, Issue #10); performs read-only DB ping only.
- **Automated test cases:**
  - Returns `200` with `status: "ok"` and `checks.database: "up"` when MongoDB connected.
  - Returns `503` with standard error envelope when DB connection drops.
  - Echoes valid `X-Request-Id` and ignores/replaces malformed `X-Request-Id`.
  - Contains no environment or connection string metadata.

---

### 5.4 Authentication and Session Endpoints

#### `EP-AUTH-01` — Register Player

- **Endpoint ID:** `EP-AUTH-01` (`REST-AUTH-01`)
- **Endpoint name:** Register new player account
- **HTTP method:** `POST`
- **URL path:** `/api/v1/auth/register`
- **Authentication requirement:** None
- **Required role:** Public (`guest`)
- **Request headers:** `Content-Type: application/json`; optional `X-Request-Id`; `Origin` validated for cookie issuance
- **Path parameters:** None
- **Query parameters:** None
- **Request body:**

```json
{
  "username": "arjun_quiz",
  "displayName": "Arjun Mehta",
  "email": "arjun.mehta@example.edu",
  "password": "Strong!Pass2026"
}
```

- **Field validation rules:**
  - `username`: required, string, trimmed, lowercase normalized, 3–24 chars, regex `^[a-z0-9_]+$`, cannot start/end with `_`, unique (case-insensitive), reserved names rejected (`admin`, `support`, `system`, `skillduels`, `moderator`, `me`).
  - `displayName`: required, string, trimmed, 2–40 chars, printable UTF-8, HTML control characters rejected.
  - `email`: required, string, trimmed, lowercase normalized, RFC 5322 valid format, max 254 chars, unique.
  - `password`: required, string, **not trimmed**, 10–128 chars, at least 1 uppercase, 1 lowercase, 1 digit, 1 special char; must not contain `username` or email local-part.
  - Strict schema: reject unknown fields including `role`, `status`, `xp`, `rank`, `isAdmin`, `badges`.
- **Success HTTP status:** `201 Created` _(Sets `Set-Cookie: sd_rt=<opaque>; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=604800` and `Cache-Control: no-store` — auto-authenticates player; see `OD-01`.)_
- **Success JSON response:**

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NzZhOGMxZTJmNGIzYTAwMWM4ZTRkMTIiLCJzaWQiOiJkM2YyYTljNC03MWI4LTRlNjUtOWMxMi0xYjhmMGE0ZTkzYzEiLCJyb2xlIjoicGxheWVyIn0.SIGNATURE",
    "tokenType": "Bearer",
    "expiresInSeconds": 900,
    "expiresAt": "2026-12-24T09:30:30.421Z",
    "user": {
      "id": "676a8c1e2f4b3a001c8e4d12",
      "username": "arjun_quiz",
      "displayName": "Arjun Mehta",
      "email": "arjun.mehta@example.edu",
      "avatarUrl": null,
      "role": "player",
      "status": "active",
      "createdAt": "2026-12-24T09:15:30.421Z"
    }
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `409 Conflict`, `413 Payload Too Large`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

Validation failure (`400`):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "password",
        "message": "Password must be at least 10 characters and include upper, lower, digit, and special character.",
        "rule": "password_policy"
      },
      {
        "field": "role",
        "message": "Unexpected field is not allowed.",
        "rule": "unknown_field"
      }
    ],
    "requestId": "11a2c3d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d"
  }
}
```

Duplicate email/username (`409`):

```json
{
  "error": {
    "code": "EMAIL_ALREADY_EXISTS",
    "message": "An account with this email already exists.",
    "details": [
      {
        "field": "email",
        "message": "Email is already registered."
      }
    ],
    "requestId": "11a2c3d4-5e6f-4a7b-8c9d-0e1f2a3b4c5e"
  }
}
```

_(Analogous `409` code: `USERNAME_ALREADY_EXISTS` with `field: "username"`.)_

- **Security considerations:** Always hardcode `role: "player"` and `status: "active"` server-side; ignore/reject client-supplied role/XP fields. Hash password with Argon2id; never log password or tokens. Refresh token only in `HttpOnly` cookie, hashed in DB. Rate limited (5/hour/IP). Initialize empty `progression_profiles` record atomically or lazily with `totalXp: 0, level: 1`. Protect against NoSQL injection (`$gt`, `$ne`) via strict Zod/schema string typing.
- **Database/module ownership:** Prashik — `auth` and `users` modules (`users`, `auth_sessions`, `progression_profiles`).
- **Automated test cases:**
  - Registers valid user, returns `201`, sets `HttpOnly` `sd_rt` cookie, returns `accessToken` + user without `passwordHash`.
  - Rejects duplicate email (`409 EMAIL_ALREADY_EXISTS`) and duplicate username case-insensitively (`409 USERNAME_ALREADY_EXISTS`).
  - Rejects weak password, reserved username, malformed email, oversized body (`413`), wrong `Content-Type` (`415`).
  - Rejects client-supplied `role: "admin"` or `totalXp: 99999` (`400 VALIDATION_ERROR`).
  - Enforces MongoDB operator injection rejection (e.g., `email: { "$ne": "" }` returns `400`).
  - Enforces IP rate limit (`429 RATE_LIMITED` + `Retry-After`).

---

#### `EP-AUTH-02` — Login

- **Endpoint ID:** `EP-AUTH-02` (`REST-AUTH-02`)
- **Endpoint name:** Authenticate user and create session
- **HTTP method:** `POST`
- **URL path:** `/api/v1/auth/login`
- **Authentication requirement:** None
- **Required role:** Public (`guest`)
- **Request headers:** `Content-Type: application/json`; optional `X-Request-Id`; `Origin` validated
- **Path parameters:** None
- **Query parameters:** None
- **Request body:**

```json
{
  "email": "arjun.mehta@example.edu",
  "password": "Strong!Pass2026"
}
```

- **Field validation rules:**
  - `email`: required, string, trimmed, lowercase normalized, valid email format, max 254 chars.
  - `password`: required, string, **not trimmed**, 1–128 chars (do not reveal password-policy regex on login).
  - Strict schema: reject unknown fields.
- **Success HTTP status:** `200 OK` _(Sets `sd_rt` `HttpOnly` cookie and `Cache-Control: no-store`.)_
- **Success JSON response:**

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NzZhOGMxZTJmNGIzYTAwMWM4ZTRkMTIiLCJzaWQiOiI2YjQxZjhlMi05MDNhLTRjMTEtYjQ0YS1mMzE1OWI4MmE3MDIiLCJyb2xlIjoicGxheWVyIn0.SIGNATURE",
    "tokenType": "Bearer",
    "expiresInSeconds": 900,
    "expiresAt": "2026-12-24T09:30:30.421Z",
    "user": {
      "id": "676a8c1e2f4b3a001c8e4d12",
      "username": "arjun_quiz",
      "displayName": "Arjun Mehta",
      "email": "arjun.mehta@example.edu",
      "avatarUrl": null,
      "role": "player",
      "status": "active",
      "createdAt": "2026-12-24T09:15:30.421Z"
    }
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

Invalid credentials (`401` — identical message for unknown email or wrong password):

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password.",
    "details": [],
    "requestId": "22b3c4d5-6e7f-4a8b-9c0d-1e2f3a4b5c6d"
  }
}
```

Suspended account (`403` — checked **only after** valid password verification to prevent enumeration):

```json
{
  "error": {
    "code": "ACCOUNT_SUSPENDED",
    "message": "Your account is currently suspended.",
    "details": [],
    "requestId": "22b3c4d5-6e7f-4a8b-9c0d-1e2f3a4b5c6e"
  }
}
```

- **Security considerations:** Constant-time dummy Argon2id check when email is unknown. Account status (`suspended`/`disabled`/`pending_verification`) checked **only after** password matches. Never reveal whether an email exists. Rate limit both per-IP and per-account (`email`). Never log password.
- **Database/module ownership:** Prashik — `auth` and `users` modules (`users`, `auth_sessions`).
- **Automated test cases:**
  - Valid player and admin login returns `200`, matching DB `role`, `sd_rt` cookie, no `passwordHash`.
  - Wrong password and unknown email both return identical `401 INVALID_CREDENTIALS`.
  - Valid password for `suspended` user returns `403 ACCOUNT_SUSPENDED`; `disabled` returns `403 ACCOUNT_DISABLED`; no session/cookie created.
  - Operator injection payload (`{ "$gt": "" }`) returns `400 VALIDATION_ERROR`.
  - 6th failed attempt triggers `429 RATE_LIMITED` with `Retry-After`.

---

#### `EP-AUTH-03` — Logout (Current Session)

- **Endpoint ID:** `EP-AUTH-03` (`REST-AUTH-03`)
- **Endpoint name:** Log out current session
- **HTTP method:** `POST`
- **URL path:** `/api/v1/auth/logout`
- **Authentication requirement:** Optional (`sd_rt` cookie and/or `Authorization: Bearer <accessToken>`)
- **Required role:** Public / `player` / `admin` (idempotent)
- **Request headers:** `Origin` validated when `sd_rt` cookie is present; optional `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None (empty body accepted without requiring `Content-Type: application/json`; if body is supplied, ignore or require empty `{}`)
- **Field validation rules:** If `sd_rt` cookie is present, validate string format; validate `Origin` against `CORS_ALLOWED_ORIGINS`.
- **Success HTTP status:** `200 OK` _(Always clears `sd_rt` cookie with `Max-Age=0` and sends `Cache-Control: no-store`.)_
- **Success JSON response:**

```json
{
  "data": {
    "loggedOut": true
  }
}
```

- **Error HTTP status codes:** `403 Forbidden` (invalid CSRF `Origin` when cookie present), `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "CSRF_ORIGIN_REJECTED",
    "message": "Request origin is not allowed.",
    "details": [],
    "requestId": "33c4d5e6-7f80-4b9c-ad1e-2f3a4b5c6d7e"
  }
}
```

- **Security considerations:** Revokes the session document in MongoDB (`revokedAt = now`, `revokedReason = "logout"`), immediately invalidating both the refresh token and any remaining TTL on the associated access token `sid`. Notify Socket.IO disconnect hook so active sockets tied to `sid` terminate. Idempotent response avoids leaking session existence.
- **Database/module ownership:** Prashik — `auth` module (`auth_sessions`).
- **Automated test cases:**
  - Active session logout revokes session in DB, clears `sd_rt` cookie, returns `200`.
  - Subsequent `GET /auth/me` with the old access token returns `401 SESSION_REVOKED`.
  - Subsequent `POST /auth/refresh` with the old cookie returns `401`.
  - Calling logout again with no cookie/token still returns `200` and clears cookie.
  - Cross-origin `POST /auth/logout` with `sd_rt` cookie returns `403 CSRF_ORIGIN_REJECTED`.

---

#### `EP-AUTH-04` — Refresh Access Token

- **Endpoint ID:** `EP-AUTH-04` (`REST-AUTH-05`)
- **Endpoint name:** Rotate refresh token and issue new access token
- **HTTP method:** `POST`
- **URL path:** `/api/v1/auth/refresh`
- **Authentication requirement:** Valid `sd_rt` `HttpOnly` cookie
- **Required role:** Session owner (`player` or `admin`)
- **Request headers:** `Cookie: sd_rt=<opaque>`; `Origin` header (CSRF validated); optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None (or empty `{}`)
- **Field validation rules:** `sd_rt` cookie must exist and match `^[A-Za-z0-9_-]{32,128}$`. `Origin` must match `CORS_ALLOWED_ORIGINS`.
- **Success HTTP status:** `200 OK` _(Sets rotated `Set-Cookie: sd_rt=<new_opaque>; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=604800` and `Cache-Control: no-store`.)_
- **Success JSON response:**

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NzZhOGMxZTJmNGIzYTAwMWM4ZTRkMTIiLCJzaWQiOiI2YjQxZjhlMi05MDNhLTRjMTEtYjQ0YS1mMzE1OWI4MmE3MDIiLCJyb2xlIjoicGxheWVyIn0.NEW_SIGNATURE",
    "tokenType": "Bearer",
    "expiresInSeconds": 900,
    "expiresAt": "2026-12-24T09:45:30.421Z",
    "user": {
      "id": "676a8c1e2f4b3a001c8e4d12",
      "username": "arjun_quiz",
      "displayName": "Arjun Mehta",
      "email": "arjun.mehta@example.edu",
      "avatarUrl": null,
      "role": "player",
      "status": "active",
      "createdAt": "2026-12-24T09:15:30.421Z"
    }
  }
}
```

- **Error HTTP status codes:** `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

Reuse detected (`401` — entire token family revoked and cookie cleared):

```json
{
  "error": {
    "code": "REFRESH_TOKEN_REUSE_DETECTED",
    "message": "Session has been invalidated for security reasons. Please log in again.",
    "details": [],
    "requestId": "44d5e6f7-8091-4cad-be2f-3a4b5c6d7e8f"
  }
}
```

Missing/expired token (`401`):

```json
{
  "error": {
    "code": "REFRESH_TOKEN_EXPIRED",
    "message": "Your session has expired. Please log in again.",
    "details": [],
    "requestId": "44d5e6f7-8091-4cad-be2f-3a4b5c6d7e90"
  }
}
```

- **Security considerations:** Strict atomic rotation; presenting any superseded/revoked token triggers family-wide revocation (`revokedReason = "reuse_detected"`). Always clears cookie on `401`/`403`. Rejects disallowed `Origin` (`403 CSRF_ORIGIN_REJECTED`). Refresh token never appears in response body or logs. Re-reads user `role` and `status` from DB so role changes apply on refresh.
- **Database/module ownership:** Prashik — `auth` and `users` modules (`auth_sessions`, `users`).
- **Automated test cases:**
  - Valid cookie rotates token hash, sets new `sd_rt` cookie, returns fresh JWT with same `sid`.
  - Replaying previously rotated `sd_rt` returns `401 REFRESH_TOKEN_REUSE_DETECTED` and revokes the entire session family (new token also stops working).
  - Missing cookie returns `401 REFRESH_TOKEN_MISSING`.
  - Expired or past-`absoluteExpiresAt` cookie returns `401 REFRESH_TOKEN_EXPIRED`.
  - User suspended after login receives `403 ACCOUNT_SUSPENDED` and session is revoked.
  - Disallowed `Origin` returns `403 CSRF_ORIGIN_REJECTED`.

---

#### `EP-AUTH-05` — Logout All Sessions

- **Endpoint ID:** `EP-AUTH-05` (`REST-AUTH-06`)
- **Endpoint name:** Revoke all active sessions for current user
- **HTTP method:** `POST`
- **URL path:** `/api/v1/auth/logout-all`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; `Origin` validated if cookie present; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** Access JWT and session must pass Section 3.2 validation.
- **Success HTTP status:** `200 OK` _(Clears `sd_rt` cookie and sends `Cache-Control: no-store`.)_
- **Success JSON response:**

```json
{
  "data": {
    "revokedSessions": 3
  }
}
```

- **Error HTTP status codes:** `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "SESSION_REVOKED",
    "message": "Your session is no longer valid. Please log in again.",
    "details": [],
    "requestId": "55e6f708-91a2-4dbe-cf30-4b5c6d7e8f9a"
  }
}
```

- **Security considerations:** Scoped strictly to `req.auth.userId`. Marks all non-revoked sessions with `revokedAt = now, revokedReason = "logout_all"`. Emits internal session-revocation signal so Roshan's Socket.IO gateway can disconnect all open sockets for that user.
- **Database/module ownership:** Prashik — `auth` module (`auth_sessions`).
- **Automated test cases:**
  - User with 3 active sessions calls `logout-all` → returns `revokedSessions: 3`, all 3 refresh cookies and access tokens subsequently fail with `401 SESSION_REVOKED`.
  - Does not affect another user's active sessions.
  - Missing/expired access token returns `401`.

---

#### `EP-AUTH-06` — Get Current Authenticated User

- **Endpoint ID:** `EP-AUTH-06` (`REST-AUTH-04`)
- **Endpoint name:** Fetch current authenticated user identity
- **HTTP method:** `GET`
- **URL path:** `/api/v1/auth/me`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** Access JWT and session must pass Section 3.2 validation.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8c1e2f4b3a001c8e4d12",
    "username": "arjun_quiz",
    "displayName": "Arjun Mehta",
    "email": "arjun.mehta@example.edu",
    "avatarUrl": null,
    "role": "player",
    "status": "active",
    "createdAt": "2026-12-24T09:15:30.421Z",
    "updatedAt": "2026-12-24T09:15:30.421Z"
  }
}
```

- **Error HTTP status codes:** `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "TOKEN_EXPIRED",
    "message": "Access token has expired.",
    "details": [],
    "requestId": "66f70819-a2b3-4ecf-d041-5c6d7e8f9ab0"
  }
}
```

- **Security considerations:** Never returns `passwordHash`, refresh hashes, IP history, or moderation notes. Reads live `role` and `status` from DB so frontend route guards stay consistent with backend RBAC.
- **Database/module ownership:** Prashik — `auth` / `users` modules (`users`, `auth_sessions`).
- **Automated test cases:**
  - Valid token returns `200` with current user DTO and no sensitive fields.
  - Missing token returns `401 UNAUTHENTICATED`; expired token returns `401 TOKEN_EXPIRED`; revoked session returns `401 SESSION_REVOKED`.
  - Suspended user returns `403 ACCOUNT_SUSPENDED`.

---

### 5.5 User and Profile Endpoints

#### `EP-USER-01` — Get Own Player Profile

- **Endpoint ID:** `EP-USER-01` (`REST-PROFILE-01`)
- **Endpoint name:** Fetch authenticated player's full profile summary
- **HTTP method:** `GET`
- **URL path:** `/api/v1/users/me/profile`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** Standard auth/session validation.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8c1e2f4b3a001c8e4d12",
    "username": "arjun_quiz",
    "displayName": "Arjun Mehta",
    "email": "arjun.mehta@example.edu",
    "avatarUrl": "https://cdn.skillduels.example/avatars/arjun.png",
    "bio": "CS undergrad focused on algorithms and networking.",
    "role": "player",
    "status": "active",
    "joinedAt": "2026-12-01T12:00:00.000Z",
    "updatedAt": "2026-12-24T09:15:30.421Z",
    "progression": {
      "totalXp": 1450,
      "weeklyXp": 320,
      "level": 6,
      "rankTier": "Silver",
      "globalRank": 18,
      "currentLevelMinXp": 1200,
      "nextLevelXp": 1600,
      "xpToNextLevel": 150,
      "badgeCount": 4,
      "currentStreak": 3,
      "bestStreak": 7
    },
    "stats": {
      "matchesPlayed": 24,
      "wins": 15,
      "losses": 7,
      "draws": 2,
      "winRatePercent": 62.5
    }
  }
}
```

- **Error HTTP status codes:** `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Authentication is required.",
    "details": [],
    "requestId": "7708192a-b3c4-4fd0-e152-6d7e8f9ab0c1"
  }
}
```

- **Security considerations:** `email` is included ONLY on `/users/me/profile` (never on public profile). `stats` and `progression` come strictly from Prashik's `progression_profiles` updated via verified Issue #4 handoff. Never returns `passwordHash`, session data, or admin audit fields.
- **Database/module ownership:** Prashik — `users`, `profiles`, `progression`, and `leaderboards` modules (`users`, `progression_profiles`).
- **Automated test cases:**
  - Returns own profile including `email`, `progression`, and `stats`.
  - Newly registered user receives `totalXp: 0, level: 1, globalRank: null, matchesPlayed: 0, winRatePercent: 0`.
  - Unauthenticated request returns `401`.
  - No `passwordHash`, `_id`, `__v`, or internal fields present.

---

#### `EP-USER-02` — Get Public Player Profile

- **Endpoint ID:** `EP-USER-02` (`REST-PROFILE-02`)
- **Endpoint name:** Fetch another player's public-safe profile
- **HTTP method:** `GET`
- **URL path:** `/api/v1/users/:userId/profile`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`) _(Note: public unauthenticated access flagged as `OD-04` for Shravan.)_
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:**
  - `userId` (required): lowercase 24-hex MongoDB ObjectId string.
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** `userId` must match `^[a-f0-9]{24}$`; otherwise `400 INVALID_ID`.
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8c1e2f4b3a001c8e4d99",
    "username": "priya_dev",
    "displayName": "Priya Kulkarni",
    "avatarUrl": null,
    "bio": "TypeScript and systems enthusiast.",
    "joinedAt": "2026-11-18T08:30:00.000Z",
    "progression": {
      "totalXp": 2840,
      "level": 9,
      "rankTier": "Gold",
      "globalRank": 4,
      "badgeCount": 7,
      "bestStreak": 11
    },
    "stats": {
      "matchesPlayed": 41,
      "wins": 29,
      "losses": 10,
      "draws": 2,
      "winRatePercent": 70.7
    }
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "Player profile was not found.",
    "details": [],
    "requestId": "88192a3b-c4d5-40e1-f263-7e8f9ab0c1d2"
  }
}
```

- **Security considerations:** **Explicitly omits** `email`, `role`, `status`, `updatedAt`, `passwordHash`, session info, `ipHash`, and private moderation history. Disabled/suspended accounts return `404 USER_NOT_FOUND` to non-admins to avoid leaking moderation state.
- **Database/module ownership:** Prashik — `profiles` and `progression` modules (`users`, `progression_profiles`).
- **Automated test cases:**
  - Returns safe public DTO with zero private fields (`email`, `role`, `status` absent).
  - Invalid `userId` format returns `400 INVALID_ID`.
  - Non-existent or disabled user returns `404 USER_NOT_FOUND`.
  - Unauthenticated caller receives `401`.

---

#### `EP-USER-03` — Update Own Profile

- **Endpoint ID:** `EP-USER-03` (`REST-PROFILE-03`)
- **Endpoint name:** Update allowed fields on authenticated player's profile
- **HTTP method:** `PATCH`
- **URL path:** `/api/v1/users/me/profile`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** _(At least one field required; all fields optional.)_

```json
{
  "displayName": "Arjun M.",
  "bio": "Competitive quiz player — DSA & Databases.",
  "avatarUrl": "https://cdn.skillduels.example/avatars/arjun-v2.png"
}
```

- **Field validation rules:**
  - `displayName`: optional, string, trimmed, 2–40 chars, printable UTF-8, no control chars.
  - `bio`: optional, string or `null`, trimmed, max 200 chars, plain text (HTML stripped/escaped on display; no script tags).
  - `avatarUrl`: optional, string or `null`, valid `https://` URL, max 512 chars; reject `javascript:`, `data:`, `http://`, and loopback/private IP hosts (SSRF-safe validation). Allowlisted CDN host check recommended if configured.
  - Empty body `{}` returns `400 VALIDATION_ERROR` ("At least one updatable field is required.").
  - Strict schema: **reject** `id`, `username`, `email`, `password`, `role`, `status`, `xp`, `totalXp`, `weeklyXp`, `level`, `rank`, `rankTier`, `globalRank`, `badges`, `stats`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`; returns updated full own profile matching `EP-USER-01`.)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8c1e2f4b3a001c8e4d12",
    "username": "arjun_quiz",
    "displayName": "Arjun M.",
    "email": "arjun.mehta@example.edu",
    "avatarUrl": "https://cdn.skillduels.example/avatars/arjun-v2.png",
    "bio": "Competitive quiz player — DSA & Databases.",
    "role": "player",
    "status": "active",
    "joinedAt": "2026-12-01T12:00:00.000Z",
    "updatedAt": "2026-12-24T10:02:14.118Z",
    "progression": {
      "totalXp": 1450,
      "weeklyXp": 320,
      "level": 6,
      "rankTier": "Silver",
      "globalRank": 18,
      "currentLevelMinXp": 1200,
      "nextLevelXp": 1600,
      "xpToNextLevel": 150,
      "badgeCount": 4,
      "currentStreak": 3,
      "bestStreak": 7
    },
    "stats": {
      "matchesPlayed": 24,
      "wins": 15,
      "losses": 7,
      "draws": 2,
      "winRatePercent": 62.5
    }
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `413 Payload Too Large`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "totalXp",
        "message": "Unexpected field is not allowed.",
        "rule": "unknown_field"
      },
      {
        "field": "avatarUrl",
        "message": "Avatar URL must use HTTPS.",
        "rule": "invalid_url_scheme"
      }
    ],
    "requestId": "992a3b4c-d5e6-41f2-a374-8f9ab0c1d2e3"
  }
}
```

- **Security considerations:** Strict allowlist prevents privilege escalation (`role`), XP tampering (`totalXp`, `weeklyXp`, `level`), or stat manipulation. Avatar URL rejects `javascript:`/`data:` XSS schemes. Plain-text `bio` rendered safely by React (never `dangerouslySetInnerHTML`).
- **Database/module ownership:** Prashik — `profiles` / `users` module (`users`).
- **Automated test cases:**
  - Updates `displayName`, `bio`, and `avatarUrl`; clears `bio`/`avatarUrl` when set to `null`.
  - Rejects empty body `{}` (`400`).
  - Rejects attempts to modify `role`, `totalXp`, `level`, `email`, or `username` (`400 VALIDATION_ERROR`).
  - Rejects `javascript:alert(1)` and `http://` avatar URLs (`400`).
  - Unauthenticated caller receives `401`.

---

#### `EP-USER-04` — Get Own Match History

- **Endpoint ID:** `EP-USER-04` (`REST-PROFILE-04`)
- **Endpoint name:** Fetch authenticated player's paginated match history
- **HTTP method:** `GET`
- **URL path:** `/api/v1/users/me/matches`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
  - `categoryId` (optional 24-hex ObjectId filter).
  - `outcome` (optional enum: `win | loss | draw | forfeit_win | forfeit_loss | abandoned`).
  - `sortBy` (optional enum: `completedAt`, default `completedAt`).
  - `sortOrder` (optional enum: `asc | desc`, default `desc`).
- **Request body:** None
- **Field validation rules:** Invalid pagination, invalid `categoryId`, or invalid `outcome`/`sortBy`/`sortOrder` enum returns `400 VALIDATION_ERROR`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": [
    {
      "matchId": "676aa1029f4b3a001c8e5101",
      "category": {
        "id": "676a8d002f4b3a001c8e4e01",
        "name": "Data Structures & Algorithms",
        "slug": "data-structures-algorithms"
      },
      "opponent": {
        "id": "676a8c1e2f4b3a001c8e4d99",
        "username": "priya_dev",
        "displayName": "Priya Kulkarni",
        "avatarUrl": null
      },
      "playerScore": 420,
      "opponentScore": 380,
      "questionCount": 10,
      "outcome": "win",
      "xpEarned": 75,
      "completedAt": "2026-12-23T18:45:12.004Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 24,
    "totalPages": 2
  }
}
```

_(Note: `xpEarned` is `number | null` — returns `null` if progression handoff for a just-finished match is still pending reconciliation per Issue #4.)_

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`, `503 Service Unavailable`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "outcome",
        "message": "Must be one of: win, loss, draw, forfeit_win, forfeit_loss, abandoned."
      }
    ],
    "requestId": "aa3b4c5d-e6f7-4203-b485-9ab0c1d2e3f4"
  }
}
```

- **Security considerations:** Scoped strictly to `req.auth.userId`. Opponent summary exposes public-safe fields only (no opponent email/role). Never reads Roshan's MongoDB collection directly — invokes Roshan's exported `MatchHistoryReader` interface (see [Section 11.2](#112-match-history-reader-interface-proposed-for-roshan)). Official `playerScore`, `opponentScore`, and `outcome` are immutable read-throughs from Roshan's persisted result.
- **Database/module ownership:** **Source of truth:** Roshan (`matches` module). **REST exposure & XP enrichment:** Prashik (`profiles` / `progression` via `MatchHistoryReader` + `xp_transactions` lookup by `matchId`). **Category metadata enrichment:** Prashik (`categories`).
- **Automated test cases:**
  - Returns paginated history sorted deterministically by `completedAt DESC, matchId DESC`.
  - Filters accurately by `categoryId` and `outcome`.
  - Returns `xpEarned: null` when progression transaction not yet applied (eventual consistency).
  - Returns empty array `[]` with `totalItems: 0, totalPages: 0` when player has zero matches.
  - Verifies opponent payload contains no private fields (`email`, `role`, `status`).
  - Invalid `pageSize=200` returns `400 VALIDATION_ERROR`.

---

### 5.6 Category Endpoints (Public Read & Admin Management)

#### `EP-CAT-01` — List Active Categories

- **Endpoint ID:** `EP-CAT-01` (`REST-CAT-01`)
- **Endpoint name:** List active quiz categories
- **HTTP method:** `GET`
- **URL path:** `/api/v1/categories`
- **Authentication requirement:** None
- **Required role:** Public (`guest`, `player`, `admin`)
- **Request headers:** Optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
  - `search` (optional string, max 64 chars, case-insensitive substring on `name`/`description`; regex-escaped).
  - `sortBy` (optional enum: `displayOrder | name`, default `displayOrder`).
  - `sortOrder` (optional enum: `asc | desc`, default `asc`).
- **Request body:** None
- **Field validation rules:** Strict validation on pagination, `sortBy`, `sortOrder`, and `search` length. Escape regex metacharacters to prevent ReDoS/operator injection.
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": [
    {
      "id": "676a8d002f4b3a001c8e4e01",
      "name": "Data Structures & Algorithms",
      "slug": "data-structures-algorithms",
      "description": "Arrays, trees, graphs, sorting, and complexity analysis.",
      "iconKey": "binary-tree",
      "displayOrder": 1,
      "publishedQuestionCount": 140,
      "availableDifficulties": ["easy", "medium", "hard"],
      "isPlayable": true
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 6,
    "totalPages": 1
  }
}
```

_(Note: `isPlayable` is `true` only when `status === "active"` and `publishedQuestionCount` meets the minimum match threshold coordinated with Roshan in #3 — default proposed: `>= 10`.)_

- **Error HTTP status codes:** `400 Bad Request`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "pageSize",
        "message": "Must be an integer between 1 and 50."
      }
    ],
    "requestId": "bb4c5d6e-f708-4314-c596-ab0c1d2e3f40"
  }
}
```

- **Security considerations:** Always hard-filters `status === "active"` server-side regardless of query params. Never leaks `draft`/`archived` categories, `createdBy`, `updatedBy`, or draft/rejected question counts. Escapes `search` input.
- **Database/module ownership:** Prashik — `categories` module (`categories`, aggregated count from `questions`).
- **Automated test cases:**
  - Returns only `active` categories ordered deterministically by `displayOrder ASC, name ASC, id ASC`.
  - Excludes `inactive` and `archived` categories.
  - `publishedQuestionCount` excludes `draft`, `in_review`, `rejected`, and `archived` questions.
  - Search with regex special chars (`.*+`) is escaped and does not crash/ReDoS.

---

#### `EP-CAT-02` — Get Category Details

- **Endpoint ID:** `EP-CAT-02` (`REST-CAT-02`)
- **Endpoint name:** Fetch single active category details
- **HTTP method:** `GET`
- **URL path:** `/api/v1/categories/:categoryId`
- **Authentication requirement:** None
- **Required role:** Public (`guest`, `player`, `admin`)
- **Request headers:** Optional `X-Request-Id`
- **Path parameters:**
  - `categoryId` (required): lowercase 24-hex ObjectId string.
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** `categoryId` must match `^[a-f0-9]{24}$`.
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8d002f4b3a001c8e4e01",
    "name": "Data Structures & Algorithms",
    "slug": "data-structures-algorithms",
    "description": "Arrays, trees, graphs, sorting, and complexity analysis.",
    "iconKey": "binary-tree",
    "displayOrder": 1,
    "publishedQuestionCount": 140,
    "difficultyBreakdown": {
      "easy": 45,
      "medium": 65,
      "hard": 30
    },
    "availableDifficulties": ["easy", "medium", "hard"],
    "isPlayable": true,
    "updatedAt": "2026-12-20T14:10:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `404 Not Found`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "CATEGORY_NOT_FOUND",
    "message": "Category was not found.",
    "details": [],
    "requestId": "cc5d6e7f-0819-4425-d6a7-bc1d2e3f4051"
  }
}
```

- **Security considerations:** Inactive/archived categories return `404 CATEGORY_NOT_FOUND` to avoid leaking unreleased categories. Never exposes internal admin fields (`createdBy`, `status` history).
- **Database/module ownership:** Prashik — `categories` module (`categories`, read-only count from `questions`).
- **Automated test cases:**
  - Active category returns `200` with `difficultyBreakdown` for published questions only.
  - Inactive/archived/missing category returns `404 CATEGORY_NOT_FOUND`.
  - Invalid `categoryId` returns `400 INVALID_ID`.

---

#### `EP-ADMIN-CAT-04` — Admin List Categories

- **Endpoint ID:** `EP-ADMIN-CAT-04` (`REST-ADMIN-06`)
- **Endpoint name:** List all categories (including inactive/archived) for admins
- **HTTP method:** `GET`
- **URL path:** `/api/v1/admin/categories`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `100`).
  - `status` (optional enum: `active | inactive | archived`).
  - `search` (optional string, max 64 chars).
  - `sortBy` (optional enum: `displayOrder | name | createdAt | updatedAt`, default `displayOrder`).
  - `sortOrder` (optional enum: `asc | desc`, default `asc`).
- **Request body:** None
- **Field validation rules:** Strict validation on pagination, `status`, `sortBy`, `sortOrder`, `search`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": [
    {
      "id": "676a8d002f4b3a001c8e4e02",
      "name": "Computer Networks",
      "slug": "computer-networks",
      "description": "TCP/IP, HTTP, DNS, routing, and network security.",
      "iconKey": "network",
      "status": "inactive",
      "displayOrder": 3,
      "questionCounts": {
        "draft": 8,
        "inReview": 2,
        "published": 4,
        "rejected": 1,
        "archived": 0
      },
      "createdBy": "676a8c1e2f4b3a001c8e4a01",
      "updatedBy": "676a8c1e2f4b3a001c8e4a01",
      "createdAt": "2026-12-10T10:00:00.000Z",
      "updatedAt": "2026-12-22T15:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 8,
    "totalPages": 1
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Administrator privileges are required.",
    "details": [],
    "requestId": "dd6e7f80-192a-4536-e7b8-cd2e3f405162"
  }
}
```

- **Security considerations:** Server-side `admin` role check enforced. `Cache-Control: no-store`.
- **Database/module ownership:** Prashik — `admin` / `categories` module (`categories`, `questions` counts).
- **Automated test cases:**
  - Admin receives all statuses with `questionCounts` breakdown and audit fields.
  - Player receives `403 FORBIDDEN`; unauthenticated receives `401 UNAUTHENTICATED`.
  - Filtering by `status=inactive` returns only inactive categories.

---

#### `EP-ADMIN-CAT-01` — Create Category (Admin)

- **Endpoint ID:** `EP-ADMIN-CAT-01` (`REST-ADMIN-06`)
- **Endpoint name:** Create a new quiz category
- **HTTP method:** `POST`
- **URL path:** `/api/v1/admin/categories`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:**

```json
{
  "name": "Operating Systems",
  "slug": "operating-systems",
  "description": "Processes, threads, scheduling, deadlocks, and virtual memory.",
  "iconKey": "cpu",
  "displayOrder": 4
}
```

- **Field validation rules:**
  - `name`: required, string, trimmed, 2–60 chars, unique (case-insensitive).
  - `slug`: required, string, lowercase kebab-case `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 2–64 chars, unique.
  - `description`: required, string, trimmed, 10–300 chars.
  - `iconKey`: required, string, `^[a-z0-9-]+$`, 2–40 chars (matches frontend icon registry).
  - `displayOrder`: optional integer, default `0`, range `0..9999`.
  - Strict schema: reject unknown fields (initial `status` is always `"inactive"` until explicitly activated once playable/reviewed).
- **Success HTTP status:** `201 Created` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8d002f4b3a001c8e4e09",
    "name": "Operating Systems",
    "slug": "operating-systems",
    "description": "Processes, threads, scheduling, deadlocks, and virtual memory.",
    "iconKey": "cpu",
    "status": "inactive",
    "displayOrder": 4,
    "questionCounts": {
      "draft": 0,
      "inReview": 0,
      "published": 0,
      "rejected": 0,
      "archived": 0
    },
    "createdBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "createdAt": "2026-12-24T10:15:00.000Z",
    "updatedAt": "2026-12-24T10:15:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `409 Conflict`, `413 Payload Too Large`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "CATEGORY_SLUG_EXISTS",
    "message": "A category with this slug already exists.",
    "details": [
      {
        "field": "slug",
        "message": "Slug must be unique."
      }
    ],
    "requestId": "ee7f8091-2a3b-4647-f8c9-de3f40516273"
  }
}
```

- **Security considerations:** Server enforces `admin` role and records `createdBy = req.auth.userId`. Always defaults `status: "inactive"` so empty categories cannot accidentally appear in public matchmaking.
- **Database/module ownership:** Prashik — `admin` / `categories` module (`categories`).
- **Automated test cases:**
  - Admin creates category (`201`) with `status: "inactive"`.
  - Duplicate `slug` or `name` returns `409`.
  - Invalid slug (`"Operating Systems!"`) returns `400`.
  - Player gets `403`; guest gets `401`.

---

#### `EP-ADMIN-CAT-02` — Update Category (Admin)

- **Endpoint ID:** `EP-ADMIN-CAT-02` (`REST-ADMIN-06`)
- **Endpoint name:** Update category metadata
- **HTTP method:** `PATCH`
- **URL path:** `/api/v1/admin/categories/:categoryId`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:**
  - `categoryId` (required): 24-hex ObjectId.
- **Query parameters:** None
- **Request body:** _(At least one field required; status changes use `EP-ADMIN-CAT-03`.)_

```json
{
  "name": "Operating Systems & Concurrency",
  "description": "Processes, threads, scheduling, synchronization, deadlocks, and virtual memory.",
  "displayOrder": 3
}
```

- **Field validation rules:** Same field rules as `EP-ADMIN-CAT-01`, all optional, at least one required. Reject `status`, `createdBy`, `id`.
- **Success HTTP status:** `200 OK` _(Returns updated admin category object matching `EP-ADMIN-CAT-01`.)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8d002f4b3a001c8e4e09",
    "name": "Operating Systems & Concurrency",
    "slug": "operating-systems",
    "description": "Processes, threads, scheduling, synchronization, deadlocks, and virtual memory.",
    "iconKey": "cpu",
    "status": "inactive",
    "displayOrder": 3,
    "questionCounts": {
      "draft": 0,
      "inReview": 0,
      "published": 0,
      "rejected": 0,
      "archived": 0
    },
    "createdBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "createdAt": "2026-12-24T10:15:00.000Z",
    "updatedAt": "2026-12-24T10:20:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "INVALID_STATE_TRANSITION",
    "message": "Archived categories cannot be edited.",
    "details": [],
    "requestId": "ff8091a2-3b4c-4758-89da-ef4051627384"
  }
}
```

- **Security considerations:** Records `updatedBy = req.auth.userId`. Archived categories cannot be mutated (`409`). Changing `slug` is allowed only while `inactive` or disallowed to preserve bookmarks (note: keeping `slug` editable on inactive categories only or immutable after activation is clean — enforce `slug` immutable once `published`/`active` if `409` conflict).
- **Database/module ownership:** Prashik — `admin` / `categories` module (`categories`).
- **Automated test cases:**
  - Admin updates name/description/displayOrder (`200`), `updatedBy` updated.
  - Duplicate slug conflict returns `409`.
  - Editing archived category returns `409 INVALID_STATE_TRANSITION`.
  - Passing `status` in PATCH body returns `400 VALIDATION_ERROR`.
  - Player receives `403`.

---

#### `EP-ADMIN-CAT-03` — Update Category Status (Admin)

- **Endpoint ID:** `EP-ADMIN-CAT-03` (`REST-ADMIN-06`)
- **Endpoint name:** Activate, deactivate, or archive a quiz category
- **HTTP method:** `PATCH`
- **URL path:** `/api/v1/admin/categories/:categoryId/status`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:**
  - `categoryId` (required): 24-hex ObjectId.
- **Query parameters:** None
- **Request body:**

```json
{
  "status": "active",
  "reason": "Minimum published question bank ready for matchmaking."
}
```

- **Field validation rules:**
  - `status`: required enum `active | inactive | archived`.
  - `reason`: optional string, trimmed, max 300 chars (recommended for audit trail).
  - **Allowed transitions:**
    - `inactive` → `active` _(requires `publishedQuestionCount >= 10` — otherwise `409 CATEGORY_NOT_PLAYABLE`)_
    - `inactive` → `archived`
    - `active` → `inactive` _(hides from new matchmaking; active in-flight matches complete normally)_
    - `active` → `archived` _(same as above, terminal)_
    - `archived` → _(terminal; no transition back in v0.1)_
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8d002f4b3a001c8e4e09",
    "name": "Operating Systems & Concurrency",
    "slug": "operating-systems",
    "status": "active",
    "previousStatus": "inactive",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedAt": "2026-12-24T10:30:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "CATEGORY_NOT_PLAYABLE",
    "message": "Category requires at least 10 published questions before activation.",
    "details": [
      {
        "field": "status",
        "message": "Currently has 4 published questions."
      }
    ],
    "requestId": "0091a2b3-4c5d-4869-9aeb-f05162738495"
  }
}
```

- **Security considerations:** Strict state machine enforced server-side. Audit logs actor `userId`, timestamp, `previousStatus`, `status`, and `reason`. Historical matches referencing this category remain unaffected.
- **Database/module ownership:** Prashik — `admin` / `categories` module (`categories`, read-only count from `questions`).
- **Automated test cases:**
  - `inactive -> active` succeeds when `>= 10` published questions; fails with `409 CATEGORY_NOT_PLAYABLE` when `< 10`.
  - `active -> inactive` removes category from public `EP-CAT-01`.
  - `archived -> active` fails with `409 INVALID_STATE_TRANSITION`.
  - Player gets `403`; guest gets `401`.

---

### 5.7 Admin Question Management Endpoints

> **Critical security invariant:** There are **zero** public or player-facing question REST endpoints. Questions during live gameplay are served exclusively by Roshan's Socket.IO gateway without `correctOptionId` or `explanation` until resolution. All routes below require `role === "admin"` and emit `Cache-Control: no-store`.

**Question moderation state machine (v0.1):**

```text
draft ──► in_review ──► published ──► archived (terminal)
  ▲           │             │
  └───────────┴──► rejected ┴──► draft (revise & resubmit)
        │             ▲
        └─────────────┴──────────► archived (terminal)
```

Exact allowed transitions:

- `draft` → `in_review`, `published` _(optional fast-track by admin)_, `archived`
- `in_review` → `published`, `rejected`, `draft`, `archived`
- `rejected` → `draft`, `archived`
- `published` → `archived`, `draft` _(unpublish for urgent errata; active in-flight matches keep snapshot)_
- `archived` → _(terminal; read-only)_

**Supported question type (v0.1):** `single_choice` only (4 options `A`–`D` / unique option IDs; multi-select/free-text deferred).

#### `EP-ADMIN-Q-01` — List / Filter / Paginate Admin Questions

- **Endpoint ID:** `EP-ADMIN-Q-01` (`REST-ADMIN-01`)
- **Endpoint name:** List and filter quiz questions (Admin)
- **HTTP method:** `GET`
- **URL path:** `/api/v1/admin/questions`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `100`).
  - `categoryId` (optional 24-hex ObjectId).
  - `difficulty` (optional enum: `easy | medium | hard`).
  - `status` (optional enum: `draft | in_review | published | rejected | archived`).
  - `search` (optional string, max 100 chars, searches `prompt` text safely).
  - `sortBy` (optional enum: `createdAt | updatedAt | difficulty | status`, default `updatedAt`).
  - `sortOrder` (optional enum: `asc | desc`, default `desc`).
- **Request body:** None
- **Field validation rules:** Strict validation on all query params; escape regex chars in `search`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": [
    {
      "id": "676a8f102f4b3a001c8e4f01",
      "categoryId": "676a8d002f4b3a001c8e4e01",
      "categoryName": "Data Structures & Algorithms",
      "type": "single_choice",
      "prompt": "What is the average-case time complexity of binary search on a sorted array of n elements?",
      "options": [
        { "id": "opt_a", "text": "O(1)" },
        { "id": "opt_b", "text": "O(log n)" },
        { "id": "opt_c", "text": "O(n)" },
        { "id": "opt_d", "text": "O(n log n)" }
      ],
      "correctOptionId": "opt_b",
      "explanation": "Each comparison halves the remaining search interval, giving O(log n) steps.",
      "difficulty": "easy",
      "status": "published",
      "version": 2,
      "moderationNote": null,
      "createdBy": "676a8c1e2f4b3a001c8e4a01",
      "updatedBy": "676a8c1e2f4b3a001c8e4a01",
      "publishedAt": "2026-12-20T11:00:00.000Z",
      "archivedAt": null,
      "createdAt": "2026-12-19T09:00:00.000Z",
      "updatedAt": "2026-12-20T11:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 140,
    "totalPages": 7
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Administrator privileges are required.",
    "details": [],
    "requestId": "11a2b3c4-5d6e-497a-abfc-062738495a06"
  }
}
```

- **Security considerations:** `admin` role strictly checked server-side; `correctOptionId` and `explanation` never exposed to players. `Cache-Control: no-store`. Regex-escaped `search`.
- **Database/module ownership:** Prashik — `admin` / `questions` module (`questions`, read-only join `categories.name`).
- **Automated test cases:**
  - Admin filters by `categoryId`, `difficulty`, `status`, and `search` with accurate pagination.
  - Non-admin `player` receives `403 FORBIDDEN` (zero leakage of question bank or answers).
  - Unauthenticated caller receives `401`.
  - Invalid `difficulty` or `pageSize=101` returns `400`.

---

#### `EP-ADMIN-Q-02` — Create Question (Admin)

- **Endpoint ID:** `EP-ADMIN-Q-02` (`REST-ADMIN-02`)
- **Endpoint name:** Create a new quiz question
- **HTTP method:** `POST`
- **URL path:** `/api/v1/admin/questions`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:**

```json
{
  "categoryId": "676a8d002f4b3a001c8e4e01",
  "type": "single_choice",
  "prompt": "Which data structure operates strictly on a Last-In, First-Out (LIFO) principle?",
  "options": [
    { "id": "opt_a", "text": "Queue" },
    { "id": "opt_b", "text": "Stack" },
    { "id": "opt_c", "text": "Min-Heap" },
    { "id": "opt_d", "text": "Hash Table" }
  ],
  "correctOptionId": "opt_b",
  "explanation": "Elements are pushed onto and popped from the top of a stack (LIFO).",
  "difficulty": "easy"
}
```

- **Field validation rules:**
  - `categoryId`: required, 24-hex ObjectId referencing an existing non-archived category (`404` if missing, `409` if category is `archived`).
  - `type`: required enum `"single_choice"` (defaults to `"single_choice"` if omitted).
  - `prompt`: required, string, trimmed, 10–500 chars, plain text.
  - `options`: required array of **exactly 4** items (2–6 deferred; 4 keeps two-player UI uniform). Each item `{ id, text }`:
    - `id`: required, unique within the question, matches `^[a-z0-9_]{2,16}$` (recommended `opt_a..opt_d`).
    - `text`: required, string, trimmed, 1–200 chars; **no duplicate option texts** (case-insensitive trimmed check).
  - `correctOptionId`: required, must match exactly one `options[].id`.
  - `explanation`: optional string or `null`, trimmed, max 600 chars.
  - `difficulty`: required enum `easy | medium | hard`.
  - Strict schema: reject `status`, `version`, `createdBy`, `publishedAt`, `archivedAt` (always created with `status: "draft"`, `version: 1`).
- **Success HTTP status:** `201 Created` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8f102f4b3a001c8e4f55",
    "categoryId": "676a8d002f4b3a001c8e4e01",
    "categoryName": "Data Structures & Algorithms",
    "type": "single_choice",
    "prompt": "Which data structure operates strictly on a Last-In, First-Out (LIFO) principle?",
    "options": [
      { "id": "opt_a", "text": "Queue" },
      { "id": "opt_b", "text": "Stack" },
      { "id": "opt_c", "text": "Min-Heap" },
      { "id": "opt_d", "text": "Hash Table" }
    ],
    "correctOptionId": "opt_b",
    "explanation": "Elements are pushed onto and popped from the top of a stack (LIFO).",
    "difficulty": "easy",
    "status": "draft",
    "version": 1,
    "moderationNote": null,
    "createdBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "publishedAt": null,
    "archivedAt": null,
    "createdAt": "2026-12-24T10:40:00.000Z",
    "updatedAt": "2026-12-24T10:40:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `413 Payload Too Large`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "correctOptionId",
        "message": "Must match one of the provided option IDs."
      },
      {
        "field": "options",
        "message": "Option text values must be unique."
      }
    ],
    "requestId": "22b3c4d5-6e7f-4a8b-bc0d-1738495a0617"
  }
}
```

- **Security considerations:** Admin-only. Always initializes `status: "draft"` and `createdBy: req.auth.userId`. Duplicate-text normalization check on `options`. Category reference validated server-side.
- **Database/module ownership:** Prashik — `admin` / `questions` module (`questions`, validates `categories`).
- **Automated test cases:**
  - Valid payload creates `draft` question (`201`) with `version: 1`.
  - Rejects `correctOptionId` missing from `options`, duplicate option IDs, duplicate option text, or `options.length !== 4` (`400`).
  - Non-existent `categoryId` returns `404`; archived category returns `409`.
  - Player gets `403`; guest gets `401`.

---

#### `EP-ADMIN-Q-03` — Get Single Question (Admin)

- **Endpoint ID:** `EP-ADMIN-Q-03` (`REST-ADMIN-03`)
- **Endpoint name:** Retrieve full admin representation of a single question
- **HTTP method:** `GET`
- **URL path:** `/api/v1/admin/questions/:questionId`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:**
  - `questionId` (required): 24-hex ObjectId.
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** `questionId` must match `^[a-f0-9]{24}$`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8f102f4b3a001c8e4f55",
    "categoryId": "676a8d002f4b3a001c8e4e01",
    "categoryName": "Data Structures & Algorithms",
    "type": "single_choice",
    "prompt": "Which data structure operates strictly on a Last-In, First-Out (LIFO) principle?",
    "options": [
      { "id": "opt_a", "text": "Queue" },
      { "id": "opt_b", "text": "Stack" },
      { "id": "opt_c", "text": "Min-Heap" },
      { "id": "opt_d", "text": "Hash Table" }
    ],
    "correctOptionId": "opt_b",
    "explanation": "Elements are pushed onto and popped from the top of a stack (LIFO).",
    "difficulty": "easy",
    "status": "draft",
    "version": 1,
    "moderationNote": null,
    "createdBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "publishedAt": null,
    "archivedAt": null,
    "createdAt": "2026-12-24T10:40:00.000Z",
    "updatedAt": "2026-12-24T10:40:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "QUESTION_NOT_FOUND",
    "message": "Question was not found.",
    "details": [],
    "requestId": "33c4d5e6-7f80-4b9c-cd1e-28495a061728"
  }
}
```

- **Security considerations:** Strict `admin` check; `Cache-Control: no-store`. Archived questions remain readable by admins for audit.
- **Database/module ownership:** Prashik — `admin` / `questions` module (`questions`).
- **Automated test cases:**
  - Admin retrieves draft, published, and archived question (`200`).
  - Invalid ID returns `400 INVALID_ID`; missing ID returns `404 QUESTION_NOT_FOUND`.
  - Player gets `403`; guest gets `401`.

---

#### `EP-ADMIN-Q-04` — Update Question (Admin)

- **Endpoint ID:** `EP-ADMIN-Q-04` (`REST-ADMIN-03`)
- **Endpoint name:** Update question content/difficulty/category
- **HTTP method:** `PATCH`
- **URL path:** `/api/v1/admin/questions/:questionId`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:**
  - `questionId` (required): 24-hex ObjectId.
- **Query parameters:** None
- **Request body:** _(At least one updatable field required; optimistic concurrency `expectedVersion` optional.)_

```json
{
  "prompt": "Which linear data structure operates strictly on a Last-In, First-Out (LIFO) principle?",
  "difficulty": "easy",
  "explanation": "Stacks follow LIFO ordering for push and pop operations.",
  "expectedVersion": 1
}
```

- **Field validation rules:**
  - Updatable fields: `categoryId`, `prompt`, `options`, `correctOptionId`, `explanation`, `difficulty` — same rules as `EP-ADMIN-Q-02`.
  - When updating `options` or `correctOptionId`, validate cross-field consistency against the _resulting merged_ question document.
  - `expectedVersion`: optional positive integer. If supplied and does not match current DB `version`, return `409 VERSION_CONFLICT`.
  - Reject `status`, `createdBy`, `publishedAt`, `archivedAt`, `version` (status transitions go through `EP-ADMIN-Q-05`).
- **Success HTTP status:** `200 OK` _(Increments `version` by `1` and sets `updatedBy = req.auth.userId`. Returns full updated admin question DTO matching `EP-ADMIN-Q-03`.)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8f102f4b3a001c8e4f55",
    "categoryId": "676a8d002f4b3a001c8e4e01",
    "categoryName": "Data Structures & Algorithms",
    "type": "single_choice",
    "prompt": "Which linear data structure operates strictly on a Last-In, First-Out (LIFO) principle?",
    "options": [
      { "id": "opt_a", "text": "Queue" },
      { "id": "opt_b", "text": "Stack" },
      { "id": "opt_c", "text": "Min-Heap" },
      { "id": "opt_d", "text": "Hash Table" }
    ],
    "correctOptionId": "opt_b",
    "explanation": "Stacks follow LIFO ordering for push and pop operations.",
    "difficulty": "easy",
    "status": "draft",
    "version": 2,
    "moderationNote": null,
    "createdBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "publishedAt": null,
    "archivedAt": null,
    "createdAt": "2026-12-24T10:40:00.000Z",
    "updatedAt": "2026-12-24T10:48:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `415 Unsupported Media Type`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VERSION_CONFLICT",
    "message": "Question was modified by another administrator. Reload and try again.",
    "details": [
      {
        "field": "expectedVersion",
        "message": "Expected version 1, current version is 2."
      }
    ],
    "requestId": "44d5e6f7-8091-4cad-de2f-395a06172839"
  }
}
```

- **Security considerations:** Archived questions cannot be edited (`409 INVALID_STATE_TRANSITION`). Live/past matches are unaffected because Roshan's match engine snapshots question text/options/correct answer when a match starts (coordinate snapshot rule in #3/#4). Incremented `version` enables optimistic concurrency and auditability.
- **Database/module ownership:** Prashik — `admin` / `questions` module (`questions`).
- **Automated test cases:**
  - Valid edit increments `version` and updates `updatedBy`.
  - Editing `options` without keeping `correctOptionId` valid returns `400`.
  - Stale `expectedVersion` returns `409 VERSION_CONFLICT`.
  - Editing an `archived` question returns `409 INVALID_STATE_TRANSITION`.
  - Player gets `403`; guest gets `401`.

---

#### `EP-ADMIN-Q-05` — Update Question Moderation / Publish Status (Admin)

- **Endpoint ID:** `EP-ADMIN-Q-05` (`REST-ADMIN-04`)
- **Endpoint name:** Transition question moderation/publish state
- **HTTP method:** `PATCH`
- **URL path:** `/api/v1/admin/questions/:questionId/status`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`; optional `X-Request-Id`
- **Path parameters:**
  - `questionId` (required): 24-hex ObjectId.
- **Query parameters:** None
- **Request body:**

```json
{
  "status": "published",
  "moderationNote": "Verified answer accuracy and wording."
}
```

- **Field validation rules:**
  - `status`: required enum `draft | in_review | published | rejected | archived`.
  - `moderationNote`: optional string or `null`, trimmed, max 300 chars; **required** (min 5 chars) when transitioning to `rejected`.
  - Transition must follow the state machine defined in Section 5.7; otherwise `409 INVALID_STATE_TRANSITION`.
  - Transitioning to `published` verifies the parent category is not `archived` and the question passes all schema invariants (4 unique options, valid `correctOptionId`).
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8f102f4b3a001c8e4f55",
    "status": "published",
    "previousStatus": "draft",
    "moderationNote": "Verified answer accuracy and wording.",
    "version": 3,
    "publishedAt": "2026-12-24T10:55:00.000Z",
    "archivedAt": null,
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedAt": "2026-12-24T10:55:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "INVALID_STATE_TRANSITION",
    "message": "Cannot transition question from 'archived' to 'published'.",
    "details": [
      {
        "field": "status",
        "message": "Archived questions are terminal and cannot be republished."
      }
    ],
    "requestId": "55e6f708-91a2-4dbe-ef30-4a061728394a"
  }
}
```

- **Security considerations:** Server-side state machine enforcement prevents bypassing moderation or resurrecting archived questions. Audit metadata (`updatedBy`, `moderationNote`, timestamps) persisted.
- **Database/module ownership:** Prashik — `admin` / `questions` module (`questions`).
- **Automated test cases:**
  - `draft -> in_review -> published` succeeds and sets `publishedAt`.
  - `in_review -> rejected` without `moderationNote` returns `400`.
  - `archived -> published` and `archived -> draft` return `409 INVALID_STATE_TRANSITION`.
  - Same-state no-op returns `409 INVALID_STATE_TRANSITION` (or explicit idempotency check — v0.1 rejects redundant transitions so audit stays clean).
  - Player gets `403`; guest gets `401`.

---

#### `EP-ADMIN-Q-06` — Archive Question (Admin Soft Delete)

- **Endpoint ID:** `EP-ADMIN-Q-06` (`REST-ADMIN-05`)
- **Endpoint name:** Soft-archive a quiz question
- **HTTP method:** `DELETE`
- **URL path:** `/api/v1/admin/questions/:questionId`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:**
  - `questionId` (required): 24-hex ObjectId.
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** `questionId` must match `^[a-f0-9]{24}$`.
- **Success HTTP status:** `200 OK` _(Soft-archive only — **never** performs physical deletion from MongoDB. Idempotent if already archived.)_
- **Success JSON response:**

```json
{
  "data": {
    "id": "676a8f102f4b3a001c8e4f55",
    "status": "archived",
    "archivedAt": "2026-12-24T11:00:00.000Z",
    "updatedBy": "676a8c1e2f4b3a001c8e4a01",
    "updatedAt": "2026-12-24T11:00:00.000Z"
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "QUESTION_NOT_FOUND",
    "message": "Question was not found.",
    "details": [],
    "requestId": "66f70819-a2b3-4ecf-f041-5b1728394a5b"
  }
}
```

- **Security considerations:** Soft archive preserves auditability and referential integrity for historical matches; immediately excludes the question from future matchmaking pools and decrements `publishedQuestionCount`. Physical deletion is prohibited in v0.1.
- **Database/module ownership:** Prashik — `admin` / `questions` module (`questions`).
- **Automated test cases:**
  - Archiving a published question sets `status: "archived"` and `archivedAt`, returns `200`, and removes it from future match pool selection.
  - Repeating `DELETE` on an already-archived question is idempotent (`200`, original `archivedAt` preserved).
  - Non-existent ID returns `404`.
  - Player gets `403`; guest gets `401`.

---

### 5.8 Progression, Badges, Achievements, and History Endpoints

> **Upstream dependency:** All XP, streak, win/loss/draw, badge, and rank values are updated **exclusively** by Prashik's progression module upon receiving verified, idempotent `MatchCompleted` payloads from Roshan under Issue [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4). No REST endpoint allows clients to mutate XP, badges, or ranks.

#### `EP-PROG-01` — Get XP and Progression Summary

- **Endpoint ID:** `EP-PROG-01` (`REST-PROG-01`)
- **Endpoint name:** Fetch authenticated player's XP, level, rank, and streak summary
- **HTTP method:** `GET`
- **URL path:** `/api/v1/progression/summary`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:** None
- **Request body:** None
- **Field validation rules:** Standard auth/session validation.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": {
    "userId": "676a8c1e2f4b3a001c8e4d12",
    "totalXp": 1450,
    "weeklyXp": 320,
    "weeklyPeriod": {
      "key": "2026-W52",
      "startsAt": "2026-12-21T00:00:00.000Z",
      "endsAt": "2026-12-28T00:00:00.000Z",
      "timezone": "UTC"
    },
    "level": 6,
    "rankTier": "Silver",
    "globalRank": 18,
    "weeklyRank": 9,
    "currentLevelMinXp": 1200,
    "nextLevelXp": 1600,
    "xpToNextLevel": 150,
    "levelProgressPercent": 62.5,
    "badgeCount": 4,
    "totalAchievements": 12,
    "currentStreak": 3,
    "bestStreak": 7,
    "stats": {
      "matchesPlayed": 24,
      "wins": 15,
      "losses": 7,
      "draws": 2,
      "winRatePercent": 62.5
    },
    "lastXpEarnedAt": "2026-12-23T18:45:12.402Z"
  }
}
```

- **Error HTTP status codes:** `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Authentication is required.",
    "details": [],
    "requestId": "7708192a-b3c4-4fd0-0152-6c28394a5b6c"
  }
}
```

- **Security considerations:** Scoped to `req.auth.userId`. Read-only; all formula numbers (`level`, `rankTier`, `xpToNextLevel`, `levelProgressPercent`) computed server-side (exact XP/level formula finalized in `OD-06` / Issue #4).
- **Database/module ownership:** Prashik — `progression` and `leaderboards` modules (`progression_profiles`, `user_badges`, `achievements`).
- **Automated test cases:**
  - Returns exact XP/level/rank values for active player and baseline zeroed state for new player.
  - `globalRank`/`weeklyRank` are `null` when player has zero qualifying XP/matches.
  - Unauthenticated caller receives `401`.

---

#### `EP-PROG-02` — Get Earned Badges

- **Endpoint ID:** `EP-PROG-02` (`REST-PROG-02`)
- **Endpoint name:** List authenticated player's earned badges
- **HTTP method:** `GET`
- **URL path:** `/api/v1/progression/badges`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
  - `sortBy` (optional enum: `earnedAt | name`, default `earnedAt`).
  - `sortOrder` (optional enum: `asc | desc`, default `desc`).
- **Request body:** None
- **Field validation rules:** Standard pagination & sort enum validation.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": [
    {
      "badgeId": "676a91002f4b3a001c8e5001",
      "code": "WIN_STREAK_5",
      "name": "On Fire",
      "description": "Win 5 quiz battles in a row.",
      "iconKey": "flame-5",
      "rarity": "rare",
      "earnedAt": "2026-12-22T14:20:05.110Z",
      "triggerMatchId": "676aa0109f4b3a001c8e5088"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 4,
    "totalPages": 1
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "sortBy",
        "message": "Must be one of: earnedAt, name."
      }
    ],
    "requestId": "88192a3b-c4d5-40e1-1263-7d394a5b6c7d"
  }
}
```

- **Security considerations:** Scoped strictly to `req.auth.userId`. Badges are uniquely constrained per `(userId, badgeId)` so duplicate awards are impossible.
- **Database/module ownership:** Prashik — `progression` module (`badges`, `user_badges`).
- **Automated test cases:**
  - Returns earned badges sorted deterministically (`earnedAt DESC, badgeId ASC`).
  - Returns empty array `[]` for player with no earned badges.
  - Invalid pagination returns `400`.

---

#### `EP-PROG-03` — Get Achievements Catalogue & Progress

- **Endpoint ID:** `EP-PROG-03` (`REST-PROG-02`)
- **Endpoint name:** List all achievements with authenticated player's earned status and progress
- **HTTP method:** `GET`
- **URL path:** `/api/v1/progression/achievements`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
  - `status` (optional enum: `all | earned | locked`, default `all`).
  - `sortBy` (optional enum: `displayOrder | name | earnedAt`, default `displayOrder`).
  - `sortOrder` (optional enum: `asc | desc`, default `asc`).
- **Request body:** None
- **Field validation rules:** Strict validation on pagination, `status`, `sortBy`, `sortOrder`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": [
    {
      "achievementId": "676a92002f4b3a001c8e5010",
      "code": "FIRST_WIN",
      "name": "First Victory",
      "description": "Win your first real-time quiz duel.",
      "iconKey": "trophy-bronze",
      "rarity": "common",
      "xpBonus": 50,
      "isEarned": true,
      "earnedAt": "2026-12-02T16:12:44.000Z",
      "progress": {
        "current": 1,
        "target": 1,
        "percent": 100
      }
    },
    {
      "achievementId": "676a92002f4b3a001c8e5015",
      "code": "VETERAN_50",
      "name": "Battle Veteran",
      "description": "Complete 50 official quiz battles.",
      "iconKey": "shield-gold",
      "rarity": "epic",
      "xpBonus": 250,
      "isEarned": false,
      "earnedAt": null,
      "progress": {
        "current": 24,
        "target": 50,
        "percent": 48
      }
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 12,
    "totalPages": 1
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "status",
        "message": "Must be one of: all, earned, locked."
      }
    ],
    "requestId": "992a3b4c-d5e6-41f2-2374-8e4a5b6c7d8e"
  }
}
```

- **Security considerations:** Scoped strictly to `req.auth.userId`. Read-only; internal achievement trigger rule expressions are never exposed (only display description and `current`/`target`/`percent`).
- **Database/module ownership:** Prashik — `progression` module (`achievements`, `user_badges` / `user_achievements`).
- **Automated test cases:**
  - `status=earned` returns only `isEarned: true`; `status=locked` returns only `isEarned: false`.
  - Progress values match `progression_profiles` stats (`current <= target`, `0 <= percent <= 100`).
  - Deterministic ordering enforced with tie-breaker `achievementId ASC`.

---

#### `EP-PROG-04` — Get Progression / XP History

- **Endpoint ID:** `EP-PROG-04` (`REST-PROG-03`)
- **Endpoint name:** Fetch authenticated player's paginated XP transaction ledger
- **HTTP method:** `GET`
- **URL path:** `/api/v1/progression/history`
- **Authentication requirement:** Required (`Authorization: Bearer <accessToken>`)
- **Required role:** `player` or `admin`
- **Request headers:** `Authorization: Bearer <token>`; optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
  - `source` (optional enum: `match_win | match_loss | match_draw | achievement_bonus | streak_bonus | adjustment`).
  - `from` (optional ISO 8601 UTC timestamp lower bound, inclusive).
  - `to` (optional ISO 8601 UTC timestamp upper bound, inclusive; must satisfy `from <= to`).
  - `sortBy` (optional enum: `createdAt`, default `createdAt`).
  - `sortOrder` (optional enum: `asc | desc`, default `desc`).
- **Request body:** None
- **Field validation rules:** Strict validation on pagination, `source` enum, ISO UTC date strings, and `from <= to`.
- **Success HTTP status:** `200 OK` _(`Cache-Control: no-store`)_
- **Success JSON response:**

```json
{
  "data": [
    {
      "id": "676a95002f4b3a001c8e5201",
      "amount": 75,
      "source": "match_win",
      "description": "Victory in Data Structures & Algorithms match",
      "matchId": "676aa1029f4b3a001c8e5101",
      "achievementCode": null,
      "balanceAfter": 1450,
      "createdAt": "2026-12-23T18:45:12.402Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 31,
    "totalPages": 2
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "to",
        "message": "'to' timestamp must be greater than or equal to 'from'."
      }
    ],
    "requestId": "aa3b4c5d-e6f7-4203-3485-9f5b6c7d8e9f"
  }
}
```

- **Security considerations:** Scoped strictly to `req.auth.userId`. Append-only immutable ledger (`xp_transactions` has a unique compound index on `(userId, idempotencyKey)` where `idempotencyKey` derives from `matchId` + `source`, guaranteeing exactly-once XP application under retries). Internal operator notes on adjustments are omitted.
- **Database/module ownership:** Prashik — `progression` module (`xp_transactions`).
- **Automated test cases:**
  - Returns paginated ledger sorted deterministically by `createdAt DESC, id DESC`.
  - Filtering by `source` and `from`/`to` returns exact matching slice.
  - `from > to` returns `400 VALIDATION_ERROR`.
  - Never exposes another player's XP transactions.

---

### 5.9 Leaderboard Endpoints

#### Ranking and Tie-Breaking Rules (Proposed v0.1)

To guarantee deterministic pagination (no flickering or duplicated users across page boundaries), **every leaderboard entry receives a unique position `rank` (`1..N`)** using the following strict total-order sort tuple:

1. **Primary metric** (`totalXp` for global, `weeklyXp` for weekly) — `DESC`
2. **Wins** (`wins` for global, `weeklyWins` for weekly) — `DESC`
3. **Matches played** (`matchesPlayed` for global, `weeklyMatchesPlayed` for weekly) — `ASC` _(reaching the same XP and wins in fewer matches ranks higher)_
4. **Timestamp reached** (`lastXpEarnedAt` for global, `weeklyLastXpEarnedAt` for weekly) — `ASC` _(earlier achiever ranks higher)_
5. **Final tie-breaker** (`userId`) — `ASC` _(strict deterministic order)_

> Only `"active"` users with `xp > 0` appear on leaderboards. Suspended/disabled accounts are excluded. **Weekly period:** ISO 8601 UTC week (`Monday 00:00:00.000Z` inclusive to next `Monday 00:00:00.000Z` exclusive). Match week assignment uses the official `completedAt` UTC timestamp from Issue #4 (confirm in `OD-06`).

#### `EP-LB-01` — Get Global Leaderboard

- **Endpoint ID:** `EP-LB-01` (`REST-LB-01`)
- **Endpoint name:** Fetch paginated global leaderboard
- **HTTP method:** `GET`
- **URL path:** `/api/v1/leaderboards/global`
- **Authentication requirement:** Optional (`Authorization: Bearer <accessToken>` attaches `meta.currentUserEntry`)
- **Required role:** Public (`guest`, `player`, `admin`)
- **Request headers:** Optional `Authorization: Bearer <token>`, optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
- **Request body:** None
- **Field validation rules:** Invalid `page`/`pageSize` returns `400`. If an `Authorization` header **is** supplied and is invalid/expired, return `401` so the frontend refreshes properly instead of silently degrading.
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": [
    {
      "rank": 1,
      "user": {
        "id": "676a8c1e2f4b3a001c8e4d77",
        "username": "maya_apex",
        "displayName": "Maya Nair",
        "avatarUrl": "https://cdn.skillduels.example/avatars/maya.png"
      },
      "totalXp": 4820,
      "level": 12,
      "rankTier": "Platinum",
      "wins": 49,
      "matchesPlayed": 62,
      "winRatePercent": 79.0
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 184,
    "totalPages": 10
  },
  "meta": {
    "metric": "totalXp",
    "generatedAt": "2026-12-24T11:05:00.000Z",
    "currentUserEntry": {
      "rank": 18,
      "user": {
        "id": "676a8c1e2f4b3a001c8e4d12",
        "username": "arjun_quiz",
        "displayName": "Arjun M.",
        "avatarUrl": "https://cdn.skillduels.example/avatars/arjun-v2.png"
      },
      "totalXp": 1450,
      "level": 6,
      "rankTier": "Silver",
      "wins": 15,
      "matchesPlayed": 24,
      "winRatePercent": 62.5
    }
  }
}
```

_(When unauthenticated or when authenticated user has `totalXp === 0`, `meta.currentUserEntry` is `null`.)_

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized` _(only if malformed/expired Bearer header supplied)_, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "pageSize",
        "message": "Must be an integer between 1 and 50."
      }
    ],
    "requestId": "bb4c5d6e-f708-4314-4596-ab6c7d8e9fa0"
  }
}
```

- **Security considerations:** Public player fields only (no `email`, `role`, `status`). Suspended/disabled accounts excluded. Cache header: `private, no-store` when `Authorization` present, else `public, max-age=30`.
- **Database/module ownership:** Prashik — `leaderboards` module (`progression_profiles`, `leaderboard_snapshots` optional).
- **Automated test cases:**
  - Strict tie-break order verified across `totalXp`, `wins`, `matchesPlayed`, `lastXpEarnedAt`, `userId`.
  - Pagination slices do not duplicate or skip tied players.
  - Suspended user excluded from rankings.
  - Authenticated request populates `meta.currentUserEntry` even when user is not on the requested page.
  - Unauthenticated request returns `meta.currentUserEntry: null`.

---

#### `EP-LB-02` — Get Weekly Leaderboard

- **Endpoint ID:** `EP-LB-02` (`REST-LB-02`)
- **Endpoint name:** Fetch paginated weekly leaderboard with UTC ISO-week metadata
- **HTTP method:** `GET`
- **URL path:** `/api/v1/leaderboards/weekly`
- **Authentication requirement:** Optional (`Authorization: Bearer <accessToken>` attaches `meta.currentUserEntry`)
- **Required role:** Public (`guest`, `player`, `admin`)
- **Request headers:** Optional `Authorization: Bearer <token>`, optional `X-Request-Id`
- **Path parameters:** None
- **Query parameters:**
  - `page` (optional integer, default `1`, min `1`).
  - `pageSize` (optional integer, default `20`, min `1`, max `50`).
  - `week` (optional ISO week key matching `^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$`, default: current UTC ISO week; future weeks rejected with `400`).
- **Request body:** None
- **Field validation rules:** Strict validation on `page`, `pageSize`, and `week` (reject invalid ISO week 53 when year only has 52 weeks, and reject future weeks). If `Authorization` header is supplied and invalid/expired, return `401`.
- **Success HTTP status:** `200 OK`
- **Success JSON response:**

```json
{
  "data": [
    {
      "rank": 1,
      "user": {
        "id": "676a8c1e2f4b3a001c8e4d99",
        "username": "priya_dev",
        "displayName": "Priya Kulkarni",
        "avatarUrl": null
      },
      "weeklyXp": 640,
      "level": 9,
      "rankTier": "Gold",
      "wins": 7,
      "matchesPlayed": 8,
      "winRatePercent": 87.5
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 67,
    "totalPages": 4
  },
  "meta": {
    "metric": "weeklyXp",
    "period": {
      "key": "2026-W52",
      "startsAt": "2026-12-21T00:00:00.000Z",
      "endsAt": "2026-12-28T00:00:00.000Z",
      "timezone": "UTC"
    },
    "generatedAt": "2026-12-24T11:05:00.000Z",
    "currentUserEntry": {
      "rank": 9,
      "user": {
        "id": "676a8c1e2f4b3a001c8e4d12",
        "username": "arjun_quiz",
        "displayName": "Arjun M.",
        "avatarUrl": "https://cdn.skillduels.example/avatars/arjun-v2.png"
      },
      "weeklyXp": 320,
      "level": 6,
      "rankTier": "Silver",
      "wins": 4,
      "matchesPlayed": 6,
      "winRatePercent": 66.7
    }
  }
}
```

- **Error HTTP status codes:** `400 Bad Request`, `401 Unauthorized` _(only if malformed/expired Bearer header supplied)_, `429 Too Many Requests`, `500 Internal Server Error`
- **Error JSON examples:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": [
      {
        "field": "week",
        "message": "Future ISO weeks cannot be queried."
      }
    ],
    "requestId": "cc5d6e7f-0819-4425-56a7-bc7d8e9fa0b1"
  }
}
```

- **Security considerations:** Same public field restrictions and exclusion of suspended/disabled users as `EP-LB-01`. No client timezone spoofing; server defines UTC ISO-week window authoritatively.
- **Database/module ownership:** Prashik — `leaderboards` module (`weekly_leaderboards` keyed by `(weekKey, userId)`).
- **Automated test cases:**
  - Defaults to current UTC ISO week and returns accurate `startsAt`/`endsAt`.
  - Match crossing `Monday 00:00:00.000Z` boundary is bucketed by `completedAt` UTC timestamp.
  - Historical valid `week` query returns that week's snapshot; future `week` returns `400`.
  - Deterministic tie-breakers and pagination verified.

---

## 6. Request / Response Schemas (Shared Types Blueprint)

The following TypeScript contracts serve as the blueprint for `packages/contracts` once Issue #2 is approved:

```ts
export type ObjectIdString = string // 24-char lowercase hex
export type IsoUtcTimestamp = string // ISO 8601 UTC string ending in 'Z'

export type UserRole = 'player' | 'admin'
export type AccountStatus = 'active' | 'suspended' | 'disabled' | 'pending_verification'
export type CategoryStatus = 'active' | 'inactive' | 'archived'
export type QuestionType = 'single_choice'
export type QuestionDifficulty = 'easy' | 'medium' | 'hard'
export type QuestionStatus = 'draft' | 'in_review' | 'published' | 'rejected' | 'archived'
export type RankTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' // confirm OD-06
export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary'
export type XpSource =
  'match_win' | 'match_loss' | 'match_draw' | 'achievement_bonus' | 'streak_bonus' | 'adjustment'
export type MatchHistoryOutcome =
  'win' | 'loss' | 'draw' | 'forfeit_win' | 'forfeit_loss' | 'abandoned'

export interface ApiSuccessResponse<T> {
  data: T
}

export interface PaginationMeta {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface ApiPaginatedResponse<T, M = undefined> {
  data: T[]
  pagination: PaginationMeta
  meta?: M
}

export interface ApiErrorDetail {
  field: string
  message: string
  rule?: string
}

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode
    message: string
    details: ApiErrorDetail[]
    requestId: string
  }
}

export interface AuthUserDto {
  id: ObjectIdString
  username: string
  displayName: string
  email: string
  avatarUrl: string | null
  role: UserRole
  status: AccountStatus
  createdAt: IsoUtcTimestamp
  updatedAt?: IsoUtcTimestamp
}

export interface AuthSessionResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresInSeconds: number
  expiresAt: IsoUtcTimestamp
  user: AuthUserDto
}

export interface AccessTokenClaims {
  sub: ObjectIdString
  sid: string
  jti: string
  typ: 'access'
  role: UserRole
  iss: string
  aud: string
  iat: number
  exp: number
}
```

---

## 7. Error Catalogue

| Error Code                     | HTTP Status | Retryable?                | Description / Recommended Frontend Behavior                                                    |
| ------------------------------ | ----------- | ------------------------- | ---------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`             | `400`       | No                        | Schema/query/field validation failure. Map `details[].field` onto form controls.               |
| `INVALID_ID`                   | `400`       | No                        | Path param is not a valid 24-hex ObjectId. Show invalid link / not-found view.                 |
| `MALFORMED_JSON`               | `400`       | No                        | Request body JSON syntax could not be parsed.                                                  |
| `UNAUTHENTICATED`              | `401`       | No                        | Missing or malformed `Authorization` header. Prompt login.                                     |
| `TOKEN_EXPIRED`                | `401`       | Once*                     | Access JWT expired. Trigger single-flight `POST /auth/refresh`, retry original request once.   |
| `INVALID_TOKEN`                | `401`       | No                        | JWT signature, issuer, audience, or `typ` invalid. Clear session & redirect to login.          |
| `SESSION_REVOKED`              | `401`       | No                        | Session was logged out or revoked. Clear session & redirect to login.                          |
| `INVALID_CREDENTIALS`          | `401`       | No                        | Wrong email or password on login. Display generic credential error.                            |
| `REFRESH_TOKEN_MISSING`        | `401`       | No                        | `sd_rt` cookie absent on `/auth/refresh`. Treat as logged-out.                                 |
| `INVALID_REFRESH_TOKEN`        | `401`       | No                        | Unknown or malformed refresh cookie. Clear session & redirect to login.                        |
| `REFRESH_TOKEN_EXPIRED`        | `401`       | No                        | Refresh token or session max lifetime expired. Redirect to login.                              |
| `REFRESH_TOKEN_REUSE_DETECTED` | `401`       | No                        | Replayed rotated refresh token detected; session family revoked. Warn user & require re-login. |
| `FORBIDDEN`                    | `403`       | No                        | Authenticated user lacks required role (`admin`). Render forbidden view.                       |
| `CSRF_ORIGIN_REJECTED`         | `403`       | No                        | Disallowed or missing `Origin` on cookie-authenticated mutation.                               |
| `ACCOUNT_SUSPENDED`            | `403`       | No                        | Account temporarily suspended. Show support/status message.                                    |
| `ACCOUNT_DISABLED`             | `403`       | No                        | Account permanently disabled. Clear session & block access.                                    |
| `ACCOUNT_UNVERIFIED`           | `403`       | No                        | Reserved for deferred email verification flow.                                                 |
| `NOT_FOUND`                    | `404`       | No                        | Unknown route.                                                                                 |
| `USER_NOT_FOUND`               | `404`       | No                        | Requested player profile missing or unavailable.                                               |
| `CATEGORY_NOT_FOUND`           | `404`       | No                        | Category missing or inactive/archived (for non-admin callers).                                 |
| `QUESTION_NOT_FOUND`           | `404`       | No                        | Question missing.                                                                              |
| `EMAIL_ALREADY_EXISTS`         | `409`       | No                        | Duplicate email during registration. Highlight `email` field.                                  |
| `USERNAME_ALREADY_EXISTS`      | `409`       | No                        | Duplicate username during registration. Highlight `username` field.                            |
| `CATEGORY_SLUG_EXISTS`         | `409`       | No                        | Duplicate category slug on create/update.                                                      |
| `CATEGORY_NAME_EXISTS`         | `409`       | No                        | Duplicate category name on create/update.                                                      |
| `CATEGORY_NOT_PLAYABLE`        | `409`       | No                        | Attempt to activate category with `< 10` published questions.                                  |
| `INVALID_STATE_TRANSITION`     | `409`       | No                        | Disallowed workflow transition or edit on terminal/archived resource.                          |
| `VERSION_CONFLICT`             | `409`       | No                        | Optimistic concurrency mismatch (`expectedVersion`). Prompt reload.                            |
| `PAYLOAD_TOO_LARGE`            | `413`       | No                        | Request body exceeded `64 KiB`.                                                                |
| `UNSUPPORTED_MEDIA_TYPE`       | `415`       | No                        | Missing/non-JSON `Content-Type` header on JSON endpoint.                                       |
| `RATE_LIMITED`                 | `429`       | Yes (after `Retry-After`) | Too many requests. Respect `Retry-After` seconds header before retry.                          |
| `INTERNAL_ERROR`               | `500`       | Safe reads only           | Unhandled server error. Show generic fallback with `requestId`.                                |
| `SERVICE_UNAVAILABLE`          | `503`       | Safe reads only           | Dependency unavailable (MongoDB/upstream reader). Show retryable state.                        |

---

## 8. Pagination, Sorting, and Filtering Strategy

Standard **offset pagination** is used across all v0.1 collection endpoints:

| Parameter   | Type              | Default           | Constraints                                                                 |
| ----------- | ----------------- | ----------------- | --------------------------------------------------------------------------- |
| `page`      | integer           | `1`               | `>= 1` (reject `0`, negative, non-integer, float, array)                    |
| `pageSize`  | integer           | `20`              | `>= 1`, max `50` (public/player & leaderboards) or max `100` (admin tables) |
| `sortBy`    | string enum       | Endpoint-specific | Strictly allowlisted per endpoint (never raw field names)                   |
| `sortOrder` | `"asc" \| "desc"` | Endpoint-specific | Strictly allowlisted                                                        |

**Response metadata (`pagination`):**

- `page`: echoed validated current page number.
- `pageSize`: echoed validated page size.
- `totalItems`: exact matching document count (`>= 0`).
- `totalPages`: `totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize)`.

**Edge cases:**

- Requesting a valid `page` beyond `totalPages` (e.g., `page=99` when `totalPages=2`) returns `200 OK` with `data: []` and accurate `pagination` metadata (not `404`).
- Requesting non-numeric, negative, zero, duplicate query key (`?page=1&page=2`), or over-max `pageSize` returns `400 VALIDATION_ERROR`.
- **Deterministic ordering:** Every query appends a unique secondary tie-breaker (`id ASC/DESC` or `userId ASC` / `matchId DESC`) so pagination pages never duplicate or drop items between queries.
- **Query injection safety:** Every string `search` parameter is length-bounded and regex-escaped; MongoDB `$`-prefixed keys and nested objects in query params are rejected with `400`.

**Endpoint pagination defaults:**

| Endpoint                                  | Default `pageSize` | Max `pageSize` | Default Sort (+ tie-breaker)                                                                    |
| ----------------------------------------- | ------------------ | -------------- | ----------------------------------------------------------------------------------------------- |
| `EP-USER-04` (`users/me/matches`)         | `20`               | `50`           | `completedAt DESC, matchId DESC`                                                                |
| `EP-CAT-01` (`categories`)                | `20`               | `50`           | `displayOrder ASC, name ASC, id ASC`                                                            |
| `EP-ADMIN-CAT-04` (`admin/categories`)    | `20`               | `100`          | `displayOrder ASC, name ASC, id ASC`                                                            |
| `EP-ADMIN-Q-01` (`admin/questions`)       | `20`               | `100`          | `updatedAt DESC, id DESC`                                                                       |
| `EP-PROG-02` (`progression/badges`)       | `20`               | `50`           | `earnedAt DESC, badgeId ASC`                                                                    |
| `EP-PROG-03` (`progression/achievements`) | `20`               | `50`           | `displayOrder ASC, achievementId ASC`                                                           |
| `EP-PROG-04` (`progression/history`)      | `20`               | `50`           | `createdAt DESC, id DESC`                                                                       |
| `EP-LB-01` (`leaderboards/global`)        | `20`               | `50`           | `totalXp DESC, wins DESC, matchesPlayed ASC, lastXpEarnedAt ASC, userId ASC`                    |
| `EP-LB-02` (`leaderboards/weekly`)        | `20`               | `50`           | `weeklyXp DESC, weeklyWins DESC, weeklyMatchesPlayed ASC, weeklyLastXpEarnedAt ASC, userId ASC` |

---

## 9. Security Requirements

### 9.1 Non-Negotiable Security Guarantees

1. **Passwords:** Never stored in plaintext; hashed with Argon2id (unique salt). Never logged or returned in any response.
2. **Refresh tokens:** Never returned in JSON bodies, never readable by frontend JS (`HttpOnly` cookie only), never stored plaintext in MongoDB (SHA-256 hash only). Rotation + reuse family revocation enforced.
3. **JWT verification:** Signature, pinned algorithm (`HS256`), `iss`, `aud`, `exp`, `typ`, session validity (`sid`), and live user `status === "active"` verified on every protected request.
4. **Session revocation:** Revoked/expired sessions rejected immediately on both REST and Socket.IO via shared `AuthSessionValidator`.
5. **Server-side RBAC:** `admin` endpoints strictly verify live DB `role === "admin"` on the server; frontend route guards are UX only.
6. **Zero trust on client privilege/progression input:** Client-supplied `role`, `status`, `isAdmin`, `xp`, `totalXp`, `weeklyXp`, `level`, `rank`, `rankTier`, `badges`, and `stats` are rejected with `400 VALIDATION_ERROR`.
7. **NoSQL/operator injection protection:** Strict Zod/schema validation enforces primitive types; reject nested objects (`$ne`, `$gt`, `$where`, `$regex`), arrays where scalars expected, and prototype-pollution keys (`__proto__`, `constructor`, `prototype`). Mongoose `sanitizeFilter` recommended as defense-in-depth.
8. **Answer leakage prevention:** Zero public/player question REST endpoints exist. `correctOptionId` and `explanation` are returned **only** on authenticated `admin` endpoints with `Cache-Control: no-store`.
9. **Internal field protection:** `_id`, `__v`, `passwordHash`, `refreshTokenHash`, `ipHash`, `userAgent`, moderation notes, and internal DB errors are never exposed to players.
10. **Safe error handling:** Stack traces, MongoDB connection strings, JWT secrets, and raw library exceptions are never returned to clients; logged server-side only with redaction and correlated via `requestId`.
11. **HTTP hardening baseline (Issue #10):** `helmet` security headers, strict CORS allowlist, `64 KiB` JSON limit, `Content-Type` enforcement, rate limiting, and CSRF `Origin` validation on cookie endpoints.

### 9.2 Prohibited Fields Matrix

| Field                                            | Player-Facing REST      | Admin REST                          | Logs                          |
| ------------------------------------------------ | ----------------------- | ----------------------------------- | ----------------------------- |
| `password` / `passwordHash`                      | **NEVER**               | **NEVER**                           | **NEVER**                     |
| `refreshToken` / `refreshTokenHash` / `sd_rt`    | **NEVER** (cookie only) | **NEVER**                           | **NEVER**                     |
| `accessToken`                                    | Auth endpoints only     | Auth endpoints only                 | **NEVER**                     |
| `correctOptionId` / `explanation`                | **NEVER**               | Admin endpoints only (`no-store`)   | Never in player logs          |
| `email` (other users)                            | **NEVER**               | Admin only if added later           | Redacted where feasible       |
| `role`, `status`, `moderationNote` (other users) | **NEVER**               | Admin endpoints only                | Permitted internally          |
| `ipHash`, `userAgent`, `familyId`                | **NEVER**               | **NEVER** (security telemetry only) | Masked                        |
| `_id`, `__v`, stack traces, secrets              | **NEVER**               | **NEVER**                           | Stack traces only server-side |

---

## 10. Database and Module Ownership Matrix

| Collection (Proposed Name)                   | Primary Owner                          | Access Pattern                                        | Cross-Module Rule                                               |
| -------------------------------------------- | -------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------- |
| `users`                                      | **Prashik** (`users` / `auth`)         | Read/write by `auth`, `users`, `profiles`             | Roshan reads minimal identity via agreed read interface         |
| `auth_sessions`                              | **Prashik** (`auth`)                   | Read/write by `auth` only                             | Roshan validates tokens via `AuthSessionValidator`              |
| `categories`                                 | **Prashik** (`categories` / `admin`)   | Read public/admin; write `admin` only                 | Roshan reads active categories via agreed interface             |
| `questions`                                  | **Prashik** (`questions` / `admin`)    | Admin CRUD; no player REST access                     | Roshan fetches published questions via `QuestionBankReader`     |
| `progression_profiles`                       | **Prashik** (`progression`)            | Updated exclusively from verified Issue #4 handoff    | Read by `profiles`, `progression`, `leaderboards`               |
| `xp_transactions`                            | **Prashik** (`progression`)            | Append-only ledger, unique `(userId, idempotencyKey)` | Read by `EP-PROG-04` and `EP-USER-04` XP enrichment             |
| `badges` / `achievements`                    | **Prashik** (`progression`)            | Seeded/managed catalogue                              | Read by `EP-PROG-02`, `EP-PROG-03`                              |
| `user_badges`                                | **Prashik** (`progression`)            | Unique `(userId, badgeId)`                            | Written exclusively from verified Issue #4 handoff              |
| `weekly_leaderboards`                        | **Prashik** (`leaderboards`)           | Keyed by `(weekKey, userId)`                          | Updated exclusively from verified Issue #4 handoff              |
| `matches`                                    | **Roshan** (`matches`)                 | Authoritative lifecycle & snapshots                   | Prashik **never** reads/writes directly                         |
| `match_results` _(or embedded in `matches`)_ | **Roshan** (`matches` / `game-engine`) | Official scores, winner, draw, `completedAt`          | Prashik consumes via `MatchHistoryReader` & #4 `MatchCompleted` |

**Hard rules:**

- Never create duplicate `User`, `Match`, or `Question` Mongoose models.
- Never write directly into another engineer's collections.
- XP rewards are applied **only** from verified match-completion payloads under the jointly approved contract in Issue [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4).

---

## 11. Integration Dependencies

### 11.1 Shared Authentication & Session Interface (Proposed for Roshan — #3 / #12)

Roshan's Socket.IO middleware consumes this exported module interface from Prashik's `auth` module (no duplicated JWT logic or direct `auth_sessions` queries):

```ts
export interface AuthenticatedIdentity {
  userId: string // 24-hex ObjectId === JWT sub
  sessionId: string // UUIDv4 === JWT sid
  role: 'player' | 'admin'
  accountStatus: 'active'
}

export interface AuthSessionValidator {
  verifyAccessTokenAndSession(token: string): Promise<AuthenticatedIdentity>
  // Throws typed AuthError codes: TOKEN_EXPIRED | INVALID_TOKEN | SESSION_REVOKED | ACCOUNT_SUSPENDED | ACCOUNT_DISABLED
}
```

**Socket.IO coordination points for Roshan:**

- Client supplies the access JWT in `socket.handshake.auth.token` (avoid URL query params).
- Same `JWT_ISSUER`, `JWT_AUDIENCE`, `JWT_ACCESS_SECRET`, `sub` (`userId`), and `sid` (`sessionId`).
- On `logout` / `logout-all` / account suspension, Prashik's `auth` module can invoke an optional registered callback (`onSessionRevoked(sessionId)` / `onAllSessionsRevoked(userId)`) so Roshan disconnects affected sockets cleanly without circular imports.

### 11.2 Match History Reader Interface (Proposed for Roshan — #2 / #4)

`EP-USER-04` (`GET /api/v1/users/me/matches`) delegates reading official match results to Roshan's `matches` module via:

```ts
export interface MatchHistoryQuery {
  userId: string
  categoryId?: string
  outcome?: MatchHistoryOutcome
  page: number
  pageSize: number
  sortOrder: 'asc' | 'desc'
}

export interface MatchHistoryRecord {
  matchId: string
  categoryId: string
  opponentUserId: string
  playerScore: number
  opponentScore: number
  questionCount: number
  outcome: MatchHistoryOutcome
  completedAt: string // ISO 8601 UTC
}

export interface MatchHistoryReader {
  getPlayerMatchHistory(query: MatchHistoryQuery): Promise<{
    items: MatchHistoryRecord[]
    totalItems: number
  }>
}
```

Prashik enriches each record with `category` metadata (`categories`), `opponent` public-safe DTO (`users`), and `xpEarned` (`xp_transactions` keyed by `matchId`; `null` if pending).

### 11.3 Match-Completion Boundary (Issue #4)

- Canonical `MatchCompleted` payload, handoff mechanism (direct in-process service call vs. outbox/domain event), retry/failure recovery, and XP eligibility rules (draws, forfeits, 0-0, disconnects) belong **exclusively to Issue [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)**.
- No Socket.IO event names or gameplay scoring formulas are defined in this REST contract.

### 11.4 Question Bank Reader Note (Coordinated with Roshan)

Roshan's match engine should draw published questions via an agreed internal interface from Prashik's `questions` module (`status === "published"`, matching `categoryId`). That internal TypeScript contract will be finalized in Issue #4 / #10 (never exposed via public REST).

---

## 12. Testing Requirements

Before dependent implementation issues (#7, #8, #11, and Phase 2–4 milestones) are considered Done:

1. **Contract walkthrough (Issue #2 acceptance):** Verify registration, login, session refresh, logout, `auth/me`, profile read/update, category loading, admin question CRUD/transitions, progression summary/history, and global/weekly leaderboard pagination against frontend needs.
2. **Unit tests (per backend module):**
   - Validation schemas (accept valid, reject unknown fields, reject operator injection, reject weak passwords, reject duplicate option text, enforce state machine).
   - Password hashing & constant-time verification.
   - JWT issuance, expiry, claim mismatch, `typ` confusion, and `alg` pinning.
   - Pagination math (`totalPages === 0` when empty, out-of-range page).
   - Leaderboard tie-breaker comparator and UTC ISO-week boundary calculation.
3. **API integration tests (real test MongoDB instance):**
   - Full auth lifecycle: register → `auth/me` → refresh rotation → reuse detection revokes family → logout → old access token rejected (`401 SESSION_REVOKED`) → `logout-all`.
   - RBAC negative tests: every `/admin/*` endpoint returns `401` (guest) and `403` (`player`).
   - Account status tests: `suspended`/`disabled` users blocked on login, refresh, and `auth/me`.
   - Answer-leakage tests: confirm no player endpoint exposes `correctOptionId`, `explanation`, or `passwordHash`.
   - Mass-assignment tests: sending `role: "admin"` or `totalXp: 99999` on register/profile-patch returns `400`.
   - Category playability gate (`< 10` published questions blocks activation with `409`).
   - Question optimistic concurrency (`expectedVersion` mismatch returns `409`) and soft-archive idempotency.
   - Match history integration using mocked `MatchHistoryReader` first, then real Roshan module in Phase 3/4.
   - Rate limiting returns `429` with `Retry-After`.
   - CSRF `Origin` check rejects disallowed origins on `/auth/refresh` and `/auth/logout`.
4. **Shared contract checks (once `packages/contracts` exists):** Type-check and validate example payloads against exported TypeScript types/schemas.

---

## 13. Open Decisions

| ID      | Decision Topic                                                                       | Proposed Default                                                                                                                                     | Owner(s)                                  | Blocking Impact               |
| ------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------- |
| `OD-01` | Auto-login on registration & email verification deferral                             | `POST /auth/register` returns `201` with authenticated session; email verification deferred post-M1                                                  | Prashik + Shravan                         | Blocks #8, #11                |
| `OD-02` | Deployment origin topology & refresh cookie `SameSite` mode                          | Same-site deployment with `SameSite=Lax; Secure; HttpOnly` (switch to `SameSite=None; Secure` + mandatory custom header if API & Web are cross-site) | Shravan + Prashik                         | Blocks prod deploy config     |
| `OD-03` | Multi-tab concurrent refresh race handling                                           | Frontend single-flight refresh mutex (plus optional `BroadcastChannel`), strict server rotation with **no** grace window                             | Shravan + Prashik                         | Blocks #7, #11                |
| `OD-04` | Public profile (`EP-USER-02`) auth requirement                                       | Authenticated (`player`/`admin`) to limit scraping; confirm if guest viewing is needed                                                               | Shravan + Prashik                         | Blocks #7 / SD-105            |
| `OD-05` | Login identifier: email-only vs email-or-username                                    | Email-only in v0.1                                                                                                                                   | Prashik + Shravan                         | Blocks #8, #11                |
| `OD-06` | Exact XP/level formula, `RankTier` thresholds, and weekly match-assignment timestamp | Unique ranked positions (`1..N`), UTC ISO week assigned by `completedAt`; numeric XP formula confirmed in #4                                         | Prashik (+ Roshan input on `completedAt`) | Blocks #4 / progression impl  |
| `OD-07` | Minimum published question threshold for `isPlayable` / activation                   | `10` published questions                                                                                                                             | Prashik + Roshan                          | Align with match length in #3 |
| `OD-08` | JWT signing algorithm: `HS256` vs asymmetric `RS256`/`EdDSA`                         | `HS256` (single modular monolith service) with pinned alg and `JWT_ACCESS_SECRET >= 256 bits`                                                        | Prashik + Roshan                          | Blocks #11, #12               |
| `OD-09` | Socket.IO handshake JWT passing & revocation callback                                | `socket.handshake.auth.token` + `AuthSessionValidator` + optional `onSessionRevoked` hook                                                            | Roshan + Prashik                          | Blocks #3, #12                |
| `OD-10` | `MatchHistoryReader` interface shape & error behavior                                | Proposed interface in Section 11.2                                                                                                                   | Roshan + Prashik                          | Blocks SD-108 / #4            |
| `OD-11` | Avatar URL allowlist / upload deferral                                               | Validated HTTPS URLs only (`null` allowed); file upload deferred                                                                                     | Shravan + Prashik                         | Blocks SD-105                 |
| `OD-12` | Validation library & Argon2id vs `crypto.scrypt` dependency choice                   | Zod (shared with `packages/contracts`) + `argon2` (`argon2id`) confirmed in #10/#11                                                                  | Prashik + Roshan                          | Blocks #10, #11               |

---

## 14. Team Sign-Off Table

| Role                                           | Member                                | Review Scope                                                                                                         | Decision                     | Date | Contract Version |
| ---------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---- | ---------------- |
| Author / Backend Domain 1 Owner                | Prashik Ahire (`@prashikahire7-byte`) | Complete REST v0.1 design, auth, RBAC, content, progression, leaderboards                                            | Pending (awaiting PR review) | -    | `0.1.0`          |
| Team Lead / Frontend & Integration Reviewer    | Shravan (`@jayeshjadhav5672-spec`)    | Endpoint naming, response/error envelopes, pagination, auth storage/refresh UX, capability coverage                  | Pending                      | -    | `0.1.0`          |
| Backend Engineer 2 / Realtime & Match Reviewer | Roshan (`@roshanthorat2208-hash`)     | JWT claims/iss/aud compatibility, `AuthSessionValidator`, `userId` format, `MatchHistoryReader`, Issue #4 boundaries | Pending                      | -    | `0.1.0`          |

> This contract may **only** be changed from **Draft** to **Approved** after all required reviewers approve the PR for Issue [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) and open blocking decisions (`OD-01`..`OD-10`) are resolved.

---

## 15. Changelog

| Version         | Date         | Author                                | Summary                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------- | ------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0.0.0`         | `2026-12-24` | Shravan (`@jayeshjadhav5672-spec`)    | Phase 0 placeholder listing frontend capability requirements and open questions (PR #9).                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `0.1.0` (Draft) | `2026-12-24` | Prashik Ahire (`@prashikahire7-byte`) | Complete Draft REST API Contract v0.1: API conventions, JWT + rotating `HttpOnly` refresh cookie architecture, CSRF/CORS/rate-limiting, RBAC matrix, 29 fully specified endpoints (system, auth, users/profiles, match history, categories, admin categories, admin questions, progression, badges, achievements, progression history, global/weekly leaderboards), error catalogue, pagination strategy, security guarantees, DB ownership matrix, Roshan integration interfaces, testing requirements, and open decisions (Issue #2). |
