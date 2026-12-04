/* App-wide settings (the Settings popover), kept in this browser like
   SignalMaker's project storage. They apply to every sheet and aren't undo steps. */
(() => {
  const KEY = 'stripemaker-settings-v1';
  // Drawing opacity and sign leader arrow thickness (percent), the highest level drawn (0: all), and
  // black contrast for markings on elevated levels (concrete bridge decks).
  const defaults = { drawingOpacity: 100, pavementDarkness: 77, signArrowWeight: 100, hideLevelsAbove: 0, autoContrast: true, leftHandTraffic: false, simulationTemperature: 40, simulationPlaybackRate: 1, simulationOverlay: 'none', simulationOverlays: [], keybindMode: 'all', scrollWheelMode: 'auto', configBarPosition: 'right', lateralMarkingDefaults: { type: 'through', profiles: {} }, goreMarkingDefaults: { spacing: 20, whitePattern: 'chevron', lean: 'right' } };
  const positions = ['right', 'bottom', 'top'];
  defaults.alignLaneDashes = true;
  const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
  const markingType = value => typeof value === 'string' && /^[a-z][a-z0-9_-]{0,79}$/i.test(value);
  const numberFields = { gap:[32,80], spacing:[10,500], width:[6,30], extent:[10,500], count:[2,100], tableWidth:[6,30], barSpacing:[0.5,30], barAngle:[-90,90] };
  const booleanFields = ['contrast', 'all', 'dot', 'fishhook', 'enhanced', 'hideTransverse', 'evenBars', 'forceBars', 'aesthetic'];
  const options = {
    size:['arterial','limited'], speed:['fast','slow'], contrastStyle:['border','block'],
    message:['doNotBlock','keepClear'], tone:['brick','rust','brown','burgundy','clay','tan','custom'],
    crosswalkColor:['white','yellow'], barStyle:['single','pair'],
  };
  function lateralProfile(value) {
    if (!isRecord(value)) return {};
    const profile = {};
    for (const [key, [min,max]] of Object.entries(numberFields)) {
      const number = value[key];
      if (Number.isFinite(number) && number >= min && number <= max) profile[key] = number;
    }
    for (const key of booleanFields) if (typeof value[key] === 'boolean') profile[key] = value[key];
    for (const [key, choices] of Object.entries(options)) if (choices.includes(value[key])) profile[key] = value[key];
    if (typeof value.text === 'string') profile.text = value.text.slice(0,500);
    if (typeof value.route === 'string' && /^\d{1,4}$/.test(value.route)) profile.route = value.route;
    if (markingType(value.variant) && value.variant !== 'image') profile.variant = value.variant;
    if (typeof value.aestheticColor === 'string' && /^#[0-9a-f]{6}$/i.test(value.aestheticColor)) profile.aestheticColor = value.aestheticColor;
    return profile;
  }
  function lateralDefaults(value) {
    const source = isRecord(value?.profiles) ? value.profiles : {};
    return {
      type: markingType(value?.type) ? value.type : defaults.lateralMarkingDefaults.type,
      profiles: Object.fromEntries(Object.entries(source).filter(([key]) => markingType(key)).map(([key,profile]) => [key,lateralProfile(profile)])),
    };
  }
  function goreDefaults(value) {
    const stock = defaults.goreMarkingDefaults;
    return {
      spacing: Number.isFinite(value?.spacing) && value.spacing >= 10 && value.spacing <= 40 ? value.spacing : stock.spacing,
      whitePattern: value?.whitePattern === 'diagonal' ? 'diagonal' : stock.whitePattern,
      lean: value?.lean === 'left' ? 'left' : stock.lean,
    };
  }
  let values = { ...defaults };
  let stored={};
  try { stored=JSON.parse(localStorage.getItem(KEY)??'{}')??{};Object.assign(values,stored); } catch {}
  if (!positions.includes(values.configBarPosition)) values.configBarPosition = defaults.configBarPosition;
  values.lateralMarkingDefaults = lateralDefaults(values.lateralMarkingDefaults);
  values.goreMarkingDefaults = goreDefaults(values.goreMarkingDefaults);
  const validScrollMode=value=>['auto','zoom','pan'].includes(value);
  if(!validScrollMode(values.scrollWheelMode))values.scrollWheelMode=defaults.scrollWheelMode;
  const validArrowWeight=value=>Number.isFinite(value)&&value>=1&&value<=400;
  if(!validArrowWeight(values.signArrowWeight))values.signArrowWeight=defaults.signArrowWeight;
  const validOpacity = value => Number.isFinite(value) && value >= 0 && value <= 100;
  if(typeof values.leftHandTraffic!=='boolean')values.leftHandTraffic=false;
  if (!validOpacity(values.pavementDarkness)) values.pavementDarkness = defaults.pavementDarkness;
  if (!validOpacity(values.drawingOpacity)) values.drawingOpacity = defaults.drawingOpacity;
  // Discard the retired global speed; local road zones own speeds.
  delete values.simulationSpeed;
  const validTemperature = value => Number.isInteger(value) && value >= 0 && value <= 100;
  if (!validTemperature(values.simulationTemperature)) values.simulationTemperature = defaults.simulationTemperature;
  const validPlaybackRate = value => Number.isFinite(value) && value >= 1 && value <= 5;
  if (!validPlaybackRate(values.simulationPlaybackRate)) values.simulationPlaybackRate = defaults.simulationPlaybackRate;
  if (!['none','density','speed','stopped'].includes(values.simulationOverlay)) values.simulationOverlay = defaults.simulationOverlay;
  const overlayNames=['density','speed','stopped'];
  const validOverlays=value=>Array.isArray(value)&&value.every(name=>overlayNames.includes(name));
  values.simulationOverlays=validOverlays(stored.simulationOverlays)?[...new Set(stored.simulationOverlays)]:values.simulationOverlay==='none'?[]:[values.simulationOverlay];
  const settings = {
    pavementColor: () => {
      // Keep the original slightly cool asphalt at the default, with white/black
      // endpoints. This changes the opaque surface color, not marking opacity.
      const d = values.pavementDarkness;
      const channels = [58, 59, 61].map(c => Math.round(d <= 77 ? 255 + (c-255)*d/77 : c*(100-d)/23));
      return '#' + channels.map(c=>c.toString(16).padStart(2,'0')).join('');
    },
    snapshot: () => ({ ...values, simulationOverlays:[...values.simulationOverlays], lateralMarkingDefaults:lateralDefaults(values.lateralMarkingDefaults), goreMarkingDefaults:{...values.goreMarkingDefaults} }),
    get(key) {
      const value = values[key] ?? defaults[key];
      if (key === 'lateralMarkingDefaults') return lateralDefaults(value);
      if (key === 'goreMarkingDefaults') return { ...value };
      return key === 'simulationOverlays' ? [...value] : value;
    },
    set(key, value) {
      if(key==='simulationOverlays') {
        if(!validOverlays(value))return;value=[...new Set(value)];
        values.simulationOverlay=value.length===1?value[0]:'none';
      }
      // Accept older projects and development tools with a single overlay.
      if(key==='simulationOverlay') {
        if(!['none',...overlayNames].includes(value))return;
        values.simulationOverlays=value==='none'?[]:[value];
      }
      if(key==='scrollWheelMode'&&!validScrollMode(value))return;
      if (key === 'configBarPosition' && !positions.includes(value)) return;
      if (key === 'lateralMarkingDefaults') value = lateralDefaults(value);
      if (key === 'goreMarkingDefaults') value = goreDefaults(value);
      if(key==='signArrowWeight'&&!validArrowWeight(value))return;
      if ((key === 'drawingOpacity' || key === 'pavementDarkness') && !validOpacity(value)) return;
      if (key === 'simulationTemperature' && !validTemperature(value)) return;
      if (key === 'simulationPlaybackRate') { if (!validPlaybackRate(value)) return; value = Math.round(value * 10) / 10; }
      if (key === 'simulationSpeed') return; // Legacy project setting, intentionally ignored.
      values[key] = value;
      try { localStorage.setItem(KEY, JSON.stringify(values)); } catch {}
      document.dispatchEvent(new CustomEvent('settingschange', { detail: { key } }));
    },
  };
  (window.StripeMaker ??= {}).settings = settings;

  // Saved geometry uses one canonical lane graph. Reversing its traffic is a
  // view of that graph: positions, anchors, links and undo snapshots stay exact.
  window.StripeMaker.traffic = {
    get reversed() { return settings.get('leftHandTraffic') === true; },
    get sign() { return this.reversed ? -1 : 1; },
    incoming(canonical) { return canonical !== this.reversed; },
    path(points) { return this.reversed ? [...points].reverse() : points; },
    angle(angle=0) { return angle + (this.reversed ? 180 : 0); },
  };

  document.addEventListener('DOMContentLoaded', () => {
    const get = id => document.getElementById(id);
    const tabs = [...get('settingsMenu').querySelectorAll('.settingsTabs [role="tab"]')];
    function activateTab(tab) {
      for (const button of tabs) {
        const selected = button === tab;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        get(button.getAttribute('aria-controls')).hidden = !selected;
      }
      get('settingsMenu').scrollTop = 0;
    }
    for (const [i, tab] of tabs.entries()) {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', event => {
        const next = {ArrowLeft:(i + tabs.length - 1) % tabs.length, ArrowRight:(i + 1) % tabs.length, Home:0, End:tabs.length - 1}[event.key];
        if (next == null) return;
        event.preventDefault();
        activateTab(tabs[next]);
        tabs[next].focus();
      });
    }
    const group = get('settingsDefaultGroup');
    group.addEventListener('change', () => {
      get('settingsLateralDefaults').hidden = group.value !== 'lateral';
      get('settingsGoreDefaults').hidden = group.value !== 'gore';
    });
    const position = get('configBarPosition');
    position.value = settings.get('configBarPosition');
    position.addEventListener('change', () => settings.set('configBarPosition', position.value));

    const goreInputs = { spacing:get('defaultGoreSpacing'), whitePattern:get('defaultGorePattern'), lean:get('defaultGoreLean') };
    function showGoreDefaults() {
      const gore = settings.get('goreMarkingDefaults');
      for (const [key, input] of Object.entries(goreInputs)) input.value = gore[key];
      goreInputs.lean.closest('.fieldRow').hidden = gore.whitePattern !== 'diagonal';
    }
    for (const [key, input] of Object.entries(goreInputs)) input.addEventListener('change', () => {
      if (!input.checkValidity() || !input.value) { showGoreDefaults(); return; }
      const value = input.type === 'number' ? input.valueAsNumber : input.value;
      settings.set('goreMarkingDefaults', { ...settings.get('goreMarkingDefaults'), [key]:value });
    });
    get('resetGoreDefaults').addEventListener('click', () => settings.set('goreMarkingDefaults', defaults.goreMarkingDefaults));
    showGoreDefaults();

    const controls = ['drawingOpacity', 'pavementDarkness', 'signArrowWeight'].map(key => {
      const range = document.getElementById(key), number = document.getElementById(`${key}Value`);
      const show = () => { range.value = number.value = settings.get(key); };
      for (const input of [range, number]) input.addEventListener('input', () => {
        const value = input.valueAsNumber;
        if (!Number.isFinite(value) || !input.checkValidity()) return;
        settings.set(key, value);
      });
      number.addEventListener('change', show);
      return show;
    });
    const show = () => {
      controls.forEach(update => update());
      document.documentElement.style.setProperty('--pavement-color', settings.pavementColor());
      document.documentElement.style.setProperty('--drawing-opacity', settings.get('drawingOpacity') / 100);
    };
    const scrollMode=document.getElementById('scrollWheelMode');
    scrollMode.value=settings.get('scrollWheelMode');
    scrollMode.addEventListener('change',()=>settings.set('scrollWheelMode',scrollMode.value));
    const levels = document.getElementById('hideLevelsAbove');
    levels.value = String(settings.get('hideLevelsAbove'));
    levels.addEventListener('change', () => settings.set('hideLevelsAbove', Number(levels.value)));
    const traffic = document.getElementById('leftHandTraffic');
    traffic.checked = settings.get('leftHandTraffic');
    traffic.addEventListener('change', () => settings.set('leftHandTraffic', traffic.checked));
    const contrast = document.getElementById('autoContrast');
    contrast.checked = settings.get('autoContrast');
    contrast.addEventListener('change', () => settings.set('autoContrast', contrast.checked));
    const alignDashes = get('alignLaneDashes');
    alignDashes.checked = settings.get('alignLaneDashes') !== false;
    alignDashes.addEventListener('change', () => settings.set('alignLaneDashes', alignDashes.checked));
    document.addEventListener('settingschange', event => {
      const key = event.detail?.key;
      if (key === 'configBarPosition') { position.value = settings.get(key); return; }
      if (key === 'goreMarkingDefaults') { showGoreDefaults(); return; }
      alignDashes.checked = settings.get('alignLaneDashes') !== false;
      if (key === 'lateralMarkingDefaults' || key === 'elementDefaults') return;
      show();scrollMode.value=settings.get('scrollWheelMode');traffic.checked=settings.get('leftHandTraffic');levels.value=String(settings.get('hideLevelsAbove'));contrast.checked=settings.get('autoContrast');
      if(!['pavementDarkness','scrollWheelMode','drawingOpacity','simulationSpeed','simulationTemperature','simulationPlaybackRate','simulationOverlay','simulationOverlays'].includes(key))window.StripeMaker.roadEditor?.render();
    });
    show();
  });
})();
