---
name: application-security-and-crypto
description: "Review password and token storage, authenticated encryption, OAuth/OIDC rotation, untrusted parsers, uploads and browser boundaries."
disable-model-invocation: true
---
# Application security and crypto

## ASC-01 · Store verifiers, not credentials

| Secret | Rule |
|---|---|
| Password | Argon2id (m >=19 MiB, t >=2, p=1) or scrypt (N >= 2^17, r=8, p=1). Unique OS CSPRNG salt >=16 bytes per hash; store algorithm, parameters, salt and digest. No new PBKDF2, fast hashes, bare HMAC or static salts. |
| Session, CSRF, reset, OAuth state/nonce/verifier | OS CSPRNG, >=128 bits. Never language PRNG, time or predictable IDs. |
| Opaque bearer/API secrets | >=256 bits. Persist only SHA-256 digest or HMAC-SHA256 with separate server pepper; optional public lookup prefix. Digest opaque reset tokens too. |

- Reject password NUL and excessive UTF-8 byte length (e.g. >1024). Before invoking KDF, decode
  stored record strictly: required parameters, allowed costs including ceilings, decoded salt >=16
  and digest >=16 bytes (scrypt exactly 32). Bound KDF concurrency with semaphore/worker budget.
- Check fixed byte lengths before constant-time digest/MAC/token verification; malformed lengths
  must not throw or match an empty digest. On successful legacy login rehash to current policy.
- **Rationale.** Low-entropy passwords need memory hardness; random bearer tokens need safe lookup.
  An attacker-controlled stored cost must not allocate unbounded work.
- **Verification Criterion.** Invalid lengths/costs, missing parameters and oversized passwords
  invoke zero KDFs. Same password yields distinct salted hashes. Check stored digests, legacy
  upgrade, RNG source/byte counts and constant-time primitive, not timing benchmarks.

## ASC-02 · Bind ciphertext to its context

**Rule.** Use AES-256-GCM, ChaCha20-Poly1305 or XChaCha20-Poly1305 with 256-bit keys.
No ECB, raw CBC/CTR, unauthenticated decryption or custom cipher. Never reuse a nonce under the
same **effective key**, even for identical plaintext, retries, overwrites or after a restart.

| Nonce strategy | Required proof |
|---|---|
| Deterministic | Durable non-repeating allocation; partition prefixes across writers/replicas and survive restart. |
| Random | 192-bit XChaCha nonce; for 96-bit random nonces enforce a shared <=2^32 invocation ceiling per effective key; rotate/reject at cap. |
| Per-invocation subkey | Fresh 256-bit CSPRNG hkdf_salt; derive HKDF-SHA256 subkey in memory. Only salt is public, never master/subkey. |

Envelope = {kid, alg, nonce, ciphertext, tag[, hkdf_salt]}. Allowlist kid by ^[A-Za-z0-9_-]{1,64}$.
Frame (tenant_id, entity_id, field_name, kid) as length-prefixed or canonical JSON AAD; raw joined
delimiters are not injective. Verify full tag before emitting any plaintext.

- Before bind: unique kids; active_encrypt_kid maps to ACTIVE key of correct size and algorithm;
  validate KDF cost floors/ceilings. Invalid -> CONFIG_ERROR, nonzero exit, no secret diagnostics.
- Encrypt only with active kid. DECRYPT_ONLY permits old reads, never new encryption. Unknown,
  REVOKED or algorithm mismatch: reject before decrypt. Reject tampered envelope uniformly.
- Re-encrypt old rows with CAS on id and expected row_version; stale worker cannot clobber updates.
  Resume interrupted batches. Fence/drain **all old encrypting writers before** final zero-old-row
  count, then revoke predecessor.

**Verification Criterion.** Flip tag, nonce, ciphertext and each AAD field separately, including
delimiter collision/transplant: zero plaintext. Check envelope for key material. Exercise nonce
limit across replicas/restart; race old writer and rotation CAS before revocation.

## ASC-03 · Bind OAuth to the initiating session and serialize refresh

**Rule.** Authorization Code only, PKCE S256. Verifier = 43..128 ASCII unreserved characters;
challenge = BASE64URL_NOPAD(SHA256(ASCII(verifier))). No implicit, plain or missing verifier.
Store single-use CSPRNG state bound to initiating UA session; consume on callback. Match redirect_uri
byte-for-byte to allowlist, including on errors; never redirect to an unvalidated URI.

Pin configured issuer and keys/JWKS to transaction. Verify JWS with asymmetric alg allowlist
(e.g. RS256/ES256/EdDSA), never none or header-selected symmetric key. Then check iss, aud,
azp when required, nonempty sub, valid iat/exp and exact transaction nonce.
Token endpoint: wrong verifier or expired/reused code -> 400 invalid_grant; bad client credentials
-> 401 invalid_client. RP state/signature/claim failures -> 401/403.

Store refresh digests, link tokens to family_id with immutable client_id, subject_id, tenant_id
and revoked_at. Lock or CAS **parent family first** for both rotation and revocation.
Re-read under serialization; apply first matching row:

| Condition in priority order | Transaction and result |
|---|---|
| Unknown token or authenticated client mismatch | 401; no mutation, revocation or alert, even on a used token. |
| Family or token already revoked | 401 TOKEN_REVOKED; no additional writes/alerts. |
| Token already used | Revoke family and extant tokens, commit; one family_revoked alert on null -> revoked transition. Return 401. |
| Unused but now >= expires_at | 401 TOKEN_EXPIRED; do not revoke siblings. |
| Valid unused | Mark used and insert child in same family atomically; return 200 only after commit. Roll back both on error. |

**Violation Smell.** Checking used_at before client binding lets a foreign client revoke the family.
**Verification Criterion.** Reject wrong key/claims, cross-session/replayed state and bad verifier.
Race two connections using same parent, then parent replay vs child rotation: no usable descendant
after revocation. Wrong-client replay and unused expiry leave rightful family untouched.

## ASC-04 · Contain untrusted bytes until validated

- **Upload.** Cap incoming stream before buffering (413); verify magic bytes against MIME/extension
  allowlist (415). Ignore client name/type; use CSPRNG/UUID storage keys. Serve as attachment,
  nosniff, CSP sandbox; default-src 'none'. Isolate origin if active HTML/SVG is permitted.
- **Archive.** Fresh private same-filesystem staging, no untrusted co-writers. Exclusive entry
  creation (O_CREAT | O_EXCL); reject duplicate names, symlinks/reparse points. Bound compressed
  and actual expanded bytes, entry count and expansion ratio **while streaming**; headers lie.
  Validate every entry first; publish via one atomic non-overwriting directory rename to fresh
  namespace. On any error close streams and remove staging only; preserve existing destination.
- **Paths.** Reject absolute, NUL, drive/UNC and parent segments. Canonicalize base and target;
  verify component/separator boundary, not prefix text. Apply to stage, write and publish.
  Under concurrent mutation anchor operations to root handles/no-follow, not check-then-open.
- **Parsers.** Refuse DTDs/entities, external resolution and expansion. No native object
  deserialization (pickle, unsafe YAML, PHP unserialize, ObjectInputStream, TypeNameHandling.All).
  Bound JSON/YAML depth, keys and aliases. Cap input **before** regex; forbid nested backtracking;
  use linear RE2/NonBacktracking or a genuine timeout. An outer timer cannot interrupt a blocking regex.
- **Browser.** Session cookies: __Host- prefix, Secure, HttpOnly, Path=/, no Domain,
  SameSite=Lax/Strict (None only with Secure and anti-CSRF). Exact CORS Origin allowlist;
  never reflect arbitrary origins or combine credentialed requests with wildcard.
- **Diagnostics.** No keys, plaintext, tokens, verifier or password in logs or Problem Details.

**Verification Criterion.** Test stream overflow vs MIME mismatch; spoof size metadata and trip
byte, ratio, count and duplicate guards independently. Try sibling-prefix, NUL and symlink paths:
no escaped files or partial replacement. Reject DTD/entity expansion; verify pre-regex cap,
actual Set-Cookie, attachment/CSP/nosniff headers and disallowed credentialed origins.

Implementation checks: Go 1.24+ os.Root (earlier: anchored no-follow traversal); PHP XMLReader
needs DTD rejection as well as LIBXML_NONET. Java disallow-doctype-decl, .NET DtdProcessing.Prohibit,
Python hardened XML parser. Node timingSafeEqual requires equal lengths. Use maintained crypto
libraries; missing SDK/extension is NOT RUN, not evidence of equivalent protection.
