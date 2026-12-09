"""Pure-stdlib HMAC-SHA256 signed code codec and domain validator for the Nwero leaderboard.

Keep this module free of third-party dependencies (including pydantic) so GitHub Actions can
load it directly via importlib on stock Python 3 without installing packages.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import re
import unicodedata
from pathlib import Path
from typing import Any, Iterable, Mapping

SCHEMA_VERSION = 2
LEGACY_SCHEMA_VERSION = 1
MAX_CODE_CHARS = 4096
MAX_ISSUE_BODY_CHARS = 65536

CODE_REGEX = re.compile(r"\b([A-Za-z0-9_-]{16,})\.([A-Za-z0-9_-]{12,64})\b")
NONCE_RE = re.compile(r"^[A-Za-z0-9_-]{12,64}$")
PID_RE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")
_B64_PART_RE = re.compile(r"^[A-Za-z0-9_-]{16,}$")
_SIG_PART_RE = re.compile(r"^[0-9a-f]{16}$")

PLACEHOLDER_SECRETS = frozenset({
    "",
    "replace-with-random-secret",
    "replace-with-64-char-hex-secret",
    "changeme",
    "your-secret-here",
})

_FORBIDDEN_CATEGORIES = frozenset({"Cc", "Cf", "Cs", "Co", "Cn"})
_FORBIDDEN_META_CHARS = frozenset({"<", ">", "&", '"', "'", "`", "|", "[", "]", "(", ")", "*", "~", "#", "\\"})

# v1 (legacy installed clients) carries the raw `pid`; v2 carries only `ph` = compute_pid_hash(pid).
_ALLOWED_PAYLOAD_KEYS_V1 = frozenset({"v", "id", "pid", "u", "a", "lv", "s", "m", "k", "d", "p"})
_REQUIRED_PAYLOAD_KEYS_V1 = frozenset({"v", "id", "pid", "u", "a", "s", "m", "k", "d", "p"})
_ALLOWED_PAYLOAD_KEYS_V2 = frozenset({"v", "id", "ph", "u", "a", "lv", "s", "m", "k", "d", "p"})
_REQUIRED_PAYLOAD_KEYS_V2 = frozenset({"v", "id", "ph", "u", "a", "s", "m", "k", "d", "p"})

_MAX_MESSAGES = 1_000_000
_MAX_SONGS = 200_000
_MAX_STREAK_DAYS = 3_650
_MAX_PATS_COOKIES = 500_000


class LeaderboardError(ValueError):
    """Base error for leaderboard codec, signature, and payload validation failures."""


class LeaderboardSignatureError(LeaderboardError):
    """Raised when a signed leaderboard code fails signature format or HMAC verification."""


class LeaderboardValidationError(LeaderboardError):
    """Raised when a leaderboard code or payload violates schema or domain invariants."""


def _load_catalog() -> tuple[dict[str, dict[str, Any]], frozenset[str]]:
    catalog_path = Path(__file__).resolve().parent / "achievements" / "catalog.json"
    raw = json.loads(catalog_path.read_text(encoding="utf-8"))
    items = raw.get("achievements")
    if not isinstance(items, list) or not items:
        raise RuntimeError(f"Invalid achievements catalog at {catalog_path.name}")
    by_id: dict[str, dict[str, Any]] = {}
    non_secret_other: set[str] = set()
    for item in items:
        aid = item["id"]
        by_id[aid] = item
        if not item.get("secret", False) and aid != "a51":
            non_secret_other.add(aid)
    return by_id, frozenset(non_secret_other)


CATALOG_BY_ID, NON_SECRET_OTHER_IDS = _load_catalog()


def is_secret_configured(secret: str | None) -> bool:
    """Return True iff `secret` is a non-placeholder secret with at least 16 stripped characters."""
    if not isinstance(secret, str):
        return False
    cleaned = secret.strip()
    if len(cleaned) < 16:
        return False
    if cleaned in PLACEHOLDER_SECRETS or cleaned.lower() in PLACEHOLDER_SECRETS:
        return False
    return True


def compute_pid_hash(pid: str) -> str:
    """Derive the public 16-char lowercase hex player hash from the private local `pid`."""
    if not isinstance(pid, str) or not pid:
        raise LeaderboardValidationError("Player ID must be a non-empty string")
    return hashlib.sha256(pid.encode("utf-8")).hexdigest()[:16]


def _is_forbidden_nickname_char(ch: str) -> bool:
    return ch in _FORBIDDEN_META_CHARS or unicodedata.category(ch) in _FORBIDDEN_CATEGORIES


def sanitize_nickname(raw: str, *, strict: bool = False) -> str:
    """Validate or sanitize a player's display nickname (2..24 chars, XSS/Markdown-safe)."""
    if not isinstance(raw, str):
        raise LeaderboardValidationError("Nickname must be a string")
    if strict:
        for ch in raw:
            if _is_forbidden_nickname_char(ch) or (ch.isspace() and ch != " "):
                raise LeaderboardValidationError("Nickname contains forbidden characters")
        if raw != raw.strip() or "  " in raw:
            raise LeaderboardValidationError("Nickname must not have leading, trailing, or consecutive spaces")
        if not (2 <= len(raw) <= 24):
            raise LeaderboardValidationError("Nickname length must be between 2 and 24 characters")
        return raw

    filtered = "".join(ch for ch in raw if not _is_forbidden_nickname_char(ch))
    cleaned = re.sub(r"\s+", " ", filtered).strip()
    if not (2 <= len(cleaned) <= 24):
        raise LeaderboardValidationError("Nickname length must be between 2 and 24 characters after sanitization")
    return cleaned


def _require_strict_int(value: Any, field: str) -> int:
    if type(value) is not int:
        raise LeaderboardValidationError(f"Field '{field}' must be an integer")
    return value


def compute_score(unlocked_ids: Iterable[str], levels: Mapping[str, int] | None = None) -> int:
    """Compute canonical achievement score from `catalog.json` rules."""
    lvl_map = levels or {}
    score = 0
    seen: set[str] = set()
    for aid in unlocked_ids:
        if not isinstance(aid, str) or aid not in CATALOG_BY_ID:
            raise LeaderboardValidationError(f"Unknown achievement ID: {aid!r}")
        if aid in seen:
            continue
        seen.add(aid)
        item = CATALOG_BY_ID[aid]
        item_levels = item["levels"]
        if aid == "a51":
            score += 100
        elif item.get("secret", False):
            score += 35
        elif len(item_levels) > 0:
            lvl = lvl_map.get(aid, 1)
            _require_strict_int(lvl, f"lv.{aid}")
            if not (1 <= lvl <= len(item_levels)):
                raise LeaderboardValidationError(f"Invalid level {lvl} for achievement '{aid}'")
            score += 10 * lvl
        else:
            score += 20
    return score


def total_levels(unlocked_ids: Iterable[str], levels: Mapping[str, int] | None = None) -> int:
    """Return total unlocked level steps across `unlocked_ids` (used as tie-breaker)."""
    lvl_map = levels or {}
    total = 0
    seen: set[str] = set()
    for aid in unlocked_ids:
        if not isinstance(aid, str) or aid not in CATALOG_BY_ID:
            raise LeaderboardValidationError(f"Unknown achievement ID: {aid!r}")
        if aid in seen:
            continue
        seen.add(aid)
        item = CATALOG_BY_ID[aid]
        if len(item["levels"]) > 0:
            lvl = lvl_map.get(aid, 1)
            _require_strict_int(lvl, f"lv.{aid}")
            total += lvl
        else:
            total += 1
    return total


def validate_payload(data: dict[str, Any]) -> dict[str, Any]:
    """Strictly validate schema, types, catalog bounds, cross-achievement rules, and score.

    Accepts v1 (raw `pid`, legacy) and v2 (`ph`). The result always carries `pidHash` and never the
    raw `pid`; `v` keeps the version that was decoded.
    """
    if not isinstance(data, dict):
        raise LeaderboardValidationError("Payload must be a JSON object")

    version = _require_strict_int(data.get("v"), "v")
    if version == SCHEMA_VERSION:
        allowed_keys, required_keys = _ALLOWED_PAYLOAD_KEYS_V2, _REQUIRED_PAYLOAD_KEYS_V2
    elif version == LEGACY_SCHEMA_VERSION:
        allowed_keys, required_keys = _ALLOWED_PAYLOAD_KEYS_V1, _REQUIRED_PAYLOAD_KEYS_V1
    else:
        raise LeaderboardValidationError(f"Unsupported schema version: {version}")

    extra_keys = set(data.keys()) - allowed_keys
    if extra_keys:
        raise LeaderboardValidationError(f"Unexpected payload fields: {sorted(extra_keys)}")
    missing_keys = required_keys - set(data.keys())
    if missing_keys:
        raise LeaderboardValidationError(f"Missing required payload fields: {sorted(missing_keys)}")

    nonce = data["id"]
    if not isinstance(nonce, str) or not NONCE_RE.fullmatch(nonce):
        raise LeaderboardValidationError("Invalid single-use code nonce 'id'")

    if version == LEGACY_SCHEMA_VERSION:
        pid = data["pid"]
        if not isinstance(pid, str) or not PID_RE.fullmatch(pid):
            raise LeaderboardValidationError("Invalid player identifier 'pid'")
        pid_hash = compute_pid_hash(pid)  # raw pid is never kept
    else:
        pid_hash = data["ph"]
        if not isinstance(pid_hash, str) or not _PID_HASH_RE.fullmatch(pid_hash):
            raise LeaderboardValidationError("Invalid player hash 'ph'")

    nickname = sanitize_nickname(data["u"], strict=True)

    raw_a = data["a"]
    if not isinstance(raw_a, list):
        raise LeaderboardValidationError("Field 'a' must be a list of achievement IDs")
    if len(raw_a) > len(CATALOG_BY_ID):
        raise LeaderboardValidationError("Field 'a' exceeds catalog size")

    seen_a: set[str] = set()
    for aid in raw_a:
        if not isinstance(aid, str) or aid not in CATALOG_BY_ID:
            raise LeaderboardValidationError(f"Invalid achievement ID in 'a': {aid!r}")
        if aid in seen_a:
            raise LeaderboardValidationError(f"Duplicate achievement ID in 'a': {aid!r}")
        seen_a.add(aid)
    normalized_a = sorted(seen_a)

    raw_lv = data.get("lv", {})
    if not isinstance(raw_lv, dict):
        raise LeaderboardValidationError("Field 'lv' must be an object mapping achievement IDs to levels")

    normalized_lv: dict[str, int] = {}
    for aid in sorted(raw_lv.keys()):
        if not isinstance(aid, str) or aid not in seen_a:
            raise LeaderboardValidationError(f"Level specified for non-unlocked achievement: {aid!r}")
        max_level = len(CATALOG_BY_ID[aid]["levels"])
        if max_level == 0:
            raise LeaderboardValidationError(f"Single-level achievement '{aid}' cannot have a custom level")
        lvl_val = _require_strict_int(raw_lv[aid], f"lv.{aid}")
        if not (1 <= lvl_val <= max_level):
            raise LeaderboardValidationError(f"Level {lvl_val} out of bounds (1..{max_level}) for '{aid}'")
        if lvl_val >= 2:
            normalized_lv[aid] = lvl_val

    # Cross-achievement invariants
    if "a25" in seen_a and "a24" not in seen_a:
        raise LeaderboardValidationError("Achievement 'a25' requires 'a24'")

    if "a51" in seen_a and not NON_SECRET_OTHER_IDS.issubset(seen_a):
        raise LeaderboardValidationError("Platinum 'a51' requires all 47 non-secret achievements")

    if "a50" in seen_a:
        non_meta_count = sum(1 for x in normalized_a if x not in ("a50", "a51"))
        lvl50 = normalized_lv.get("a50", 1)
        required_non_meta = CATALOG_BY_ID["a50"]["levels"][lvl50 - 1]
        if non_meta_count < required_non_meta:
            raise LeaderboardValidationError(
                f"Collector 'a50' level {lvl50} requires at least {required_non_meta} non-meta achievements"
            )

    # Counter bounds & unlocked tier thresholds
    m = _require_strict_int(data["m"], "m")
    if not (0 <= m <= _MAX_MESSAGES):
        raise LeaderboardValidationError("Stat 'm' is out of bounds")
    if "a02" in seen_a:
        min_m = CATALOG_BY_ID["a02"]["levels"][normalized_lv.get("a02", 1) - 1]
        if m < min_m:
            raise LeaderboardValidationError(f"Stat 'm' ({m}) is below 'a02' threshold ({min_m})")

    k = _require_strict_int(data["k"], "k")
    if not (0 <= k <= _MAX_SONGS):
        raise LeaderboardValidationError("Stat 'k' is out of bounds")
    if "a01" in seen_a:
        min_k = CATALOG_BY_ID["a01"]["levels"][normalized_lv.get("a01", 1) - 1]
        if k < min_k:
            raise LeaderboardValidationError(f"Stat 'k' ({k}) is below 'a01' threshold ({min_k})")

    d = _require_strict_int(data["d"], "d")
    if not (0 <= d <= _MAX_STREAK_DAYS):
        raise LeaderboardValidationError("Stat 'd' is out of bounds")
    if "a12" in seen_a:
        min_d = CATALOG_BY_ID["a12"]["levels"][normalized_lv.get("a12", 1) - 1]
        if d < min_d:
            raise LeaderboardValidationError(f"Stat 'd' ({d}) is below 'a12' threshold ({min_d})")

    p = _require_strict_int(data["p"], "p")
    if not (0 <= p <= _MAX_PATS_COOKIES):
        raise LeaderboardValidationError("Stat 'p' is out of bounds")
    min_p = 0
    if "a05" in seen_a:
        min_p += CATALOG_BY_ID["a05"]["levels"][normalized_lv.get("a05", 1) - 1]
    if "a06" in seen_a:
        min_p += CATALOG_BY_ID["a06"]["levels"][normalized_lv.get("a06", 1) - 1]
    if p < min_p:
        raise LeaderboardValidationError(f"Stat 'p' ({p}) is below combined 'a05'/'a06' threshold ({min_p})")

    s = _require_strict_int(data["s"], "s")
    expected_s = compute_score(normalized_a, normalized_lv)
    if s != expected_s:
        raise LeaderboardValidationError(f"Score 's' ({s}) does not match computed score ({expected_s})")

    return {
        "v": version,
        "id": nonce,
        "pidHash": pid_hash,
        "u": nickname,
        "a": normalized_a,
        "lv": normalized_lv,
        "s": s,
        "m": m,
        "k": k,
        "d": d,
        "p": p,
    }


def _compute_hmac_hex16(b64_payload: str, secret: str) -> str:
    return hmac.new(
        secret.strip().encode("utf-8"),
        b64_payload.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()[:16]


def encode_signed_code(payload: dict[str, Any], secret: str) -> str:
    """Validate `payload` and encode it as `<unpadded_base64url>.<16_hex_hmac_sha256>`."""
    if not is_secret_configured(secret):
        raise LeaderboardError("LEADERBOARD_SECRET is not configured")

    # Encoders emit only v2: raw `pid` (or an already-normalized `pidHash`) becomes `ph`.
    src = dict(payload) if isinstance(payload, dict) else payload
    if isinstance(src, dict):
        if "pid" in src and "ph" not in src:
            pid_val = src.pop("pid")
            if not isinstance(pid_val, str) or not PID_RE.fullmatch(pid_val):
                raise LeaderboardValidationError("Invalid player identifier 'pid'")
            src["ph"] = compute_pid_hash(pid_val)
        elif "pidHash" in src and "ph" not in src:
            src["ph"] = src.pop("pidHash")
        if "ph" in src:
            src["v"] = SCHEMA_VERSION
    normalized = validate_payload(src)
    wire = dict(normalized)
    wire["ph"] = wire.pop("pidHash")
    if not wire["lv"]:
        wire.pop("lv")

    raw_bytes = json.dumps(wire, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw_bytes).rstrip(b"=").decode("ascii")
    sig = _compute_hmac_hex16(b64, secret)
    code = f"{b64}.{sig}"
    if len(code) > MAX_CODE_CHARS:
        raise LeaderboardValidationError("Signed code exceeds maximum allowed length")
    return code


def extract_code_from_text(text: str) -> str:
    """Extract a `<base64url>.<sig>` code token from a GitHub Issue or bridged email body."""
    if not isinstance(text, str):
        raise LeaderboardValidationError("Issue text must be a string")
    if len(text) > MAX_ISSUE_BODY_CHARS:
        raise LeaderboardValidationError("Issue body exceeds maximum allowed size")

    matches = list(CODE_REGEX.finditer(text))
    if not matches:
        raise LeaderboardValidationError("No signed leaderboard code found in text")

    chosen = matches[0]
    if len(matches) > 1:
        for candidate in matches:
            if candidate.group(1).startswith(("ADM_", "ey")):
                chosen = candidate
                break

    code = chosen.group(0)
    if len(code) > MAX_CODE_CHARS:
        raise LeaderboardValidationError("Extracted code exceeds maximum allowed length")
    return code


def verify_signed_code(code: str, secret: str) -> dict[str, Any]:
    """Verify HMAC-SHA256 signature in constant time, decode JSON payload, and validate invariants."""
    if not is_secret_configured(secret):
        raise LeaderboardError("LEADERBOARD_SECRET is not configured")
    if not isinstance(code, str) or not code or len(code) > MAX_CODE_CHARS:
        raise LeaderboardValidationError("Signed code must be a non-empty string within length limits")

    parts = code.split(".")
    if len(parts) != 2:
        raise LeaderboardValidationError("Signed code must contain exactly one '.' separator")
    b64, sig = parts

    if not _B64_PART_RE.fullmatch(b64):
        raise LeaderboardValidationError("Invalid Base64URL payload format")
    if not _SIG_PART_RE.fullmatch(sig):
        raise LeaderboardSignatureError("Invalid signature format")

    expected_sig = _compute_hmac_hex16(b64, secret)
    if not hmac.compare_digest(sig, expected_sig):
        raise LeaderboardSignatureError("Signature verification failed")

    if len(b64) % 4 == 1:
        raise LeaderboardValidationError("Invalid Base64URL payload length")
    padded = b64 + "=" * (-len(b64) % 4)
    try:
        decoded_bytes = base64.urlsafe_b64decode(padded.encode("ascii"))
        parsed = json.loads(decoded_bytes.decode("utf-8"))
    except (ValueError, UnicodeDecodeError) as exc:
        raise LeaderboardValidationError("Malformed Base64URL or UTF-8 JSON payload") from exc

    return validate_payload(parsed)


def sort_records(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Deterministically sort public leaderboard rows by score, unlocks, total levels, time, and pidHash."""
    return sorted(
        records,
        key=lambda r: (
            -int(r["s"]),
            -len(r["a"]),
            -total_levels(r["a"], r.get("lv")),
            str(r.get("updatedAt", "")),
            str(r.get("pidHash", "")),
        ),
    )


ADMIN_TOKEN_PREFIX = "ADM_"
# Admin token constants: identical in leaderboard-shared.mjs; deliberately NOT part of the payload.
ADMIN_SCHEMA_VERSION = 2
ADMIN_PBKDF2_ITERATIONS = 600000
ADMIN_SALT_PREFIX = "neuro-leaderboard-admin-v2:"
ADMIN_PASSWORD_MIN_CHARS = 16
_ADMIN_SIG_RE = re.compile(r"^[0-9a-f]{32}$")
_PID_HASH_RE = re.compile(r"^[0-9a-f]{16}$")
_ADMIN_ALLOWED_OPS = frozenset({"rename", "delete"})


_ASCII_WS = " \t\n\r\x0b\x0c"


def _normalize_admin_password(password: str) -> str:
    """Strip only ASCII whitespace from both ends (must match the JS implementation exactly)."""
    return password.strip(_ASCII_WS)


def is_admin_password_configured(password: str | None) -> bool:
    """Return True iff `password` is a usable non-placeholder developer password (>= 16 chars)."""
    if not isinstance(password, str):
        return False
    cleaned = _normalize_admin_password(password)
    if len(cleaned) < ADMIN_PASSWORD_MIN_CHARS:
        return False
    return cleaned.lower() not in PLACEHOLDER_SECRETS


def _derive_admin_key(admin_password: str, nonce: str) -> bytes:
    return hashlib.pbkdf2_hmac(
        "sha256",
        _normalize_admin_password(admin_password).encode("utf-8"),
        (ADMIN_SALT_PREFIX + nonce).encode("utf-8"),
        ADMIN_PBKDF2_ITERATIONS,
        32,
    )


def _compute_admin_hmac_hex32(b64_payload: str, admin_password: str, nonce: str) -> str:
    return hmac.new(
        _derive_admin_key(admin_password, nonce),
        b64_payload.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()[:32]


def validate_admin_payload(data: Any) -> dict[str, Any]:
    """Validate developer moderation payload (`rename` or `delete` by `pidHash`)."""
    if not isinstance(data, dict):
        raise LeaderboardValidationError("Admin payload must be a JSON object")

    v = _require_strict_int(data.get("v"), "v")
    if v != ADMIN_SCHEMA_VERSION:
        raise LeaderboardValidationError(f"Unsupported admin schema version: {v}")

    op = data.get("op")
    if not isinstance(op, str) or op not in _ADMIN_ALLOWED_OPS:
        raise LeaderboardValidationError(f"Unsupported admin operation: {op!r}")

    nonce = data.get("id")
    if not isinstance(nonce, str) or not NONCE_RE.fullmatch(nonce):
        raise LeaderboardValidationError("Field 'id' must be a 12-64 char URL-safe nonce")

    pid_hash = data.get("pidHash")
    if not isinstance(pid_hash, str) or not _PID_HASH_RE.fullmatch(pid_hash):
        raise LeaderboardValidationError("Field 'pidHash' must be a 16-char lowercase hex hash")

    allowed_keys = {"v", "op", "id", "pidHash", "u"} if op == "rename" else {"v", "op", "id", "pidHash"}
    extra_keys = set(data.keys()) - allowed_keys
    if extra_keys:
        raise LeaderboardValidationError(f"Unexpected admin payload fields: {sorted(extra_keys)}")

    normalized: dict[str, Any] = {
        "v": ADMIN_SCHEMA_VERSION,
        "op": op,
        "id": nonce,
        "pidHash": pid_hash,
    }
    if op == "rename":
        raw_u = data.get("u")
        if not isinstance(raw_u, str):
            raise LeaderboardValidationError("Field 'u' is required for rename operation")
        normalized["u"] = sanitize_nickname(raw_u, strict=True)
    return normalized


def encode_admin_command(payload: dict[str, Any], admin_password: str) -> str:
    """Encode a signed single-use developer moderation token `ADM_<b64url>.<32_hex_hmac>`."""
    if not is_admin_password_configured(admin_password):
        raise LeaderboardError("LEADERBOARD_ADMIN_PASSWORD is not configured")
    normalized = validate_admin_payload(payload)
    raw_bytes = json.dumps(normalized, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw_bytes).rstrip(b"=").decode("ascii")
    sig = _compute_admin_hmac_hex32(b64, admin_password, normalized["id"])
    return f"{ADMIN_TOKEN_PREFIX}{b64}.{sig}"


def verify_admin_command(code: str, admin_password: str) -> dict[str, Any]:
    """Verify developer moderation token signature in constant time and validate payload."""
    if not is_admin_password_configured(admin_password):
        raise LeaderboardError("LEADERBOARD_ADMIN_PASSWORD is not configured")
    if not isinstance(code, str) or not code.startswith(ADMIN_TOKEN_PREFIX) or len(code) > MAX_CODE_CHARS:
        raise LeaderboardValidationError("Invalid admin token format")

    body = code[len(ADMIN_TOKEN_PREFIX):]
    parts = body.split(".")
    if len(parts) != 2:
        raise LeaderboardValidationError("Admin token must contain exactly one '.' separator")
    b64, sig = parts

    if not _B64_PART_RE.fullmatch(b64):
        raise LeaderboardValidationError("Invalid admin Base64URL payload format")
    if not _ADMIN_SIG_RE.fullmatch(sig):
        raise LeaderboardSignatureError("Invalid admin signature format")

    if len(b64) % 4 == 1:
        raise LeaderboardValidationError("Invalid admin Base64URL payload length")
    padded = b64 + "=" * (-len(b64) % 4)
    try:
        decoded_bytes = base64.urlsafe_b64decode(padded.encode("ascii"))
        if not decoded_bytes.startswith(b"{"):
            raise ValueError("admin payload is not a JSON object")
        parsed = json.loads(decoded_bytes.decode("utf-8"))
    except (ValueError, UnicodeDecodeError, RecursionError) as exc:
        raise LeaderboardValidationError("Malformed admin Base64URL or UTF-8 JSON payload") from exc

    # The PBKDF2 salt depends on the payload nonce, so read it (shape-checked only) before verifying.
    nonce = parsed.get("id") if isinstance(parsed, dict) else None
    if not isinstance(nonce, str) or not NONCE_RE.fullmatch(nonce):
        raise LeaderboardValidationError("Field 'id' must be a 12-64 char URL-safe nonce")

    expected_sig = _compute_admin_hmac_hex32(b64, admin_password, nonce)
    if not hmac.compare_digest(sig, expected_sig):
        raise LeaderboardSignatureError("Admin signature verification failed")

    return validate_admin_payload(parsed)
