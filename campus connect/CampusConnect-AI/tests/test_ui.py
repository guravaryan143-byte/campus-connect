"""
End-to-end UI tests for CampusConnect AI (real Chromium via Playwright).
Run:  python3 tests/test_ui.py
Exit code is non-zero if any check fails.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from _helpers import ask, bot_count, serve, wait_for_reply  # noqa: E402

RESULTS = []


def check(name, condition, detail=""):
    RESULTS.append((name, bool(condition)))
    print(f"[{'PASS' if condition else 'FAIL'}] {name}" + (f"  ({detail})" if detail and not condition else ""))


def run():
    queries = json.loads((Path(__file__).parent / "results" / "query_results.json").read_text())
    with serve() as url, sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1440, "height": 960})
        page = ctx.new_page()
        problems = []
        page.on("console", lambda m: problems.append(m.text) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: problems.append(str(e)))

        page.goto(url)
        page.evaluate("sessionStorage.clear()")
        page.reload()

        # --- Welcome screen ---
        check("Welcome screen is visible on first load", page.locator("#welcome").is_visible())
        check("Welcome message introduces CampusConnect AI", "CampusConnect AI" in page.inner_text("#welcome-title"))
        check("Six clickable suggested questions are shown", page.locator("#welcome-cards .card-btn").count() == 6)
        check("Online indicator is shown in the header", "Online" in page.inner_text(".status"))
        check("Sidebar lists 20+ sample questions", page.locator(".topic-list button").count() >= 20,
              str(page.locator(".topic-list button").count()))

        # --- Empty input handling ---
        page.click("#send-btn")
        page.wait_for_timeout(200)
        check("Empty input (button) adds no message", page.locator("#messages li").count() == 0)
        check("Empty input shows a helpful warning", "type a question" in page.inner_text("#hint").lower())
        page.fill("#message-input", "     ")
        page.press("#message-input", "Enter")
        page.wait_for_timeout(200)
        check("Whitespace-only input (Enter) adds no message", page.locator("#messages li").count() == 0)

        # --- Send button ---
        ask(page, "How can I apply for admission?", via="button")
        check("Send button works and the bot replies", bot_count(page) == 1)
        check("Welcome screen hides after the first message", not page.locator("#welcome").is_visible())
        check("User message is shown", "How can I apply for admission?" in page.inner_text(".msg--user .bubble"))
        check("Messages carry timestamps", page.locator(".msg time").count() >= 2)
        check("Answer asks if further help is needed", "anything else" in page.inner_text(".msg--bot .closing").lower())
        check("Input is cleared after sending", page.input_value("#message-input") == "")

        # --- Enter key ---
        ask(page, "What documents are required for admission?", via="enter")
        check("Enter key sends a message", bot_count(page) == 2)

        # --- Typing indicator ---
        before = bot_count(page)
        page.fill("#message-input", "Are laboratories available?")
        page.press("#message-input", "Enter")
        page.wait_for_selector(".typing", timeout=3000)
        check("Typing indicator appears while the bot 'thinks'", True)
        wait_for_reply(page, before)
        check("Typing indicator disappears after the reply", page.locator(".typing").count() == 0)

        # --- Suggestion chips ---
        before = bot_count(page)
        page.locator(".msg--bot").last.locator(".chip").first.click()
        wait_for_reply(page, before)
        check("Suggestion chips work", bot_count(page) == before + 1)
        check("Only the newest reply keeps its chips", page.locator(".chips").count() == 1)

        # --- Context: yes / no flow ---
        ask(page, "yes")
        check("'yes' after 'anything else?' shows the topic menu", "what I can help with" in page.inner_text(".msg--bot >> nth=-1"))
        ask(page, "No, that's all")
        check("'No, that's all' ends politely", "Goodbye" in page.inner_text(".msg--bot >> nth=-1"))

        # --- Security: input is rendered as text, never HTML ---
        ask(page, "<img src=x onerror=window.__pwned=1> hello")
        check("HTML in user input is escaped (no injection)",
              page.evaluate("window.__pwned") is None and page.locator(".msg--user img").count() == 0)

        # --- Session history survives a reload ---
        count_before = page.locator("#messages > li").count()
        page.reload()
        page.wait_for_timeout(300)
        check("Conversation history is restored after reload (same session)",
              page.locator("#messages > li").count() == count_before and count_before > 6,
              f"{page.locator('#messages > li').count()} vs {count_before}")

        # --- Clear chat ---
        page.click("#clear-btn")
        page.wait_for_timeout(300)
        check("Clear chat removes all messages", page.locator("#messages > li").count() == 0)
        check("Clear chat brings back the welcome screen", page.locator("#welcome").is_visible())
        page.reload()
        page.wait_for_timeout(300)
        check("Cleared chat stays cleared after reload", page.locator("#messages > li").count() == 0)
        ask(page, "Hello")
        check("Chat works normally after clearing", "Hello" in page.inner_text(".msg--bot >> nth=-1"))
        page.click("#clear-btn")

        # --- Welcome cards & sidebar buttons ---
        before = bot_count(page)
        page.locator("#welcome-cards .card-btn").nth(1).click()
        wait_for_reply(page, before)
        check("Welcome suggestion cards work", "semester" in page.inner_text(".msg--bot >> nth=-1").lower())
        before = bot_count(page)
        page.locator(".topic-list button").first.click()
        wait_for_reply(page, before)
        check("Sidebar sample-question buttons work", bot_count(page) == before + 1)
        page.click("#clear-btn")

        # --- All 15 assignment queries through the real UI ---
        ui_ok = 0
        for q in queries:
            ask(page, q["query"])
            bubble = page.locator(".msg--bot:not(.typing) .bubble").last
            text = bubble.inner_text().strip()
            is_fb = "didn't quite catch" in text
            expected_fb = q["expected"] == "fallback"
            if text and is_fb == expected_fb:
                ui_ok += 1
        check("All 15 assignment queries give a meaningful reply in the UI", ui_ok == 15, f"{ui_ok}/15")
        check("Only the unsupported query triggered the fallback",
              page.locator(".msg--bot .msg-title", has_text="I didn't quite catch that").count() == 1)

        # --- Keyboard accessibility ---
        page.click("#clear-btn")
        page.reload()
        page.wait_for_timeout(300)
        page.keyboard.press("Tab")
        focused = page.evaluate("document.activeElement.className")
        check("Skip link is first in the tab order", "skip-link" in focused, focused)
        check("Input has an accessible label", page.locator("label[for='message-input']").count() == 1)
        check("Send button has an accessible name", page.get_attribute("#send-btn", "aria-label") == "Send message")
        check("Thread is an aria-live log", page.get_attribute("#thread", "role") == "log")

        # --- Responsive layout ---
        mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        m = mobile.new_page()
        m.on("pageerror", lambda e: problems.append(str(e)))
        m.goto(url)
        m.wait_for_timeout(300)
        check("Mobile: sidebar hidden, topic strip visible", not m.locator(".rail").is_visible() and m.locator("#topic-strip").is_visible())
        ask(m, "Tell me about college events")
        overflow = m.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        check("Mobile: no horizontal scrolling", overflow <= 0, f"overflow {overflow}px")
        check("Mobile: reply visible", m.locator(".msg--bot .bubble").last.is_visible())
        tablet = browser.new_context(viewport={"width": 820, "height": 1100})
        t = tablet.new_page()
        t.goto(url)
        t.wait_for_timeout(300)
        check("Tablet: layout fits without horizontal scroll",
              t.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))

        check("No console errors, warnings or page errors", not problems, "; ".join(problems[:3]))
        browser.close()

    passed = sum(1 for _, ok in RESULTS if ok)
    print(f"\nUI tests: {passed}/{len(RESULTS)} passed")
    return passed == len(RESULTS)


if __name__ == "__main__":
    sys.exit(0 if run() else 1)
