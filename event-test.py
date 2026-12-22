from playwright.sync_api import sync_playwright
import secrets, tempfile, os, subprocess, socket
from pathlib import Path

with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=str(sock.getsockname()[1])
origin='http://127.0.0.1:'+port
out=Path(tempfile.mkdtemp())
print(out,flush=True)
pin=secrets.token_urlsafe(24)
def start(folder):
    env={k:v for k,v in os.environ.items() if k not in ('PUBLIC_URL','DJ_PIN','UPSTASH_REDIS_REST_TOKEN','UPSTASH_REDIS_REST_URL','VERCEL')}
    env.update(DJ_PIN=pin,PORT=port,HOST='127.0.0.1',REMEMBER_DATA_DIR=folder,EVENT_ID='checkevents')
    proc=subprocess.Popen(['node','server.mjs'],env=env,stdout=subprocess.PIPE)
    assert proc.stdout.readline()
    return proc
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    server=start(folder)
    try:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROME','C:/Program Files/Google/Chrome/Application/chrome.exe'))
        errors=[]
        def page(path,w,h,session=None):
            p=(session or browser.new_context(has_touch=True)).new_page()
            p.set_viewport_size(dict(width=w,height=h))
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.set_default_timeout(5500)
            p.goto(origin+path)
            return p
        admin=page('/admin',1180,820)
        admin.fill('#login input',pin)
        admin.locator('#login button').click()
        def create(name):
            admin.fill('[name=venue]',name)
            admin.fill('[name=date]','2026-12-31')
            admin.locator('#create button').click()
            card=admin.locator('article').filter(has_text=name)
            card.locator('[data-action=open]').click()
            card.get_by_text('Fechar pedidos').wait_for()
            return card.get_attribute('data-code')
        a,b=create('Ensaio A'),create('Ensaio B')
        admin.screenshot(path=out/'admin.png')
        assert a!=b
        def state(code):
            return admin.request.get(origin+'/api/state?event='+code).json()
        qr=[admin.request.get(origin+'/api/state?qr=1&event='+code).body() for code in (a,b)]
        for code,image in zip((a,b),qr):
            expected=subprocess.check_output(['node','--input-type=module','-e',"import QR from 'qrcode';process.stdout.write(await QR.toString(process.argv[1],{type:'svg',margin:4,errorCorrectionLevel:'M'}))",origin+'/f/'+code])
            assert image==expected
        assert qr[0]!=qr[1] and all(x.startswith(b'<svg') for x in qr)
        guest=page('/f/'+a,390,844)
        assert guest.request.get(origin+'/api/events').status==401
        tv=page('/tv/'+a,1280,720)
        dj=page('/dj/'+a,1024,768,admin.context)
        assert guest.request.post(origin+'/api/state?event='+a,headers={'Origin':origin,'X-View':'dj'},data={'op':'open','value':False}).status==400
        guest.locator('[data-op=ask]').first.tap()
        dj.wait_for_selector('#rows [data-op=play]')
        assert not state(b)['queue']
        dj.locator('[data-op=layout]').tap()
        dj.locator('[data-cue=qr]').tap()
        tv.wait_for_selector('.qr')
        dj.wait_for_selector('.bounds')
        dj.locator('[data-layer=qr]').click()
        dj.frame_locator('.canvas iframe').locator('.scene-qr').wait_for()
        dj.screenshot(path=out/'editor.png')
        box=dj.locator('.bounds').bounding_box()
        old=tv.locator('.qr').bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        dj.mouse.move(x,y);dj.mouse.down();dj.mouse.move(x-100,y-20,steps=6);dj.mouse.up()
        assert tv.locator('.qr').bounding_box()==old
        dj.locator('#take').tap()
        tv.wait_for_function('x=>document.querySelector(".qr").getBoundingClientRect().left<x-40',arg=old['x'])
        assert not state(b).get('layout')
        dj.locator('[data-layer=wall]').click()
        dj.locator('.dirfoot input').fill('75')
        dj.locator('#take').tap()
        tv.wait_for_function('document.querySelector(".wall").getBoundingClientRect().width===960')
        dj.locator('.director [data-op=close]').tap()
        for w,h in [(1024,768),(820,1180),(390,844),(1366,800)]:
            dj.set_viewport_size(dict(width=w,height=h))
            dj.screenshot(path=out/('dj'+str(w)+'.png'))
            assert dj.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
        studio=page('/studio/'+b,1920,1080,admin.context)
        studio.get_by_text('3 ecrãs ligados').wait_for()
        studio.frame_locator('[name=pista]').locator('[data-op=ask]').nth(2).click()
        studio.frame_locator('[name=cabine]').locator('#rows [data-op=play]').first.wait_for()
        assert state(a)['queue'][0]['id']!=state(b)['queue'][0]['id']
        studio.close()
        assert not errors,errors
        server.terminate();server.wait()
        server=start(folder)
        assert state(a)['layout']['size']==.75 and len(state(a)['queue'])==1
        admin.once('dialog',lambda dialog:dialog.accept())
        admin.locator('[data-code="'+a+'"] [data-action=finish]').click()
        guest.wait_for_selector('.goodnight')
        tv.wait_for_selector('.goodnight')
        assert state(a)['ended'] and state(b)['open']
        assert guest.request.post(origin+'/api/state?event='+a,headers={'Origin':origin},data={'op':'ask','id':'12'}).status==400
        assert not errors,errors
        print('PASS events, QR, iPad, preview, output, isolation, restart and close')
        browser.close()
    finally:
        server.terminate();server.wait()

