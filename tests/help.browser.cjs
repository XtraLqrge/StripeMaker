/* Help window: the toolbar's Help button opens help.html (the StripeMaker User
   Guide) in its own window. Checks the table of contents and collapsible
   sections, topic pages, links, Back/Forward/Home, search, theme sync, narrow
   windows, the standalone page, and the ? shortcut. Run with an isolated
   profile, like the other browser tests. */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const P=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const webkit=process.env.BROWSER==='webkit',browser=await P[webkit?'webkit':'chromium'].launch({headless:true,executablePath:webkit?process.env.WEBKIT_PATH:process.env.CHROME_PATH});
 try{
  const context=await browser.newContext({viewport:{width:1500,height:1000}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(`app: ${e.message}`));
  const url=process.env.STRIPEMAKER_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  await page.goto(url);await page.waitForFunction(()=>StripeMaker.sheets.ready);
  assert(await page.locator('#configBar #helpButton').isVisible(),'Help is on the toolbar');

  const [help]=await Promise.all([context.waitForEvent('page'),page.click('#helpButton')]);
  help.on('pageerror',e=>errors.push(`help: ${e.message}`));
  await help.waitForSelector('#helpTopicTitle');
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Welcome','opens on the Welcome page');
  assert.equal(await help.locator('.helpGuideTitle').textContent(),'StripeMaker User Guide');
  for(const id of ['helpBack','helpForward','helpHome','helpSearch'])assert(await help.locator(`#${id}`).isVisible(),`${id} is in the toolbar`);
  assert.equal(await help.locator('text=/Do it for me/i').count(),0,'no Do it for me buttons');
  assert.equal(await help.locator('[aria-label*="Share" i],[aria-label*="sidebar" i]').count(),0,'no share or sidebar buttons');
  assert(await help.locator('#helpBack').isDisabled());

  // Every topic is in the table of contents, and every link goes somewhere.
  const guide=await help.evaluate(()=>({toc:StripeMakerHelp.toc,topics:Object.fromEntries(Object.entries(StripeMakerHelp.topics).map(([k,v])=>[k,{html:v.html,see:v.see,title:v.title}]))}));
  const listed=guide.toc.flatMap(e=>typeof e==='string'?[e]:e.topics);
  assert.deepEqual([...listed].sort(),Object.keys(guide.topics).sort(),'every topic is listed once');
  assert.equal(new Set(listed).size,listed.length);
  for(const [id,t] of Object.entries(guide.topics)){
    for(const [,target] of t.html.matchAll(/href="#([^"]+)"/g))assert(guide.topics[target],`${id} links to ${target}`);
    for(const target of t.see)assert(guide.topics[target],`${id} sees ${target}`);
    assert(!/FDOT|MUTCD|FDM|711-0/.test(t.html),`${id} has no standards citations`);
  }

  // Sections expand and collapse; opening a section shows its first topic.
  const group=help.locator('.helpTocToggle',{hasText:'Draw roads'});
  assert.equal(await group.getAttribute('aria-expanded'),'false');
  await group.click();
  assert.equal(await group.getAttribute('aria-expanded'),'true');
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Draw a road');
  assert.equal(await help.locator('.helpTocItem.active').textContent(),'Draw a road');
  assert(await help.locator('.helpArticle ol li').count()>=4,'steps are a numbered list');
  await help.locator('.helpTocItem',{hasText:'Curve roads'}).click();
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Curve roads');
  await group.click();assert.equal(await group.getAttribute('aria-expanded'),'false');
  await group.click();

  // Links, Back, Forward, Home.
  await help.locator('.helpSeeAlso a',{hasText:'Move and join roads'}).click();
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Move and join roads');
  assert.equal(new URL(help.url()).hash,'#join-roads');
  await help.click('#helpBack');assert.equal(await help.locator('#helpTopicTitle').textContent(),'Curve roads');
  await help.click('#helpForward');assert.equal(await help.locator('#helpTopicTitle').textContent(),'Move and join roads');
  assert(await help.locator('#helpForward').isDisabled());
  await help.click('#helpHome');assert.equal(await help.locator('#helpTopicTitle').textContent(),'Welcome');
  await help.keyboard.press(process.platform==='darwin'?'Meta+BracketLeft':'Control+BracketLeft');
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Move and join roads','Command-[ goes back');

  // Collapsed sections open to show the current topic.
  await help.locator('.helpTocToggle',{hasText:'Signs'}).click();await help.locator('.helpTocToggle',{hasText:'Signs'}).click();
  await help.click('#helpHome');await help.locator('.helpBody a[href="#intersections"]').click();
  assert.equal(await help.locator('.helpTocToggle',{hasText:'Intersections and roundabouts'}).getAttribute('aria-expanded'),'true');

  // Key names follow the platform, and inline icons render.
  const undo=await help.evaluate(()=>{location.hash='#undo';return new Promise(r=>setTimeout(()=>r(document.querySelector('.helpBody').textContent),50));});
  assert.match(undo,/Command-Z|Ctrl\+Z/);assert(!/\[\[/.test(undo),'no raw key tokens');
  assert(await help.locator('.helpBody .helpIcon').count()>0);

  // Search.
  await help.fill('#helpSearch','crosswalk');
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Search results');
  assert.equal(await help.locator('.helpResults a').first().textContent(),'Add stop lines and crosswalks','title matches rank first');
  await help.fill('#helpSearch','crosswalk bars');
  const entries=await help.locator('.helpResults li').count();assert(entries>=1);
  await help.locator('.helpResults a').first().click();
  assert.equal(await help.locator('#helpTopicTitle').textContent(),'Add stop lines and crosswalks');
  assert.equal(await help.locator('#helpSearch').inputValue(),'');
  await help.click('#helpBack');assert.equal(await help.locator('#helpTopicTitle').textContent(),'Search results','Back returns to the results');
  await help.click('#helpBack');assert.equal(await help.locator('#helpTopicTitle').textContent(),'Undo, redo, and clear','one history entry per search');
  await help.fill('#helpSearch','zzzz');assert.match(await help.locator('.helpArticle').textContent(),/No results/);
  await help.locator('#helpSearch').press('Escape');assert.equal(await help.locator('#helpTopicTitle').textContent(),'Undo, redo, and clear');

  // A second click focuses the same window; the theme follows StripeMaker.
  await page.click('#helpButton');await page.waitForTimeout(100);assert.equal(context.pages().length,2,'Help opens once');
  const before=await page.evaluate(()=>document.documentElement.dataset.theme);
  await page.click('#darkMode');await help.waitForFunction(t=>document.documentElement.dataset.theme!==t,before);
  await help.waitForTimeout(300);await help.screenshot({path:'/tmp/stripemaker-help-dark.png'});
  await page.click('#darkMode');await help.waitForFunction(t=>document.documentElement.dataset.theme===t,before);

  await help.setViewportSize({width:1000,height:720});await help.evaluate(()=>{location.hash='#lanes';});await help.waitForTimeout(50);
  await help.screenshot({path:'/tmp/stripemaker-help.png'});
  await help.setViewportSize({width:390,height:760});
  assert(await help.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal page scroll');
  assert(await help.locator('.helpTocItem').first().isVisible()&&await help.locator('#helpSearch').isVisible());
  await help.screenshot({path:'/tmp/stripemaker-help-narrow.png'});

  // Opened on its own, the guide still works.
  const alone=await context.newPage();
  await alone.goto(url.replace(/index\.html.*$/,'help.html')+'#signs');await alone.waitForSelector('#helpTopicTitle');
  assert.equal(await alone.locator('#helpTopicTitle').textContent(),'Add a sign','opens the topic in the address');

  // The ? shortcut opens Help.
  await help.close();await page.evaluate(()=>document.activeElement?.blur());
  const [again]=await Promise.all([context.waitForEvent('page'),page.keyboard.press('Shift+?')]);
  await again.waitForSelector('#helpTopicTitle');
  assert.deepEqual(errors,[]);
  console.log(`PASS help: toolbar button, ${listed.length} topics in ${guide.toc.length} entries, collapsible sections, links, back/forward/home, search, theme, narrow window, standalone page, ? shortcut.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
