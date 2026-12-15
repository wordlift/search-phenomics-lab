'use strict';
// AJA export adapter. No network, DOM insertion, identity inference or raw-log reconstruction.
const AJA_STAGES=['discovery','exploration','planning','live conditions','evaluation','commercial evaluation','commercial handoff','contact','operations','asset','other'];
const AJA_FAMILIES=['retrieval','browser_agents','other_automation','crawling','social','people','operations','other'];
const AJA_CONF=['verified','medium','low','unknown'];
const AJA_MAX=1000, AJA_BYTES=10000000;
const AJA_DEFAULT={from:'evaluation',to:'commercial evaluation',scope:'agent-like',excludeVerified:false};
const AJA_CORE="-- Observational AJA accounting. Imported episode boundaries and labels are premises.\nset_option maxRecDepth 8192\nset_option maxHeartbeats 8000000\nstructure Journey where\n  requests : Nat\n  verified : Bool\n  selected : Bool\n  stages : List Nat\n  availability : Bool\n  tool : Bool\n  deriving DecidableEq\n\ndef later (xs : List Nat) (a b : Nat) : Bool :=\n  (xs.foldl (fun (s : Bool × Bool) x =>\n    (s.1 || x == a, s.2 || (s.1 && x == b))) (false, false)).2\n\ndef tally (groups : List (Nat × Journey)) (p : Journey → Bool) : Nat :=\n  groups.foldl (fun acc g => acc + if p g.2 then g.1 else 0) 0\n\ndef requestsTotal (groups : List (Nat × Journey)) : Nat :=\n  groups.foldl (fun acc g => acc + g.1 * g.2.requests) 0\n\n-- No goal-completion receipts or matched intervention design in this analysis mode.\nstructure ClaimEvidence where\n  goalReceipt : Bool\n  verifiedAssociation : Bool\n  pairedDesign : Bool\n  independentReview : Bool\n\ndef mayAssertGoal (e : ClaimEvidence) : Bool := e.goalReceipt && e.verifiedAssociation\ndef mayAssertCausalEffect (e : ClaimEvidence) : Bool :=\n  mayAssertGoal e && e.pairedDesign && e.independentReview\n\ntheorem no_receipt (e : ClaimEvidence) (h : e.goalReceipt = false) :\n    mayAssertGoal e = false := by simp [mayAssertGoal, h]\n\ntheorem no_paired_design (e : ClaimEvidence) (h : e.pairedDesign = false) :\n    mayAssertCausalEffect e = false := by simp [mayAssertCausalEffect, h]\n\ndef observationalEvidence : ClaimEvidence := ⟨false, false, false, false⟩\n";
function ajaStage(s){if(typeof s!=='string'||!s.trim())throw Error('Missing stage label.');s=s.trim().toLowerCase();return AJA_STAGES.includes(s)?s:'other'}
function ajaEnum(v,arr){return typeof v==='string'&&arr.includes(v)?v:arr[arr.length-1]}
function ajaNormalize(data){
 if(!data||typeof data!=='object'||!Array.isArray(data.episodes)||!data.episodes.length||data.episodes.length>AJA_MAX)throw Error('Expected 1–1000 reconstructed episodes.');
 const ids=new Set();let eventCount=0;
 const episodes=data.episodes.map((e,i)=>{
  if(!e||typeof e!=='object')throw Error('Invalid episode.');
  const id=typeof e.id==='string'&&e.id.trim()?e.id.trim():'episode-'+(i+1);
  if(ids.has(id))throw Error('Duplicate episode ID.');ids.add(id);
  const n=e.requestCount;
  if(!Number.isSafeInteger(n)||n<1||n>100000)throw Error('Invalid episode request count.');
  let stages,availability,tool;
  if(Array.isArray(e.events)){
   if(e.events.length!==n)throw Error('Timeline count differs from episode header.');
   eventCount+=n;
   stages=e.events.map(x=>ajaStage(x?.stage));
   availability=e.events.some(x=>x.activity==='availability check');
   tool=e.events.some(x=>x.activity==='tool invocation');
  }else if(Array.isArray(e.stages)){
   if(!e.stages.length||e.stages.length>n||typeof e.availability!=='boolean'||typeof e.tool!=='boolean')throw Error('Invalid projected episode.');
   stages=e.stages.map(ajaStage);availability=e.availability;tool=e.tool;
   eventCount+=stages.length;
  }else throw Error('Episode must include events or ordered projected stages.');
  if(eventCount>30000)throw Error('Maximum 30,000 timeline/projected stage entries.');
  // Consecutive equal stages have identical reach and later-distinct-stage semantics.
  stages=stages.filter((s,j)=>j===0||s!==stages[j-1]);
  return {id:'episode-'+(i+1),family:ajaEnum(e.family,AJA_FAMILIES),confidence:ajaEnum(e.confidence,AJA_CONF),requestCount:n,stages,availability,tool};
 });
 const observed=data.summary?.observedRequests??data.reportedObservedRequests??null;
 if(observed!==null&&(!Number.isSafeInteger(observed)||observed<episodes.reduce((a,e)=>a+e.requestCount,0)))throw Error('Reported observed requests below episode request count or invalid.');
 return {schemaVersion:'aja-1',synthetic:data.synthetic===true,reportedObservedRequests:observed,episodes};
}
function ajaParse(raw){
 if(typeof raw!=='string'||raw.length>AJA_BYTES)throw Error('Input exceeds 10 MB text limit.');
 const text=raw.replace(/^\uFEFF/,'').trim();if(!text)throw Error('Add an AJA HTML or JSON export.');
 if(text[0]==='{')return ajaNormalize(JSON.parse(text));
 if(!text.startsWith('<'))throw Error('Expected AJA HTML or JSON.');
 if(typeof document==='undefined')throw Error('HTML import requires the browser; use normalized JSON here.');
 // Template contents are inert; never attach imported elements, scripts or attributes to the live DOM.
 const template=document.createElement('template');template.innerHTML=text;
 const tables=template.content.querySelectorAll('table.explorer');
 if(tables.length!==1)throw Error('Expected exactly one AJA journey explorer.');
 const bodies=[...tables[0].children].filter(x=>x.matches('tbody.ep'));
 if(!bodies.length||bodies.length>AJA_MAX)throw Error('Expected 1–1000 AJA episode sections.');
 const cells=row=>[...row.cells].map(x=>x.textContent.trim());
 const episodes=bodies.map(body=>{
  const head=body.querySelector(':scope > tr.head'),detail=body.querySelector(':scope > tr.detail table.steps');
  if(!head||!detail)throw Error('Missing episode header or timeline.');
  const h=cells(head),rows=[...detail.tBodies].flatMap(b=>[...b.rows]);
  if(h.length!==11||!(/^\d+$/.test(h[4])))throw Error('Unexpected AJA episode header.');
  const n=Number(h[4]);if(rows.length!==n)throw Error('Timeline count differs from episode header.');
  const events=rows.map(row=>{const v=cells(row);if(v.length!==9)throw Error('Unexpected AJA timeline columns.');return {activity:v[4],stage:v[5]}});
  return {id:body.id,family:body.dataset.family,confidence:body.dataset.confidence,requestCount:n,events};
 });
 let observed=null;
 const who=template.content.querySelector('#who-data');
 if(who){const value=JSON.parse(who.textContent);if(!Array.isArray(value.rows)||!value.rows.every(r=>Number.isSafeInteger(r.n)&&r.n>=0))throw Error('Invalid reported request accounting.');observed=value.rows.reduce((a,r)=>a+r.n,0)}
 return ajaNormalize({episodes,reportedObservedRequests:observed,synthetic:false});
}
function ajaOptions(o={}){
 const x={...AJA_DEFAULT,...o};
 if(!AJA_STAGES.includes(x.from)||!AJA_STAGES.includes(x.to)||x.from===x.to)throw Error('Choose two distinct stages.');
 if(!['all','agent-like',...AJA_FAMILIES].includes(x.scope)||typeof x.excludeVerified!=='boolean')throw Error('Invalid scope.');
 return {from:x.from,to:x.to,scope:x.scope,excludeVerified:x.excludeVerified};
}
function ajaSelected(e,o){return (!o.excludeVerified||e.confidence!=='verified')&&(o.scope==='all'||(o.scope==='agent-like'?['retrieval','browser_agents','other_automation'].includes(e.family):e.family===o.scope))}
function ajaLater(stages,a,b){let seen=false;for(const s of stages){if(seen&&s===b)return true;if(s===a)seen=true}return false}
function ajaMeasure(data,options={}){
 const o=ajaOptions(options),all=data.episodes,selected=all.filter(e=>ajaSelected(e,o));
 const from=selected.filter(e=>e.stages.includes(o.from)),both=from.filter(e=>e.stages.includes(o.to)),later=from.filter(e=>ajaLater(e.stages,o.from,o.to));
 const countBy=(xs,keys,k)=>Object.fromEntries(keys.map(v=>[v,xs.filter(e=>e[k]===v).length]));
 return {mode:'observational',synthetic:data.synthetic,options:o,episodes:all.length,episodeRequests:all.reduce((a,e)=>a+e.requestCount,0),reportedObservedRequests:data.reportedObservedRequests,verified:all.filter(e=>e.confidence==='verified').length,confidence:countBy(all,AJA_CONF,'confidence'),family:countBy(all,AJA_FAMILIES,'family'),selected:selected.length,from:from.length,both:both.length,later:later.length,noLater:from.length-later.length,noCooccurrence:from.length-both.length,laterShare:from.length?later.length/from.length:null,stageReach:Object.fromEntries(AJA_STAGES.map(s=>[s,selected.filter(e=>e.stages.includes(s)).length])),availability:all.filter(e=>e.availability).length,tool:all.filter(e=>e.tool).length,goalCompletionAuthorized:false,causalClaimAuthorized:false,leanExecuted:false,limitations:'Descriptive accounting of supplied reconstructed episodes in listed timeline order. Confidence and family labels are imported, not validated. Missing continuation is not abandonment. No conversion rate, matched design, causal attribution or verified goal receipt.'};
}
function ajaProof(data,options={}){
 const m=ajaMeasure(data,options),o=m.options,a=AJA_STAGES.indexOf(o.from),b=AJA_STAGES.indexOf(o.to);
 const groups=new Map();
 for(const e of data.episodes){const row=[e.requestCount,e.confidence==='verified',ajaSelected(e,o),e.stages.map(s=>AJA_STAGES.indexOf(s)),e.availability,e.tool];const key=JSON.stringify(row);const g=groups.get(key);if(g)g.n++;else groups.set(key,{row,n:1})}
 const lines=[AJA_CORE,'-- Stage indices: '+AJA_STAGES.map((x,i)=>i+'='+x).join(', '),'def groups : List (Nat × Journey) := [', [...groups.values()].map(({row:r,n})=>'  ('+n+', ⟨'+r[0]+', '+r[1]+', '+r[2]+', ['+r[3].join(', ')+'], '+r[4]+', '+r[5]+'⟩)').join(',\n'),']','def count (p : Journey → Bool) : Nat := tally groups p'];
 const add=(expr,v)=>lines.push('example : '+expr+' = '+v+' := by decide');
 add('count (fun _ => true)',m.episodes);add('requestsTotal groups',m.episodeRequests);add('count (fun e => e.verified)',m.verified);add('count (fun e => e.selected)',m.selected);
 const from='e.selected && e.stages.contains '+a, both=from+' && e.stages.contains '+b, later='e.selected && later e.stages '+a+' '+b;
 add('count (fun e => '+from+')',m.from);add('count (fun e => '+both+')',m.both);add('count (fun e => '+later+')',m.later);
 add('count (fun e => '+from+' && !later e.stages '+a+' '+b+')',m.noLater);add('count (fun e => '+from+' && !(e.stages.contains '+b+'))',m.noCooccurrence);
 for(const [i,s] of AJA_STAGES.entries())add('count (fun e => e.selected && e.stages.contains '+i+')',m.stageReach[s]);
 add('count (fun e => e.availability)',m.availability);add('count (fun e => e.tool)',m.tool);
 add('mayAssertGoal observationalEvidence','false');add('mayAssertCausalEffect observationalEvidence','false');
 lines.push('#eval (count (fun e => '+from+'), count (fun e => '+later+'))','#eval mayAssertCausalEffect observationalEvidence','-- Negative control: uncomment to challenge an unsupported claim.','-- example : mayAssertCausalEffect observationalEvidence = true := by decide','');
 return lines.join('\n');
}
function ajaExample(){
 const rows=[
 ['retrieval','medium',['discovery','evaluation','commercial evaluation'],false,false],
 ['browser_agents','medium',['evaluation','commercial evaluation','commercial handoff'],true,true],
 ['other_automation','medium',['commercial evaluation','evaluation'],true,false],
 ['other_automation','low',['exploration','evaluation'],false,false],
 ['retrieval','verified',['evaluation','commercial evaluation'],false,true],
 ['people','medium',['evaluation','commercial evaluation'],false,false],
 ['crawling','medium',['discovery','asset'],false,false]
 ];
 return ajaNormalize({synthetic:true,episodes:rows.map(([family,confidence,stages,availability,tool],i)=>({id:String(i),family,confidence,requestCount:stages.length,stages,availability,tool}))});
}
function ajaGraph(data,options={}){
 const m=ajaMeasure(data,options);return {'@context':{aja:'https://example.org/search-phenomics/aja/'},'@type':'aja:ObservationalStudy','aja:synthetic':data.synthetic,'aja:record':{'@type':'@json','@value':data},'aja:analysis':{'@type':'@json','@value':m}};
}
function ajaTools(){
 const schema={type:'object',properties:{evidence:{type:'string',maxLength:AJA_BYTES,description:'User-authorized AJA dashboard HTML or normalized JSON. No automatic access to local file.'},from:{type:'string',enum:AJA_STAGES},to:{type:'string',enum:AJA_STAGES},scope:{type:'string',enum:['all','agent-like',...AJA_FAMILIES]},excludeVerified:{type:'boolean'}},required:['evidence'],additionalProperties:false};
 const tool=(name,description,fn)=>({name,description,inputSchema:schema,annotations:{readOnlyHint:true,untrustedContentHint:true},execute:input=>{try{const {evidence,...o}=input;return fn(ajaParse(evidence),o)}catch(e){return {error:e.message}}}});
 return [tool('analyze_journey_observations','Descriptive AJA stage reach, co-occurrence and later progression from supplied reconstructed episodes. Never infer conversion or causality.',ajaMeasure),tool('generate_journey_lean_verification','Generate Lean source for AJA descriptive counts and abstention policy. No actual execution or network upload.',(s,o)=>({analysis:ajaMeasure(s,o),lean:ajaProof(s,o),kernelExecuted:false})),tool('export_journey_research_graph','Export minimized observational episode evidence and analysis as provisional JSON-LD. Does not publish.',ajaGraph)];
}
