const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1800, height: 1100 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.goto(process.env.STRIPEMAKER_URL || pathToFileURL(resolve(__dirname, '../index.html')).href);
    await page.waitForFunction(() => StripeMaker.sheets.ready);
    await page.locator('#blankSheet').evaluate(button => button.click());
    await page.waitForFunction(() => StripeMaker.sheets.selected);

    const reset = async left => {
      await page.keyboard.press('Escape');
      await page.evaluate(left => {
        const app = StripeMaker, sheet = app.sheets.selected;
        app.settings.set('leftHandTraffic', left);
        sheet.inchesPerPixel = 4;
        sheet.view = { scale: 1, x: 0, y: 0, fitted: false };
        sheet.roads = [{ id: 1, lanes: 1, laneWidth: 12, ends: [{ joint: 1, sign: 1, length: null }, { joint: 2, sign: 1, length: null }] }];
        sheet.joints = [{ id: 1, x: 1000, y: 400, root: 1, dir: { x: 1, y: 0 }, links: [] }, { id: 2, x: 1450, y: 400, root: 1, dir: { x: 1, y: 0 }, links: [] }];
        app.sheets.zoomBy(1);
        app.roadEditor.focusRoad(null);
        app.showEditor('elementsEditor');
        app.roadEditor.render();
        app.history.rebase();
      }, left);
    };
    const addRoad = () => page.locator('#addRoad').evaluate(button => button.click());
    const drawing = () => page.locator('#addRoad').getAttribute('aria-pressed');
    const mapPoint = point => page.evaluate(point => {
      const stage = document.getElementById('previewStage').getBoundingClientRect();
      const screen = StripeMaker.sheets.toScreen(point);
      return { x:stage.left + screen.x, y:stage.top + screen.y };
    }, point);
    const click = async (point, double = false) => {
      const {x,y} = await mapPoint(point);
      if (double) await page.mouse.dblclick(x,y);
      else await page.mouse.click(x,y);
    };
    const state = () => page.evaluate(() => {
      const {roads,joints}=StripeMaker.sheets.selected;
      return {roads,joints};
    });

    for (const left of [false,true]) {
      await reset(left);
      const end = left ? 0 : 1;
      const first = left ? { x:1450, y:220 } : { x:775, y:650 };
      const nearLane = left ? { x:1450, y:394 } : { x:1000, y:406 };
      const nearEdge = { x:left ? 1350 : 1200, y:420 };
      await addRoad();
      await click(first);
      await page.keyboard.down('Shift');
      assert.equal((await state()).roads.length,1,'pressing Shift alone leaves the drawing unchanged');
      await click(nearLane);
      assert.equal(await drawing(),'true','Shift-click near a lane keeps drawing');
      await click(nearEdge,true);
      await page.keyboard.up('Shift');
      assert.equal(await drawing(),'true','a Shift-double-click places one node and keeps drawing');
      let {roads,joints} = await state();
      assert.equal(roads.length,3,'two intermediate nodes create two sections');
      assert.deepEqual(roads[0].ends.map(end => end.joint),[1,2],'the nearby road remains separate');
      for (const [i,point] of [nearLane,nearEdge].entries()) {
        const joint = joints.find(joint => joint.id === roads[i+1].ends[end].joint);
        assert(Math.hypot(joint.x-point.x,joint.y-point.y)<1,
          `the intermediate node at (${joint.x}, ${joint.y}) should use the pointer at (${point.x}, ${point.y})`);
      }
      assert.equal(roads[1].ends[end].joint,roads[2].ends[1-end].joint,'the two sections share their intermediate joint');
      await click({x:1300,y:650},true);
      assert.equal(await drawing(),'false','a plain double-click finishes the chain');
      await page.locator('#undoButton').click();
      assert.equal((await state()).roads.length,3);
      await page.locator('#redoButton').click();
      assert.equal((await state()).roads.length,4);

      await reset(left);
      await addRoad();
      await click(first);
      await click(nearLane);
      assert.equal(await drawing(),'false','a plain click still snaps to the nearby lane and finishes');
      ({roads,joints} = await state());
      assert.equal(roads.length,2);
      assert(joints.some(joint => joint.links.some(link => [link.a,link.b].includes(1) && [link.a,link.b].includes(2))));

      await reset(left);
      await page.locator(`.roadNode[data-road="1"][data-end="${end === 0 ? 1 : 0}"]`).click({button:'right'});
      await page.getByRole('menuitem',{name:'Draw Road Into Here',exact:true}).click();
      await page.keyboard.down('Shift');
      await click({x:850,y:570});
      await click({x:780,y:650});
      await page.keyboard.up('Shift');
      assert.equal(await drawing(),'true','intermediate nodes also extend a road drawn backward from a destination');
      ({roads} = await state());
      assert.equal(roads.length,3);
      assert.equal(roads[2].ends[end].joint,roads[1].ends[1-end].joint,'the backward chain has a shared joint');
      await page.keyboard.press('Escape');
      assert.equal(await drawing(),'false');
    }
    assert.deepEqual(errors,[]);
    console.log('Passed Shift-click intermediate nodes, ordinary snapping and completion, reverse drawing, and undo/redo.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
