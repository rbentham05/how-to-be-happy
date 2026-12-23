# End-to-end test: python3 tests/e2e.py http://localhost:8765/
# Moves every slider to its limits, toggles every option, presses every button, checks scores stay in [0, 10]
# and that no JavaScript errors occur. Needs Playwright and a Chromium/Chrome binary.
import sys, re, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
CHROME = sys.argv[2] if len(sys.argv) > 2 else '/usr/bin/google-chrome'
fails, checks = [], 0

def score_ok(txt, label):
    global checks
    checks += 1
    try:
        v = float(txt.replace('−', '-'))
        if not (0 <= v <= 10): fails.append(f'{label}: score {v} out of range')
    except ValueError:
        fails.append(f'{label}: unreadable score {txt!r}')

def set_range(pg, el, value):
    pg.evaluate("([e,v]) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); }", [el, str(value)])

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1360, 'height': 900})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.goto(URL + '#/model'); pg.wait_for_timeout(800)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)

    # the first step is Priorities
    checks += 1
    if 'What matters to you' not in pg.inner_text('#stepPanel'): fails.append('first step is not Priorities')
    # default example
    pg.wait_for_timeout(900)
    pg.wait_for_timeout(800); s = pg.inner_text('#scoreNum'); checks += 1
    if s != '7.1': fails.append(f'default score shows {s}, expected 7.1')
    # Method page: in-page links scroll and stay on Method
    pg.goto(URL + '#/method'); pg.wait_for_timeout(400)
    for a in pg.eval_on_selector_all('.toc a', 'as => as.map(a => a.getAttribute("href"))'):
        pg.click(f'.toc a[href="{a}"]'); pg.wait_for_timeout(250); checks += 1
        if pg.is_hidden('#v-method'): fails.append(f'Method link {a} left the Method page')
    pg.goto(URL + '#/model'); pg.wait_for_timeout(600)
    checks += 1
    if abs(float(pg.evaluate("document.getElementById('scoreCard').dataset.v")) - 7.0588) > 0.01: fails.append('default score not 7.06')

    # every step, every slider to min and max, every select option, every checkbox
    for step in range(6):
        pg.click(f'[data-step="{step}"]'); pg.wait_for_timeout(150)
        for d in pg.query_selector_all('#stepPanel details'): d.evaluate('e => e.open = true')
        n = len(pg.query_selector_all('#stepPanel input[type=range]'))
        for i in range(n):
            el = pg.query_selector_all('#stepPanel input[type=range]')[i]
            lo, hi = el.get_attribute('min'), el.get_attribute('max')
            for v in (lo, hi, lo):
                set_range(pg, el, v); score_ok(pg.evaluate("document.getElementById('scoreCard').dataset.v"), f'step {step} slider {i}={v}')
        for sel_i in range(len(pg.query_selector_all('#stepPanel select'))):
            sel = pg.query_selector_all('#stepPanel select')[sel_i]
            for opt in sel.eval_on_selector_all('option', 'os => os.map(o => o.value)'):
                pg.query_selector_all('#stepPanel select')[sel_i].select_option(opt); pg.wait_for_timeout(30)
                score_ok(pg.evaluate("document.getElementById('scoreCard').dataset.v"), f'step {step} select {sel_i}={opt}')
        for cb_i in range(len(pg.query_selector_all('#stepPanel input[type=checkbox]'))):
            cb = pg.query_selector_all('#stepPanel input[type=checkbox]')[cb_i]
            cb.click(); pg.wait_for_timeout(50); score_ok(pg.evaluate("document.getElementById('scoreCard').dataset.v"), f'step {step} checkbox on')
            pg.query_selector_all('#stepPanel input[type=checkbox]')[cb_i].click(); pg.wait_for_timeout(50)
    # money inputs: empty, negative, huge
    pg.click('[data-step="2"]')
    for v in ('', '-500', '99999999999'):
        pg.fill('#you\\.cash', v); score_ok(pg.evaluate("document.getElementById('scoreCard').dataset.v"), f'cash={v!r}')
    pg.click('#resetW') if pg.query_selector('#resetW') else None
    # weights reset
    pg.click('[data-step="0"]'); pg.click('#resetW'); pg.wait_for_timeout(100)
    # money step: every city, typed costs, back to estimates, local-price adjustment
    pg.click('[data-step="2"]'); pg.wait_for_timeout(100)
    for c in pg.eval_on_selector_all('#youCity option', 'os => os.map(o => o.value)'):
        pg.select_option('#youCity', c); pg.wait_for_timeout(60)
        score_ok(pg.evaluate("document.getElementById('scoreCard').dataset.v"), f'city {c}')
        checks += 1
        if '$' not in pg.inner_text('#moneyCard'): fails.append(f'money card empty for {c}')
    pg.select_option('#youCity', 'nyc'); pg.wait_for_timeout(80)
    pg.evaluate("document.querySelectorAll('#stepPanel details').forEach(d => d.open = true)")
    pg.fill('#you-rent', '2500'); pg.wait_for_timeout(60)
    checks += 1
    if not pg.query_selector('[data-auto="you.rent"]'): fails.append('typing rent did not offer "use estimate"')
    pg.click('[data-auto="you.rent"]'); pg.wait_for_timeout(80)
    before = float(pg.evaluate("document.getElementById('scoreCard').dataset.v"))
    pg.evaluate("document.querySelectorAll('#stepPanel details').forEach(d => d.open = true)")
    pg.check('#adjust'); pg.wait_for_timeout(100)
    after = float(pg.evaluate("document.getElementById('scoreCard').dataset.v")); checks += 1
    if not after < before: fails.append(f'adjust for NYC prices should lower the pay term ({before} -> {after})')
    pg.evaluate("document.querySelectorAll('#stepPanel details').forEach(d => d.open = true)")
    pg.uncheck('#adjust'); pg.wait_for_timeout(100)
    # mood: add every activity
    pg.click('[data-step="5"]'); pg.wait_for_timeout(200)
    while pg.query_selector('#addAct'):
        opts = pg.eval_on_selector_all('#addAct option', 'os => os.map(o => o.value).filter(Boolean)')
        if not opts: break
        pg.select_option('#addAct', opts[0]); pg.wait_for_timeout(30)
    checks += 1
    mood = pg.inner_text('#moodBox .mood .n')
    if not re.match(r'^[+−]\d+\.\d\d$', mood): fails.append(f'mood text {mood!r}')
    # share button
    pg.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    pg.click('#shareBtn'); pg.wait_for_timeout(200)
    clip = pg.evaluate('navigator.clipboard.readText()'); checks += 1
    if 'How to Be Happy' not in clip or '$' in clip: fails.append(f'share text: {clip!r}')

    # ---- what if ----
    pg.goto(URL + '#/whatif'); pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('wiFine').open = true")
    for i in range(len(pg.query_selector_all('[data-preset]'))):
        pg.query_selector_all('[data-preset]')[i].click(); pg.wait_for_timeout(60)
        score_ok(pg.evaluate("document.getElementById('wiThen').dataset.v"), f'preset {i} on')
        checks += 1
        if pg.query_selector_all('[data-preset]')[i].get_attribute('aria-pressed') != 'true': fails.append(f'preset {i} not pressed after click')
        pg.query_selector_all('[data-preset]')[i].click(); pg.wait_for_timeout(60)
    # the requested scenario: earn less, work 15 fewer hours
    pg.click('[data-preset="lesswork"]'); pg.wait_for_timeout(200)
    print('scenario "earn 20% less, work 15 fewer hours":', pg.inner_text('#wiDelta'))
    pg.check('#wiLink'); pg.wait_for_timeout(200)
    print('  with linked assumption:', pg.inner_text('#wiDelta'))
    for i in range(len(pg.query_selector_all('#wiControls input[type=range]'))):
        el = pg.query_selector_all('#wiControls input[type=range]')[i]
        for v in (el.get_attribute('min'), el.get_attribute('max')):
            set_range(pg, el, v); score_ok(pg.evaluate("document.getElementById('wiThen').dataset.v"), f'whatif slider {i}={v}')
    for c in ['cal', 'tor', 'hou']:
        pg.select_option('#wiCity', c); pg.wait_for_timeout(80)
        score_ok(pg.evaluate("document.getElementById('wiThen').dataset.v"), f'whatif move {c}')
        checks += 1
        if 'Left over' not in pg.inner_text('#wiMoney'): fails.append(f'what-if move {c}: no money line')
    pg.click('#wiReset'); pg.wait_for_timeout(100)
    checks += 1
    if 'Pick a scenario' not in pg.inner_text('#wiDelta'): fails.append('what-if reset did not clear')

    # ---- careers ----
    pg.goto(URL + '#/careers'); pg.wait_for_timeout(500)
    checks += 1
    if pg.is_hidden('#c-year'): fails.append('#/careers alias did not open This year')
    pg.fill('#ownName', 'Law school'); pg.click('#addOwn button'); pg.wait_for_timeout(200)
    checks += 1
    if 'Law school' not in pg.inner_text('#carRes'): fails.append('could not add a named option')
    checks += 1
    if len(pg.query_selector_all('.cres')) != 4: fails.append('could not reach 4 careers')
    if not pg.query_selector('[data-add="mc"][disabled]') or not pg.query_selector('#ownName[disabled]'): fails.append('add controls not disabled at 4')
    for d in pg.query_selector_all('#carCards details'): d.evaluate('e => e.open = true')
    rs = pg.query_selector_all('#carCards input[type=range]')
    for i in range(0, len(rs), 3):
        el = pg.query_selector_all('#carCards input[type=range]')[i]
        for v in (el.get_attribute('min'), el.get_attribute('max')):
            set_range(pg, el, v)
            for t in pg.query_selector_all('.cres .sc'): score_ok(t.inner_text(), f'career slider {i}={v}')
    pg.fill('[data-c="0.pay"]', ''); pg.fill('#c1take', '0'); pg.wait_for_timeout(300)
    for t in pg.query_selector_all('.cres .sc'): score_ok(t.inner_text(), 'career empty pay')
    checks += 1
    if not pg.query_selector('[data-auto="1.take"]'): fails.append('typed take-home did not offer "use estimate"')
    pg.click('[data-auto="1.take"]'); pg.wait_for_timeout(150)
    for c in pg.eval_on_selector_all('#c2city option', 'os => os.map(o => o.value)'):
        pg.evaluate("document.querySelector('[data-card=\"2\"]').open = true")
        pg.select_option('#c2city', c); pg.wait_for_timeout(120)
        for t in pg.query_selector_all('.cres .sc'): score_ok(t.inner_text(), f'career city {c}')
    pg.evaluate("document.querySelectorAll('#c-year details').forEach(d => d.open = true)"); pg.wait_for_timeout(100)
    checks += 1
    if len(pg.query_selector_all('#carMoney tbody tr')) != 4: fails.append('money table rows')
    while len(pg.query_selector_all('[data-rm]:not([hidden])')) > 0:
        pg.evaluate("document.querySelectorAll('#carCards details').forEach(d => d.open = true)")
        pg.query_selector_all('[data-rm]:not([hidden])')[0].click(); pg.wait_for_timeout(80)
    checks += 1
    if len(pg.query_selector_all('.cres')) != 1: fails.append('remove careers did not leave one')

    # ---- lifetime ----
    pg.goto(URL + '#/lifetime'); pg.wait_for_timeout(500)
    checks += 1
    if pg.is_hidden('#c-life'): fails.append('#/lifetime alias did not open the lifetime tab')
    for m in ['benjamin', 'custom', 'class']:
        pg.click(f'[data-beta="{m}"]'); pg.wait_for_timeout(80)
        for t in pg.query_selector_all('#lifeRes .sc'): score_ok(t.inner_text(), f'beta {m}')
    for v in (5, 45, 30):
        set_range(pg, pg.query_selector('#lifeH'), v)
        for t in pg.query_selector_all('#lifeRes .sc'): score_ok(t.inner_text(), f'horizon {v}')
    pg.check('#lifeAdapt'); pg.wait_for_timeout(80)
    for i in range(3):
        if pg.query_selector('[data-stadd="0"]'): pg.click('[data-stadd="0"]'); pg.wait_for_timeout(60)
    while len(pg.query_selector_all('[data-strm^="0."]:not([hidden])')):
        pg.query_selector_all('[data-strm^="0."]:not([hidden])')[0].click(); pg.wait_for_timeout(60)
    for t in pg.query_selector_all('#lifeRes .sc'): score_ok(t.inner_text(), 'after stage edits')

    # ---- method: tables filled, links well formed ----
    pg.goto(URL + '#/method'); pg.wait_for_timeout(400)
    rows = len(pg.query_selector_all('#paramTable tbody tr')); refs = pg.eval_on_selector_all('#refList a', 'as => as.map(a => a.href)')
    checks += 2
    if rows < 30: fails.append(f'only {rows} parameter rows')
    bad = [h for h in refs if not h.startswith('https://')]
    if bad or len(refs) < 20: fails.append(f'reference links: {len(refs)}, bad {bad}')
    json.dump(refs, open('/tmp/ref_links.json', 'w'))
    checks += 2
    if len(pg.query_selector_all('#cityTable tbody tr')) != 13: fails.append('city table rows')
    if len(pg.query_selector_all('#moneySrc tbody tr')) < 12: fails.append('money source rows')

    # ---- navigation + keyboard ----
    for v in ['model', 'whatif', 'compare', 'method']:
        pg.click(f'.nav a[data-v="{v}"]'); pg.wait_for_timeout(120); checks += 1
        if pg.is_hidden(f'#v-{v}'): fails.append(f'nav to {v} failed')
    pg.goto(URL + '#/'); pg.keyboard.press('Tab'); pg.keyboard.press('Tab')
    checks += 1
    if not pg.evaluate("document.activeElement && document.activeElement.matches('a,button,input,select')"): fails.append('keyboard focus not on a control')

    # ---- phone width: no sideways scrolling on any view ----
    pg.set_viewport_size({'width': 375, 'height': 800})
    for v in ['', 'model', 'whatif', 'compare', 'method']:
        pg.goto(URL + '#/' + v); pg.wait_for_timeout(500); checks += 1
        sw = pg.evaluate('document.documentElement.scrollWidth')
        if sw > 376: fails.append(f'{v or "home"}: page {sw}px wide at 375px')

    # part-by-part breakdown and free-time card on the model page
    pg.set_viewport_size({'width': 1360, 'height': 900})
    pg.goto(URL + '#/model'); pg.wait_for_timeout(500); checks += 2
    if len(pg.query_selector_all('#domains details')) != 4: fails.append('part-by-part breakdown missing')
    if not pg.query_selector('#freeCard .eyebrow'): fails.append('free-time card missing')

    if errors: fails.append('JS errors: ' + '; '.join(errors[:5]))
    b.close()

print(f'{checks} checks, {len(fails)} failures')
for f in fails: print(' FAIL', f)
sys.exit(1 if fails else 0)
