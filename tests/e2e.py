"""Browser tests for round-2 features against the Node server (npm start).
Usage: python3 tests/e2e.py [base_url] [shots_dir]
All live sources are mocked with Playwright routes, so results don't depend on who is streaming.
"""
import json, re, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/workspace/portfolio-shots/round2"
STATIC = sys.argv[3] if len(sys.argv) > 3 else None  # optional static-host URL (e.g. vite preview)
fails, passes = [], []

def check(name, cond, detail=""):
    (passes if cond else fails).append(name + ("" if cond else f" -> {detail}"))

LIVE_TW = {"twitch": {"live": True, "uptime": "1 hora, 12 minutos", "title": "POE2 ao vivo: build de Warrior (mock)"}, "youtube": {"live": False}}
LIVE_YT = {"twitch": {"live": False}, "youtube": {"live": True, "videoId": "2jLsP4YtyPA", "title": "Live no YouTube (mock)"}}
OFF = {"twitch": {"live": False}, "youtube": {"live": False}}
X_MOCK = {"source": "x-api", "posts": [
    {"id": "1", "text": "Grok 5 just shipped and my agents rewrote the whole build in an hour", "created_at": "2026-12-15T12:00:00Z", "url": "https://x.com/taisalless/status/1"},
    {"id": "2", "text": "bom dia rio de janeiro, que calor absurdo hoje", "created_at": "2026-12-15T11:00:00Z", "url": "https://x.com/taisalless/status/2"},
    {"id": "3", "text": "Starship flight test today, the tower catch is the real show", "created_at": "2026-12-14T12:00:00Z", "url": "https://x.com/taisalless/status/3"},
    {"id": "4", "text": "Flamengo campeão de novo, que jogo", "created_at": "2026-12-14T11:00:00Z", "url": "https://x.com/taisalless/status/4"},
    {"id": "5", "text": "Neon Idle got a new prestige system written with Claude and Cursor", "created_at": "2026-12-13T12:00:00Z", "url": "https://x.com/taisalless/status/5"},
]}
YT_MOCK = {"lordd10": [{"id": "ENgPwfjhsqA", "title": "VIDEO NOVO (mock)", "published": "2026-12-15T10:00:00Z"}, {"id": "2jLsP4YtyPA", "title": "Criei um jogo inteiro em menos de 1 mês", "published": "2026-12-10T11:02:57Z"}], "orbitsignal": []}
GH_MOCK = {"recent": [{"name": "repo-mock", "description": "mock repo", "url": "https://github.com/eduardotai/repo-mock", "homepage": None, "language": "Rust", "stars": 1, "pushedAt": "2026-12-15T12:00:00Z"}],
           "activity": [{"kind": "push", "repo": "repo-mock", "url": "https://github.com/eduardotai/repo-mock", "text": "feat: commit ao vivo (mock)", "date": "2026-12-15T12:00:00Z"}]}

def stub_players(page):
    html = "<html><head><meta charset='utf-8'></head><body style='margin:0;display:grid;place-items:center;height:100vh;background:#18181b;color:#fff;font:600 20px system-ui'>{}</body></html>"
    page.route(re.compile(r"https://player\.twitch\.tv/.*"), lambda r: r.fulfill(status=200, content_type="text/html", body=html.format("▶ Twitch · lordd10 (player)")))
    page.route(re.compile(r"https://www\.youtube-nocookie\.com/.*"), lambda r: r.fulfill(status=200, content_type="text/html", body=html.format("▶ YouTube player")))

def api_routes(page, live=OFF, x=X_MOCK, yt=None, gh=None, counter=None):
    def handler(route):
        path = route.request.url.split("?")[0].split("/api/")[1]
        if counter is not None: counter[path] = counter.get(path, 0) + 1
        body = {"live": live, "x": x, "youtube": yt, "github": gh}.get(path)
        if body is None: route.fulfill(status=502, content_type="application/json", body='{"error":"upstream unavailable"}')
        else: route.fulfill(status=200, content_type="application/json", body=json.dumps(body))
    page.route(re.compile(r".*/api/(live|x|youtube|github)$"), handler)

def new_page(b, mobile=False, reduced=False, errs=None):
    ctx = b.new_context(viewport={"width": 390, "height": 844} if mobile else {"width": 1440, "height": 900}, is_mobile=mobile, has_touch=mobile,
                        device_scale_factor=2 if mobile else 1, locale="pt-BR", reduced_motion="reduce" if reduced else "no-preference")
    pg = ctx.new_page()
    if errs is not None:
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    return ctx, pg

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])

    print("scenario 1", flush=True)  # live badge ON (Twitch) + dynamic X / YouTube / GitHub, desktop
    errs = []
    ctx, pg = new_page(b, errs=errs)
    stub_players(pg); api_routes(pg, live=LIVE_TW, yt=YT_MOCK, gh=GH_MOCK)
    pg.goto(BASE, wait_until="load")
    pg.wait_for_selector("#live-banner:not([hidden])", timeout=8000)
    check("live banner visible (twitch)", pg.is_visible("#live-banner"))
    src = pg.get_attribute("#lb-player iframe", "src") or ""
    check("twitch player embed with parent", "player.twitch.tv" in src and "parent=localhost" in src, src)
    check("twitch dot on", pg.is_visible(".hero .ld-twitch"))
    check("hero meta says live", "ao vivo" in pg.inner_text("#twitch-status"))
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f"{OUT}/hero-live-desktop.png")
    feed = pg.inner_text("#x-feed")
    check("x feed shows tech posts", "Grok 5" in feed and "Starship" in feed and "Neon Idle" in feed, feed[:200])
    check("x feed hides unrelated", "calor" not in feed and "Flamengo" not in feed, feed[:200])
    check("youtube list updated at runtime", "VIDEO NOVO (mock)" in pg.inner_text("#yt-videos"))
    check("github activity updated at runtime", "commit ao vivo" in pg.inner_text("#gh-activity") and pg.is_visible("#gh-live"))
    pg.locator("#x").scroll_into_view_if_needed(); pg.wait_for_timeout(700)
    pg.screenshot(path=f"{OUT}/xfeed-desktop.png")
    real = [e for e in errs if not re.search(r"youtube|twitch|ytimg|decapi|WebGL|GPU stall|swiftshader", e, re.I)]
    check("no console errors (server mode)", not real, real[:3])
    ctx.close()

    print("scenario 2", flush=True)  # YouTube live and then OFF; polling every 90 s while visible
    ctx, pg = new_page(b)
    stub_players(pg)
    counter = {}
    state = {"live": LIVE_YT}
    def live_handler(route):
        counter["live"] = counter.get("live", 0) + 1
        route.fulfill(status=200, content_type="application/json", body=json.dumps(state["live"]))
    pg.clock.install()
    pg.route(re.compile(r".*/api/live$"), live_handler)
    pg.route(re.compile(r".*/api/(x|youtube|github)$"), lambda r: r.fulfill(status=502, content_type="application/json", body="{}"))
    pg.goto(BASE, wait_until="load")
    pg.clock.run_for(4000)
    pg.wait_for_selector("#live-banner:not([hidden])", timeout=8000)
    src = pg.get_attribute("#lb-player iframe", "src") or ""
    check("youtube live embed", "youtube-nocookie.com/embed/2jLsP4YtyPA" in src, src)
    check("banner says youtube", "YouTube" in pg.inner_text("#lb-where"))
    state["live"] = OFF
    before = counter.get("live", 0)
    pg.clock.run_for(91_000)
    pg.wait_for_timeout(500)
    check("polls /api/live after ~90 s", counter.get("live", 0) > before, counter)
    check("banner hides when stream ends", pg.is_hidden("#live-banner"))
    check("snapshot kept when /api/youtube fails (502)", pg.locator("#yt-videos .video").count() >= 2)
    ctx.close()

    print("scenario 3", flush=True)  # static host fallback: /api/* 404, decapi mocked, GitHub rate-limited
    errs = []
    ctx, pg = new_page(b, errs=errs)
    stub_players(pg)
    pg.route(re.compile(r".*/api/.*"), lambda r: r.fulfill(status=404, content_type="text/html", body="<!doctype html><title>404</title>"))
    pg.route(re.compile(r"https://decapi\.me/twitch/uptime/.*"), lambda r: r.fulfill(status=200, body="2 hours, 1 minute", headers={"access-control-allow-origin": "*"}))
    pg.route(re.compile(r"https://decapi\.me/youtube/.*"), lambda r: r.fulfill(status=200, body="Criei um jogo inteiro em menos de 1 mês - https://youtu.be/2jLsP4YtyPA", headers={"access-control-allow-origin": "*"}))
    pg.route(re.compile(r"https://api\.github\.com/.*"), lambda r: r.fulfill(status=403, content_type="application/json", body='{"message":"API rate limit exceeded"}', headers={"access-control-allow-origin": "*"}))
    pg.goto(BASE, wait_until="load")
    pg.wait_for_selector("#live-banner:not([hidden])", timeout=8000)
    check("static mode: twitch live via decapi", "player.twitch.tv" in (pg.get_attribute("#lb-player iframe", "src") or ""))
    check("static mode: github snapshot kept on 403", pg.locator("#gh-recent .repo").count() >= 3 and pg.is_hidden("#gh-live"))
    check("static mode: curated X feed shown", pg.locator("#x-feed .xpost").count() >= 3)
    real = [e for e in errs if not re.search(r"youtube|twitch|ytimg|WebGL|GPU stall|swiftshader|404|403", e, re.I)]
    check("no console errors (static mode)", not real, real[:3])
    ctx.close()

    print("scenario 4", flush=True)  # solar system 3D: hover + click opens project card
    for mobile in (False, True):
        tag = "mobile" if mobile else "desktop"
        ctx, pg = new_page(b, mobile=mobile)
        api_routes(pg)
        pg.goto(BASE, wait_until="load")
        pg.locator("#orbita").scroll_into_view_if_needed()
        try:
            pg.wait_for_function("document.getElementById('solar').dataset.mode === '3d'", timeout=15000)
        except Exception:
            pass
        mode = pg.get_attribute("#solar", "data-mode")
        check(f"solar 3d mounted ({tag})", mode == "3d", mode)
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f"{OUT}/solar-{tag}.png")
        if mode == "3d" and not mobile:
            pg.evaluate("document.getElementById('solar').__planetAt('neon')")
            hit = False
            for _ in range(6):
                pos = pg.evaluate("document.getElementById('solar').__planetAt('neon')")
                pg.mouse.move(pos["x"], pos["y"])
                pg.wait_for_timeout(100)
                if pg.is_visible("#solar-tip") and "Neon" in pg.inner_text("#solar-tip"):
                    hit = True
                    break
            check("hover shows planet name", hit)
            pos = pg.evaluate("document.getElementById('solar').__planetAt('neon')")
            pg.mouse.click(pos["x"], pos["y"])
            pg.wait_for_timeout(300)
            check("click planet opens project card", pg.is_visible("#planet-card") and "Neon Idle" in pg.inner_text("#pc-body"))
            check("card has live link", pg.locator("#pc-body a[href='https://neon-idle.pages.dev']").count() == 1)
            pg.keyboard.press("Escape")
            check("Esc closes card", pg.is_hidden("#planet-card"))
        ctx.close()

    print("scenario 5", flush=True)  # fallbacks: reduced motion and ?no3d -> static planets, still clickable
    ctx, pg = new_page(b, reduced=True)
    api_routes(pg)
    pg.goto(BASE, wait_until="load")
    check("reduced motion -> static solar", pg.get_attribute("#solar", "data-mode") == "static:reduced-motion")
    pg.locator("#orbita").scroll_into_view_if_needed()
    pg.click(".planet-btn[data-project='ttbr']")
    check("static planet opens card", pg.is_visible("#planet-card") and "TTBR" in pg.inner_text("#pc-body"))
    pg.keyboard.press("Escape")
    pg.screenshot(path=f"{OUT}/solar-static-fallback.png")
    ctx.close()
    ctx, pg = new_page(b)
    api_routes(pg)
    pg.goto(BASE + "?no3d", wait_until="load")
    pg.locator("#orbita").scroll_into_view_if_needed(); pg.wait_for_timeout(500)
    check("no-WebGL/forced path stays static", pg.get_attribute("#solar", "data-mode") == "static:forced")
    check("three.js chunk not loaded on fallback", not any("solar3d" in r for r in pg.evaluate("performance.getEntriesByType('resource').map(e => e.name)")))
    ctx.close()

    print("scenario 6", flush=True)  # terminal
    for mobile in (False, True):
        tag = "mobile" if mobile else "desktop"
        ctx, pg = new_page(b, mobile=mobile)
        api_routes(pg, live=LIVE_TW)
        pg.goto(BASE, wait_until="load")
        pg.wait_for_timeout(500)
        def run(cmd):
            pg.fill("#term-in", cmd); pg.press("#term-in", "Enter"); pg.wait_for_timeout(120)
            return pg.inner_text("#term-out")
        if not mobile:
            pg.keyboard.press("Backquote")
            check("backtick opens terminal", pg.is_visible("#terminal"))
            check("focus inside terminal", pg.evaluate("document.getElementById('terminal').contains(document.activeElement)"))
            for _ in range(4): pg.keyboard.press("Tab")
            check("focus trapped in terminal", pg.evaluate("document.getElementById('terminal').contains(document.activeElement)"))
            pg.focus("#term-in")
            o = run("help"); check("help lists commands", all(c in o for c in ["whoami", "projetos", "links", "stream", "github", "clear"]), o[-300:])
            o = run("whoami"); check("whoami", "Rio de Janeiro" in o)
            o = run("projetos"); check("projetos lists projects", "neon" in o and "physics" in o)
            o = run("links"); check("links prints links", "twitch.tv/lordd10" in pg.inner_html("#term-out"))
            o = run("stream"); check("stream shows live (mocked)", "AO VIVO" in o, o[-200:])
            o = run("github"); check("github lists repos", "github.com/eduardotai" in o)
            o = run("sudo rm -rf /"); check("sudo easter egg", "sudoers" in o)
            o = run("cat segredos.txt"); check("cat easter egg", "Segredo" in o)
            o = run("lang en"); check("lang en switches", "Language: English" in o and pg.evaluate("document.documentElement.lang") == "en")
            o = run("help"); check("help in english", "list commands" in o)
            run("lang pt")
            o = run("naoexiste"); check("unknown command message", "comando não encontrado" in o)
            pg.screenshot(path=f"{OUT}/terminal-desktop.png")
            run("clear"); check("clear empties", pg.inner_text("#term-out").strip() == "")
            pg.keyboard.press("Escape"); check("Esc closes terminal", pg.is_hidden("#terminal"))
            pg.mouse.click(5, 300)
            pg.keyboard.type("sudo"); pg.wait_for_timeout(150)
            check("typing sudo opens terminal", pg.is_visible("#terminal"))
            pg.keyboard.press("Escape")
            pg.keyboard.press("Control+k"); pg.keyboard.type("terminal"); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
            check("palette opens terminal", pg.is_visible("#terminal"))
            pg.keyboard.press("Escape")
        else:
            pg.locator("#open-term").scroll_into_view_if_needed(); pg.click("#open-term")
            check("footer button opens terminal (mobile)", pg.is_visible("#terminal"))
            run("whoami"); run("stream")
            pg.screenshot(path=f"{OUT}/terminal-mobile.png")
            pg.keyboard.press("Escape")
        ctx.close()

    print("scenario 7", flush=True)  # mobile hero live + x feed shots
    ctx, pg = new_page(b, mobile=True)
    stub_players(pg); api_routes(pg, live=LIVE_TW)
    pg.goto(BASE, wait_until="load")
    pg.wait_for_selector("#live-banner:not([hidden])", timeout=8000)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/hero-live-mobile.png")
    check("mobile no horizontal overflow", not pg.evaluate("document.documentElement.scrollWidth > innerWidth"))
    pg.locator("#x").scroll_into_view_if_needed(); pg.wait_for_timeout(700)
    pg.screenshot(path=f"{OUT}/xfeed-mobile.png")
    ctx.close()
    if STATIC:
        print("scenario 8", flush=True)  # pure static host: no /api calls at all, public fallbacks only
        errs, api_hits = [], []
        ctx, pg = new_page(b, errs=errs)
        stub_players(pg)
        pg.on("request", lambda r: api_hits.append(r.url) if "/api/" in r.url else None)
        pg.route(re.compile(r"https://decapi\.me/twitch/uptime/.*"), lambda r: r.fulfill(status=200, body="lordd10 is offline", headers={"access-control-allow-origin": "*"}))
        pg.route(re.compile(r"https://decapi\.me/youtube/.*"), lambda r: r.fulfill(status=200, body="VIDEO NOVO estatico - https://youtu.be/AAAAAAAAAAA", headers={"access-control-allow-origin": "*"}))
        pg.goto(STATIC, wait_until="load")
        pg.wait_for_timeout(4500)
        check("static host: no /api requests", not api_hits, api_hits[:3])
        check("static host: offline -> no banner", pg.is_hidden("#live-banner"))
        check("static host: newest video via decapi", "VIDEO NOVO estatico" in pg.inner_text("#yt-videos"))
        real = [e for e in errs if not re.search(r"youtube|twitch|ytimg|WebGL|GPU stall|swiftshader", e, re.I)]
        check("static host: no console errors", not real, real[:3])
        ctx.close()
    b.close()

print(f"PASS {len(passes)}  FAIL {len(fails)}")
for f in fails: print("FAIL:", f)
sys.exit(1 if fails else 0)
