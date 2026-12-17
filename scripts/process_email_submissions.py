"""Gmail -> leaderboard bridge for players who submit their signed code by email.

Runs from `.github/workflows/email-leaderboard.yml` on a schedule. Pure Python standard library.

Flow for every new message in INBOX (and the Spam folder, if present):
  1. Fetch it over IMAP without marking it as read (owner may read mail in Gmail meanwhile).
  2. Extract the signed code (handles line-wrapped codes, HTML mail, quoted replies, .txt attachments).
  3. Run exactly the same validation/commit logic as GitHub Issue submissions (`process_submission`).
     No public Issue is created, so the sender's email address is never published.
  4. Reply to the sender with the result (accepted / rejected + reason) over SMTP.
  5. Tag the message with the Gmail label `leaderboard-processed` so it is never processed twice.

Environment:
  GMAIL_APP_PASSWORD      (required) Google "App password" for the mailbox (2-Step Verification must be on)
  GMAIL_ADDRESS           mailbox address, default achievementsnwero@gmail.com
  LEADERBOARD_SECRET      HMAC secret used by the Neuro app to sign codes
  LEADERBOARD_ADMIN_PASSWORD  developer password (signed ADM_ moderation commands are accepted by mail too)
  EMAIL_LOOKBACK_DAYS     how far back to look for unprocessed mail, default 30
  GITHUB_OUTPUT           set by Actions; receives `changed=true` when the leaderboard was updated
"""

from __future__ import annotations

import dataclasses
from datetime import datetime, timedelta, timezone
import email
import hashlib
from email.message import EmailMessage, Message
from email.policy import default as default_policy, SMTP
from email.utils import getaddresses, parseaddr
from html.parser import HTMLParser
import imaplib
import logging
import os
from pathlib import Path
import re
import smtplib
import ssl
import sys
from typing import Any, Iterable

sys.path.insert(0, str(Path(__file__).resolve().parent))

import process_submission as ps  # noqa: E402

LOGGER = logging.getLogger("nwero.leaderboard.email")

DEFAULT_ADDRESS = "achievementsnwero@gmail.com"
PROCESSED_LABEL = "leaderboard-processed"
PENDING_LABEL = "leaderboard-pending-reply"
OUTBOX = "Neuro-Leaderboard-Outbox"
MAX_MESSAGES_PER_RUN = 200
MAX_BODY_CHARS = 60000

_PLAYER_CODE_RE = re.compile(r"([A-Za-z0-9_-]{16,})\.([0-9a-f]{16})(?![0-9a-f])")
_ADMIN_CODE_RE = re.compile(r"ADM_[A-Za-z0-9_-]{16,}\.[0-9a-f]{32}(?![0-9a-f])")
_LINE_JOIN_RE = re.compile(r"[ \t]*\r?\n[ \t>]*")
_NO_REPLY_RE = re.compile(r"(mailer-daemon|postmaster|no-?reply|do-?not-?reply)", re.IGNORECASE)
_SUBJECT_HINT_RE = re.compile(r"(leaderboard|лидерборд|лидер)", re.IGNORECASE)


# --------------------------------------------------------------------------------------------
# Message text extraction
# --------------------------------------------------------------------------------------------


class _HTMLText(HTMLParser):
    _BLOCK = {"p", "div", "br", "tr", "li", "table", "blockquote", "pre", "h1", "h2", "h3", "h4"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip = 0

    def handle_starttag(self, tag: str, attrs: Any) -> None:
        if tag in ("style", "script", "head"):
            self._skip += 1
        elif tag in self._BLOCK:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag in ("style", "script", "head") and self._skip:
            self._skip -= 1
        elif tag in self._BLOCK:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if not self._skip:
            self.parts.append(data)


def html_to_text(html: str) -> str:
    parser = _HTMLText()
    try:
        parser.feed(html)
        parser.close()
    except Exception:  # malformed HTML: fall back to crude tag stripping
        return re.sub(r"<[^>]+>", "", html)
    return "".join(parser.parts)


def _part_text(part: Message) -> str:
    try:
        content = part.get_content()  # type: ignore[attr-defined]
    except Exception:
        payload = part.get_payload(decode=True) or b""
        content = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
    if isinstance(content, bytes):
        content = content.decode("utf-8", errors="replace")
    return str(content)


def extract_message_text(msg: Message) -> str:
    """All human-readable text of the message: text/plain parts, HTML parts, small .txt attachments."""
    plain: list[str] = []
    html: list[str] = []
    for part in msg.walk():
        if part.is_multipart():
            continue
        ctype = part.get_content_type()
        if ctype == "text/plain":
            plain.append(_part_text(part))
        elif ctype == "text/html":
            html.append(html_to_text(_part_text(part)))
    chunks = plain + html  # HTML too: some clients put the code only in the HTML alternative
    return "\n".join(chunks)[: MAX_BODY_CHARS * 2]


# --------------------------------------------------------------------------------------------
# Code extraction (robust against mail clients that wrap long lines)
# --------------------------------------------------------------------------------------------


def _unique(items: Iterable[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        if item and item not in seen:
            seen.add(item)
            out.append(item)
    return out


def find_code_candidates(text: str) -> list[str]:
    """Return possible signed codes, best guesses first."""
    variants = [text, _LINE_JOIN_RE.sub("", text)]
    admin: list[str] = []
    player: list[str] = []
    for variant in variants:
        admin.extend(m.group(0) for m in _ADMIN_CODE_RE.finditer(variant))
        for m in _PLAYER_CODE_RE.finditer(variant):
            b64, sig = m.group(1), m.group(2)
            if b64.startswith("ADM_"):
                continue
            # Joined lines may glue a preceding word onto the payload; payload JSON always starts
            # with `{"` which is `eyJ` in base64url, so also try every `eyJ` suffix.
            suffixes = [b64[i:] for i in range(len(b64)) if b64.startswith("eyJ", i) and len(b64) - i >= 16]
            for cand in [*suffixes, b64]:
                player.append(f"{cand}.{sig}")
    return _unique([*admin, *player])


def choose_code(candidates: list[str], codec: Any, secret: str, admin_password: str) -> str | None:
    """Prefer the first candidate whose signature verifies; otherwise the first candidate."""
    for cand in candidates:
        try:
            if cand.startswith(codec.ADMIN_TOKEN_PREFIX):
                codec.verify_admin_command(cand, admin_password)
            else:
                codec.verify_signed_code(cand, secret)
            return cand
        except Exception:
            continue
    return candidates[0] if candidates else None


# --------------------------------------------------------------------------------------------
# Adapters so `process_submission` works without a GitHub Issue
# --------------------------------------------------------------------------------------------


class EmailReplyCollector:
    """Implements `GitHubClientProtocol`; comments become the email reply instead of Issue comments."""

    def __init__(self) -> None:
        self.comments: list[str] = []
        self.close_reason: str | None = None

    def get_issue(self, issue_number: int) -> dict[str, Any]:
        return {"state": "open", "number": issue_number}

    def post_comment(self, issue_number: int, body: str) -> dict[str, Any]:
        self.comments.append(body)
        return {}

    def close_issue(self, issue_number: int, *, state_reason: str) -> dict[str, Any]:
        self.close_reason = state_reason
        return {}


def markdown_to_plain(md: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", lambda m: m.group(2) if m.group(1) == m.group(2) else f"{m.group(1)} ({m.group(2)})", md)
    text = re.sub(r"^#+\s*", "", text, flags=re.MULTILINE)
    return text.replace("**", "").replace("`", "")


# --------------------------------------------------------------------------------------------
# Mail transport
# --------------------------------------------------------------------------------------------


@dataclasses.dataclass
class IncomingMail:
    mailbox: str
    uid: bytes
    message: Message
    provider_id: bytes = b""

    def key(self) -> str:
        # Gmail assigns the message ID; never identify a sender by a user-supplied header alone.
        if self.provider_id:
            identity = b"gm:" + self.provider_id + b":" + self.message_id.encode("utf-8")
        else:
            identity = b"imap:" + self.mailbox.encode() + b":" + self.uid + b":" + self.message.as_bytes()
        return hashlib.sha256(b"neuro-mail-v1:" + identity).hexdigest()

    def reply_id(self) -> str:
        return f"<neuro-reply-{self.key()}@nwero.invalid>"

    @property
    def subject(self) -> str:
        return str(self.message.get("Subject", "") or "")

    @property
    def message_id(self) -> str:
        return str(self.message.get("Message-ID", "") or "").strip()

    def reply_address(self) -> str:
        for header in ("Reply-To", "From"):
            pairs = getaddresses([str(v) for v in self.message.get_all(header, [])])
            for _, addr in pairs:
                if addr and "@" in addr:
                    return addr.strip()
        return ""


def _quote(mailbox: str) -> str:
    return '"' + mailbox.replace("\\", "\\\\").replace('"', '\\"') + '"'


class GmailMailbox:
    def __init__(self, address: str, app_password: str, *, host: str = "imap.gmail.com") -> None:
        self.address = address
        self.imap = imaplib.IMAP4_SSL(host, 993, ssl_context=ssl.create_default_context())
        self.imap.login(address, app_password)
        self.gmail = b"X-GM-EXT-1" in b" ".join(
            c.encode() if isinstance(c, str) else c for c in self.imap.capabilities
        )

    def mailboxes(self) -> list[str]:
        boxes = ["INBOX"]
        typ, data = self.imap.list()
        if typ == "OK":
            for raw in data or []:
                line = raw.decode("utf-8", errors="replace") if isinstance(raw, bytes) else str(raw)
                if "\\Junk" in line:
                    m = re.search(r'"([^"]+)"\s*$', line) or re.search(r"(\S+)\s*$", line)
                    if m:
                        boxes.append(m.group(1))
        return boxes

    def fetch_unprocessed(self, mailbox: str, lookback_days: int) -> list[IncomingMail]:
        typ, _ = self.imap.select(_quote(mailbox))
        if typ != "OK":
            LOGGER.warning("Cannot open mailbox %s", mailbox)
            return []
        if self.gmail:
            query = f"-label:{PROCESSED_LABEL} {{newer_than:{int(lookback_days)}d label:{PENDING_LABEL}}}"
            typ, data = self.imap.uid("SEARCH", "X-GM-RAW", _quote(query))
        else:
            since = (datetime.now(timezone.utc) - timedelta(days=lookback_days)).strftime("%d-%b-%Y")
            typ, data = self.imap.uid("SEARCH", "UNSEEN", "SINCE", since)
        if typ != "OK" or not data or not data[0]:
            return []
        uids = data[0].split()[-MAX_MESSAGES_PER_RUN:]
        result: list[IncomingMail] = []
        for uid in uids:
            typ, msg_data = self.imap.uid("FETCH", uid, "(X-GM-MSGID BODY.PEEK[])" if self.gmail else "(BODY.PEEK[])")
            if typ != "OK" or not msg_data:
                continue
            raw = next((item[1] for item in msg_data if isinstance(item, tuple) and len(item) > 1), None)
            if not raw:
                continue
            meta = b" ".join(x[0] if isinstance(x, tuple) else x for x in msg_data
                             if isinstance(x, bytes) or (isinstance(x, tuple) and isinstance(x[0], bytes)))
            gm_id = re.search(rb"X-GM-MSGID (\d+)", meta)
            if self.gmail and not gm_id:
                raise RuntimeError("Missing provider message ID; cannot identify this delivery")
            result.append(IncomingMail(mailbox, uid, email.message_from_bytes(raw, policy=default_policy),
                                       gm_id.group(1) if gm_id else b""))
        return result

    def _check(self, response, action):
        if response[0] != "OK":
            raise RuntimeError(f"IMAP {action} was not acknowledged")
        return response[1]

    def _folder(self, flag):
        lines = self._check(self.imap.list(), "LIST")
        for raw in lines or []:
            text = raw.decode("ascii") if isinstance(raw, bytes) else str(raw)
            if flag in text.split(")", 1)[0].split("(")[-1].split():
                match = re.search(r'"([^"]+)"\s*$', text) or re.search(r"(\S+)\s*$", text)
                if match:
                    return match.group(1)
        raise RuntimeError(f"IMAP special-use folder {flag} not found")

    def _select(self, folder):
        self._check(self.imap.select(_quote(folder)), "SELECT")

    def _search_id(self, folder, msg_id):
        self._select(folder)
        rows = self._check(self.imap.uid("SEARCH", None, "HEADER", "Message-ID", _quote(msg_id)), "SEARCH")
        return (rows[0] or b"").split() if rows else []

    def already_sent(self, mail):
        return bool(self._search_id(self._folder(r"\Sent"), mail.reply_id()))

    def _outbox_exists(self):
        return any(self._check(self.imap.list('""', _quote(OUTBOX)), "outbox LIST") or [])

    def queued_reply(self, mail):
        if not self._outbox_exists():
            return None
        ids = self._search_id(OUTBOX, mail.reply_id())
        if not ids:
            return None
        rows = self._check(self.imap.uid("FETCH", ids[-1], "(BODY.PEEK[])"), "outbox FETCH")
        raw = next((x[1] for x in rows if isinstance(x, tuple)), None)
        if not raw:
            raise RuntimeError("Outbox reply no longer readable")
        return email.message_from_bytes(raw, policy=default_policy)

    def queue_reply(self, mail, reply):
        # Save the *exact* reply inside this private mailbox, not in the public repository.
        if not self._outbox_exists():
            self._check(self.imap.create(_quote(OUTBOX)), "outbox CREATE")
        self._check(self.imap.append(_quote(OUTBOX), None, None, reply.as_bytes(policy=SMTP)), "outbox APPEND")
        if self.gmail:
            self._select(mail.mailbox)
            self._check(self.imap.uid("STORE", mail.uid, "+X-GM-LABELS", f"({PENDING_LABEL})"), "pending label")

    def delivery_flag(self, mail, mark=None):
        # A star on our private outbox copy means SMTP might already have accepted it.
        ids = self._search_id(OUTBOX, mail.reply_id())
        if not ids:
            raise RuntimeError("No durable outbox reply")
        if mark is None:
            rows = self._check(self.imap.uid("FETCH", ids[-1], "(FLAGS)"), "outbox flags")
            if not rows or not isinstance(rows[0], bytes) or b"FLAGS" not in rows[0]:
                raise RuntimeError("Cannot read outbox status")
            return b"\\Flagged" in imaplib.ParseFlags(rows[0])
        self._check(self.imap.uid("STORE", ids[-1], "+FLAGS" if mark else "-FLAGS", "(\\Flagged)"),
                    "outbox send status")

    def mark_processed(self, mail: IncomingMail) -> None:
        self._select(mail.mailbox)
        if self.gmail:
            # Gmail reads *labels*, not Seen, when selecting outstanding requests.
            self._check(self.imap.uid("STORE", mail.uid, "+X-GM-LABELS", f"({PROCESSED_LABEL})"), "processed label")
        else:
            self._check(self.imap.uid("STORE", mail.uid, "+FLAGS", "(\\Seen)"), "Seen")

    def close(self) -> None:
        try:
            self.imap.logout()
        except Exception:
            pass


def is_automated(mail: IncomingMail, own_address: str) -> bool:
    msg = mail.message
    sender = parseaddr(str(msg.get("From", "")))[1].lower()
    if not sender or sender == own_address.lower():
        return True
    if _NO_REPLY_RE.search(sender):
        return True
    auto = str(msg.get("Auto-Submitted", "no")).strip().lower()
    if auto and auto != "no":
        return True
    if str(msg.get("Precedence", "")).strip().lower() in ("bulk", "junk", "list"):
        return True
    return bool(msg.get("List-Id") or msg.get("List-Unsubscribe"))


def build_reply(mail: IncomingMail, own_address: str, body_markdown: str) -> EmailMessage | None:
    to_addr = mail.reply_address()
    if not to_addr:
        return None
    reply = EmailMessage()
    subject = mail.subject or "Neuro Leaderboard"
    reply["Subject"] = subject if subject.lower().startswith("re:") else f"Re: {subject}"
    reply["From"] = f"Neuro Leaderboard <{own_address}>"
    reply["To"] = to_addr
    reply["Message-ID"] = mail.reply_id()
    reply["Auto-Submitted"] = "auto-replied"
    if mail.message_id:
        reply["In-Reply-To"] = mail.message_id
        refs = str(mail.message.get("References", "") or "").strip()
        reply["References"] = f"{refs} {mail.message_id}".strip()
    reply.set_content(
        markdown_to_plain(body_markdown).strip()
        + "\n\n—\nЭто автоматический ответ лидерборда Neuro. / This is an automated reply from the Neuro leaderboard.\n"
    )
    return reply


class UncertainSMTP(RuntimeError):
    """Connection lost before the SMTP DATA response could be observed."""


def send_mail(address: str, app_password: str, message: EmailMessage, *, host: str = "smtp.gmail.com") -> None:
    smtp = smtplib.SMTP_SSL(host, 465, context=ssl.create_default_context(), timeout=30)
    try:
        smtp.login(address, app_password)
        try:
            smtp.send_message(message)
        except (smtplib.SMTPResponseException, smtplib.SMTPRecipientsRefused, smtplib.SMTPNotSupportedError):
            raise  # explicit refusal, safe to retry this exact reply later
        except (OSError, smtplib.SMTPException) as exc:
            raise UncertainSMTP("Unknown DATA acknowledgement; reconcile via Sent") from exc
    finally:
        try:
            smtp.quit()
        except (OSError, smtplib.SMTPException):
            smtp.close()  # QUIT is not the delivery acknowledgement


# --------------------------------------------------------------------------------------------
# Main loop
# --------------------------------------------------------------------------------------------


def handle_mail(
    mail: IncomingMail,
    *,
    codec: Any,
    secret: str,
    admin_password: str,
    git_committer: Any,
    repo_root: Path,
) -> tuple[str, ps.SubmissionResult | None, EmailReplyCollector | None]:
    """Returns (status, result, collector). status: 'skipped' | 'processed'."""
    text = extract_message_text(mail.message)
    candidates = find_code_candidates(text)
    if not candidates and not _SUBJECT_HINT_RE.search(mail.subject):
        return "skipped", None, None  # unrelated mail: leave it alone

    code = choose_code(candidates, codec, secret, admin_password)
    body = code if code else text[:MAX_BODY_CHARS]
    if code:
        showcase = ps.parse_showcase_request(text)
        if showcase:
            body = f"{code}\nshowcase: {showcase}"
    collector = EmailReplyCollector()
    result = ps.process_submission(
        issue_number=int(mail.uid),
        issue_body=body,
        secret=secret,
        admin_password=admin_password,
        github_client=collector,
        git_committer=git_committer,
        repo_root=repo_root,
        codec=codec,
        mail_receipt=mail.key(),
    )
    return "processed", result, collector


def process_delivery(box, mail, address, app_password, *, codec, secret, admin_password, committer, repo_root,
                     on_accepted):
    if is_automated(mail, address):
        return
    if not _SUBJECT_HINT_RE.search(mail.subject) and not find_code_candidates(extract_message_text(mail.message)):
        return
    # A lost SMTP acknowledgement or a label failure must not produce a rejection on retry.
    if box.already_sent(mail):
        finish_delivery(box, mail)
        return
    reply = box.queued_reply(mail)
    if reply is None:
        status, result, collector = handle_mail(mail, codec=codec, secret=secret, admin_password=admin_password,
                                               git_committer=committer, repo_root=repo_root)
        if status != "processed" or result is None or collector is None:
            return
        if result.accepted:
            on_accepted()  # make Pages independent of delivery and label acknowledgement
        reply = build_reply(mail, address, "\n\n".join(collector.comments))
        if reply is None:
            raise RuntimeError("No valid reply address; delivery is pending")
        box.queue_reply(mail, reply)
    if box.delivery_flag(mail):
        raise UncertainSMTP("Previous send is unconfirmed; check Sent and private outbox before clearing its star")
    box.delivery_flag(mail, True)  # persist *before* SMTP, including crash between DATA and IMAP
    try:
        send_mail(address, app_password, reply)
    except UncertainSMTP:
        raise  # keep flagged; next run checks Sent before any further send
    except Exception:
        box.delivery_flag(mail, False)
        raise
    finish_delivery(box, mail)


def finish_delivery(box, mail):
    box.mark_processed(mail)  # the authoritative acknowledgement; never swallow its failure
    try:
        if box.queued_reply(mail) is not None:
            box.delivery_flag(mail, False)
    except Exception:
        LOGGER.warning("Reply delivered; could not clear the private outbox star for uid=%s", mail.uid.decode())


def _write_output(changed: bool) -> None:
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a", encoding="utf-8") as fh:
            fh.write(f"changed={'true' if changed else 'false'}\n")


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    address = (os.environ.get("GMAIL_ADDRESS") or DEFAULT_ADDRESS).strip()
    app_password = re.sub(r"\s+", "", os.environ.get("GMAIL_APP_PASSWORD", ""))
    secret = os.environ.get("LEADERBOARD_SECRET", "")
    admin_password = os.environ.get("LEADERBOARD_ADMIN_PASSWORD", "")
    lookback = int(os.environ.get("EMAIL_LOOKBACK_DAYS", "30") or 30)

    if not app_password:
        print("::warning::GMAIL_APP_PASSWORD secret is not set - email submissions are not being processed.")
        _write_output(False)
        return 0

    codec = ps.load_leaderboard_codec()
    committer = ps.GitCommitter(repo_root=ps.REPO_ROOT)
    _write_output(False)
    failed = False
    box = GmailMailbox(address, app_password)
    try:
        for mailbox in box.mailboxes():
            for mail in box.fetch_unprocessed(mailbox, lookback):
                try:
                    process_delivery(box, mail, address, app_password, codec=codec, secret=secret,
                                     admin_password=admin_password, committer=committer, repo_root=ps.REPO_ROOT,
                                     on_accepted=lambda: _write_output(True))
                except Exception:
                    # Leave pending. Other independent deliveries must not be blocked by this one.
                    LOGGER.exception("Delivery failed for uid=%s; will retry", mail.uid.decode())
                    failed = True
    finally:
        box.close()
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
