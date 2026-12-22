"""Exercise browser capture using a generated WAV, without opening a physical input."""
import tempfile,subprocess,os,atexit,time,wave,math,random,struct
from pathlib import Path
from playwright.sync_api import sync_playwright
folder=Path(tempfile.mkdtemp())
path=folder/'audio.wav'
rng=random.Random(44)
with wave.open(str(path),'wb') as f:
 f.setparams((1,2,44100,0,'NONE','NONE'))
 for part in range(120):
  a,b=rng.uniform(200,1450),rng.uniform(420,2900)
  f.writeframes(b''.join(struct.pack('<h',int(10500*math.sin(2*math.pi*i*a/44100)+7500*math.sin(2*math.pi*i*b/44100))) for i in range(13900)))
server=subprocess.Popen(['node','rehearsal.mjs','8795'])
atexit.register(server.terminate)
time.sleep(.4)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','C:/Program Files/Google/Chrome/Application/chrome.exe'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+str(path)])
 ctx=b.new_context(viewport={'width':1366,'height':880})
 def page(view):
  tab=ctx.new_page()
  tab.on('pageerror',lambda e: print(str(e),flush=True))
  tab.goto('http://127.0.0.1:8795/?v='+view)
  tab.wait_for_selector('[data-ready]')
  return tab
 guest=page('pedir')
 tv=page('tv')
 dj=page('dj')
 dj.locator('#login button').click()
 dj.locator('[data-op=listen]').click()
 dj.locator('#songRef').select_option('2')
 dj.wait_for_function("!document.querySelector('#audioFiles').disabled")
 dj.locator('#audioFiles').set_input_files(str(path))
 dj.wait_for_function("document.querySelector('#indexStatus').textContent.startsWith('1 de')",timeout=6000)
 dj.locator('#listen').click()
 for i in range(18):
  time.sleep(1)
  print(i,dj.locator('[data-listener]').text_content(),flush=True)
  if 'Blue' in guest.locator('.nowline').text_content():break
 assert 'Blue' in guest.locator('.nowline').text_content()
 tv.wait_for_function("document.querySelector('.feature')?.textContent.includes('Blue')",timeout=3000)
 dj.locator('[data-op=listen]').click()
 assert 'Reconhecer' in dj.locator('[data-listener]').text_content()
 print('Reconhecimento, emissão e paragem confirmados.')
 b.close()

