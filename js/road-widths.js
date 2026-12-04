// The stored widths belong to each road. Continuations share a cross section
// at the joint and blend back to their own widths along the road.
(() => {
  let snapshot=null;
  const firstById=items=>{const map=new Map();for(const item of items)if(!map.has(item.id))map.set(item.id,item);return map;};
  const append=(map,key,value)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(value);};
  // A synchronous geometry read may share lookup indexes.
  // Values remain references to the current model; no computed widths persist.
  // Ending the scope (including exceptions) drops every index, so subsequent
  // in-place edits, undo, and imported topology cannot leave stale lookups.
  function buildSnapshot(sheet) {
    const roads=firstById(sheet.roads),joints=firstById(sheet.joints),widthLinks=new Map(),gapBindings=new Map(),gapLinks=new Map();
    let order=0;
    for(const item of sheet.intersections??[])for(const approach of item.approaches) {
      const index=order++;
      if(approach.binding) {
        const binding=approach.binding,host=roads.get(binding.road);
        append(gapBindings,host?.ends[binding.e]?.joint,{approach,index});
        continue;
      }
      const seen=new Map();
      for(const link of approach.links??[]) {
        const linked=roads.get(link.road);
        if(linked)append(widthLinks,linked.ends[link.e]?.joint,{approach,link,linked});
        let ends=seen.get(link.road);if(!ends)seen.set(link.road,ends=new Set());
        if(ends.has(link.e))continue;ends.add(link.e);
        let byEnd=gapLinks.get(link.road);if(!byEnd)gapLinks.set(link.road,byEnd=new Map());
        append(byEnd,link.e,{approach,link,index});
      }
    }
    return {roads,joints,widthLinks,gapBindings,gapLinks,continuations:new Map()};
  }
  function withSnapshot(sheet,callback) {
    if(snapshot?.sheet===sheet)return callback();
    const previous=snapshot;snapshot={sheet,previous,index:null};
    try{return callback();}finally{snapshot=previous;}
  }
  function invalidateSnapshot(sheet) {
    // Normalization inside a paint pass can remove attachments. Invalidate
    // after topology/binding edits; the next read rebuilds from current refs.
    for(let current=snapshot;current;current=current.previous)if(current.sheet===sheet)current.index=null;
  }
  const snapshotFor=sheet=>snapshot?.sheet===sheet?(snapshot.index??=buildSnapshot(sheet)):null;
  const roadById=(sheet,id)=>{const index=snapshotFor(sheet);return index?index.roads.get(id):sheet.roads.find(r=>r.id===id);};
  const jointById=(sheet,id)=>{const index=snapshotFor(sheet);return index?index.joints.get(id):sheet.joints.find(j=>j.id===id);};
  const laneLink = link => !link.pair && !link.beside && Number.isInteger(link.ai) && Number.isInteger(link.bi);
  const bicycle = (road, lane) => road.laneTypes?.[lane]?.type && road.laneTypes[lane].type !== 'travel';
  function continuationLinks(sheet, joint) {
    const result = new Map();
    const links = joint?.links ?? [];
    if (!links.some(laneLink)) return result;
    const attached = new Map(), directions = new Map();
    for (const id of new Set(links.flatMap(link => [link.a, link.b]))) {
      const road = roadById(sheet, id);
      const e = road?.ends.findIndex(end => end.joint === joint.id);
      if (e == null || e === -1) continue;
      const item = { road, e };
      attached.set(id, item);
      append(directions, road.ends[e].sign ?? 1, item);
    }
    function joinBetween(first, second) {
      const ids = new Set([first.road.id, second.road.id]);
      const direct = links.filter(link => laneLink(link) && link.a !== link.b && ids.has(link.a) && ids.has(link.b));
      const orderedShift = link => link.a === first.road.id ? link.ai - link.bi : link.bi - link.ai;
      const link = direct[0];
      if (!link || direct.some(other => orderedShift(other) !== orderedShift(link))) return null;
      return { host: link.a, shift: orderedShift(link) };
    }
    function oppositeOf(item) {
      const other = links.find(link => {
        if (!link.pair) return false;
        const id = link.a === item.road.id ? link.b : link.b === item.road.id ? link.a : null;
        const peer = attached.get(id);
        return peer && peer.road.ends.every((end, e) => end.joint === item.road.ends[1 - e].joint);
      });
      return other && attached.get(other.a === item.road.id ? other.b : other.a);
    }
    for (const direction of directions.values()) {
      if (direction.length !== 2) continue;
      const [first, second] = direction;
      if (first.e === second.e || direction.some(({ road }) => road.sidewalk || road.keepWidthAtJoins)) continue;
      let join = joinBetween(first, second);
      if (!join) {
        // Two-way sections may only store the snapped link on one direction.
        // The opposite lanes continue along their shared median or centerline.
        const a = oppositeOf(first), b = oppositeOf(second);
        if (!a || !b || directions.get(a.road.ends[a.e].sign ?? 1)?.length !== 2) continue;
        const reverse = joinBetween(a, b);
        if (!reverse) continue;
        join = { host: reverse.host === a.road.id ? first.road.id : second.road.id, shift: 0 };
      }
      result.set(first.road.id, { ...second, shift: -join.shift, follows: first.road.id !== join.host });
      result.set(second.road.id, { ...first, shift: join.shift, follows: second.road.id !== join.host });
    }
    return result;
  }
  function continuation(sheet, road, e) {
    const id = road.ends?.[e]?.joint;
    if (id == null) return;
    const joint = jointById(sheet, id);
    if (!joint?.links?.length) return;
    const index = snapshotFor(sheet);
    if (!index) return continuationLinks(sheet, joint).get(road.id);
    if (!index.continuations.has(joint.id)) index.continuations.set(joint.id, continuationLinks(sheet, joint));
    return index.continuations.get(joint.id).get(road.id);
  }
  function* approachLinks(sheet,road,joint) {
    const index=snapshotFor(sheet);if(index){yield* index.widthLinks.get(joint?.id)??[];return;}
    const candidates=new Map(),seen=new Set();
    for(const other of sheet.roads) {
      if(seen.has(other.id))continue;seen.add(other.id);
      if(other.id===road.id || (other.ends?.[0]?.joint===road.ends[1]?.joint && other.ends?.[1]?.joint===road.ends[0]?.joint))candidates.set(other.id,other);
    }
    for(const item of sheet.intersections??[])for(const approach of item.approaches) {
      if(approach.binding)continue;
      for(const link of approach.links??[]) {
        const linked=candidates.get(link.road);if(linked)yield {approach,link,linked};
      }
    }
  }
  function endWidth(sheet, road, e, lane, visiting = new Set()) {
    if (lane == null && road.lanes) return Array.from({length: road.lanes}, (_, i) => endWidth(sheet, road, e, i)).reduce((a,b) => a+b, 0) / road.lanes;
    lane ??= 0;
    if (road.centerlineTransition) return road.centerlineTransition[e ? "end" : "start"][lane] ?? laneWidth(road, lane);
    // FDM 223.2.2.1: bicycle width belongs to the bicycle facility. A travel
    // lane feed or a generic intersection mouth must not stretch it to 12 ft.
    if (bicycle(road, lane)) return (road.perLaneWidths ? road.laneEndWidths?.[`${e}:${lane}`] : null) ?? laneWidth(road, lane);
    const key = `${road.id}:${e}:${lane}`;
    if (!visiting.has(key) && road.ends?.[e]) {
      visiting.add(key);
      const joint = jointById(sheet,road.ends[e].joint);
      const join = continuation(sheet, road, e);
      const hostLane = lane + (join?.shift ?? 0);
      if (join?.follows && !join.road.centerlineTransition && hostLane >= 0 && hostLane < join.road.lanes && !bicycle(join.road, hostLane)) {
        const width = endWidth(sheet, join.road, join.e, hostLane, visiting);
        visiting.delete(key);
        return width;
      }
      for (const link of joint?.links ?? []) {
        if (link.b !== road.id || link.bi !== lane || link.pair || link.beside || typeof link.ai !== 'number') continue;
        const receiver = roadById(sheet,link.a);
        if (!receiver) continue;
        const re = receiver.ends.findIndex(end => end.joint === joint.id);
        // Older edge feeds predate the flag. Their receiving road is the second
        // piece of a cut, with its untouched continuation at the same joint.
        const legacy = re === 0 && receiver.widthProfiles?.[link.ai]?.from > 0 &&
          joint.links.some(l => l.b === receiver.id && l.a !== road.id && !l.pair && !l.beside && typeof l.ai === 'number');
        // Saved end-to-start node joins use the same a=host, b=joining
        // convention as edge feeds. Honor explicit per-end edits on legacy
        // node links; new connections explicitly opt into following the host.
        const nodeFeed = e === 1 && re === 0 &&
          !(road.perLaneWidths && road.laneEndWidths?.[`${e}:${lane}`] != null);
        if (re >= 0 && (link.feed || legacy || nodeFeed)) {
          const width = endWidth(sheet, receiver, re, link.ai, visiting);
          visiting.delete(key);
          return width;
        }
      }
      visiting.delete(key);
    }
    const own = (road.perLaneWidths ? road.laneEndWidths?.[`${e}:${lane}`] : null) ?? laneWidth(road, lane);
    if (road.widthProfiles?.[lane]) return profileAt(road.widthProfiles[lane], e);
    if (road.perLaneWidths && road.laneEndWidths?.[`${e}:${lane}`] != null) return own;
    if (!road.ends?.[e]) return own;
    const joint = jointById(sheet,road.ends[e].joint);
    if(!sheet.intersections?.length)return own;
    // Only this road and an opposite road sharing its two joints can supply
    // the requested width. Resolve those IDs once, instead of searching every
    // road for every lane link in every intersection. This map lives for one
    // read, so in-place geometry edits and recursive feed resolution see the
    // same current model and approach/link ordering as before.
    for (const {approach:a,link,linked} of approachLinks(sheet,road,joint)) {
        if (!linked || linked.ends[link.e].joint !== joint?.id) continue;
        if (link.road === road.id && (link.lane == null || link.lane === lane)) return a.laneDetails?.[link.to]?.width ?? (link.e ? a.width : (a.outWidth ?? a.width));
        // A paired road shares this mouth but travels in the opposite direction.
        if (linked.ends[0].joint === road.ends[1].joint && linked.ends[1].joint === road.ends[0].joint)
          return e ? a.width : (a.outWidth ?? a.width);
    }
    return own;
  }
  function widthAt(width, start, end, fraction) {
    // Meet the shared width square at the joint, and recover the chosen road
    // width at mid-length. Smoothstep keeps the pavement edges tangent there.
    const t = Math.max(0, Math.min(1, fraction < .5 ? fraction * 2 : (1 - fraction) * 2));
    const blend = t * t * (3 - 2 * t);
    const endpoint = fraction < .5 ? start : end;
    return endpoint + (width - endpoint) * blend;
  }
  // A bike lane keeps its own width (laneTypes) unless Per Lane widths sets one.
  const laneWidth = (road, lane) => (road.perLaneWidths ? road.laneWidths?.[lane] : null) ?? road.laneTypes?.[lane]?.width ?? road.laneWidth;
  const profileAt = (p, f) => widthAt(p.width, p.start, p.end, p.from + (p.to - p.from) * f);
  const MAX_SHOULDER_FEET = 30;
  function shoulderWidth(road, side) {
    const value = Number(road?.shoulders?.[side === 'L' ? 'left' : 'right']);
    return value > 0 ? Math.min(value, MAX_SHOULDER_FEET) : 0;
  }
  function shoulderEnds(sheet, road, side) {
    const own = e => road.shoulderProfiles?.[side] ? profileAt(road.shoulderProfiles[side], e) : shoulderWidth(road, side);
    return [0, 1].map(e => {
      const width = own(e);
      if (!width) return width;
      const join = continuation(sheet, road, e);
      if (!join) return width;
      const other = join.road, otherEnd = join.e;
      // An outer edge continues when its outer lane matches, or if the
      // intervening lanes taper to zero at the joint.
      const ownEdge = side === 'L' ? 0 : road.lanes - 1;
      const otherEdge = (side === 'L' ? 0 : other.lanes - 1) - join.shift;
      const step = side === 'L' ? 1 : -1;
      const wider = (otherEdge - ownEdge) * step > 0 ? road : other;
      const end = wider === road ? e : otherEnd;
      const outer = side === 'L' ? 0 : wider.lanes - 1;
      for (let i = 0; i < Math.abs(ownEdge - otherEdge); i++) {
        const lane = outer + i * step, mode = wider.tapers?.[`${end}:${lane}`]?.mode ?? 'auto';
        if (wider.centerlineTransition || bicycle(wider, lane) || (mode !== 'taper' && !(mode === 'auto' && sheet.autoTapers))) return width;
      }
      const profile = other.shoulderProfiles?.[side];
      return Math.min(width, profile ? profileAt(profile, otherEnd) : shoulderWidth(other, side));
    });
  }
  function shoulderAt(road, side, fraction, [start, end]) {
    const profile = road.shoulderProfiles?.[side];
    if (!profile) return widthAt(shoulderWidth(road, side), start, end, fraction);
    return Math.max(0, Math.min(MAX_SHOULDER_FEET, profileAt(profile, fraction)
      + widthAt(0, start - profileAt(profile, 0), end - profileAt(profile, 1), fraction)));
  }
  function splitShoulders(sheet, road, fraction) {
    const before = {}, after = {};
    for (const side of ['L', 'R']) {
      const width = shoulderWidth(road, side);
      const [start, end] = shoulderEnds(sheet, road, side);
      const profile = road.shoulderProfiles?.[side];
      if (!profile && start === width && end === width) continue;
      const p = profile ?? { width, start, end, from: 0, to: 1 };
      const middle = p.from + (p.to - p.from) * fraction;
      before[side] = { ...p, to: middle };
      after[side] = { ...p, from: middle };
    }
    return [before, after];
  }
  function splitWidths(sheet, road, fraction) {
    const before = [], after = [];
    for (let lane = 0; lane < road.lanes; lane++) {
      const p = road.widthProfiles?.[lane] ?? {width: laneWidth(road, lane), start: endWidth(sheet, road, 0, lane), end: endWidth(sheet, road, 1, lane), from: 0, to: 1};
      const middle = p.from + (p.to - p.from) * fraction;
      before.push({...p, to: middle}); after.push({...p, from: middle});
    }
    return [before, after];
  }
  // Callers sampling many fractions of one lane can pass its [start, end]
  // endpoint widths, which don't change along the road.
  function laneAt(sheet, road, lane, fraction, ends = [endWidth(sheet, road, 0, lane), endWidth(sheet, road, 1, lane)]) {
    if (road.centerlineTransition) {
      const t = Math.max(0, Math.min(1, fraction));
      return ends[0] + (ends[1] - ends[0]) * t;
    }
    // A wide turn meets the receiving road by geometric clipping, not by
    // narrowing its cross-section into the receiving lane.
    if (road.keepWidthAtJoins) return laneWidth(road,lane);
    if (road.widthProfiles?.[lane]) {
      const p = road.widthProfiles[lane];
      // Preserve a cut road's profile, adding only the correction needed by a
      // new receiving lane at either endpoint.
      return profileAt(p, fraction) + widthAt(0, ends[0] - profileAt(p, 0), ends[1] - profileAt(p, 1), fraction);
    }
    return widthAt(laneWidth(road, lane), ends[0], ends[1], fraction);
  }
  // Split medians make real spaces between lanes at the connected road end.
  // Lane widths stay unchanged; spacing blends smoothly between the two ends.
  function endGaps(sheet,road,e) {
    const gaps=Array.from({length:road.lanes+1},(_,k)=>({width:road.gapProfiles?.[k]?gapProfileAt(road.gapProfiles[k],e):0,surface:road.gapProfiles?.[k]?.surface??'grass'}));
    let roadsById;
    const boundRoad=id=>{
      const index=snapshotFor(sheet);if(index)return index.roads.get(id);
      if(!roadsById){roadsById=new Map();for(const candidate of sheet.roads)if(!roadsById.has(candidate.id))roadsById.set(candidate.id,candidate);}
      return roadsById.get(id);
    };
    const indexed=snapshotFor(sheet);
    const approaches=indexed?[...indexed.gapBindings.get(road.ends?.[e]?.joint)??[],...indexed.gapLinks.get(road.id)?.get(e)??[]].sort((a,b)=>a.index-b.index)
      :(sheet.intersections??[]).flatMap(item=>item.approaches.map(approach=>({approach})));
    for(const {approach:a,link:found} of approaches){
      let base=null;
      if(a.binding){const host=boundRoad(a.binding.road);
        if(host?.ends[a.binding.e]?.joint===road.ends?.[e]?.joint)base=0;
      }else{
        const link=indexed?found:a.links?.find(l=>l.road===road.id&&l.e===e);
        if(link){const index=(e?a.inLanes:a.outLanes)?.indexOf(link.to)??-1;if(index>=0)base=index-(link.lane??0);}
      }
      if(base==null)continue;
      for(let k=1;k<road.lanes;k++)gaps[k]={width:0,surface:'grass'};
      for(const split of a.splits??[]){const k=split.after-base;
        if(split.incoming===(e===1)&&k>0&&k<road.lanes)gaps[k]={width:split.width,surface:split.surface??'grass'};
      }
    }
    return gaps;
  }
  const smooth=f=>{const t=Math.max(0,Math.min(1,f));return t*t*(3-2*t);};
  const blendGap=(start,end,f)=>start+(end-start)*smooth(f);
  const gapProfileAt=(p,f)=>blendGap(p.start,p.end,p.from+(p.to-p.from)*f);
  function gapAt(road,k,f,start,end){
    const p=road.gapProfiles?.[k];
    return p?gapProfileAt(p,f)+blendGap(start-gapProfileAt(p,0),end-gapProfileAt(p,1),f):blendGap(start,end,f);
  }
  function splitGaps(sheet,road,f){
    const ends=[0,1].map(e=>endGaps(sheet,road,e)),before={},after={};
    for(let k=1;k<road.lanes;k++)if(ends[0][k].width||ends[1][k].width||road.gapProfiles?.[k]){
      const p=road.gapProfiles?.[k]??{start:ends[0][k].width,end:ends[1][k].width,from:0,to:1,surface:ends[0][k].width?ends[0][k].surface:ends[1][k].surface};
      const mid=p.from+(p.to-p.from)*f;before[k]={...p,to:mid};after[k]={...p,from:mid};
    }
    return [before,after];
  }
  const api = { withSnapshot, invalidateSnapshot, gapAt,splitGaps,endGaps, endWidth, widthAt, laneWidth, laneAt, splitWidths,
    shoulderWidth, shoulderEnds, shoulderAt, splitShoulders };
  if (typeof module !== 'undefined') module.exports = api;
  else (window.StripeMaker ??= {}).roadWidths = api;
})();
