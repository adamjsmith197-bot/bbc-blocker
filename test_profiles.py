"""Run with Playwright Chromium. All Netflix pages are local test fixtures."""
from pathlib import Path
from tempfile import TemporaryDirectory
import zipfile,os,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with TemporaryDirectory() as tmp,sync_playwright() as pw:
    ext=Path(tmp)/'ext'
    with zipfile.ZipFile(root/'docs/BBC-Blocker.zip') as z:
        z.extractall(ext)
    ctx=pw.chromium.launch_persistent_context(Path(tmp)/'data',channel='chromium',headless=True,args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}'])
    ctx.set_default_timeout(6000)
    try:
        errors=[]
        p=ctx.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(os.getenv('DEMO_URL',(root/'docs/netflix-demo.html').as_uri()))
        for width in [320,390,1200]:
            p.set_viewport_size(dict(width=width,height=900))
            assert p.evaluate('document.body.scrollWidth<=innerWidth'),width
        if os.getenv('DEMO_SHOT'):p.screenshot(path=os.getenv('DEMO_SHOT'))
        count=len(json.loads((ext/'netflix-titles.json').read_text()))
        assert f'{count} hidden' in p.inner_text('#simResult')
        p.check('[aria-label="Allow Peaky Blinders"]')
        assert 'Peaky Blinders' in p.inner_text('#examples')
        p.select_option('#viewer','Sam')
        assert 'Peaky Blinders' not in p.inner_text('#examples')
        p.click('#simulate')
        assert f'{count+1} hidden' in p.inner_text('#simResult')
        p.select_option('#viewer','Guest')
        assert '0 hidden' in p.inner_text('#simResult')
        print('Demo switches, additions, exceptions and screen sizes passed')
        p.goto('chrome://extensions/')
        item=p.locator('extensions-item').first
        base='chrome-extension://'+item.get_attribute('id')
        p.goto(base+'/profiles.html')
        p.wait_for_selector('#titles .row')
        assert not p.is_checked('#enabled')
        p.check('#selected');p.fill('#name','Alex');p.click('#add button')
        p.wait_for_selector('#people button')
        p.check('#enabled')
        p.check('[aria-label="Done Bodyguard"]')
        p.check('#todo')
        assert 'Bodyguard' not in p.inner_text('#titles')
        p.uncheck('#todo')
        n=ctx.new_page()
        n.on('pageerror',lambda e:errors.append(str(e)))
        n.route('https://www.netflix.com/**',lambda r:r.fulfill(content_type='text/html',body="""<div data-uia="current-profile-name">Sam</div>
        <div id="series" class="title-card"><a href="/watch/80002479">Peaky</a></div>
        <div id="extra" class="title-card"><a href="/title/99999999">New series</a></div>
        <div class="slider-item" id="other"><a href="/title/12345678">Other</a></div>"""))
        n.goto('https://www.netflix.com/browse')
        def viewer(name):
            n.locator('[data-uia="current-profile-name"]').evaluate('(e,v)=>e.textContent=v',name)
        def hidden(id):n.wait_for_selector('#'+id,state='hidden')
        def visible(id):n.wait_for_selector('#'+id)
        visible('series');viewer('Alex');hidden('series');visible('other')
        viewer('Sam');visible('series');viewer('Alex');hidden('series')
        p.check('[aria-label="Allow Peaky Blinders"]');visible('series')
        p.uncheck('[aria-label="Allow Peaky Blinders"]');hidden('series')
        n.evaluate("history.pushState({},'', '/watch/80002479')")
        n.wait_for_selector('[data-bbc-blocker-notice]')
        viewer('Sam');n.wait_for_selector('[data-bbc-blocker-notice]',state='hidden')
        n.evaluate("history.pushState({},'', '/browse')")
        viewer('Alex');hidden('series')
        visible('extra')
        p.evaluate("""async()=>{const rows=await (await fetch('netflix-titles.json')).json();rows.push({id:'99999999',title:'Example series',year:'2026'});await chrome.storage.local.set({storedShows:rows,refreshed:Date.now()})}""")
        hidden('extra');visible('other')
        assert 'Example series' in p.inner_text('#titles')
        p.reload();p.wait_for_selector('#titles .row')
        assert p.is_checked('[aria-label="Done Bodyguard"]')
        n.evaluate('''document.body.innerHTML='<div class="profiles-gate-container"><button class="profile-link"><span class="profile-name">Alex</span></button></div>' ''')
        n.wait_for_timeout(180)
        n.click('.profile-link')
        n.evaluate('''document.body.innerHTML='<div id="series" class="title-card"><a href="/title/80002479">Peaky</a></div>' ''')
        hidden('series')
        n.goto('https://www.netflix.com/settings/restrictions')
        visible('series')
        n.goto('https://www.netflix.com/browse')
        viewer('Alex');hidden('extra')
        p.uncheck('#enabled');visible('extra');visible('series')
        assert not errors,errors
        print('Extension profile changes, direct links, exceptions, checklist, additions and disabling passed')
    finally:ctx.close()
