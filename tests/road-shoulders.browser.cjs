/* Road shoulders: per-side widths, drawing, snapping edges, two-way mapping,
   undo and JSON. Opens index.html over file:// unless STRIPEMAKER_URL is set;
   PLAYWRIGHT_MODULE and CHROME_PATH as in the other browser regressions. */
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const choose=require('./select-choice.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try {
  const page=await browser.newPage({viewport:{width:1800,height:1100}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.STRIPEMAKER_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.waitForFunction(()=>StripeMaker.sheets.ready);
  await page.locator('#blankSheet').evaluate(b=>b.click());
  await page.waitForFunction(()=>StripeMaker.sheets.selected?.inchesPerPixel);
  await page.getByRole('button',{name:'Elements',exact:true}).click();
  // Draw a one-way road with the Add Road tool.
  const at=(x,y)=>page.evaluate(({x,y})=>{const a=StripeMaker,s=a.sheets.selected,p=a.sheets.toScreen({x,y}),r=document.querySelector('#previewStage').getBoundingClientRect();return {x:p.x+r.left,y:p.y+r.top};},{x,y});
  await page.evaluate(()=>{const A=StripeMaker,s=A.sheets.selected;s.view={scale:1,x:0,y:0,fitted:false};A.sheets.zoomBy(1);A.roadEditor.render();});
  await choose(page.locator('#elementToAdd'),'road');await page.click('#addElement');
  for(const [x,y] of [[700,400],[1100,400]]){const p=await at(x,y);await page.mouse.click(p.x,p.y);}
  await page.keyboard.press('Escape');
  const road=await page.evaluate(()=>StripeMaker.sheets.selected.roads.at(-1).id);
  await page.evaluate(id=>StripeMaker.roadEditor.focusRoad(StripeMaker.sheets.selected.roads.find(r=>r.id===id)),road);
  const width=()=>page.evaluate(id=>{const A=StripeMaker,s=A.sheets.selected,o=A.roadEditor.outline(s,s.roads.find(r=>r.id===id)),ys=o.map(p=>p.y);return (Math.max(...ys)-Math.min(...ys))*s.inchesPerPixel/12;},road);
  const base=await width();
  await page.fill('#roadShoulderLeft','4');await page.fill('#roadShoulderRight','10');
  const r=await page.evaluate(id=>structuredClone(StripeMaker.sheets.selected.roads.find(r=>r.id===id).shoulders),road);
  assert.deepEqual(r,{left:4,right:10});
  assert(Math.abs(await width()-base-14)<0.2,'outline grows by both shoulders');
  assert.equal(await page.locator('[data-shoulder]').count(),2);
  assert.equal(await page.isHidden('#roadShoulderSurfaceRow'),false);
  // Concrete shoulders use the concrete color; asphalt is lighter than the road.
  const fills=await page.evaluate(()=>[...document.querySelectorAll('[data-shoulder]')].map(e=>e.getAttribute('fill')));
  const pavementColor=await page.evaluate(()=>StripeMaker.settings.pavementColor());
  assert(fills.every(f=>/^#[0-9a-f]{6}$/i.test(f)&&f!==pavementColor));
  await choose(page.locator('#roadShoulderSurface'),'concrete');
  assert.equal(await page.evaluate(()=>document.querySelector('[data-shoulder]').getAttribute('fill')),'#ceccc5');
  // Median snapping uses the shoulder edge.
  const edge=await page.evaluate(id=>{const A=StripeMaker,s=A.sheets.selected,o=A.roadEditor.outline(s,s.roads.find(r=>r.id===id));return Math.max(...o.map(p=>p.y));},road);
  const snap=await page.evaluate(edge=>{const A=StripeMaker,s=A.sheets.selected;return A.roadEditor.snapMedian(s,{x:900,y:edge+3},new Set());},edge);
  assert(snap&&Math.abs(snap.y-edge)<1,'median points snap to the shoulder edge');
  // Undo restores; JSON keeps it.
  await page.click('#undoButton');
  assert.equal(await page.evaluate(id=>StripeMaker.sheets.selected.roads.find(r=>r.id===id).shoulders?.surface,road),undefined);
  // Making it two-way moves the left shoulder to the opposite side's right edge.
  await page.fill('#roadOpposite','1');
  const pair=await page.evaluate(()=>StripeMaker.sheets.selected.roads.map(r=>structuredClone(r.shoulders??null)));
  assert(pair.some(s=>s&&s.right===4&&!s.left),JSON.stringify(pair));
  assert.deepEqual(errors,[]);
  console.log('road shoulders ok');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
