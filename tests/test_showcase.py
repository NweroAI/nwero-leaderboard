"""Tests for the player-chosen showcase achievement (stdlib unittest, fully offline)."""

from __future__ import annotations

import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import process_email_submissions as pes  # noqa: E402
import process_submission as ps  # noqa: E402

SECRET = "unit-test-secret-0123456789abcdef"
CODEC = ps.load_leaderboard_codec()


class FakeGitHub:
    def __init__(self) -> None:
        self.comments: list[str] = []
        self.closed: list[str] = []

    def get_issue(self, issue_number):
        return {"state": "open"}

    def post_comment(self, issue_number, body):
        self.comments.append(body)
        return {}

    def close_issue(self, issue_number, *, state_reason):
        self.closed.append(state_reason)
        return {}


class FakeCommitter:
    def __init__(self) -> None:
        self.commits: list[str] = []

    def commit_and_push(self, paths, message):
        self.commits.append(message)


def make_code(nonce: str, *, a=("a01", "a12"), u="Tester", pid="p" * 20) -> str:
    unlocked = list(a)
    payload = {
        "v": 1, "id": nonce, "pid": pid, "u": u, "a": unlocked,
        "s": CODEC.compute_score(unlocked, {}),
        "m": 500, "k": 500, "d": 50, "p": 50,
    }
    return CODEC.encode_signed_code(payload, SECRET)


class ShowcaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        (self.tmp / "leaderboard").mkdir()
        (self.tmp / "leaderboard" / "leaderboard.json").write_text("[]\n", encoding="utf-8")
        (self.tmp / "leaderboard" / "used_codes.json").write_text("[]\n", encoding="utf-8")
        self.n = 0

    def submit(self, body: str):
        self.n += 1
        gh, git = FakeGitHub(), FakeCommitter()
        result = ps.process_submission(
            issue_number=self.n, issue_body=body, secret=SECRET,
            github_client=gh, git_committer=git, repo_root=self.tmp, codec=CODEC,
        )
        return result, gh

    def rows(self):
        return json.loads((self.tmp / "leaderboard" / "leaderboard.json").read_text(encoding="utf-8"))

    def code(self, nonce, **kw):
        return make_code(nonce.ljust(12, "x"), **kw)

    # parsing
    def test_parse_variants(self):
        self.assertEqual(ps.parse_showcase_request("CODE\nshowcase: a12"), "a12")
        self.assertEqual(ps.parse_showcase_request("CODE\nShowCase = A12 "), "a12")
        self.assertEqual(ps.parse_showcase_request("### Showcase Achievement / Отображаемая ачивка (optional)\n\na05"), "a05")
        self.assertIsNone(ps.parse_showcase_request("### Showcase Achievement\n\n_No response_"))
        self.assertIsNone(ps.parse_showcase_request("just a code"))

    # acceptance
    def test_without_showcase_unchanged(self):
        result, _ = self.submit(self.code("n1"))
        self.assertTrue(result.accepted)
        self.assertNotIn("sc", self.rows()[0])

    def test_valid_showcase_stored(self):
        result, gh = self.submit(self.code("n1") + "\nshowcase: a12")
        self.assertTrue(result.accepted)
        self.assertEqual(self.rows()[0]["sc"], "a12")
        self.assertIn("a12", gh.comments[-1])

    def test_issue_form_layout(self):
        body = f"### Code\n\n{self.code('n1')}\n\n### Showcase Achievement / Отображаемая ачивка (optional)\n\na01"
        result, _ = self.submit(body)
        self.assertTrue(result.accepted)
        self.assertEqual(self.rows()[0]["sc"], "a01")

    def test_locked_secret_unknown_ignored(self):
        for i, bad in enumerate(["a30", "a03", "a99", "zzz"]):
            result, gh = self.submit(self.code(f"b{i}", pid=f"q{i}" * 10) + f"\nshowcase: {bad}")
            self.assertTrue(result.accepted, bad)
        for row in self.rows():
            self.assertNotIn("sc", row)

    def test_secret_unlocked_rejected_as_showcase(self):
        result, _ = self.submit(self.code("n1", a=("a01", "a03")) + "\nshowcase: a03")
        self.assertTrue(result.accepted)
        self.assertNotIn("sc", self.rows()[0])

    def test_omitted_keeps_previous(self):
        self.submit(self.code("n1") + "\nshowcase: a12")
        result, _ = self.submit(self.code("n2", a=("a01", "a12", "a02")))
        self.assertTrue(result.accepted)
        self.assertEqual(self.rows()[0]["sc"], "a12")

    def test_showcase_only_change_accepted(self):
        self.submit(self.code("n1") + "\nshowcase: a12")
        result, _ = self.submit(self.code("n2") + "\nshowcase: a01")
        self.assertTrue(result.accepted, result.reason)
        self.assertEqual(self.rows()[0]["sc"], "a01")

    def test_identical_resubmit_still_rejected(self):
        self.submit(self.code("n1") + "\nshowcase: a12")
        result, _ = self.submit(self.code("n2") + "\nshowcase: a12")
        self.assertFalse(result.accepted)
        self.assertEqual(result.reason, "stale_identical")
        result, _ = self.submit(self.code("n3"))
        self.assertEqual(result.reason, "stale_identical")

    def test_nonce_reuse_cannot_change_showcase(self):
        code = self.code("n1")
        self.submit(code + "\nshowcase: a12")
        result, _ = self.submit(code + "\nshowcase: a01")
        self.assertEqual(result.reason, "nonce_reused")
        self.assertEqual(self.rows()[0]["sc"], "a12")

    def test_markdown_still_renders(self):
        self.submit(self.code("n1") + "\nshowcase: a12")
        md = (self.tmp / "leaderboard" / "LEADERBOARD.md").read_text(encoding="utf-8")
        self.assertIn("Tester", md)

    # email
    def test_email_passthrough(self):
        from email.message import EmailMessage

        msg = EmailMessage()
        msg["Subject"] = "Leaderboard"
        msg["From"] = "player@example.com"
        msg.set_content(f"{self.code('n1')}\n\nshowcase: a12\n")
        mail = pes.IncomingMail(mailbox="INBOX", uid=b"7", message=msg)
        git = FakeCommitter()
        status, result, _ = pes.handle_mail(
            mail, codec=CODEC, secret=SECRET, admin_password="", git_committer=git, repo_root=self.tmp,
        )
        self.assertEqual(status, "processed")
        self.assertTrue(result.accepted)
        self.assertEqual(self.rows()[0]["sc"], "a12")


if __name__ == "__main__":
    unittest.main()
