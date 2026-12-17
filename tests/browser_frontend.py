"""Offline browser regressions for the static Pages entry point.

Optional test dependency: pip install playwright && playwright install chromium
Run: python tests/browser_frontend.py
Set PW_CHROMIUM_EXECUTABLE if using an existing test Chromium binary.
The server binds only to loopback; the test contexts block all external requests.
"""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
import time
import unittest
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

SITE = Path(__file__).resolve().parents[1] / "leaderboard"
# Use a synthetic stable record even if the tracked leaderboard later becomes empty.
ROW = {"pidHash":"0000000000000001","u":"Browser Fixture","a":[],"s":0}
CACHE = "nwero_lb_cache_v1"
STAMP = "2026-01-01T12:34:00Z"
STATIC = "https://github.com/NweroAI/nwero-leaderboard/blob/main/leaderboard/LEADERBOARD.md"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/slow.json":
            time.sleep(.25)
            self.path = "/leaderboard.json"
        super().do_GET()

    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass  # A context may close before a decorative image has finished loading.


class Frontend(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=SITE))
        cls.server.daemon_threads = True
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.origin = f"http://127.0.0.1:{cls.server.server_port}"
        cls.driver = sync_playwright().start()
        cls.browser = cls.driver.chromium.launch(executable_path=os.getenv("PW_CHROMIUM_EXECUTABLE"))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.driver.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def new(self, width=1280, js=True):
        ctx = self.browser.new_context(java_script_enabled=js, viewport={"width":width,"height":840},
                                       has_touch=width<500, is_mobile=width<500, timezone_id="UTC")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(self.origin + "/") else r.abort())
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        page.set_default_timeout(3500)
        return page

    def seed(self, p, rows):
        snap=json.dumps({"records":rows,"cachedAt":STAMP})
        p.add_init_script(f"localStorage.setItem('{CACHE}', {json.dumps(snap)});")

    def test_cache_on_read_failures(self):
        # The first load of the document can succeed even if the JSON fetch fails.
        for failure in ("network","http","syntax","schema","timeout"):
            with self.subTest(failure=failure):
                p=self.new()
                self.seed(p,[ROW])
                if failure=="timeout":
                    p.add_init_script("const t=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...xs)=>t(fn,ms===8000?75:ms,...xs)")
                def fail(r):
                    if failure=="network": r.abort()
                    elif failure=="http": r.fulfill(status=503,body="unavailable")
                    elif failure=="syntax": r.fulfill(content_type="application/json",body="{")
                    elif failure=="schema": r.fulfill(json={"wrong":[]})
                    elif failure=="timeout": r.continue_(url=self.origin+"/slow.json")
                p.route("**/leaderboard.json", fail)
                p.goto(self.origin+"/?lang=en",wait_until="commit")
                bar = p.get_by_test_id("lb-source-bar")
                expect(bar).to_have_attribute("data-source","cache")
                expect(bar).to_contain_text("12:34")
                expect(p.locator(".lb-list")).to_contain_text(ROW["u"])
                self.assertEqual(json.loads(p.evaluate(f"localStorage.getItem('{CACHE}')"))["cachedAt"], STAMP)
                p.context.close()

    def test_empty_cache_is_distinct_from_no_cache(self):
        for cached in (False,True):
            with self.subTest(cached=cached):
                p=self.new()
                if cached:self.seed(p,[])
                p.route("**/leaderboard.json",lambda r:r.abort())
                p.goto(self.origin+"/?lang=en")
                expect(p.get_by_test_id("lb-empty" if cached else "lb-error")).to_be_visible()
                expect(p.get_by_test_id("lb-source-bar")).to_have_count(int(cached))
                p.context.close()

    def test_manual_refresh_keeps_last_snapshot_and_recovers(self):
        p=self.new()
        current={"status":200}
        p.route("**/leaderboard.json",lambda r:r.fulfill(json=[ROW],status=current["status"]))
        p.goto(self.origin+"/")
        expect(p.locator(".lb-list")).to_contain_text(ROW["u"])
        old=p.evaluate(f"localStorage.getItem('{CACHE}')")
        current["status"]=503
        p.locator("#lb-hero-refresh").click()
        expect(p.get_by_test_id("lb-source-bar")).to_have_attribute("data-source","offline")
        self.assertEqual(p.evaluate(f"localStorage.getItem('{CACHE}')"),old)
        current["status"]=200
        p.locator("#lb-hero-refresh").click()
        expect(p.get_by_test_id("lb-source-bar")).to_have_count(0)
        expect(p.locator(".lb-list")).to_contain_text(ROW["u"])

    def test_language_override_reload(self):
        p=self.new()
        p.goto(self.origin+"/?lang=en&from=card#info")
        expect(p.locator("html")).to_have_attribute("lang","en")
        count=p.evaluate("history.length")
        for lang in ("ru","en"):
            p.locator("#lb-lang-toggle").click()
            expect(p.locator("html")).to_have_attribute("lang",lang)
            self.assertEqual(parse_qs(urlparse(p.url).query),{"lang":[lang],"from":["card"]})
            self.assertEqual(urlparse(p.url).fragment,"info")
            self.assertEqual(p.evaluate("history.length"),count)
            p.reload()
            expect(p.locator("html")).to_have_attribute("lang",lang)

    def test_email_desktop_mobile(self):
        for width,lang in [(1280,"en"),(390,"ru"),(320,"en")]:
            with self.subTest(width=width,lang=lang):
                p=self.new(width=width)
                p.goto(self.origin+"/?lang="+lang)
                expect(p.locator("#lb-cta-subtitle")).to_contain_text("without a GitHub account" if lang=="en" else "Без аккаунта GitHub")
                selectors = ["#lb-cta-email","#lb-footer-email",".lb-join-actions a[href^=mailto]"]
                if width > 480:
                    selectors.insert(0,"#lb-hero-email")
                for sel in selectors:
                    a=p.locator(sel)
                    a.click()
                    d=p.get_by_role("dialog")
                    expect(d).to_have_accessible_name("Send by email" if lang=="en" else "Отправка по почте")
                    expect(d.get_by_test_id("lb-no-mail-copy")).to_be_visible()
                    self.assertTrue(d.get_by_test_id("lb-no-mail-gmail").get_attribute("href").startswith("https://mail.google.com/"))
                    self.assertTrue(d.locator("a[href^=mailto]").get_attribute("href").startswith("mailto:achievementsnwero@gmail.com?"))
                    p.keyboard.press("Escape")
                    expect(d).to_have_count(0)
                    expect(a).to_be_focused()
                p.context.close()

    def test_email_from_own_profile(self):
        # Use the existing offline test producer; this code is never sent anywhere.
        from test_showcase import make_code

        code = make_code("testbrowser01")
        p = self.new()
        p.goto(self.origin+"/?lang=en")
        p.locator("#lb-profile-input").fill(code)
        p.get_by_test_id("lb-profile-submit").click()
        profile = p.get_by_test_id("lb-profile-submit-email")
        expect(profile).to_be_visible()
        profile.click()
        d = p.get_by_role("dialog")
        expect(d).to_have_accessible_name("Send by email")
        mailto = parse_qs(urlparse(d.locator("a[href^=mailto]").get_attribute("href")).query)
        gmail = parse_qs(urlparse(d.get_by_test_id("lb-no-mail-gmail").get_attribute("href")).query)
        self.assertIn(code, mailto["body"][0])
        self.assertEqual(mailto["body"],gmail["body"])
        self.assertEqual(mailto["subject"],gmail["su"])

    def test_static_paths(self):
        for scenario in ("no-js","entry-unavailable","import-unavailable"):
            with self.subTest(scenario=scenario):
                p=self.new(js=scenario!="no-js")
                if scenario=="entry-unavailable":p.route("**/startup.mjs*",lambda r:r.abort())
                if scenario=="import-unavailable":p.route("**/app.js*",lambda r:r.abort())
                p.goto(self.origin+"/")
                section=p.locator("#lb-static-fallback")
                expect(section.locator("a")).to_be_visible()
                expect(section.locator("a")).to_have_attribute("href",STATIC)
                expect(p.locator(".lb-skeleton")).to_have_count(0)
                if scenario=="no-js":expect(section).to_contain_text("JavaScript is disabled")
                if scenario=="import-unavailable":expect(section).to_contain_text("could not start")
                p.context.close()


if __name__=="__main__":
    unittest.main(verbosity=2)
