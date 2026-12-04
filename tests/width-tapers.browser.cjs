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
    await page.goto(process.env.STRIPEMAKER_URL || pathToFileURL(resolve(__dirname, '../index.html')).href);
    await page.waitForFunction(() => StripeMaker.sheets.ready);
    await page.locator('#blankSheet').evaluate(button => button.click());
    await page.waitForFunction(() => StripeMaker.sheets.selected?.inchesPerPixel);

    const fixture = (twoWay, extraLane = false) => page.evaluate(({ twoWay, extraLane }) => {
      const app = StripeMaker, sheet = app.sheets.selected;
      const makeRoad = (id, lanes, laneWidth, left, right, start, end, sign = 1) => ({
        id, lanes, laneWidth, shoulders: { left, right }, ends: [{ joint: start, sign }, { joint: end, sign }],
      });
      sheet.inchesPerPixel = 4;
      sheet.autoTapers = extraLane;
      sheet.view = { scale: 1, x: 0, y: 0, fitted: false };
      sheet.roads = [
        makeRoad(1, 2, 10, twoWay ? 0 : 6, 10, 1, 2),
        makeRoad(2, extraLane ? 3 : 2, 16, 0, 4, 2, 3),
      ];
      const links = [{ a: 1, ai: 0, b: 2, bi: 0, feed: true }];
      sheet.joints = [350, 780, 1280].map((x, i) => ({
        id: i + 1, x, y: 540, dir: { x: 1, y: 0 }, root: i < 2 ? 1 : 2, links: i === 1 ? links : [],
      }));
      if (twoWay) {
        sheet.roads.push(makeRoad(3, 2, 12, 0, 11, 2, 1, -1), makeRoad(4, 2, 18, 0, 3, 3, 2, -1));
        const pair = (a, b) => ({ a, ai: 0, b, bi: 0, pair: true, median: 4 });
        links.push(pair(1, 3), pair(2, 4));
        sheet.joints[0].links.push(pair(1, 3));
        sheet.joints[2].links.push(pair(2, 4));
      }
      app.sheets.zoomBy(1);
      app.roadEditor.focusRoad(null);
      app.history.rebase();
    }, { twoWay, extraLane });

    const geometry = () => page.evaluate(() => {
      const app = StripeMaker, sheet = app.sheets.selected, section = app.roadEditor.crossSection(sheet);
      const tracks = app.roadEditor.laneTracks(sheet);
      return sheet.roads.map(road => {
        const { left, right } = section(road);
        const track = tracks.find(t => t.road === road.id);
        return { road, left, right, laneEdges: track.markingEdges };
      });
    });
    const join = (incoming, outgoing, checkLanes = true) => {
      const meets = (a, b) => assert(Math.hypot(a.at(-1).x - b[0].x, a.at(-1).y - b[0].y) < 0.001,
        `Edges should meet: ${JSON.stringify(a.at(-1))} and ${JSON.stringify(b[0])}`);
      meets(incoming.left, outgoing.left);
      meets(incoming.right, outgoing.right);
      if (checkLanes) {
        assert.equal(incoming.laneEdges.length, outgoing.laneEdges.length);
        incoming.laneEdges.forEach((edge, lane) => meets(edge, outgoing.laneEdges[lane]));
      }
    };
    const widthAtSample = (item, edge, i) => Math.abs(item[edge][i].y - item.laneEdges[edge === 'left' ? 0 : item.laneEdges.length - 1][i].y);

    await fixture(false);
    let [a, b] = await geometry();
    join(a, b);
    const mid = Math.floor(a.right.length * .75);
    const samples = [0, mid, a.right.length - 1].map(i => widthAtSample(a, 'right', i));
    assert(samples[0] > samples[1] && samples[1] > samples[2], 'the wider shoulder tapers along the road');
    const drawnBand = page.locator('[data-shoulder="1:R"]');
    assert.equal(await drawnBand.count(), 1);
    const edgeBeforeCut = a.right;
    const i = Math.floor(a.right.length * .8);
    const cut = await page.evaluate(point => {
      const app = StripeMaker;
      app.roadEditor.focusRoad(app.sheets.selected.roads[0]);
      const screen = app.sheets.toScreen(point), stage = document.querySelector('#previewStage').getBoundingClientRect();
      return [screen.x + stage.left, screen.y + stage.top];
    }, a.laneEdges[1][i]);
    await page.mouse.dblclick(...cut);
    let parts = await geometry();
    assert.equal(parts.length, 3, 'cut the tapered road');
    const [first, nextRoad, tail] = parts;
    join(first, tail);
    join(tail, nextRoad);
    assert(first.road.shoulderProfiles?.R && tail.road.shoulderProfiles?.R);
    const originalAt = x => {
      const j = edgeBeforeCut.findIndex(point => point.x >= x);
      if (j <= 0) return edgeBeforeCut[0].y;
      const from = edgeBeforeCut[j - 1], to = edgeBeforeCut[j];
      return from.y + (to.y - from.y) * (x - from.x) / (to.x - from.x);
    };
    for (const point of [...first.right, ...tail.right]) {
      assert(Math.abs(point.y - originalAt(point.x)) < .06, 'cutting preserves the rendered shoulder edge');
    }
    await page.evaluate(() => StripeMaker.sheets.flush());
    await page.reload();
    await page.waitForFunction(() => StripeMaker.sheets.ready && StripeMaker.sheets.selected?.roads.length === 3);
    assert.deepEqual(await geometry(), parts, 'the tapered shoulder survives reloading the sheet');

    await fixture(false, true);
    [a, b] = await geometry();
    join(a, b, false);
    await fixture(true);
    const [forward, next, reverse, previous] = await geometry();
    join(forward, next);
    join(previous, reverse);
    assert.deepEqual(errors, []);
    console.log('PASS joined lane lines, shoulder edges, lane additions, cuts, reload, and both directions of a two-way road.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
