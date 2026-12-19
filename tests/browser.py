from playwright.sync_api import sync_playwright
from pathlib import Path
import os,subprocess,re,tempfile,json
root=Path(__file__).resolve().parents[1]
i=json.loads((root/'application.json').read_text('utf-8-sig'))['id']
output=root/'screenshots'
output.mkdir(exist_ok=True)
errors=[]
def shot(name):
 page.evaluate('window.scrollTo(0,0)')
 page.wait_for_timeout(160)
 assert not page.evaluate("document.documentElement.scrollWidth>innerWidth"),name
 page.screenshot(path=output/(name+'.png'))
def saved():
 for _ in range(100):
  if page.evaluate('saving===0 && !dirty'):return
  page.wait_for_timeout(50)
 raise RuntimeError(page.inner_text('#state'))
def click(t):
 page.get_by_role('button',name=t,exact=True).click()
def mobile():
 page.set_viewport_size({'width':390,'height':844})
def desktop():
 page.set_viewport_size({'width':1440,'height':980})
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as run:
 proc=subprocess.Popen(['node','backend/server.cjs'],cwd=root,stdout=subprocess.PIPE,env={**os.environ,'BIND_HOST':'127.0.0.1','PORT':'0','DB_PATH':str(Path(tmp)/'test.sqlite')})
 try:
  url=re.search(r'http:.+',proc.stdout.readline().decode()).group().strip()
  browser=run.chromium.launch(channel='chrome',headless=True)
  page=browser.new_page(locale='zh-CN',color_scheme='light',timezone_id='Asia/Shanghai')
  page.set_default_timeout(5000)
  page.on('pageerror',lambda error: (errors.append(str(error)),print(error)))
  page.on('dialog',lambda dialog:dialog.accept())
  desktop()
  page.goto(url)
  page.wait_for_selector('main:not([inert])')
  if i==18:
   assert page.locator('#report .number').all_inner_texts()==['¥2148.00','¥670.00','¥1478.00']
   shot('01-经营日报')
   texts=json.loads((root/'tests/transcripts.json').read_text('utf-8-sig'))
   values=[]
   for t in texts:
    page.fill('#line',t['text'])
    click('解析账目')
    values.append(page.evaluate('draft[0]?.a'))
   print('ASR 10',values)
   assert values==[264,None,96,225,30,30,-150,-80,-50,78]
   mobile()
   click('录入收支')
   page.fill('#line','卖了三碗鱼籽炸酱面，买青菜花了二十五元')
   click('解析账目')
   shot('02-手机核对')
   before=page.evaluate('data.length')
   click('确认入账')
   saved()
   page.reload()
   page.wait_for_selector('main:not([inert])')
   assert page.evaluate('data.length')==before+2
   page.click('#themeToggle')
   click('明日采购')
   page.select_option('#weather','1.1')
   page.fill('#flour','2')
   page.fill('#roe','70')
   page.select_option('#reserve','1.1')
   shot('03-手机备料')
   desktop()
   click('查账导出')
   page.select_option('#period','7')
   assert page.locator('#report .number').all_inner_texts()==['¥18169.00','¥4778.00','¥13391.00']
   shot('04-七日周报')
   page.click('#themeToggle')
   page.select_option('#flow',index=2)
   shot('05-采购流水')


  for width in [320,375,428,768,1024]:
   page.set_viewport_size({'width':width,'height':850})
   assert not page.evaluate("document.documentElement.scrollWidth>innerWidth"),width
  assert not errors,errors
  print('PASS',i)
  browser.close()
 finally:
  proc.terminate()
  proc.wait()

