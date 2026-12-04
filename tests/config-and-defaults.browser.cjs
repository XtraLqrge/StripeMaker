const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const selectChoice = require('./select-choice.cjs');

const roadway = {
  inchesPerPixel: 4,
  roads: [
    { id: 1, lanes: 1, laneWidth: 12, ends: [{ joint: 1, sign: 1, length: 500 }, { joint: 2, sign: 1, length: 500 }] },
    { id: 2, lanes: 1, laneWidth: 12, ends: [{ joint: 1, sign: 1, length: 580 }, { joint: 2, sign: 1, length: 580 }] },
  ],
  joints: [
    { id: 1, x: 1100, y: 200, dir: { x: -1, y: 0 }, root: 1, links: [{ a: 1, ai: 'R', b: 2, bi: 'L' }] },
    { id: 2, x: 1100, y: 850, dir: { x: 1, y: 0 }, root: 1, links: [{ a: 1, ai: 'R', b: 2, bi: 'L' }] },
  ],
};

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.goto(process.env.STRIPEMAKER_URL || pathToFileURL(resolve(__dirname, '../index.html')).href);
    await page.waitForFunction(() => StripeMaker.sheets.ready);
    const find = id => page.locator(`#${id}`);
    const choose = (id, value) => selectChoice(find(id), value);
    const click = id => find(id).click();
    const position = () => find('configBar').getAttribute('data-position');
    assert.equal(await position(), 'right');
    for (const id of ['settings', 'download', 'darkMode', 'helpButton']) {
      assert(await find(id).locator('.configLabel').isVisible());
    }
    assert.deepEqual(await page.locator('#configBar .historyBar > button').evaluateAll(buttons => buttons.map(button => button.id)), ['select', 'undoButton', 'redoButton', 'clearAll']);
    assert.match(await find('settings').evaluate(button => getComputedStyle(button).fontFamily), /^Inter/);

    await click('settings');
    for (const value of ['top', 'bottom']) {
      await choose('configBarPosition', value);
      assert.equal(await position(), value);
      assert(await find('settingsMenu').isVisible());
      assert(await find('helpButton').locator('.configLabel').isHidden());
      const bounds = await find('helpButton').boundingBox();
      assert(Math.abs(bounds.width - bounds.height) < 1);
      const toolbar = await find('configBar').boundingBox(), menu = await find('settingsMenu').boundingBox();
      assert(value === 'top' ? toolbar.y + toolbar.height <= menu.y : menu.y + menu.height <= toolbar.y);
    }
    await page.reload();
    assert.equal(await position(), 'bottom');
    await click('settings');
    await choose('configBarPosition', 'right');
    assert.equal(await position(), 'right');
    assert((await find('settingsMenu').boundingBox()).x < (await find('configBar').boundingBox()).x);
    await find('settingsGeneralTab').focus();
    await page.keyboard.press('End');
    assert(await find('settingsShortcutsPage').isVisible());
    assert((await find('shortcutList').locator('input').count()) > 0);
    await page.keyboard.press('ArrowLeft');
    assert(await find('settingsDefaultsPage').isVisible());
    await choose('defaultLateralType', 'word');
    await find('markingText').fill('SCHOOL');
    await find('markingSpacingValue').fill('125');
    await find('markingSpacingValue').blur();
    await choose('defaultLateralType', 'crosswalk');
    await find('markingEnhanced').check();
    await choose('markingCrosswalkColor', 'yellow');
    await choose('defaultLateralType', 'word');
    assert.equal(await find('markingText').inputValue(), 'SCHOOL');
    assert.equal(await find('markingSpacingValue').inputValue(), '125');

    await choose('settingsDefaultGroup', 'gore');
    await find('defaultGoreSpacing').fill('35');
    await find('defaultGoreSpacing').blur();
    await choose('defaultGorePattern', 'diagonal');
    await choose('defaultGoreLean', 'left');
    await page.reload();
    await page.waitForFunction(() => StripeMaker.sheets.ready);
    assert.equal(await page.evaluate(() => StripeMaker.markings.diagnostics().draft.text), 'SCHOOL');
    assert.equal(await page.evaluate(() => StripeMaker.markings.diagnostics().draft.spacing), 125);
    assert.deepEqual(await page.evaluate(() => StripeMaker.settings.get('goreMarkingDefaults')), { spacing: 35, whitePattern: 'diagonal', lean: 'left' });

    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1600; canvas.height = 1200;
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await find('sheetFile').setInputFiles({ name: 'Defaults.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction(() => StripeMaker.sheets.selected);
    await page.evaluate(fixture => {
      const app = StripeMaker, sheet = app.sheets.selected;
      Object.assign(sheet, fixture);
      sheet.gores = [{ key: '1:1|2:1', length: 20, spacing: 20 }];
      app.showEditor('elementsEditor');
      app.roadEditor.render();
      app.history.rebase();
      document.dispatchEvent(new Event('sheetchange'));
    }, roadway);
    const goreHandle = page.locator('.goreHandle[data-gore="1:0|2:0"]');
    await goreHandle.focus();
    await page.keyboard.press('Shift+ArrowRight');
    const gores = await page.evaluate(() => StripeMaker.sheets.selected.gores);
    assert.equal(gores.find(gore => gore.key === '1:1|2:1').spacing, 20);
    const newGore = gores.find(gore => gore.key === '1:0|2:0');
    assert(newGore.length > 0);
    assert.deepEqual([newGore.spacing, newGore.whitePattern, newGore.lean], [35, 'diagonal', 'left']);

    // Use the horizontal layout for a placement point near the right edge.
    await page.evaluate(() => StripeMaker.settings.set('configBarPosition', 'bottom'));
    await page.locator('[data-editor="markingsEditor"]').click();
    const markingPoint = await page.evaluate(() => {
      const stage = document.getElementById('previewStage').getBoundingClientRect();
      const track = StripeMaker.roadEditor.laneTracks(StripeMaker.sheets.selected)[0];
      const i = Math.floor(track.line.length / 2);
      const point = track.line[i], after = track.line[i + 1];
      const dx = after.x - point.x, dy = after.y - point.y, length = Math.hypot(dx, dy);
      const edges = track.laneBounds?.[i]?.[0] ?? track.bounds[i];
      const lateral = (edges[0] + edges[1]) / 2;
      const mark = StripeMaker.sheets.toScreen({ x: point.x - dy / length * lateral, y: point.y + dx / length * lateral });
      return { x:stage.left + mark.x, y:stage.top + mark.y };
    });
    await page.mouse.click(markingPoint.x, markingPoint.y);
    const marking = await page.evaluate(() => StripeMaker.sheets.selected.markings[0]);
    assert.equal(marking.type, 'word');
    assert.equal(marking.text, 'SCHOOL');
    assert.equal(marking.repeat.spacing, 125);

    await click('settings');
    await click('settingsDefaultsTab');
    await click('resetLateralDefaults');
    assert.equal(await page.evaluate(() => StripeMaker.markings.diagnostics().draft.type), 'through');
    assert.equal(await page.evaluate(() => StripeMaker.sheets.selected.markings[0].text), 'SCHOOL');
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 390, height: 740 });
    await page.evaluate(() => StripeMaker.settings.set('configBarPosition', 'right'));
    await click('settings');
    assert(await find('settingsMenu').isVisible());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log('Passed toolbar positions, settings tabs, persistent lateral and gore presets, and new marking placement.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
