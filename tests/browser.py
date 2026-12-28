"""Run from the repository root with Playwright and Chromium installed."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Project(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.startswith("/winter2026-vacation/"):
            return super().translate_path(path[len("/winter2026-vacation"):])
        return "/nonexistent"

    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), Project)
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/winter2026-vacation/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for width in (320, 390, 620, 1280):
        page = browser.new_page(viewport={"width": width, "height": 844},
                                timezone_id="Pacific/Honolulu")
        errors = []
        page.on("pageerror", lambda error: errors.append(error))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(base)
        expect(page.locator("h1")).to_have_text("Madrid")
        for place in ("China", "Barcelona", "Madrid"):
            page.get_by_role("link", name=place, exact=True).click()
            expect(page.locator("h1")).to_have_text(place)
            expect(page.locator("nav [aria-current]")).to_have_text(place)
            assert page.url == base + "#" + place.lower()
            page.wait_for_load_state("networkidle")
            if not page.locator("ol").count():
                expect(page.locator(".empty")).to_contain_text("Planning in progress")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            for img in page.locator(".thumbnail img").all():
                img.scroll_into_view_if_needed()
            page.wait_for_function("Array.from(document.images).every(i => i.naturalWidth)")
            if place == "Barcelona":
                expect(page.locator(".previews img")).to_have_count(3)
                expect(page.locator(".daylist a")).to_have_text(["Arrival", "Day 1", "Day 2", "Return"])
                expect(page.locator(".reference span").first).to_have_text("13:30 (previous day) → 00:15")
                page.get_by_role("link", name="Return", exact=True).click()
                expect(page.locator(".reference span").last).to_have_text("20:15 → 04:40 (next day)")
                expect(page.locator(".confirmed")).to_have_count(2)
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.evaluate("scrollTo(0,0)")
        if page.locator(".thumbnail").count():
            page.locator(".thumbnail").first.click()
            expect(page.locator(".viewer img")).to_be_visible()
            expect(page.locator(".viewer a")).to_have_count(2)
            page.keyboard.press("Escape")
            expect(page.locator(".viewer")).to_have_count(0)
        assert not errors, errors

        # Synthetic values are intercepted in memory, never saved to the itinerary.
        fixture = {"days": [{"id": "a"}, {"id": "b", "date": "2000-01-01",
                   "activities": [None, {}, {"startTime": "00:05", "status": "confirmed",
                   "websiteUrl": "javascript:void(0)", "category": "train",
                   "navigationUrls": [{"label": "Test", "url": "https://example.org"}]},
                   {"status": "tentative"}, {"status": "pending"}]}]}
        page.route("**/data/madrid.json", lambda route: route.fulfill(json=fixture))
        page.goto(base + "#madrid/b")
        page.reload()
        expect(page.locator(".badge")).to_have_text(["Confirmed", "Tentative", "Pending"])
        expect(page.locator("main")).to_contain_text("1 Jan 2000")
        expect(page.locator("main")).to_contain_text("00:05")
        expect(page.locator(".links a")).to_have_count(1)
        assert "undefined" not in page.locator("main").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#share").click()
        expect(page.locator("input")).to_have_value(base + "#madrid/b")
        page.locator("#close").click()
        page.get_by_text("Day 1", exact=True).click()
        expect(page.locator("main")).to_contain_text("No activities")
        page.go_back()
        expect(page.locator("article")).to_have_count(3)
        tickets = [{"status": "booked", "credentials": "Bring proof"},
                   {"status": "booked", "privateTicketUrl": "https://example.org/secure"},
                   {"status": "planned", "privateTicketUrl": "https://example.org/unused"}]
        page.route("**/data/madrid.json", lambda route: route.fulfill(
            json={"days": [{"id": "b", "activities": tickets}]}), times=1)
        page.reload()
        expect(page.locator(".credentials")).to_contain_text("Bring proof")
        expect(page.locator(".links a")).to_have_count(1)
        expect(page.get_by_text("Private tickets")).to_have_attribute("href", "https://example.org/secure")
        split = [{"parallelGroup": "split", "startTime": "08:00", "endTime": "09:00",
                  "participants": group, "title": group, "status": status}
                 for group, status in [("A", "fixed"), ("B", "optional")]]
        page.route("**/data/madrid.json", lambda route: route.fulfill(
            json={"days": [{"id": "b", "activities": split}]}))
        page.reload()
        expect(page.locator("ol > li")).to_have_count(1)
        expect(page.locator(".parallel article")).to_have_count(2)
        expect(page.locator(".parallel .badge")).to_have_text(["Fixed", "Optional"])
        assert not errors, errors
        page.route("**/data/china.json", lambda route: route.fulfill(status=404), times=1)
        page.get_by_text("China", exact=True).click()
        page.get_by_text("Try again").click()
        expect(page.locator("h1")).to_have_text("China")
        print(width, "passed")
        page.close()
    browser.close()
server.shutdown()
