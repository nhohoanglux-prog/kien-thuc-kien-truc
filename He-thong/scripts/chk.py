from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1200,'height':900})
    g.goto('file:///home/claude/art/index.html',wait_until='load');g.wait_for_timeout(1500)
    for y in range(0,g.evaluate('document.body.scrollHeight'),700): g.evaluate(f'scrollTo(0,{y})');g.wait_for_timeout(40)
    g.wait_for_timeout(800)
    print(g.evaluate('''()=>({h:document.body.scrollHeight,w:document.documentElement.scrollWidth,imgs:document.images.length,broken:[...document.images].filter(i=>!i.naturalWidth).length,
    sec:[...document.querySelectorAll("section[id]")].map(s=>s.id+":"+s.querySelectorAll("img").length)})'''))
    g.evaluate('scrollTo(0,0)');g.wait_for_timeout(300);g.screenshot(path='/home/claude/top.png')
    g.set_viewport_size({'width':390,'height':800});g.wait_for_timeout(400);print('mobile w',g.evaluate('document.documentElement.scrollWidth'))
    b.close()
