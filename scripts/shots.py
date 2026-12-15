"""Screenshots + interaction smoke test against a running preview (default http://localhost:4173)."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/workspace/portfolio-shots"
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for name, vp, mobile in [("desktop", {"width": 1440, "height": 900}, False), ("mobile", {"width": 390, "height": 844}, True)]:
        ctx = b.new_context(viewport=vp, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1, locale="pt-BR")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        # only errors from our own origin count; embedded players (Twitch/YouTube) log their own noise
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and (m.location or {}).get("url", "").startswith(URL.rstrip("/")) else None)
        pg.goto(URL, wait_until="networkidle")
        pg.wait_for_timeout(800)
        pg.screenshot(path=f"{OUT}/{name}-hero.png")
        # scroll through so reveal animations + lazy images load, then full page
        h = pg.evaluate("document.body.scrollHeight")
        for y in range(0, h, 500):
            pg.evaluate(f"scrollTo(0,{y})"); pg.wait_for_timeout(60)
        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(500)
        pg.screenshot(path=f"{OUT}/{name}-full.png", full_page=True)
        socials = pg.locator(".hero .social").count()
        if socials != 6: fails.append(f"{name}: hero socials={socials}")
        if not mobile:
            pg.keyboard.press("Control+k"); pg.wait_for_timeout(200)
            if not pg.locator("#palette[open]").count(): fails.append("palette did not open")
            pg.keyboard.type("twitch"); pg.wait_for_timeout(150)
            first = pg.locator("#pal-list li .pal-label").first.inner_text()
            if first != "Twitch": fails.append("palette first result=" + first)
            pg.screenshot(path=f"{OUT}/{name}-palette.png")
            pg.keyboard.press("Escape")
            pg.click("#lang"); pg.wait_for_timeout(150)
            h1lede = pg.locator(".lede").inner_text()
            if not h1lede.startswith("I build"): fails.append("EN toggle lede=" + h1lede[:30])
            if pg.evaluate("document.documentElement.lang") != "en": fails.append("lang attr not en")
            pg.click("#lang")
            pg.locator("button.yt").first.click(); pg.wait_for_timeout(300)
            if not pg.locator(".video iframe").count(): fails.append("yt embed did not mount")
        overflow = pg.evaluate("document.documentElement.scrollWidth > innerWidth")
        if overflow: fails.append(f"{name}: horizontal overflow")
        # getLayoutMap: permission-policy notice raised when the embedded Twitch player probes the keyboard API
        real = [e for e in errs if "youtube" not in e.lower() and "decapi" not in e.lower() and "getLayoutMap" not in e]
        if real: fails.append(f"{name}: console errors {real[:3]}")
        ctx.close()
    b.close()
print("FAILS:", fails if fails else "none")
sys.exit(1 if fails else 0)
