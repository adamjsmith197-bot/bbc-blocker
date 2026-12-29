"""Exercise the packaged extension with synthetic service pages in an isolated browser."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, zipfile
from playwright.sync_api import sync_playwright, expect

routes = dict(prime='www.primevideo.com/detail/', disney='www.disneyplus.com/browse/entity-',
              paramount='www.paramountplus.com/gb/shows/', now='www.nowtv.com/watch/sherlock/',
              acorn='acorn.tv/', u='u.co.uk/shows/')
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    ext = Path(tmp)/'extension'
    with zipfile.ZipFile('docs/BBC-Blocker.zip') as z:
        z.extractall(ext)
    # Model pre-approved hosts in this disposable fixture only.
    manifest = ext/'manifest.json'
    m = json.loads(manifest.read_text())
    m['host_permissions'] += m.pop('optional_host_permissions')
    manifest.write_text(json.dumps(m))
    data = json.loads((ext/'stream-titles.json').read_text())
    ctx = pw.chromium.launch_persistent_context(Path(tmp)/'profile', channel='chromium', headless=True,
        args=[f'--disable-extensions-except={ext}', f'--load-extension={ext}'])
    p = ctx.new_page()
    p.set_default_timeout(5000)
    p.set_viewport_size(dict(width=360,height=720))
    p.goto(Path('docs/streaming-demo.html').resolve().as_uri())
    for key in data:
        p.select_option('#service',key)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), key
        if key=='sky':
            assert not p.is_visible('#enabled') and not p.is_visible('#sim')
        else:
            expect(p.locator('#simResult')).to_contain_text(f'{len(data[key])} hidden')
            p.select_option('#viewer','Guest')
            expect(p.locator('#simResult')).to_contain_text('0 hidden')
            p.select_option('#viewer','Alex')
    p.goto('chrome://extensions/')
    base='chrome-extension://'+p.locator('extensions-item').first.get_attribute('id')
    for key, path in routes.items():
        p.goto(base+'/profiles.html?service='+key)
        p.wait_for_selector('#titles .row')
        if key=='prime':
            p.evaluate('chrome.storage.local.set({streamAttempt:Date.now()})')
        p.check('#selected')
        p.fill('#name','Alex')
        p.click('#add button')
        p.check('#enabled')
        expect(p.locator('#permission')).to_contain_text('Access enabled')
        link='https://'+path+data[key][0]['keys'][0]
        tab=ctx.new_page()
        tab.route('**/*',lambda r:r.fulfill(content_type='text/html',body=f"""
          <div data-testid="current-profile-name">Alex</div>
          <div class="title-card" id="series"><a href="{link}">Series</a></div>
          <div class="title-card" id="other"><a href="/different">Series</a></div>"""))
        tab.goto('https://'+path.split('/')[0]+'/browse')
        card=tab.locator('#series')
        expect(card).to_have_count(1)
        expect(card).to_be_hidden()
        expect(tab.locator('#other')).to_be_visible()
        tab.locator('[data-testid]').evaluate("e=>e.textContent='Guest'")
        expect(card).to_be_visible()
        tab.locator('[data-testid]').evaluate("e=>e.textContent='Alex'")
        expect(card).to_be_hidden()
        allow=p.locator('[aria-label^="Allow "]').first
        allow.check()
        expect(card).to_be_visible()
        allow.uncheck()
        tab.evaluate("url=>history.pushState({},'',url)",link)
        notice=tab.locator('[data-bbc-blocker-notice]')
        expect(notice).to_be_visible()
        p.uncheck('#enabled')
        expect(notice).to_be_hidden()
        expect(card).to_be_visible()
        tab.close()
        print(key,'passed')
    ctx.close()
