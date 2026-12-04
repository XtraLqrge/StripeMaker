/* Portable editable projects. Original sheet files are embedded, never fetched.
   Uses the existing SignalMaker-derived buttons/fields (GPL-3.0). */
(() => {
  const Volumes=typeof module!=='undefined'?require('./simulator-volumes.js'):globalThis.StripeMaker.simulatorVolumes;
  const Signals=typeof module!=='undefined'?require('./simulator-signals.js'):globalThis.StripeMaker.simulatorSignals;
  const IntersectionGeometry=typeof module!=='undefined'?require('./intersection-geometry.js'):globalThis.StripeMaker.intersectionGeometry;
  const FORMAT='StripeMakerProject', VERSION=1;
  const COLLECTIONS=['roads','joints','gores','medians','intersections','signs','markings','lines','bridges','surfaces','speedZones','vehicleSpawns','matchLines'];
  const DATA_KEYS=new Set(['name','inchesPerPixel','view','autoTapers','blank','width','height',...COLLECTIONS]);
  const RUNTIME_KEYS=new Set(['content','file','url','roadLayer','id','projectArchive']);
  const pick=(value,predicate)=>Object.fromEntries(Object.entries(value).filter(([key])=>predicate(key)));
  const fail=message=>{throw Error(message);};
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const id=v=>Number.isSafeInteger(v)&&v>0;
  function inspect(value,depth=0) {
    if(depth>100)fail('Project nesting is too deep.');
    if(typeof value==='number'&&!Number.isFinite(value))fail('Project contains a non-finite coordinate or number.');
    if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)) {
      if(['__proto__','constructor','prototype'].includes(key))fail('Unsupported object property.');
      if(key==='src'&&typeof item==='string'&&!/^data:image\/(png|jpeg|webp);base64,/i.test(item))fail('Imported images must be embedded PNG, JPEG, or WebP data.');
      inspect(item,depth+1);
    }
  }
  function validate(project) {
    inspect(project);
    if(!object(project)||project.format!==FORMAT)fail('This is not a StripeMaker project JSON file.');
    if(!id(project.version)||!id(project.minReaderVersion??project.version)||(project.minReaderVersion??project.version)>project.version||(project.minReaderVersion??project.version)>VERSION)fail('Unsupported project version. This app supports reader version '+VERSION+'.');
    if(!Array.isArray(project.sheets)||!project.sheets.length)fail('The project has no sheets.');
    const sheetIds=new Set();
    for(const sheet of project.sheets) {
      if(!object(sheet)||!id(sheet.id)||sheetIds.has(sheet.id))fail('Invalid or duplicate sheet ID.');
      sheetIds.add(sheet.id);
      const d=sheet.data;
      if(!object(d)||Object.keys(d).some(k=>RUNTIME_KEYS.has(k)))fail('Unsupported runtime sheet fields.');
      if(typeof d.name!=='string'||!finite(sheet.width)||!finite(sheet.height)||sheet.width<=0||sheet.height<=0)fail('Invalid sheet name or dimensions.');
      if(d.inchesPerPixel!=null&&(!finite(d.inchesPerPixel)||d.inchesPerPixel<=0))fail('Invalid sheet scale.');
      if(d.view!=null&&(!object(d.view)||!finite(d.view.x)||!finite(d.view.y)||!finite(d.view.scale)||d.view.scale<=0))fail('Invalid sheet view.');
      if(d.blank&&(!finite(d.width)||!finite(d.height)||d.width<=0||d.height<=0||d.width!==sheet.width||d.height!==sheet.height))fail('Invalid blank sheet dimensions.');
      const file=sheet.file;
      if(!object(file)||typeof file.name!=='string'||!(/\.(png|jpe?g|tiff?)$/i.test(file.name))||typeof file.base64!=='string'||!file.base64.length||file.base64.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(file.base64))fail('Missing or invalid embedded sheet image.');
      if(d.vehicleSpawns!=null&&!Array.isArray(d.vehicleSpawns))fail('Invalid vehicle spawn points.');
      const laneIndex = value => Number.isInteger(value) && value >= 0 && value < 999;
      for(const spawn of d.vehicleSpawns??[]) {
        if(!object(spawn)||!id(spawn.road)||spawn.e!=null&&![0,1].includes(spawn.e))fail('Invalid vehicle spawn point.');
        if(spawn.rate!=null&&(!finite(spawn.rate)||spawn.rate<0||spawn.rate>600))fail('Invalid spawn output rate.');
        if(spawn.rateUnit!=null&&!Object.hasOwn(Volumes.units,spawn.rateUnit))fail('Invalid spawn volume unit.');
        if(spawn.routeVolumeMode!=null&&!['percent','total','weights'].includes(spawn.routeVolumeMode))fail('Invalid destination demand mode.');
        if(spawn.laneShares!=null&&(!object(spawn.laneShares)||Object.entries(spawn.laneShares).some(([lane,share])=>!/^\d+$/.test(lane)||!laneIndex(Number(lane))||!finite(share)||share<0||share>100)))fail('Invalid lane distribution.');
        if(spawn.outputs!=null&&(!object(spawn.outputs)||Object.entries(spawn.outputs).some(([lane,rate])=>!/^\d+$/.test(lane)||!laneIndex(Number(lane))||!Number.isInteger(rate)||rate<0||rate>600)))fail('Invalid spawn output rate.');
        if(spawn.excludedLanes!=null&&(!Array.isArray(spawn.excludedLanes)||spawn.excludedLanes.some(lane=>!laneIndex(lane))))fail('Invalid removed spawn lanes.');
        if(spawn.routes!=null&&(!Array.isArray(spawn.routes)||spawn.routes.some(route=>!object(route)||route.lane!=null&&!laneIndex(route.lane)||route.name!=null&&(typeof route.name!=='string'||route.name.length>80)||route.percent!=null&&(!finite(route.percent)||route.percent<0||route.percent>100)||!object(route.exit)||!id(route.exit.road)||route.exit.lane!=null&&!laneIndex(route.exit.lane)||route.exit.e!=null&&![0,1].includes(route.exit.e))))fail('Invalid vehicle exit route.');
        if((spawn.routes??[]).some(route=>(route.volume!=null||Volumes.mode(spawn)!=='percent')&&!Volumes.valid(route.volume)))fail('Invalid destination volume.');
        if(Volumes.mode(spawn)==='total'&&Volumes.rate(spawn)>600+1e-9)fail('Destination volumes exceed the entrance output limit.');
      }
      if(d.speedZones!=null&&(!Array.isArray(d.speedZones)||d.speedZones.some(z=>!object(z)||typeof z.id!=='string'||!id(z.road)||!finite(z.from)||!finite(z.to)||z.from<0||z.to>1||z.from>=z.to||!finite(z.mph)||z.mph<0||z.mph>999)))fail('Invalid speed zones.');
      for(const key of COLLECTIONS)if(!(['vehicleSpawns','speedZones','matchLines'].includes(key)&&d[key]==null)&&(!Array.isArray(d[key])||d[key].some(item=>!object(item))))fail('Invalid '+key+' collection.');
      const matchIds=new Set();
      for(const line of d.matchLines??[]){
        if(typeof line.id!=='string'||!line.id||matchIds.has(line.id)||typeof line.name!=='string'||!['x','y','angle','width'].every(k=>finite(line[k]))||line.width<=0||line.peerSheet!=null&&!id(line.peerSheet)||typeof line.peerId!=='string'||!Array.isArray(line.roads)||line.roads.some(r=>!object(r)||!id(r.road)||![0,1].includes(r.e)))fail('Invalid match line.');
        matchIds.add(line.id);
      }
      for(const sign of d.signs){
        if(sign.text!=null&&(typeof sign.text!=='string'||sign.text.length>2000))fail('Invalid text element.');
        if(sign.arrowRotation!=null&&!finite(sign.arrowRotation))fail('Invalid arrowhead rotation.');
      }
      // Custom geometry is embedded in each marking, so undo, sheet storage and
      // version-1 project files carry it together with its placement.
      for (const line of d.lines) if (line.style === 'custom') {
        const c = line.custom, image = c?.image;
        if (!object(c) || !object(image) || typeof image.src !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/i.test(image.src) ||
          !finite(image.width) || image.width <= 0 || !finite(image.height) || image.height <= 0 ||
          !finite(c.imageWidth) || c.imageWidth < .1 || c.imageWidth > 1200 ||
          !finite(c.imageLength) || c.imageLength < .1 || c.imageLength > 1000 ||
          !finite(c.loop) || c.loop < .1 || c.loop > 1000) fail('Invalid custom line image or loop point.');
      }
      for (const m of d.markings) if (m.type === 'customImage') {
        const image = m.customImage;
        if (!object(image) || typeof image.src !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/i.test(image.src) ||
          !finite(image.width) || image.width <= 0 || !finite(image.height) || image.height <= 0 ||
          !finite(m.imageWidth) || m.imageWidth < .1 || m.imageWidth > 1000 || !finite(m.imageLength) || m.imageLength < .1 || m.imageLength > 1000 ||
          !finite(m.imageOffset) || Math.abs(m.imageOffset) > 1000) fail('Invalid custom marking image or dimensions.');
      }
      for(const key of ['markings','lines','surfaces'])for(const item of d[key])if(item.placementTransform!=null) {
        const t=item.placementTransform;
        if(!object(t)||!['angle','x','y'].every(k=>finite(t[k])))fail('Invalid item placement transform.');
      }
      const roads=new Map(),joints=new Map();
      for(const r of d.roads) {
        if(!id(r.id)||roads.has(r.id)||!Number.isInteger(r.lanes)||r.lanes<1||r.lanes>999||!finite(r.laneWidth)||r.laneWidth<=0||!Array.isArray(r.ends)||r.ends.length!==2)fail('Invalid road or lane count.');
        if(r.ends.some(e=>!object(e)||!id(e.joint)||![1,-1].includes(e.sign)))fail('Invalid road end.');
        if(r.arcAngle!=null&&(!finite(r.arcAngle)||Math.abs(r.arcAngle)>360))fail('Invalid circular arc angle.');
        if(r.arcJoinFit!=null&&typeof r.arcJoinFit!=='boolean')fail('Invalid arc join fitting.');
        if(r.sidewalk!=null&&(!['sidewalk','path'].includes(r.sidewalk)||r.lanes!==1))fail('Invalid sidewalk.');
        if(r.shoulders!=null&&(!r.shoulders||typeof r.shoulders!=='object'||['left','right'].some(k=>r.shoulders[k]!=null&&!(Number.isFinite(r.shoulders[k])&&r.shoulders[k]>=0&&r.shoulders[k]<=30))||![undefined,'asphalt','concrete'].includes(r.shoulders.surface)))fail('Invalid road shoulders.');
        if(r.shoulderProfiles!=null&&(!object(r.shoulderProfiles)||Object.entries(r.shoulderProfiles).some(([side,p])=>
          !['L','R'].includes(side)||!object(p)||['width','start','end'].some(k=>!finite(p[k])||p[k]<0||p[k]>30)||
          ['from','to'].some(k=>!finite(p[k])||p[k]<0||p[k]>1))))fail('Invalid shoulder taper profile.');
        if(r.arcJoinRadius!=null&&(!finite(r.arcJoinRadius)||r.arcJoinRadius<=0))fail('Invalid fitted arc radius.');
        if(r.arcLoop!=null&&(!object(r.arcLoop)||!finite(r.arcLoop.radius)||r.arcLoop.radius<=0||!object(r.arcLoop.heading)||!finite(r.arcLoop.heading.x)||!finite(r.arcLoop.heading.y)||Math.abs(Math.hypot(r.arcLoop.heading.x,r.arcLoop.heading.y)-1)>1e-6||Math.abs(r.arcAngle)!==360))fail('Invalid circular loop.');
        if(Math.abs(r.arcAngle)===360&&!r.arcLoop)fail('Missing circular loop radius.');
        if(r.clothoid!=null&&(!object(r.clothoid)||!finite(r.clothoid.start)||!finite(r.clothoid.end)||Math.max(Math.abs(r.clothoid.start),Math.abs(r.clothoid.end))>720||r.arcAngle!=null))fail('Invalid clothoid.');
        if(r.centerlineTransition!=null && (!object(r.centerlineTransition) || ['start','end'].some(key =>
          !Array.isArray(r.centerlineTransition[key]) || r.centerlineTransition[key].length!==r.lanes ||
          r.centerlineTransition[key].some(w=>!finite(w)||w<0) || !r.centerlineTransition[key].some(w=>w>0))))fail('Invalid centerline transition.');
        roads.set(r.id,r);
      }
      for(const j of d.joints) {
        if(!id(j.id)||joints.has(j.id)||!finite(j.x)||!finite(j.y)||!Array.isArray(j.links))fail('Invalid joint.');
        joints.set(j.id,j);
      }
      for(const r of roads.values())for(const end of r.ends)if(!joints.has(end.joint))fail('Road refers to a missing joint.');
      for(const j of joints.values())for(const link of j.links) {
        if(!object(link))fail('Invalid lane link.');
        for(const [ref,lane] of [[link.a,link.ai],[link.b,link.bi]]) {
          const road=roads.get(ref);
          if(!road||!road.ends.some(e=>e.joint===j.id))fail('Lane link refers to a missing road or wrong joint.');
          if(!['L','R'].includes(lane)&&(!Number.isInteger(lane)||lane<0||lane>=road.lanes))fail('Lane link refers to a missing lane.');
        }
      }
      for(const median of d.medians)if(!Array.isArray(median.points)||median.points.some(p=>!finite(p.x)||!finite(p.y)||
        (p.curve!=null&&(!object(p.curve)||['in','out'].some(side=>!object(p.curve[side])||!finite(p.curve[side].x)||!finite(p.curve[side].y))))||!IntersectionGeometry.validNose(p.nose))||!IntersectionGeometry.validPadding(median))fail('Invalid median points.');
      for(const item of d.intersections)if(item.medians!=null&&(!Array.isArray(item.medians)||item.medians.some(m=>!IntersectionGeometry.validIsland(m))))fail('Invalid intersection medians.');
      for(const item of [...d.medians,...d.intersections])
        if(item.level!=null&&(!Number.isInteger(item.level)||item.level<1||item.level>10))fail('Invalid median or intersection level.');
      for(const item of d.intersections)if(item.trafficSignal!=null&&!Signals.validateSaved(item.trafficSignal))fail('Invalid traffic signal configuration.');
      for(const item of d.intersections)if(!Array.isArray(item.approaches)||item.approaches.length<2||item.approaches.some(a=>!object(a)||!finite(a.x)||!finite(a.y)||!finite(a.angle)))fail('Invalid intersection approaches.');
      for(const surface of d.surfaces) {
        const road=roads.get(surface.on?.road);
        if(!road||!Number.isInteger(surface.on.lane)||surface.on.lane<0||surface.on.lane>=road.lanes||!finite(surface.from)||!finite(surface.to)||surface.from<0||surface.to>1||surface.from>=surface.to)fail('Invalid colored pavement placement.');
      }
    }
    if(!sheetIds.has(project.selectedSheet))fail('Selected sheet is missing.');
    if(project.settings!=null&&!object(project.settings))fail('Invalid settings.');
    if(project.shortcuts!=null&&(!object(project.shortcuts)||Object.values(project.shortcuts).some(v=>typeof v!=='string')))fail('Invalid shortcuts.');
    return project;
  }
  // Validation remains available for diagnostics. Loading is best-effort: keep
  // the original in projectArchive, and omit only data the current reader cannot use.
  function prepareImport(project) {
    inspect(project);
    if (!object(project) || !Array.isArray(project.sheets) || !project.sheets.length) fail('The project has no readable sheets.');
    let warning;
    try { validate(project); return { project, warnings: [] }; }
    catch (error) { warning = error.message; }
    const recovered = structuredClone(project), warnings = [warning];
    const note = message => { if (!warnings.includes(message)) warnings.push(message); };
    const used = new Set();
    recovered.sheets = recovered.sheets.filter(sheet => {
      if (object(sheet) && object(sheet.data) && object(sheet.file)) return true;
      note('A sheet without readable sheet data or an embedded image was skipped.'); return false;
    });
    if (!recovered.sheets.length) fail('The project has no readable sheets.');
    for (const sheet of recovered.sheets) {
      if (!id(sheet.id) || used.has(sheet.id)) { sheet.id = 1; while (used.has(sheet.id)) sheet.id++; }
      used.add(sheet.id);
      const d = sheet.data;
      for (const key of RUNTIME_KEYS) delete d[key];
      if (typeof d.name !== 'string') d.name = 'Imported sheet';
      if (d.inchesPerPixel != null && (!finite(d.inchesPerPixel) || d.inchesPerPixel <= 0)) delete d.inchesPerPixel;
      if (d.view != null && (!object(d.view) || !finite(d.view.x) || !finite(d.view.y) || !finite(d.view.scale) || d.view.scale <= 0)) delete d.view;
      for (const key of COLLECTIONS) d[key] = Array.isArray(d[key]) ? d[key].filter(object) : [];
      // Isolate schema checks so one broken item does not discard its neighbors.
      // Reference checks use the roads/joints already recovered for this sheet.
      const probeData = { name: d.name, ...Object.fromEntries(COLLECTIONS.map(key => [key, []])) };
      const probe = { format: FORMAT, version: VERSION, selectedSheet: 1, sheets: [{ id: 1, width: 1, height: 1,
        file: { name: 'probe.png', base64: 'AAAA' }, data: probeData }] };
      const accepts = (key, item) => {
        const previous = probeData[key]; probeData[key] = [item];
        try { validate(probe); return true; }
        catch (error) { note(`${d.name}: ${error.message}`); return false; }
        finally { probeData[key] = previous; }
      };
      const jointIds = new Set(), roadIds = new Set(), links = new Map();
      d.joints = d.joints.filter(joint => {
        const originalLinks = joint.links; joint.links = [];
        if (jointIds.has(joint.id) || !accepts('joints', joint)) { note(`${d.name}: An invalid or duplicate joint was skipped.`); return false; }
        jointIds.add(joint.id); links.set(joint, originalLinks); return true;
      });
      probeData.joints = d.joints;
      d.roads = d.roads.filter(road => {
        if (roadIds.has(road.id) || !accepts('roads', road)) { note(`${d.name}: An invalid or disconnected road was skipped.`); return false; }
        roadIds.add(road.id); return true;
      });
      probeData.roads = d.roads;
      for (const joint of d.joints) for (const link of Array.isArray(links.get(joint)) ? links.get(joint) : []) {
        joint.links.push(link);
        try { validate(probe); } catch (error) { joint.links.pop(); note(`${d.name}: ${error.message}`); }
      }
      for (const key of COLLECTIONS) if (!['roads', 'joints'].includes(key)) {
        const ids = new Set();
        d[key] = d[key].filter(item => {
          if (item.id != null && ids.has(item.id)) { note(`${d.name}: A duplicate ${key} item was skipped.`); return false; }
          if (!accepts(key, item)) return false;
          if (item.id != null) ids.add(item.id); return true;
        });
      }
    }
    if (!used.has(recovered.selectedSheet)) recovered.selectedSheet = recovered.sheets[0].id;
    return { project: recovered, warnings };
  }
  if(typeof module!=='undefined')module.exports={validate,prepareImport,FORMAT,VERSION};
  if(typeof document==='undefined')return;
  // Bounded session evidence; never read cookies, arbitrary storage, or file paths.
  const errors=[];
  const clean=text=>String(text??'').replace(/https?:\/\/[^\s)]+/g,url=>url.split(/[?#]/)[0]);
  const errorRecord=(kind,error)=>{errors.push({at:new Date().toISOString(),kind,message:clean(error?.message??error),stack:clean(error?.stack)});if(errors.length>50)errors.shift();};
  window.addEventListener('error',event=>errorRecord('error',event.error??event.message));
  window.addEventListener('unhandledrejection',event=>errorRecord('unhandledrejection',event.reason));
  document.addEventListener('DOMContentLoaded',()=>{ 
    const app=window.StripeMaker,exportButton=document.getElementById('exportProject'),importButton=document.getElementById('importProject');
    const input=document.getElementById('projectFile'),exportStatus=document.getElementById('projectExportStatus'),importStatus=document.getElementById('projectImportStatus');
    const encode=file=>new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onerror=()=>reject(reader.error);reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(file);
    });
    function diagnostics(sheets) {
      const attempt=fn=>{try{return fn();}catch(error){return {error:clean(error.message)};}};
      return {
        userAgent:navigator.userAgent,language:navigator.language,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,
        theme:document.documentElement.dataset.theme,systemDark:matchMedia('(prefers-color-scheme: dark)').matches,
        viewport:{width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio},
        controls:[...document.querySelectorAll('input:not([type=file]):not([type=password]),select,textarea')].filter(el=>el.id).map(el=>({id:el.id,value:el.value,...(['checkbox','radio'].includes(el.type)?{checked:el.checked}:{}),disabled:el.disabled})),
        openPanels:[...document.querySelectorAll('.editor,[role=dialog],dialog')].filter(el=>el.getClientRects().length).map(el=>el.id),
        editors:Object.fromEntries(['roadEditor','markings','intersections','signs','selection','longitudinal','levels','simulator'].map(key=>[key,attempt(()=>app[key]?.diagnostics?.())])),
        storage:attempt(()=>app.sheets.diagnostics()),
        errors:structuredClone(errors),history:app.history?.diagnostics?.(sheets.map(s=>s.id)),
        sheets:sheets.map(sheet=>({id:sheet.id,counts:Object.fromEntries(COLLECTIONS.map(key=>[key,sheet[key]?.length??0])),
          laneTracks:attempt(()=>app.roadEditor.laneTracks(sheet)),intersectionTracks:attempt(()=>app.intersections.laneTracks(sheet)),
          // Exact existing render, if this sheet has been displayed; never rerender to collect evidence.
          renderedSVG:sheet.roadLayer?.outerHTML??null}))
      };
    }
    async function snapshot(scope='all') {
      if(!app.sheets.ready)throw Error('Sheets are still loading. Try again in a moment.');
      const sheets=scope==='selected'?[app.sheets.selected].filter(Boolean):app.sheets.all;
      if(!sheets.length)throw Error('Add a sheet first.');
      // Freeze mutable geometry before awaiting image encoding.
      const records=sheets.map(sheet=>({id:sheet.id,width:sheet.width,height:sheet.height,data:{...sheet.projectArchive?.unknownData,...app.sheets.snapshot(sheet)},source:sheet.file,archive:sheet.projectArchive?structuredClone(sheet.projectArchive):undefined}));
      const project={format:FORMAT,version:VERSION,minReaderVersion:VERSION,producer:{name:'StripeMaker',exporterRevision:'2026-10-31.2'},exportedAt:new Date().toISOString(),selectedSheet:app.sheets.selected?.id??records[0].id,
        settings:app.settings.snapshot(),shortcuts:app.shortcuts.snapshot(),
        diagnostics:diagnostics(sheets),sheets:[]};
      for(const record of records) {
        const {source,archive,...data}=record;
        project.sheets.push({...archive?.sheet,...data,...(archive?{source:archive}:{}),file:{...archive?.file,name:source.name,type:source.type,lastModified:source.lastModified,base64:await encode(source)}});
      }
      // JSON cannot represent NaN/Infinity. Keep their exact location/value as evidence.
      const invalidNumbers=[];
      const scan=(value,path)=>{if(typeof value==='number'&&!Number.isFinite(value))invalidNumbers.push({path,value:String(value)});
        else if(value&&typeof value==='object')for(const [key,item] of Object.entries(value))scan(item,[...path,key]);};
      for(const sheet of project.sheets)scan(sheet.data,['sheets',String(sheet.id),'data']);
      project.diagnostics.invalidNumbers=invalidNumbers;
      return project;
    }
    const loadWarnings = new WeakMap();
    async function load(project,{applySettings=false}={}) {
      const original = project;
      const prepared = prepareImport(project);
      project = prepared.project;
      const entries=project.sheets.map((s,index)=>{
        const sourceSheet = original.sheets.find(source => source?.id === s.id) ?? original.sheets[index] ?? s;
        const binary=atob(s.file.base64),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
        const archive=structuredClone({project:pick(project,key=>key!=='sheets'),sheet:pick(s,key=>!['data','file','source'].includes(key)),
          file:pick(s.file,key=>!['name','type','lastModified','base64'].includes(key)),
          unknownData:pick(s.data,key=>!DATA_KEYS.has(key)),originalData:structuredClone(sourceSheet.data),
          ...(s.source?{previous:s.source}: {})});
        return {...s,data:structuredClone(pick(s.data,key=>DATA_KEYS.has(key))),projectArchive:archive,file:new File([bytes],s.file.name,{type:s.file.type||'',lastModified:s.file.lastModified??0})};
      });
      const added=await app.sheets.importProject(entries,project.selectedSheet);
      if(applySettings) {
        const s=project.settings??{};
        if(['auto','zoom','pan'].includes(s.scrollWheelMode))app.settings.set('scrollWheelMode',s.scrollWheelMode);
        if(finite(s.pavementDarkness)&&s.pavementDarkness>=0&&s.pavementDarkness<=100)app.settings.set('pavementDarkness',s.pavementDarkness);
        if(finite(s.drawingOpacity)&&s.drawingOpacity>=0&&s.drawingOpacity<=100)app.settings.set('drawingOpacity',s.drawingOpacity);
        if(finite(s.signArrowWeight)&&s.signArrowWeight>=1&&s.signArrowWeight<=400)app.settings.set('signArrowWeight',s.signArrowWeight);
        if(Number.isInteger(s.hideLevelsAbove)&&s.hideLevelsAbove>=0&&s.hideLevelsAbove<=9)app.settings.set('hideLevelsAbove',s.hideLevelsAbove);
        if(typeof s.leftHandTraffic==='boolean')app.settings.set('leftHandTraffic',s.leftHandTraffic);
        if(Number.isInteger(s.simulationTemperature)&&s.simulationTemperature>=0&&s.simulationTemperature<=100)app.settings.set('simulationTemperature',s.simulationTemperature);
        if(Array.isArray(s.simulationOverlays)&&s.simulationOverlays.every(name=>['density','speed','stopped'].includes(name)))app.settings.set('simulationOverlays',s.simulationOverlays);
        else if(['none','density','speed','stopped'].includes(s.simulationOverlay))app.settings.set('simulationOverlay',s.simulationOverlay);
        if(finite(s.simulationPlaybackRate)&&s.simulationPlaybackRate>=1&&s.simulationPlaybackRate<=5)app.settings.set('simulationPlaybackRate',s.simulationPlaybackRate);
        if(typeof s.autoContrast==='boolean')app.settings.set('autoContrast',s.autoContrast);
        if(typeof s.alignLaneDashes==='boolean')app.settings.set('alignLaneDashes',s.alignLaneDashes);
        if(['all','undo-redo','none'].includes(s.keybindMode))app.settings.set('keybindMode',s.keybindMode);
        if(['right','bottom','top'].includes(s.configBarPosition))app.settings.set('configBarPosition',s.configBarPosition);
        if(object(s.lateralMarkingDefaults))app.settings.set('lateralMarkingDefaults',s.lateralMarkingDefaults);
        if(object(s.goreMarkingDefaults))app.settings.set('goreMarkingDefaults',s.goreMarkingDefaults);
        if(object(s.elementDefaults))app.settings.set('elementDefaults',s.elementDefaults);
        app.shortcuts.restore(project.shortcuts??{});
      }
      loadWarnings.set(added, prepared.warnings);
      if (prepared.warnings.length) {
        const message = 'This project was loaded with errors. Not everything may display or work correctly. Some invalid items may have been skipped. Keep the original JSON file.\n\n' +
          prepared.warnings.slice(0, 8).join('\n') + (prepared.warnings.length > 8 ? '\nAdditional issues were found.' : '');
        importStatus.textContent = 'Imported with errors. Some items may be incomplete or unavailable.';
        window.alert(message);
      }
      return added;
    }
    exportButton.addEventListener('click',async()=>{
      exportButton.disabled=true;exportStatus.textContent='Preparing project JSON…';
      const projectName=app.projects?.active?.name??'StripeMaker-project';
      try {
        const project=await snapshot(document.getElementById('projectExportScope').value);
        const blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
        const link=document.createElement('a');link.href=url;link.download=projectName.replace(/[\\/:*?"<>|]/g,'-')+'.json';link.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        exportStatus.textContent=`Exported ${project.sheets.length} sheet${project.sheets.length===1?'':'s'}.`;
      } catch(error) {exportStatus.textContent='Could not export: '+error.message;}
      finally {exportButton.disabled=false;}
    });
    importButton.addEventListener('click',()=>input.click());
    input.addEventListener('change',async()=>{
      const file=input.files[0];if(!file)return;
      importButton.disabled=true;importStatus.textContent='Reading project JSON…';
      const destination=app.projects?.active?.id;
      try {
        const project=JSON.parse(await file.text());
        if(destination!==app.projects?.active?.id)throw Error('The active project changed. Import the file again into the intended project.');
        const added=await load(project,{applySettings:document.getElementById('projectImportSettings').checked});
        importStatus.textContent=`Imported ${added.length} sheet${added.length===1?'':'s'}. Existing sheets preserved.`;
        if (loadWarnings.get(added)?.length) importStatus.textContent += ' Loaded with errors; some items may be incomplete or unavailable.';
        if(project.version>VERSION||project.sheets.some(s=>Object.keys(s.data).some(key=>!DATA_KEYS.has(key))))importStatus.textContent+=' Additional data retained for re-export; newer features may not be editable here.';
      } catch(error) {importStatus.textContent='Could not import: '+error.message;}
      finally {input.value='';importButton.disabled=false;}
    });
    app.projectJSON={snapshot,load,validate};
  });
})();
