"""Run with python -m unittest discover -s tests after installing Playwright and Chromium."""
import functools
import os
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class RaidExperienceTest(unittest.TestCase):
    def test_damage_retry_clear_and_reload(self):
        site = Path(__file__).resolve().parents[1] / "game"
        handler = functools.partial(SimpleHTTPRequestHandler, directory=str(site))
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BINARY"))
            context = browser.new_context(viewport={"width": 390, "height": 850})
            page = context.new_page()
            page.goto(f"http://127.0.0.1:{server.server_port}/#dungeon")
            page.locator("[data-legacy=scout]").click()
            second_tab=page.context.new_page()
            second_tab.goto(page.url)
            page.bring_to_front()
            page.locator("#classicMode").click()
            page.locator("#startDungeonBtn").click()
            page.locator("#attackBtn").click()
            earned = page.evaluate("Math.floor((180-state.dungeon.bossHp)/4)")
            self.assertGreater(earned, 0)
            self.assertEqual(str(earned), page.locator("#raidLifetime").inner_text())
            second_tab.wait_for_function("document.querySelector('#raidLifetime').textContent === String(state.totalXp) && state.totalXp > 0")
            self.assertEqual(str(earned), second_tab.locator("#raidLifetime").inner_text())
            page.reload()
            self.assertEqual(str(earned), page.locator("#raidLifetime").inner_text())
            page.on("dialog", lambda dialog: dialog.accept())
            page.locator("#withdraw").click()
            page.locator("#classicMode").click()
            page.locator("#startDungeonBtn").click()
            # The same amount of boss damage cannot pay twice after a retreat.
            page.evaluate("damageBoss(4);save(true);render()")
            self.assertEqual(str(earned), page.locator("#raidLifetime").inner_text())
            page.evaluate("damageBoss(999);save(true);render()")
            self.assertEqual("195", page.locator("#raidLifetime").inner_text())
            self.assertEqual([2, 95], page.evaluate("[state.level,state.xp]"))
            page.reload()
            self.assertEqual("195", page.locator("#raidLifetime").inner_text())
            self.assertEqual(95, page.locator("#resultMeter").evaluate("el => el.value"))
            browser.close()
            server.shutdown()
