"""Offline, stdlib-only regressions. All Git remotes are local temporary directories."""
from concurrent.futures import ThreadPoolExecutor
from email.message import EmailMessage
import json
import os
from pathlib import Path
import subprocess
import tempfile
from threading import Barrier, Lock
import unittest
from unittest.mock import Mock, patch

from test_showcase import CODEC, SECRET, FakeCommitter, FakeGitHub, make_code, pes, ps


def empty_state(root):
    ledger = root / "leaderboard"
    ledger.mkdir()
    for name in ("leaderboard.json", "used_codes.json"):
        (ledger / name).write_text("[]\n")


def synthetic_mail(uid=b"4", gm_id=b"1001"):
    msg = EmailMessage()
    msg["From"] = "fixture@example.invalid"
    msg["Message-ID"] = "<fixture@example.invalid>"
    msg["Subject"] = "Leaderboard"
    msg.set_content(make_code("mail-fixture-id"))
    return pes.IncomingMail("INBOX", uid, msg, gm_id)


class MemoryMailbox:
    """Model private IMAP queues separately from SMTP storage/acknowledgment."""
    def __init__(self):
        self.pending, self.sent, self.done = {}, set(), set()
        self.label_failures = 0
        self.flagged = {}

    def queued_reply(self, mail):
        return self.pending.get(mail.reply_id())

    def queue_reply(self, mail, reply):
        self.pending[mail.reply_id()] = reply

    def already_sent(self, mail):
        return mail.reply_id() in self.sent

    def delivery_flag(self, mail, mark=None):
        if mark is not None:
            self.flagged[mail.key()] = mark
        return self.flagged.get(mail.key(), False)

    def mark_processed(self, mail):
        if self.label_failures:
            self.label_failures -= 1
            raise OSError("temporary IMAP error")
        self.done.add(mail.reply_id())


class ProcessingReliability(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        empty_state(self.root)
        self.writer = FakeCommitter()
        self.gh = FakeGitHub()
        self.code = make_code("same-original-code")

    def submit(self, number=1, body=None):
        return ps.process_submission(issue_number=number, issue_body=self.code if body is None else body,
                                     secret=SECRET, github_client=self.gh, git_committer=self.writer,
                                     repo_root=self.root, codec=CODEC)

    def test_after_comment_failure_replays_exact_receipt_not_nonce(self):
        with patch.object(self.gh, "post_comment", side_effect=OSError("API down")):
            with self.assertRaises(OSError):
                self.submit()
        self.assertTrue(self.submit().accepted)
        self.assertIn("Результат принят", self.gh.comments[-1])
        self.assertEqual(self.gh.closed, ["completed"])
        self.assertEqual(len(self.writer.commits), 1)
        self.assertEqual(self.submit(2).reason, "nonce_reused")

    def test_if_close_fails_real_adapter_deduplicates_bot_comment(self):
        client = ps.GitHubClient("Example/repo", "not-a-real-token")
        comments = []
        failed = False

        def fake_api(method, url, payload=None):
            nonlocal failed
            if method == "GET":
                return comments if "comments?" in url else {"state": "open"}
            if method == "POST":
                comments.append({"user": {"login": "github-actions[bot]"}, "body": payload["body"]})
                return {}
            if not failed:
                failed = True
                raise OSError("simulated failure to close")
            return {}

        self.gh = client
        with patch.object(client, "_request_json", side_effect=fake_api):
            with self.assertRaises(OSError):
                self.submit()
            self.assertTrue(self.submit().accepted)
        self.assertEqual(len(comments), 1)
        self.assertEqual(len(self.writer.commits), 1)

    def deliver(self, mail, box):
        pes.process_delivery(box, mail, "board@example.invalid", "fake", codec=CODEC, secret=SECRET,
                             admin_password="", committer=self.writer, repo_root=self.root, on_accepted=lambda: None)

    def test_smtp_rejection_keeps_queue_and_does_not_reapply(self):
        mail, box = synthetic_mail(), MemoryMailbox()
        with patch.object(pes, "send_mail", side_effect=OSError("SMTP unavailable")):
            with self.assertRaises(OSError):
                self.deliver(mail, box)
        self.assertFalse(box.done)
        original = box.pending[mail.reply_id()]
        with patch.object(pes, "handle_mail", side_effect=AssertionError("reapplied")), patch.object(pes, "send_mail") as smtp:
            self.deliver(mail, box)
        self.assertIs(smtp.call_args.args[-1], original)
        self.assertTrue(box.done)
        self.assertEqual(len(self.writer.commits), 1)
        receipt = next((self.root / ".leaderboard-state").glob("mail-*")).read_text()
        self.assertNotIn("fixture@example.invalid", receipt)
        self.assertNotIn(self.code, receipt)

    def test_lost_smtp_ack_is_reconciled_against_sent_before_retry(self):
        mail, box = synthetic_mail(), MemoryMailbox()
        def accepted_then_disconnected(addr, password, reply):
            box.sent.add(reply["Message-ID"])
            raise pes.UncertainSMTP("ambiguous SMTP ack")
        with patch.object(pes, "send_mail", side_effect=accepted_then_disconnected):
            with self.assertRaises(pes.UncertainSMTP):
                self.deliver(mail, box)
        with patch.object(pes, "send_mail", side_effect=AssertionError("duplicate")):
            self.deliver(mail, box)
        self.assertTrue(box.done)
        self.assertEqual(len(self.writer.commits), 1)

    def test_ambiguous_delivery_waits_even_if_sent_index_is_late(self):
        mail, box = synthetic_mail(), MemoryMailbox()
        with patch.object(pes, "send_mail", side_effect=pes.UncertainSMTP("ack lost")) as smtp:
            with self.assertRaises(pes.UncertainSMTP):
                self.deliver(mail, box)
            with self.assertRaises(pes.UncertainSMTP):
                self.deliver(mail, box)
            self.assertEqual(smtp.call_count, 1)
            box.sent.add(mail.reply_id())
            self.deliver(mail, box)
        self.assertEqual(smtp.call_count, 1)
        self.assertTrue(box.done)

    def test_failed_label_after_delivery_retries_only_ack(self):
        mail, box = synthetic_mail(), MemoryMailbox()
        box.label_failures = 1
        with patch.object(pes, "send_mail", side_effect=lambda a, p, r: box.sent.add(r["Message-ID"])) as smtp:
            with self.assertRaises(OSError):
                self.deliver(mail, box)
            self.deliver(mail, box)
        self.assertEqual(smtp.call_count, 1)
        self.assertTrue(box.done)

    def test_gmail_no_fallback_to_seen(self):
        box = object.__new__(pes.GmailMailbox)
        box.gmail, box.imap = True, Mock()
        box.imap.select.return_value = ("OK", [])
        box.imap.uid.return_value = ("NO", [])
        with self.assertRaisesRegex(RuntimeError, "processed label"):
            box.mark_processed(synthetic_mail())
        self.assertEqual(box.imap.uid.call_count, 1)
        self.assertNotIn("Seen", str(box.imap.uid.call_args))

    def test_same_header_on_other_message_does_not_replay_acceptance(self):
        m1, m2 = synthetic_mail(), synthetic_mail(b"5", b"1002")
        self.assertNotEqual(m1.key(), m2.key())
        box = MemoryMailbox()
        with patch.object(pes, "send_mail"):
            self.deliver(m1, box)
            self.deliver(m2, box)
        self.assertIn("already been redeemed", box.pending[m2.reply_id()].get_content())

    def test_concurrent_git_transactions_recompute_both_players(self):
        def git(*args,cwd=None):
            return subprocess.run(["git", *args], cwd=cwd, text=True, capture_output=True, check=True).stdout
        env = dict(GIT_AUTHOR_NAME="Fixture", GIT_COMMITTER_NAME="Fixture",
                   GIT_AUTHOR_EMAIL="fixture@example.invalid", GIT_COMMITTER_EMAIL="fixture@example.invalid")
        with patch.dict(os.environ, env):
            bare = self.root / "remote.git"
            git("init", "--bare", "--initial-branch=main", str(bare))
            seed = self.root / "seed"
            git("clone", str(bare), str(seed))
            empty_state(seed)
            git("add", ".", cwd=seed); git("commit", "-m", "fixture", cwd=seed); git("push", "origin", "main", cwd=seed)
            workers = [self.root / "first", self.root / "second"]
            for root in workers:
                git("clone", str(bare), str(root))
            barrier, lock, arrivals = Barrier(2), Lock(), []
            orig = ps._SnapshotWriter.commit_and_push
            def collide(writer, paths, message):
                with lock:
                    rendezvous = message not in arrivals and len(arrivals) < 2
                    arrivals.append(message)
                if rendezvous:
                    barrier.wait(timeout=15)
                return orig(writer, paths, message)
            def apply(i):
                return ps.process_submission(issue_number=i+1, issue_body=make_code(f"concurrent-{i:04}",
                    u=f"Player{i}", pid=str(i)*20), secret=SECRET, github_client=FakeGitHub(),
                    git_committer=ps.GitCommitter(workers[i]), repo_root=workers[i], codec=CODEC)
            with patch.object(ps._SnapshotWriter, "commit_and_push", collide), ThreadPoolExecutor(2) as pool:
                self.assertTrue(all(r.accepted for r in pool.map(apply,[0,1])))
            records = json.loads(git("--git-dir", str(bare), "show", "main:leaderboard/leaderboard.json"))
            nonces = json.loads(git("--git-dir", str(bare), "show", "main:leaderboard/used_codes.json"))
            self.assertEqual({r["u"] for r in records}, {"Player0", "Player1"})
            self.assertEqual(len(set(nonces)),2)
            self.assertGreaterEqual(len(arrivals),3)  # a real push race forced a recomputation
