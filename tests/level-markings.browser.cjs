const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1850, height: 1150 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.STRIPEMAKER_URL || pathToFileURL(resolve(__dirname, '../index.html')).href);
    await page.waitForFunction(() => StripeMaker.sheets.ready);
    await page.locator('#blankSheet').evaluate(button => button.click());
    await page.waitForFunction(() => StripeMaker.sheets.selected?.inchesPerPixel);

    const setSheet = state => page.evaluate(state => {
      const app = StripeMaker, sheet = app.sheets.selected;
      const road = ({ id, points, width = 12, lanes = 2, shoulders, tapers, laneWidths, sign = 1 }) => ({
        id, lanes, laneWidth: width, shoulders, tapers, perLaneWidths: Boolean(laneWidths), laneWidths, ends: points.map(joint => ({ joint, sign })),
      });
      Object.assign(sheet, { inchesPerPixel: 4, roads: state.roads.map(road), joints: state.joints.map(([id,x,y,root,links = [],dir = null]) =>
        ({ id,x,y,root,links,dir })), bridges: state.bridges ?? [], medians: state.medians ?? [],
        markings: state.markings ?? [], intersections: [], gores: state.gores ?? [], lines: [] });
      sheet.view = { scale: 1, x: 0, y: 0, fitted: false };
      app.sheets.zoomBy(1);
      app.roadEditor.render();
      app.history.rebase();
    }, state);
    const xy = point => page.evaluate(([x,y]) => {
      const box = document.querySelector('#previewStage').getBoundingClientRect();
      const p = StripeMaker.sheets.toScreen({ x, y });
      return [box.left + p.x, box.top + p.y];
    }, point);
    const dashPaths = () => page.evaluate(() => [...document.querySelectorAll('.roadLayer .roadMarking[stroke-dasharray]')]
      .map(path => ({ dash: path.getAttribute('stroke-dasharray'), x: Number(/^M(-?[\d.]+)/.exec(path.getAttribute('d'))?.[1]) })));
    await setSheet({
      roads: [{ id:1, points:[1,2], lanes:3, tapers:{'0:0':{mode:'taper',length:100},'1:2':{mode:'taper',length:100}} }],
      joints: [[1,350,430,1],[2,1350,430,1]],
    });
    const paths = await dashPaths();
    assert(paths.some(p => p.dash.split(' ').map(Number).join(' ') === '9 27' && p.x > 1000), JSON.stringify(paths));
    assert.equal(paths.filter(p => p.x < 400).length, 1, 'the divider in the lane-add section is blank');
    assert(await page.evaluate(() => StripeMaker.settings.get('alignLaneDashes')));
    await page.evaluate(() => StripeMaker.settings.set('alignLaneDashes', false));
    await page.reload();
    await page.waitForFunction(() => StripeMaker.sheets.ready);
    assert.equal(await page.evaluate(() => StripeMaker.settings.get('alignLaneDashes')), false);
    await page.evaluate(() => StripeMaker.settings.set('alignLaneDashes', true));

    await setSheet({
      roads: [{id:1,points:[1,2],lanes:1},{id:2,points:[1,3],lanes:1},
        {id:3,points:[2,4],lanes:1},{id:4,points:[3,5],lanes:1}],
      joints: [[1,320,420,1,[{a:1,ai:'R',b:2,bi:'L'}]],[2,670,420,1,[{a:1,ai:0,b:3,bi:0}]],
        [3,670,510,2,[{a:2,ai:0,b:4,bi:0}]], [4,1300,420,3], [5,1300,600,4]],
      gores: [{key:'1:0|2:0',length:380,spacing:20}],
    });
    const goreReach = await page.evaluate(() => {
      const app = StripeMaker, sheet = app.sheets.selected;
      for (const joint of sheet.joints.slice(0, 3)) joint.dir = { x:1, y:0 };
      app.roadEditor.render();
      return Math.max(...app.roadEditor.paintedGoreEdges(sheet).flatMap(edge => edge.map(p => p.x)));
    });
    assert(goreReach > 1000, 'the painted gore follows continuing roads past the first nodes');

    await setSheet({
      roads: [{id:1,points:[1,2],shoulders:{right:7,surface:'concrete'}},
        {id:2,points:[4,3],shoulders:{right:6,surface:'concrete'}},
        {id:3,points:[5,6],shoulders:{right:7,surface:'concrete'}},
        {id:4,points:[7,8]}],
      joints: [[1,260,520,1],[2,850,520,1],[3,260,445,2],[4,850,445,2],
        [5,865,520,3],[6,1360,520,3],[7,610,190,4],[8,610,980,4]],
      bridges: [{id:'deck',span:'deck',road:1,from:.2,to:.78,level:2,skew:0}],
      medians: [{id:1,type:'concrete',points:[{x:480,y:479},{x:700,y:479},{x:700,y:484},{x:480,y:484}]}],
      markings: [{id:'cw',type:'crosswalk',width:8,a:{x:560,y:580,on:{road:1,side:'R',f:.5}},b:{x:560,y:495}}],
    });
    assert.equal(await page.locator('.bridgeCenterline').count(), 2);
    assert(await page.locator('.bridgeFloor path[fill="#ceccc5"]').count() > 0);
    assert(await page.locator('.bridge path[fill="#bdbbb4"]').count() > 0, 'median is carried on the deck');
    const crosswalk = await page.evaluate(() => {
      const app = StripeMaker, sheet = app.sheets.selected, solved = app.roadEditor.solve(sheet);
      const cuts = app.markings.crosswalkCuts(sheet, solved);
      return { level:cuts[0].level, cross:app.markings.crosswalkEnds(sheet, solved)[0],
        upper:app.markings.cutsForRoad(sheet,cuts,1).length, lower:app.markings.cutsForRoad(sheet,cuts,4).length };
    });
    assert.equal(crosswalk.level, 2);
    assert.equal(crosswalk.upper, 1);
    assert.equal(crosswalk.lower, 0);
    assert.equal(crosswalk.cross.y, 579, 'crosswalk ends at the concrete shoulder');

    await page.evaluate(() => StripeMaker.showEditor('elementsEditor'));
    await page.mouse.click(...await xy([610,520]), { button:'right' });
    assert.equal(await page.getByRole('menuitem', { name:'Make Intersection', exact:true }).count(), 0);
    await page.keyboard.press('Escape');

    await page.evaluate(() => StripeMaker.showEditor('levelsEditor'));
    await page.mouse.click(...await xy([550,520]));
    const handle = page.locator('.levelOverlay button[data-end="to"]');
    await handle.waitFor();
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(...await xy([1150,520]), { steps: 12 });
    await page.mouse.up();
    assert(await page.evaluate(() => StripeMaker.sheets.selected.bridges.some(b => b.road === 3 && b.span === 'deck' && b.to > .45)),
      'a bridge end can extend onto another road past the gap');
    assert(await page.locator('.bridgeJoin').count() > 0);

    await setSheet({
      roads: [{id:1,points:[1,2],shoulders:{left:4,right:7,surface:'concrete'}},
        {id:2,points:[3,4],shoulders:{left:3,right:5}}],
      joints: [[1,230,560,1],[2,1370,560,1],[3,730,155,2],[4,730,1010,2]],
      bridges: [{id:'a',road:1,from:.12,to:.88,level:2,skew:0},{id:'b',road:2,from:.15,to:.85,level:2,skew:0}],
    });
    await page.evaluate(() => StripeMaker.showEditor('elementsEditor'));
    await page.mouse.click(...await xy([730,560]), { button:'right' });
    await page.getByRole('menuitem', { name:'Make Intersection', exact:true }).click();
    const level = await page.evaluate(() => StripeMaker.sheets.selected.intersections[0]?.level);
    assert.equal(level, 2);
    assert(await page.locator('.bridgeShoulders [data-intersection-shoulder="concrete"]').count() > 0);
    assert.equal(await page.locator('[data-intersection-shoulder="asphalt"]').count(), 0);
    await page.evaluate(() => {
      const { roadEditor, sheets } = StripeMaker;
      sheets.selected.bridges = [];
      sheets.selected.intersections[0].level = 1;
      roadEditor.render();
    });
    assert(await page.locator('.roadPavement [data-intersection-shoulder="concrete"]').count() > 0);
    assert(await page.locator('.roadPavement [data-intersection-shoulder="asphalt"]').count() > 0);

    await setSheet({
      roads: [{id:1,points:[1,2]}, {id:2,points:[2,1],sign:-1,shoulders:{right:8}},
        {id:3,points:[3,1],sign:-1,lanes:1,shoulders:{right:5}}],
      joints: [[1,260,520,1,[{a:1,ai:0,b:2,bi:0,pair:true},{a:2,ai:'R',b:3,bi:'L'}],{x:1,y:0}],
        [2,1360,520,1,[{a:1,ai:0,b:2,bi:0,pair:true}],{x:1,y:0}],
        [3,1300,335,3,[],{x:1,y:0}]],
      bridges: [{id:'span',road:1,from:0,to:.7,level:2,skew:0}],
    });
    const ramp = await page.evaluate(() => {
      const { roadEditor, sheets, levels } = StripeMaker, sheet = sheets.selected;
      const track = roadEditor.laneTracks(sheet).find(t => t.road === 3);
      const at = track.line.at(-7);
      const colors = [...document.querySelectorAll('.bridgeShoulders path[data-road="3"]')].map(node => node.getAttribute('fill'));
      return { level:levels.levelAt(sheet, at, 3), levelsAway:levels.levelAt(sheet, track.line[0], 3), colors };
    });
    assert.equal(ramp.level, 2, 'a ramp attached to the opposing carriageway is carried where it shares the deck');
    assert.equal(ramp.levelsAway, 1);
    assert(ramp.colors.includes('#ceccc5'), 'the ramp shoulder is concrete on the deck');
    await setSheet({
      roads: [{ id:1, points:[1,2], shoulders:{left:8,right:8} },
        { id:2, points:[3,4], lanes:3, laneWidths:{0:10,1:11,2:12}, shoulders:{right:8,surface:'concrete'} },
        { id:3, points:[5,6], width:9, lanes:3 }],
      joints: [[1,700,240,1],[2,700,950,1],[3,280,520,2],[4,1330,520,2],
        [5,290,850,3,[],{x:.8,y:.6}],[6,1300,850,3,[],{x:.8,y:-.6}]],
      bridges: [{id:'vertical',road:1,from:.15,to:.85,level:2,skew:0},
        {id:'horizontal',road:2,from:.18,to:.86,level:2,skew:0},
        {id:'curve',road:3,from:.12,to:.88,level:2,skew:0}],
    });
    const paint = await page.evaluate(async () => {
      const found = [...document.querySelectorAll('.bridge .roadMarking')];
      const color = (p, value) => p.getAttribute('stroke') === value;
      const dash = found.filter(p => color(p, '#ffffff') && p.hasAttribute('stroke-dasharray'));
      const dashSizes = dash.map(p => p.getAttribute('stroke-dasharray').split(' ').map(Number));
      const curvedWhite = found.filter(p => p.hasAttribute('data-aligned-skip'));
      const curvedBlack = found.filter(p => p.classList.contains('bridgeContrast'));
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '1500');
      svg.setAttribute('height', '1000');
      svg.append(...[...document.querySelectorAll('.roadPavement [data-shoulder], .bridgeFloors')].map(node => node.cloneNode(true)));
      const img = new Image();
      img.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 1500;
      canvas.height = 1000;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const pixel = (x,y) => Array.from(ctx.getImageData(x,y,1,1).data.slice(0,3));
      return { dashSizes, curvedWhite:curvedWhite.length, curvedBlack:curvedBlack.length,
        outlined:curvedWhite.some(p => p.previousElementSibling?.getAttribute('d') === p.getAttribute('d')),
        tailsShareEndpoint:curvedBlack.some(p => curvedWhite.some(w => p.getAttribute('d').startsWith('M' + w.getAttribute('d').split('L').at(-1)))),
        overlap:pixel(690,580), shoulder:pixel(850,580), approach:pixel(320,580) };
    });
    assert(paint.dashSizes.some(([on, off]) => on === 27 && off === 81), '10 ft lanes use 9–27 ft dashes');
    assert(paint.dashSizes.some(([on, off]) => on === 30 && off === 90), 'wider lanes use 10–30 ft dashes');
    assert(paint.curvedWhite > 0 && paint.curvedBlack > 0 && paint.tailsShareEndpoint && !paint.outlined,
      'curved skip lines have matching black tails');
    assert.deepEqual(paint.overlap, [189,187,180], 'another road covers the shoulder at the same level');
    assert.deepEqual(paint.shoulder, [206,204,197], 'bridge shoulders are bright concrete');
    const asphalt = await page.evaluate(() => StripeMaker.roadEditor.shoulderStyle('asphalt').slice(1).match(/../g).map(hex => parseInt(hex, 16)));
    assert.deepEqual(paint.approach, asphalt, 'approach shoulders use asphalt');
    await page.evaluate(() => StripeMaker.settings.set('autoContrast', false));
    assert.equal(await page.locator('.bridge .bridgeContrast').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS taper striping, persistent dash alignment, deck centerline and medians, level-safe crosswalk cuts, bridge extension, elevated intersections, bridge shoulder stacking and contrast on narrow and curved lanes.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
