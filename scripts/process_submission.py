"""GitHub Actions processor for single-use signed Nwero leaderboard submissions.

Runs on stock Python 3.11+ using only the Python standard library so CI requires zero
`pip install` steps. All dynamic inputs (`ISSUE_BODY`, `ISSUE_NUMBER`, `LEADERBOARD_SECRET`,
`GH_TOKEN`, `GITHUB_REPOSITORY`) are read strictly from `os.environ`.
"""

from __future__ import annotations

import dataclasses
from datetime import datetime, timezone
import importlib.util
import json
import logging
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from typing import Any, Callable, Protocol, Sequence
import urllib.error
import urllib.request

LOGGER = logging.getLogger("nwero.leaderboard.processor")

REPO_ROOT = Path(__file__).resolve().parents[1]
CODEC_PATH = REPO_ROOT / "core" / "neuro_core" / "leaderboard_codec.py"
LIVE_LEADERBOARD_URL = "https://nweroai.github.io/nwero-leaderboard/"
TOTAL_ACHIEVEMENTS = 52
TOTAL_LEVEL_STEPS = 90

_REPO_SLUG_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")


def load_leaderboard_codec(codec_path: Path = CODEC_PATH) -> Any:
    """Load `leaderboard_codec.py` directly via importlib without importing `neuro_core`."""
    spec = importlib.util.spec_from_file_location("leaderboard_codec", codec_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load leaderboard_codec module from {codec_path.name}")
    module = importlib.util.module_from_spec(spec)
    sys.modules["leaderboard_codec"] = module
    spec.loader.exec_module(module)
    return module


class GitHubClientProtocol(Protocol):
    """Minimal GitHub Issues REST interface for offline testability."""

    def get_issue(self, issue_number: int) -> dict[str, Any]: ...

    def post_comment(self, issue_number: int, body: str) -> dict[str, Any]: ...

    def close_issue(self, issue_number: int, *, state_reason: str) -> dict[str, Any]: ...


class GitCommitterProtocol(Protocol):
    """Minimal atomic Git commit-and-push interface for offline testability."""

    def commit_and_push(self, paths: Sequence[Path], message: str) -> None: ...


class GitHubClient:
    """Pure-stdlib `urllib.request` client for GitHub Issues REST API."""

    def __init__(
        self,
        repository: str,
        token: str,
        *,
        api_base: str = "https://api.github.com",
        timeout: float = 20.0,
    ) -> None:
        if not isinstance(repository, str) or not _REPO_SLUG_RE.fullmatch(repository.strip()):
            raise ValueError("GITHUB_REPOSITORY must match '<owner>/<repo>'")
        if not isinstance(token, str) or not token.strip():
            raise ValueError("GH_TOKEN must be a non-empty string")
        self._repository = repository.strip()
        self._token = token.strip()
        self._api_base = api_base.rstrip("/")
        self._timeout = timeout

    def _request_json(
        self,
        method: str,
        endpoint: str,
        payload: dict[str, Any] | None = None,
    ) -> Any:
        url = f"{self._api_base}/repos/{self._repository}{endpoint}"
        headers = {
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {self._token}",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "nwero-leaderboard-processor",
        }
        body_bytes: bytes | None = None
        if payload is not None:
            headers["Content-Type"] = "application/json; charset=utf-8"
            body_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")

        req = urllib.request.Request(url, data=body_bytes, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=self._timeout) as resp:
                raw = resp.read().decode("utf-8")
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            raise RuntimeError(f"GitHub API {method} {endpoint} failed with HTTP {exc.code}") from exc

    def get_issue(self, issue_number: int) -> dict[str, Any]:
        if issue_number <= 0:
            raise ValueError("issue_number must be positive")
        return self._request_json("GET", f"/issues/{issue_number}")

    def post_comment(self, issue_number: int, body: str) -> dict[str, Any]:
        if issue_number <= 0:
            raise ValueError("issue_number must be positive")
        # A rerun after a successful POST but failed close must not post the same reply again.
        page = 1
        while True:
            comments = self._request_json("GET", f"/issues/{issue_number}/comments?per_page=100&page={page}")
            for item in comments:
                if (item.get("user") or {}).get("login") == "github-actions[bot]" and item.get("body") == body:
                    return item
            if len(comments) < 100:
                break
            page += 1
        return self._request_json("POST", f"/issues/{issue_number}/comments", {"body": body})

    def close_issue(self, issue_number: int, *, state_reason: str) -> dict[str, Any]:
        if issue_number <= 0:
            raise ValueError("issue_number must be positive")
        if state_reason not in ("completed", "not_planned"):
            raise ValueError(f"Unsupported issue state_reason: {state_reason!r}")
        return self._request_json(
            "PATCH",
            f"/issues/{issue_number}",
            {"state": "closed", "state_reason": state_reason},
        )


class _GitCommands:
    """Git operations scoped to a specific disposable checkout."""

    def __init__(
        self,
        repo_root: Path = REPO_ROOT,
        *,
        max_push_attempts: int = 3,
        runner: Callable[..., subprocess.CompletedProcess[str]] | None = None,
    ) -> None:
        self._repo_root = Path(repo_root).resolve()
        self._max_push_attempts = max(1, int(max_push_attempts))
        self._runner = runner or subprocess.run

    def _git(self, args: Sequence[str]) -> subprocess.CompletedProcess[str]:
        return self._runner(
            ["git", *args],
            cwd=self._repo_root,
            check=True,
            capture_output=True,
            text=True,
        )


class GitCommitter(_GitCommands):
    def from_fresh_main(self, operation):
        """Apply a transaction in a disposable checkout. Never rebase precomputed JSON."""
        for attempt in range(self._max_push_attempts):
            self._git(["fetch", "--no-tags", "origin", "refs/heads/main"])
            base = self._git(["rev-parse", "FETCH_HEAD"]).stdout.strip()
            with tempfile.TemporaryDirectory(prefix="nwero-submission-") as tmp:
                work = Path(tmp) / "tx"
                self._git(["worktree", "add", "--detach", str(work), base])
                try:
                    writer = _SnapshotWriter(work, runner=self._runner)
                    return operation(work, writer)
                except _PushFailed:
                    # An authentication/network error with an unchanged tip is not a race.
                    self._git(["fetch", "--no-tags", "origin", "refs/heads/main"])
                    tip = self._git(["rev-parse", "FETCH_HEAD"]).stdout.strip()
                    if base == tip or attempt + 1 == self._max_push_attempts:
                        raise
                    LOGGER.info("Remote main advanced; rebuilding the complete transaction")
                finally:
                    self._git(["worktree", "remove", "--force", str(work)])
        raise RuntimeError("Git transaction retry budget exhausted")


class _PushFailed(RuntimeError):
    pass


class _SnapshotWriter(_GitCommands):
    def commit_and_push(self, paths: Sequence[Path], message: str) -> None:
        rel = [Path(p).resolve().relative_to(self._repo_root).as_posix() for p in paths]
        self._git(["add", "--", *rel])
        self._git(["commit", "-m", message])
        try:
            # Fast-forward only. A race is resolved by reevaluating the submission, never by force.
            self._git(["push", "origin", "HEAD:refs/heads/main"])
        except subprocess.CalledProcessError as exc:
            raise _PushFailed("Could not publish the leaderboard update") from exc


@dataclasses.dataclass(frozen=True)
class SubmissionResult:
    """Outcome returned by `process_submission` for deterministic verification."""

    accepted: bool
    reason: str
    skipped_closed: bool = False
    rank: int | None = None
    pid_hash: str | None = None
    nickname: str | None = None
    score: int | None = None
    unlocked_count: int | None = None


def escape_markdown_cell(value: str) -> str:
    """Escape `|`, `\\`, `` ` ``, `*`, `_`, `<`, `>`, and newlines for Markdown table cells."""
    cleaned = str(value).replace("\r\n", " ").replace("\n", " ").replace("\r", " ")
    out: list[str] = []
    for ch in cleaned:
        if ch == "\\":
            out.append("\\\\")
        elif ch == "|":
            out.append("\\|")
        elif ch == "`":
            out.append("\\`")
        elif ch == "*":
            out.append("\\*")
        elif ch == "_":
            out.append("\\_")
        elif ch == "<":
            out.append("&lt;")
        elif ch == ">":
            out.append("&gt;")
        else:
            out.append(ch)
    return "".join(out)


def render_leaderboard_markdown(
    records: Sequence[dict[str, Any]],
    *,
    codec: Any | None = None,
    live_url: str = LIVE_LEADERBOARD_URL,
    submit_url: str = "https://github.com/NweroAI/nwero-leaderboard/issues/new?template=leaderboard.yml",
) -> str:
    """Render `leaderboard/LEADERBOARD.md` static mirror with strict cell escaping."""
    active_codec = codec or load_leaderboard_codec()
    lines = [
        "# 🏆 Neuro Global Leaderboard / Таблица лидеров",
        "",
        f"- **Live Leaderboard / Интерактивная таблица:** [nweroai.github.io/nwero-leaderboard]({live_url})",
        f"- **Submit Score / Отправить результат:** [GitHub Issue Form]({submit_url}) · `achievementsnwero@gmail.com`",
        "",
        "| # | Игрок / Player | Очки / Score | Ачивки / Achievements | Уровни / Tiers | 💬 Сообщения | 🎶 Треки | 🤝 Стрик | 🍪 Касания | Обновлено (UTC) |",
        "|---:|---|---:|---:|---:|---:|---:|---:|---:|---|",
    ]
    if not records:
        lines.extend([
            "",
            "_Пока нет отправленных результатов — станьте первым в глобальном рейтинге! / No submissions yet — be the first on the global leaderboard!_",
        ])
        return "\n".join(lines) + "\n"

    for rank, rec in enumerate(records, start=1):
        unlocked = rec.get("a", [])
        levels = rec.get("lv", {})
        tier_sum = active_codec.total_levels(unlocked, levels)
        safe_nick = escape_markdown_cell(str(rec.get("u", "")))
        safe_updated = escape_markdown_cell(str(rec.get("updatedAt", "")))
        lines.append(
            f"| {rank} | {safe_nick} | **{int(rec['s'])}** | {len(unlocked)}/{TOTAL_ACHIEVEMENTS} "
            f"| {tier_sum}/{TOTAL_LEVEL_STEPS} | {int(rec.get('m', 0))} | {int(rec.get('k', 0))} "
            f"| {int(rec.get('d', 0))} | {int(rec.get('p', 0))} | {safe_updated} |"
        )
    return "\n".join(lines) + "\n"


_SHOWCASE_LINE_RE = re.compile(r"^[ \t>*_-]*showcase[ \t]*[:=][ \t]*`?([A-Za-z]\d{1,3})`?[ \t]*$", re.IGNORECASE | re.MULTILINE)
_SHOWCASE_FORM_RE = re.compile(
    r"^###[^\n]*(?:showcase|отображаем)[^\n]*\n+[ \t]*`?([A-Za-z]\d{1,3})`?[ \t]*$",
    re.IGNORECASE | re.MULTILINE,
)


def parse_showcase_request(text: str) -> str | None:
    """Extract the optional player-chosen showcase achievement id from a submission body.

    Accepts a plain `showcase: a12` line (email / manual) or the GitHub Issue Form layout
    (`### <label>` heading followed by the value). Returns a lowercase id or None. Validity
    against the player's unlocked set is checked later by `resolve_showcase`.
    """
    if not isinstance(text, str):
        return None
    match = _SHOWCASE_LINE_RE.search(text) or _SHOWCASE_FORM_RE.search(text)
    return match.group(1).lower() if match else None


def is_valid_showcase(codec: Any, aid: Any, unlocked: Sequence[str]) -> bool:
    """Showcase must be a catalog id, unlocked by the player, and not a secret achievement."""
    if not isinstance(aid, str):
        return False
    item = codec.CATALOG_BY_ID.get(aid)
    return item is not None and not item.get("secret", False) and aid in set(unlocked)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _load_json_list(path: Path, label: str) -> list[Any]:
    if not path.exists():
        return []
    parsed = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(parsed, list):
        raise RuntimeError(f"Expected JSON array in {label}")
    return parsed


def _reject_issue(
    github_client: GitHubClientProtocol,
    issue_number: int,
    *,
    reason: str,
    ru_message: str,
    en_message: str,
) -> SubmissionResult:
    comment = (
        "### ❌ Результат не принят / Submission Rejected\n\n"
        f"**RU:** {ru_message}\n\n"
        f"**EN:** {en_message}\n"
    )
    github_client.post_comment(issue_number, comment)
    github_client.close_issue(issue_number, state_reason="not_planned")
    return SubmissionResult(accepted=False, reason=reason)


def _check_existing_player_policy(
    old_rec: dict[str, Any],
    new_payload: dict[str, Any],
    new_showcase: str | None = None,
) -> tuple[bool, str, str, str]:
    """Check regression and identical stale submission rules against an existing `pidHash` row.

    `new_showcase` is the effective (already validated) showcase id the row would get; a change in
    it alone makes an otherwise identical submission acceptable.
    """
    old_s = int(old_rec["s"])
    new_s = int(new_payload["s"])
    old_a = list(old_rec.get("a", []))
    new_a = list(new_payload["a"])
    old_lv: dict[str, int] = {k: int(v) for k, v in (old_rec.get("lv") or {}).items()}
    new_lv: dict[str, int] = {k: int(v) for k, v in (new_payload.get("lv") or {}).items()}

    level_regressed = any(int(new_lv.get(aid, 1)) < int(old_lv.get(aid, 1)) for aid in old_a)
    if (
        new_s < old_s
        or len(new_a) < len(old_a)
        or not set(old_a).issubset(set(new_a))
        or level_regressed
    ):
        return (
            False,
            "regression",
            (
                "Новый код содержит меньше очков, открытых ачивок или уровней, чем ваш текущий результат в таблице "
                f"(`{old_s}` очков, `{len(old_a)}/{TOTAL_ACHIEVEMENTS}` ачивок). Понижение прогресса не допускается."
            ),
            (
                "The submitted code reflects lower score, fewer achievements, or lower achievement levels than your "
                f"current leaderboard record (`{old_s}` pts, `{len(old_a)}/{TOTAL_ACHIEVEMENTS}`). Progress regression is rejected."
            ),
        )

    old_stats = (
        int(old_rec.get("m", 0)),
        int(old_rec.get("k", 0)),
        int(old_rec.get("d", 0)),
        int(old_rec.get("p", 0)),
    )
    new_stats = (
        int(new_payload["m"]),
        int(new_payload["k"]),
        int(new_payload["d"]),
        int(new_payload["p"]),
    )
    if (
        new_payload["u"] == old_rec.get("u")
        and new_s == old_s
        and new_a == old_a
        and new_lv == old_lv
        and new_stats == old_stats
        and new_showcase == old_rec.get("sc")
    ):
        return (
            False,
            "stale_identical",
            "Ваш текущий результат в таблице лидеров уже полностью совпадает с отправленным кодом (нет новых ачивок, очков, статистики или смены ника).",
            "Your existing leaderboard entry is already identical to this submission (no new achievements, score, stats, or nickname change).",
        )

    return True, "ok", "", ""


def _record_acceptance(path, paths, writer, commit_message, client, number, body, result):
    # Only the reply's already-public leaderboard fields. Never store a code, a raw pid,
    # email body, address, subject or Message-ID in the public repository.
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"body": body, "result": dataclasses.asdict(result)},
                               ensure_ascii=False) + "\n", encoding="utf-8")
    writer.commit_and_push([*paths, path], commit_message)
    client.post_comment(number, body)
    client.close_issue(number, state_reason="completed")
    return result


def process_submission(
    *,
    issue_number: int,
    issue_body: str,
    secret: str,
    admin_password: str = "",
    github_client: GitHubClientProtocol,
    git_committer: GitCommitterProtocol | GitCommitter,
    repo_root: Path = REPO_ROOT,
    codec: Any | None = None,
    live_url: str = LIVE_LEADERBOARD_URL,
    now_fn: Callable[[], str] = _utc_now_iso,
    mail_receipt: str | None = None,
) -> SubmissionResult:
    """Validate and process one GitHub Issue leaderboard submission end-to-end."""
    if isinstance(git_committer, GitCommitter):
        return git_committer.from_fresh_main(lambda work, writer: process_submission(
            issue_number=issue_number, issue_body=issue_body, secret=secret, admin_password=admin_password,
            github_client=github_client, git_committer=writer, repo_root=work, codec=codec,
            live_url=live_url, now_fn=now_fn, mail_receipt=mail_receipt))
    active_codec = codec or load_leaderboard_codec()
    root = Path(repo_root).resolve()
    if mail_receipt is not None and not re.fullmatch(r"[0-9a-f]{64}", mail_receipt):
        raise ValueError("Bad internal receipt identifier")
    receipt = root / ".leaderboard-state" / ("mail-" + mail_receipt if mail_receipt else f"issue-{int(issue_number)}")

    leaderboard_dir = root / "leaderboard"
    leaderboard_path = leaderboard_dir / "leaderboard.json"
    used_codes_path = leaderboard_dir / "used_codes.json"
    markdown_path = leaderboard_dir / "LEADERBOARD.md"

    # Step 1: Open Issue Check (idempotent when `opened` + `labeled` fire back-to-back)
    # Note: NEVER inspect `issue["user"]["login"]` so bridged Gmail submissions under the owner account work identically.
    issue = github_client.get_issue(issue_number)
    if issue.get("state") != "open":
        LOGGER.info("Issue #%d state is %r (not 'open'); returning early.", issue_number, issue.get("state"))
        return SubmissionResult(accepted=False, reason="issue_not_open", skipped_closed=True)

    if receipt.exists():
        prior = json.loads(receipt.read_text(encoding="utf-8"))
        github_client.post_comment(issue_number, prior["body"])
        github_client.close_issue(issue_number, state_reason="completed")
        return SubmissionResult(**prior["result"])

    if not isinstance(issue_body, str) or len(issue_body) > active_codec.MAX_ISSUE_BODY_CHARS:
        return _reject_issue(
            github_client,
            issue_number,
            reason="oversized_issue_body",
            ru_message=f"Текст заявки превышает допустимый размер ({active_codec.MAX_ISSUE_BODY_CHARS} символов).",
            en_message=f"Issue body exceeds maximum allowed size ({active_codec.MAX_ISSUE_BODY_CHARS} characters).",
        )

    try:
        code = active_codec.extract_code_from_text(issue_body)
    except active_codec.LeaderboardError:
        return _reject_issue(
            github_client,
            issue_number,
            reason="missing_or_malformed_code",
            ru_message=(
                "В тексте заявки не найден корректный подписанный код результата. "
                "Сгенерируйте новый одноразовый код в **Настройки → Лидерборд** внутри Neuro и вставьте его целиком."
            ),
            en_message=(
                "No valid signed leaderboard code token was found in the submission body. "
                "Please generate a fresh single-use code in **Settings → Leaderboard** inside Neuro."
            ),
        )

    # Developer moderation commands (`ADM_<b64url>.<hmac32>`) signed with LEADERBOARD_ADMIN_PASSWORD
    if code.startswith(active_codec.ADMIN_TOKEN_PREFIX):
        return _process_admin_command(
            issue_number=issue_number,
            code=code,
            receipt=receipt,
            admin_password=admin_password,
            github_client=github_client,
            git_committer=git_committer,
            leaderboard_dir=leaderboard_dir,
            leaderboard_path=leaderboard_path,
            used_codes_path=used_codes_path,
            markdown_path=markdown_path,
            active_codec=active_codec,
            now_fn=now_fn,
            live_url=live_url,
        )

    if not active_codec.is_secret_configured(secret):
        LOGGER.error("LEADERBOARD_SECRET is not configured on the runner.")
        return _reject_issue(
            github_client,
            issue_number,
            reason="secret_not_configured",
            ru_message="Секрет проверки подписей на сервере ещё не настроен администратором репозитория.",
            en_message="Server-side leaderboard verification secret is not configured yet.",
        )

    # Step 4: Verify HMAC-SHA256 signature, schema, catalog bounds, and score invariants
    try:
        payload = active_codec.verify_signed_code(code, secret)
    except active_codec.LeaderboardSignatureError:
        return _reject_issue(
            github_client,
            issue_number,
            reason="invalid_signature",
            ru_message=(
                "Подпись кода не прошла криптографическую проверку (код повреждён, обрезан или изменён). "
                "Сгенерируйте новый код в **Настройки → Лидерборд** и отправьте его без изменений."
            ),
            en_message=(
                "Cryptographic HMAC signature verification failed (the code was corrupted, truncated, or modified). "
                "Please export a fresh code from **Settings → Leaderboard**."
            ),
        )
    except active_codec.LeaderboardValidationError:
        return _reject_issue(
            github_client,
            issue_number,
            reason="invalid_payload",
            ru_message="Данные кода не прошли проверку схемы или игровых ограничений ачивок.",
            en_message="The decoded submission payload failed schema or achievement domain validation.",
        )

    # Step 3: Derive public `pidHash` strictly from private `pid` (never write or log raw `pid`)
    # v2 codes carry only the hash (`ph` -> `pidHash`); legacy v1 payloads still carry the raw pid.
    pid_hash = payload.get("pidHash") or active_codec.compute_pid_hash(payload["pid"])
    nonce = payload["id"]

    # Step 5: Single-use nonce enforcement
    used_codes = [str(item) for item in _load_json_list(used_codes_path, "used_codes.json")]
    if nonce in set(used_codes):
        return _reject_issue(
            github_client,
            issue_number,
            reason="nonce_reused",
            ru_message=(
                "Этот одноразовый код уже был использован ранее. "
                "Для обновления результата нажмите **«Сгенерировать и скопировать код»** в **Настройки → Лидерборд** ещё раз."
            ),
            en_message=(
                "This single-use submission code has already been redeemed. "
                "Please generate a fresh code in **Settings → Leaderboard** to update your score."
            ),
        )

    # Step 6: Player update policy by `pidHash` (zero duplicate rows, strict anti-regression)
    existing_records: list[dict[str, Any]] = [
        dict(row) for row in _load_json_list(leaderboard_path, "leaderboard.json") if isinstance(row, dict)
    ]
    matched_existing = next((row for row in existing_records if row.get("pidHash") == pid_hash), None)

    # Showcase: optional, outside the HMAC; honored only on this accepted, nonce-burning submission.
    requested_showcase = parse_showcase_request(issue_body)
    previous_sc = matched_existing.get("sc") if matched_existing is not None else None
    showcase_ignored = False
    if requested_showcase is not None and is_valid_showcase(active_codec, requested_showcase, payload["a"]):
        effective_showcase: str | None = requested_showcase
    else:
        showcase_ignored = requested_showcase is not None
        effective_showcase = previous_sc if is_valid_showcase(active_codec, previous_sc, payload["a"]) else None

    if matched_existing is not None:
        ok, err_reason, ru_err, en_err = _check_existing_player_policy(
            matched_existing, payload, effective_showcase
        )
        if not ok:
            return _reject_issue(
                github_client,
                issue_number,
                reason=err_reason,
                ru_message=ru_err,
                en_message=en_err,
            )

    now_iso = now_fn()
    new_row: dict[str, Any] = {
        "pidHash": pid_hash,
        "u": payload["u"],
        "s": payload["s"],
        "a": payload["a"],
        "lv": payload["lv"],
        "m": payload["m"],
        "k": payload["k"],
        "d": payload["d"],
        "p": payload["p"],
        "updatedAt": now_iso,
    }
    if effective_showcase is not None:
        new_row["sc"] = effective_showcase

    updated_records = [row for row in existing_records if row.get("pidHash") != pid_hash]
    updated_records.append(new_row)

    # Step 8: Deterministic re-sort, nonce burn, Markdown mirror update, and atomic Git commit
    sorted_records = active_codec.sort_records(updated_records)
    rank = next(
        idx for idx, row in enumerate(sorted_records, start=1) if row.get("pidHash") == pid_hash
    )
    updated_used_codes = [*used_codes, nonce]
    markdown_text = render_leaderboard_markdown(sorted_records, codec=active_codec, live_url=live_url)

    leaderboard_dir.mkdir(parents=True, exist_ok=True)
    leaderboard_path.write_text(
        json.dumps(sorted_records, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    used_codes_path.write_text(
        json.dumps(updated_used_codes, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    markdown_path.write_text(markdown_text, encoding="utf-8")

    action_word = "update" if matched_existing is not None else "add"
    commit_msg = f"leaderboard: {action_word} {payload['u']} ({payload['s']} pts, #{rank})"
    safe_nick = escape_markdown_cell(payload["u"])
    unlocked_count = len(payload["a"])
    tier_total = active_codec.total_levels(payload["a"], payload["lv"])
    success_comment = (
        "### 🏆 Результат принят! / Leaderboard Updated!\n\n"
        f"- **Игрок / Player:** **{safe_nick}**\n"
        f"- **Глобальный ранг / Global Rank:** **#{rank}**\n"
        f"- **Очки / Score:** **{payload['s']}**\n"
        f"- **Ачивки / Achievements:** **{unlocked_count}/{TOTAL_ACHIEVEMENTS}** (уровни: `{tier_total}/{TOTAL_LEVEL_STEPS}`)\n"
        f"- **Таблица лидеров / Live Leaderboard:** [{live_url}]({live_url})\n"
    )
    if effective_showcase is not None:
        success_comment += f"- **Отображаемая ачивка / Showcase achievement:** `{effective_showcase}`\n"
    if showcase_ignored:
        success_comment += (
            "\n_Отображаемая ачивка не применена: нужна открытая обычная (не секретная) ачивка. / "
            "Showcase achievement ignored: it must be an unlocked, non-secret achievement._\n"
        )
    result = SubmissionResult(
        accepted=True,
        reason="accepted",
        rank=rank,
        pid_hash=pid_hash,
        nickname=payload["u"],
        score=payload["s"],
        unlocked_count=unlocked_count,
    )
    return _record_acceptance(receipt, [leaderboard_path, used_codes_path, markdown_path],
                              git_committer, commit_msg, github_client, issue_number, success_comment, result)


def _process_admin_command(
    *,
    issue_number: int,
    code: str,
    receipt: Path,
    admin_password: str,
    github_client: GitHubClientProtocol,
    git_committer: GitCommitterProtocol,
    leaderboard_dir: Path,
    leaderboard_path: Path,
    used_codes_path: Path,
    markdown_path: Path,
    active_codec: Any,
    now_fn: Callable[[], str],
    live_url: str,
) -> SubmissionResult:
    """Process a signed single-use developer moderation command (`rename` or `delete`)."""
    if not active_codec.is_admin_password_configured(admin_password):
        LOGGER.error("LEADERBOARD_ADMIN_PASSWORD is not configured on the runner.")
        return _reject_issue(
            github_client,
            issue_number,
            reason="admin_not_configured",
            ru_message="Пароль разработчика (`LEADERBOARD_ADMIN_PASSWORD`) не настроен в GitHub Secrets.",
            en_message="Developer password (`LEADERBOARD_ADMIN_PASSWORD`) is not configured in GitHub Secrets.",
        )

    try:
        cmd = active_codec.verify_admin_command(code, admin_password)
    except active_codec.LeaderboardSignatureError:
        return _reject_issue(
            github_client,
            issue_number,
            reason="invalid_admin_signature",
            ru_message="Неверный пароль разработчика или повреждённая подпись команды модерации.",
            en_message="Invalid developer password or corrupted moderation command signature.",
        )
    except active_codec.LeaderboardValidationError:
        return _reject_issue(
            github_client,
            issue_number,
            reason="invalid_admin_payload",
            ru_message="Команда разработчика не прошла проверку формата.",
            en_message="Developer moderation command failed payload validation.",
        )

    nonce = cmd["id"]
    pid_hash = cmd["pidHash"]
    op = cmd["op"]

    used_codes = [str(item) for item in _load_json_list(used_codes_path, "used_codes.json")]
    if nonce in set(used_codes):
        return _reject_issue(
            github_client,
            issue_number,
            reason="nonce_reused",
            ru_message="Эта одноразовая команда разработчика уже была выполнена ранее.",
            en_message="This single-use developer moderation command has already been executed.",
        )

    existing_records: list[dict[str, Any]] = [
        dict(row) for row in _load_json_list(leaderboard_path, "leaderboard.json") if isinstance(row, dict)
    ]
    matched = next((row for row in existing_records if row.get("pidHash") == pid_hash), None)
    if matched is None:
        return _reject_issue(
            github_client,
            issue_number,
            reason="player_not_found",
            ru_message=f"Игрок с идентификатором `{pid_hash}` не найден в таблице лидеров.",
            en_message=f"Player `{pid_hash}` was not found on the leaderboard.",
        )

    if op == "rename":
        old_nick = str(matched.get("u", ""))
        new_nick = cmd["u"]
        updated_records = []
        for row in existing_records:
            if row.get("pidHash") == pid_hash:
                copy_row = dict(row)
                copy_row["u"] = new_nick
                copy_row["updatedAt"] = now_fn()
                updated_records.append(copy_row)
            else:
                updated_records.append(row)
        sorted_records = active_codec.sort_records(updated_records)
        rank = next(idx for idx, r in enumerate(sorted_records, start=1) if r.get("pidHash") == pid_hash)
        commit_msg = f"leaderboard(admin): rename {pid_hash} -> {new_nick}"
        safe_old = escape_markdown_cell(old_nick)
        safe_new = escape_markdown_cell(new_nick)
        comment = (
            "### 🛠 Команда разработчика выполнена / Admin Action Completed\n\n"
            f"- **Действие / Action:** Переименование (`rename`)\n"
            f"- **Игрок / Player:** `{pid_hash}` (`{safe_old}` → **{safe_new}**)\n"
            f"- **Текущий ранг / Rank:** **#{rank}**\n"
            f"- **Таблица лидеров:** [{live_url}]({live_url})\n"
        )
        result_nick = new_nick
        result_rank: int | None = rank
    else:
        old_nick = str(matched.get("u", ""))
        updated_records = [row for row in existing_records if row.get("pidHash") != pid_hash]
        sorted_records = active_codec.sort_records(updated_records)
        commit_msg = f"leaderboard(admin): delete {pid_hash}"
        safe_old = escape_markdown_cell(old_nick)
        comment = (
            "### 🛠 Команда разработчика выполнена / Admin Action Completed\n\n"
            f"- **Действие / Action:** Удаление (`delete`)\n"
            f"- **Удалён игрок / Removed:** **{safe_old}** (`{pid_hash}`)\n"
            f"- **Осталось игроков / Remaining:** **{len(sorted_records)}**\n"
            f"- **Таблица лидеров:** [{live_url}]({live_url})\n"
        )
        result_nick = old_nick
        result_rank = None

    updated_used_codes = [*used_codes, nonce]
    markdown_text = render_leaderboard_markdown(sorted_records, codec=active_codec, live_url=live_url)

    leaderboard_dir.mkdir(parents=True, exist_ok=True)
    leaderboard_path.write_text(
        json.dumps(sorted_records, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    used_codes_path.write_text(
        json.dumps(updated_used_codes, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    markdown_path.write_text(markdown_text, encoding="utf-8")

    result = SubmissionResult(
        accepted=True,
        reason=f"admin_{op}",
        rank=result_rank,
        pid_hash=pid_hash,
        nickname=result_nick,
    )
    return _record_acceptance(receipt, [leaderboard_path, used_codes_path, markdown_path],
                              git_committer, commit_msg, github_client, issue_number, comment, result)


def main() -> int:
    """CLI entrypoint executed by `.github/workflows/update-leaderboard.yml`."""
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    raw_issue_number = os.environ.get("ISSUE_NUMBER", "").strip()
    if not raw_issue_number.isdigit() or int(raw_issue_number) <= 0:
        raise SystemExit("ISSUE_NUMBER environment variable must be a positive integer")

    issue_number = int(raw_issue_number)
    issue_body = os.environ.get("ISSUE_BODY", "")
    secret = os.environ.get("LEADERBOARD_SECRET", "")
    admin_password = os.environ.get("LEADERBOARD_ADMIN_PASSWORD", "")
    gh_token = os.environ.get("GH_TOKEN", "")
    repository = os.environ.get("GITHUB_REPOSITORY", "")

    github_client = GitHubClient(repository=repository, token=gh_token)
    git_committer = GitCommitter(repo_root=REPO_ROOT)

    process_submission(
        issue_number=issue_number,
        issue_body=issue_body,
        secret=secret,
        admin_password=admin_password,
        github_client=github_client,
        git_committer=git_committer,
        repo_root=REPO_ROOT,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
