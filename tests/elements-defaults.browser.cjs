const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const choose = require('./select-choice.cjs');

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
    await page.evaluate(() => StripeMaker.sheets.flush());

    const openElements = () => page.evaluate(() => StripeMaker.showEditor('elementsEditor'));
    const field = id => page.locator('#' + id);
    const add = id => field(id).evaluate(button => button.click());
    const inputs = {
      roadLanes: '2', roadOpposite: '1', roadLaneWidth: '11.5', roadMedian: '6',
      roadShoulderLeft: '4.5', roadShoulderRight: '9', roadShoulderSurface: 'concrete',
    };
    await openElements();
    for (const [id, value] of Object.entries(inputs)) {
      if (id === 'roadShoulderSurface') await choose(field(id), value);
      else await field(id).fill(value);
    }
    await field('independentCurves').check();
    await field('perLaneWidths').check();

    await add('addMedian');
    await choose(field('medianType'), 'concrete');
    await field('medianPadding').fill('6');
    await field('medianPadding').blur();
    await page.keyboard.press('Escape');
    await add('addPavement');
    assert.equal(await field('medianType').inputValue(), 'pavement');
    await page.keyboard.press('Escape');

    await add('addSidewalk');
    await choose(field('sidewalkType'), 'path');
    await field('sidewalkWidth').fill('14');
    await page.keyboard.press('Escape');
    await field('autoTapers').check();
    await page.reload();
    await page.waitForFunction(() => StripeMaker.sheets.ready && StripeMaker.sheets.selected);
    await openElements();
    for (const [id, value] of Object.entries(inputs)) assert.equal(await field(id).inputValue(), value, id);
    for (const id of ['independentCurves', 'perLaneWidths', 'autoTapers']) {
      assert(await field(id).isChecked(), id + ' stays checked after reloading');
    }

    await add('addMedian');
    assert.equal(await field('medianType').inputValue(), 'concrete');
    assert.equal(await field('medianPadding').inputValue(), '6');
    await page.keyboard.press('Escape');
    await add('addSidewalk');
    assert.equal(await field('sidewalkType').inputValue(), 'path');
    assert.equal(await field('sidewalkWidth').inputValue(), '14');
    await page.keyboard.press('Escape');

    await page.evaluate(() => {
      const { sheets, roadEditor } = StripeMaker;
      sheets.selected.inchesPerPixel = 4;
      sheets.selected.view = { scale: 1, x: 0, y: 0, fitted: false };
      sheets.zoomBy(1);
      roadEditor.render();
    });
    const coordinates = y => page.evaluate(y => {
      const stage = document.querySelector('#previewStage').getBoundingClientRect();
      return [700, 1100].map(x => {
        const point = StripeMaker.sheets.toScreen({ x, y });
        return [point.x + stage.left, point.y + stage.top];
      });
    }, y);
    const preview = page.locator('.roadShoulder.preview');
    const boxes = locator => locator.evaluateAll(elements => elements.map(element => {
      const { y, height } = element.getBBox();
      return [Math.round(y * 10) / 10, Math.round(height * 10) / 10, element.getAttribute('fill')];
    }).sort((a, b) => a[0] - b[0]));
    for (const twoWay of [false, true]) {
      await page.evaluate(() => StripeMaker.roadEditor.focusRoad(null));
      await field('roadOpposite').fill(twoWay ? '1' : '0');
      const [start, end] = await coordinates(twoWay ? 650 : 350);
      await add('addRoad');
      await page.mouse.click(...start);
      await page.mouse.move(...end);
      await page.waitForFunction(() => document.querySelectorAll('.roadShoulder.preview').length === 2);
      const predicted = await boxes(preview);
      assert.deepEqual(predicted.map(box => box[1]), [13.5, 27], 'both preview widths reflect the entered feet');
      assert(predicted.every(box => box[2] === '#ceccc5'), 'the preview uses the concrete shoulder fill');
      await page.mouse.click(...end);
      await page.keyboard.press('Escape');
      const id = twoWay ? 2 : 1;
      const painted = page.locator(`[data-shoulder^="${id}:"], [data-shoulder^="${id + Number(twoWay)}:"]`);
      const actual = await boxes(painted);
      assert.deepEqual(predicted, actual, 'preview shoulders match the committed position and widths');
      assert.equal(await preview.count(), 0);
    }

    await add('addSidewalk');
    const [start, end] = await coordinates(850);
    await page.mouse.click(...start);
    await page.mouse.move(...end);
    await page.waitForFunction(() => document.querySelector('[data-sidewalk="path"]'));
    assert.equal(await preview.count(), 0, 'sidewalk previews never inherit road shoulders');
    await page.keyboard.press('Escape');

    await add('addPavement');
    const top = await coordinates(850), bottom = await coordinates(950);
    for (const corner of [...top, ...bottom.reverse()]) await page.mouse.click(...corner);
    await add('addPavement');
    const pavement = await page.evaluate(() => StripeMaker.sheets.selected.medians.at(-1));
    assert(pavement?.drivable && pavement.points.length === 4, 'extra pavement still draws as a drivable area');
    await add('addMedian');
    assert.equal(await field('medianType').inputValue(), 'concrete', 'extra pavement keeps the median surface preference');
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
    console.log('PASS Elements preferences across reload and one-way/two-way shoulder previews.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
