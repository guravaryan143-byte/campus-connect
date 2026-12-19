"""
Captures GENUINE screenshots from the running application (real Chromium).
Nothing is mocked: each image is the live page after typing the question.
Run:  python3 tests/capture_screenshots.py   ->  screenshots/*.png
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from _helpers import ROOT, ask, serve  # noqa: E402

OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)

DESKTOP = {"width": 1440, "height": 1040}

SINGLE = [
    ("02_admission", "How can I apply for admission?"),
    ("03_examination", "How do semester examinations work?"),
    ("04_departments", "What engineering departments are available?"),
    ("05_campus_facilities", "Tell me about campus facilities"),
    ("06_events", "Tell me about college events"),
    ("07_fallback", "Random unsupported query"),
    ("08_attendance_faq", "What is the attendance requirement?"),
    ("09_library", "Does the college have a library?"),
]


def fresh(browser, url, **ctx):
    context = browser.new_context(device_scale_factor=ctx.pop("dsf", 1.5), **ctx)
    page = context.new_page()
    page.goto(url)
    page.evaluate("sessionStorage.clear()")
    page.reload()
    page.wait_for_timeout(500)
    return page


def shot(page, name):
    page.mouse.move(0, 0)
    page.locator("#message-input").blur()
    page.wait_for_timeout(150)
    path = OUT / f"{name}.png"
    page.screenshot(path=str(path))
    print("saved", path.relative_to(ROOT))
    if name[:2] not in ("01", "12", "13"):
        # a close-up of the chat panel alone (easier to read inside the PDF report)
        crop = OUT / f"{name}_chat.png"
        page.locator(".chat").screenshot(path=str(crop))
        print("saved", crop.relative_to(ROOT))


with serve() as url, sync_playwright() as p:
    browser = p.chromium.launch()

    # 01 welcome screen
    page = fresh(browser, url, viewport=DESKTOP)
    shot(page, "01_welcome")

    # one question per screenshot
    for name, question in SINGLE:
        page = fresh(browser, url, viewport=DESKTOP)
        ask(page, question)
        shot(page, name)

    # multi-turn conversation (shows context handling + follow-up flow)
    page = fresh(browser, url, viewport=DESKTOP)
    ask(page, "Is there a canteen on campus?")
    ask(page, "tell me more")
    shot(page, "10_multi_turn_context")

    # typing indicator
    page = fresh(browser, url, viewport=DESKTOP)
    page.fill("#message-input", "Are laboratories available?")
    page.press("#message-input", "Enter")
    page.wait_for_selector(".typing")
    page.wait_for_timeout(120)
    shot(page, "11_typing_indicator")

    # mobile
    mob = dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, dsf=2)
    page = fresh(browser, url, **mob)
    shot(page, "12_mobile_welcome")
    ask(page, "How can I check my results?")
    shot(page, "13_mobile_chat")

    browser.close()
