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

    # default example
    pg.wait_for_timeout(900)
    s = pg.inner_text('#score'); checks += 1
    if s != '7.1': fails.append(f'default score shows {s}, expected 7.1')

    # every step, every slider to min and max, every select option, every checkbox
    for step in range(5):
        pg.click(f'[data-step="{step}"]'); pg.wait_for_timeout(150)
        for d in pg.query_selector_all('#stepPanel details'): d.evaluate('e => e.open = true')
        n = len(pg.query_selector_all('#stepPanel input[type=range]'))
        for i in range(n):
            el = pg.query_selector_all('#stepPanel input[type=range]')[i]
            lo, hi = el.get_attribute('min'), el.get_attribute('max')
            for v in (lo, hi, lo):
                set_range(pg, el, v); score_ok(pg.evaluate("document.getElementById('score').dataset.v"), f'step {step} slider {i}={v}')
        for sel_i in range(len(pg.query_selector_all('#stepPanel select'))):
            sel = pg.query_selector_all('#stepPanel select')[sel_i]
            for opt in sel.eval_on_selector_all('option', 'os => os.map(o => o.value)'):
                pg.query_selector_all('#stepPanel select')[sel_i].select_option(opt); pg.wait_for_timeout(30)
                score_ok(pg.evaluate("document.getElementById('score').dataset.v"), f'step {step} select {sel_i}={opt}')
        for cb_i in range(len(pg.query_selector_all('#stepPanel input[type=checkbox]'))):
            cb = pg.query_selector_all('#stepPanel input[type=checkbox]')[cb_i]
            cb.click(); pg.wait_for_timeout(50); score_ok(pg.evaluate("document.getElementById('score').dataset.v"), f'step {step} checkbox on')
            pg.query_selector_all('#stepPanel input[type=checkbox]')[cb_i].click(); pg.wait_for_timeout(50)
    # money inputs: empty, negative, huge
    pg.click('[data-step="1"]')
    for v in ('', '-500', '99999999999'):
        pg.fill('#you\\.cash', v); score_ok(pg.evaluate("document.getElementById('score').dataset.v"), f'cash={v!r}')
    pg.click('#resetW') if pg.query_selector('#resetW') else None
    # weights reset
    pg.click('[data-step="4"]'); pg.click('#resetW'); pg.wait_for_timeout(100)
    # mood: add every activity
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
    if 'life satisfaction' not in clip or '$' in clip: fails.append(f'share text: {clip!r}')

    # ---- what if ----
    pg.goto(URL + '#/whatif'); pg.wait_for_timeout(500)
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
    pg.click('#wiReset'); pg.wait_for_timeout(100)
    checks += 1
    if 'No change' not in pg.inner_text('#wiDelta'): fails.append('what-if reset did not clear')

    # ---- careers ----
    pg.goto(URL + '#/careers'); pg.wait_for_timeout(500)
    for key in ['mc']:
        pg.click(f'[data-add="{key}"]'); pg.wait_for_timeout(100)
    checks += 1
    if len(pg.query_selector_all('.cres')) != 4: fails.append('could not reach 4 careers')
    if not pg.query_selector('[data-add="custom"][disabled]'): fails.append('add buttons not disabled at 4')
    for d in pg.query_selector_all('#carCards details'): d.evaluate('e => e.open = true')
    rs = pg.query_selector_all('#carCards input[type=range]')
    for i in range(0, len(rs), 3):
        el = pg.query_selector_all('#carCards input[type=range]')[i]
        for v in (el.get_attribute('min'), el.get_attribute('max')):
            set_range(pg, el, v)
            for t in pg.query_selector_all('.cres .sc'): score_ok(t.inner_text(), f'career slider {i}={v}')
    pg.fill('[data-c="0.pay"]', ''); pg.fill('[data-c="1.take"]', '0')
    for t in pg.query_selector_all('.cres .sc'): score_ok(t.inner_text(), 'career empty pay')
    pg.uncheck('#sameCity'); pg.wait_for_timeout(100); pg.check('#sameCity'); pg.wait_for_timeout(100)
    while len(pg.query_selector_all('[data-rm]:not([hidden])')) > 0:
        pg.query_selector_all('[data-rm]:not([hidden])')[0].click(); pg.wait_for_timeout(80)
    checks += 1
    if len(pg.query_selector_all('.cres')) != 1: fails.append('remove careers did not leave one')

    # ---- lifetime ----
    pg.goto(URL + '#/lifetime'); pg.wait_for_timeout(500)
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

    # ---- navigation + keyboard ----
    for v in ['model', 'whatif', 'careers', 'lifetime', 'method']:
        pg.click(f'.nav a[data-v="{v}"]'); pg.wait_for_timeout(120); checks += 1
        if pg.is_hidden(f'#v-{v}'): fails.append(f'nav to {v} failed')
    pg.goto(URL + '#/'); pg.keyboard.press('Tab'); pg.keyboard.press('Tab')
    checks += 1
    if not pg.evaluate("document.activeElement && document.activeElement.matches('a,button,input,select')"): fails.append('keyboard focus not on a control')

    if errors: fails.append('JS errors: ' + '; '.join(errors[:5]))
    b.close()

print(f'{checks} checks, {len(fails)} failures')
for f in fails: print(' FAIL', f)
sys.exit(1 if fails else 0)
