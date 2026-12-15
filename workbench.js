'use strict';
const LIMIT=100;
const FLAGS=[
 ['protocol','Hypothesis, endpoint, thresholds and protocol fixed before confirmatory observations'],
 ['holdout','Independent confirmation or held-out units; no optimization leakage'],
 ['independent','Pairs comparable and independent; no unmodeled clustering or repeated units'],
 ['provenance','Underlying evidence inspected and source provenance checked'],
 ['analysisPlan','Test assumptions, power, practical effect and multiplicity addressed']
];
const TEMPLATES={
 citations:{hypothesis:'Semantic enrichment improves AI citation probability',metric:'AI citation presence',control:'Original content',treatment:'Semantically enriched content',unit:'Held-out query / matched page pair',method:'binary',direction:'higher'},
 mentions:{hypothesis:'Entity clarification improves brand mention probability',metric:'Brand mention presence',control:'Baseline',treatment:'Entity clarification',unit:'Independent matched prompt pair',method:'binary',direction:'higher'},
 structured:{hypothesis:'JSON-LD increases citation probability when visible content is held fixed',metric:'AI citation presence',control:'Identical visible content, no tested markup',treatment:'Identical visible content + tested JSON-LD',unit:'Independent matched page / query pair',method:'binary',direction:'higher'},
 products:{hypothesis:'Product attribute enrichment increases recommendation probability',metric:'Product recommendation presence',control:'Original product information',treatment:'Enriched product information',unit:'Independent matched product / prompt pair',method:'binary',direction:'higher'},
 entities:{hypothesis:'Canonical identity information improves entity recognition',metric:'Correct entity recognition',control:'Original entity context',treatment:'Canonical entity context',unit:'Independent labeled entity case',method:'binary',direction:'higher'},
 rank:{hypothesis:'An intervention improves organic rank among observed paired ranks',metric:'Organic rank (lower is better)',control:'Baseline rank',treatment:'Post-intervention rank',unit:'Independent matched query / page pair',method:'integer',direction:'lower'},
 journey:{hypothesis:'An agent-ready experience improves verified completion of a matched user goal',metric:'Verified goal completion (1=completed, 0=observed failure, blank=unknown)',control:'Existing discovery-to-action experience',treatment:'Agent-ready experience with semantic resources and discoverable capabilities',unit:'Independent matched journey / goal scenario (all requests and repeated prompts grouped)',method:'binary',direction:'higher'},
 counts:{hypothesis:'An intervention increases citations per independent matched observation',metric:'Citation count',control:'Baseline',treatment:'Intervention',unit:'Independent matched observation',method:'integer',direction:'higher'}
};
const META=['hypothesis','metric','control','treatment','unit','surface','protocolUrl','studySource'];
const str=(v,max=2000)=>{if(v===undefined||v===null)return '';if(typeof v!=='string')throw Error('Text fields must be strings.');if(v.length>max)throw Error('Text field exceeds '+max+' characters.');return v.trim()};
function value(v,method){if(v===null||v===undefined||v==='')return null;if(typeof v!=='number'&&typeof v!=='string')throw Error('Use integer values, not Boolean or structured values.');if(typeof v==='string'&&!/^-?\d+$/.test(v.trim()))throw Error('Invalid integer: '+v);const n=Number(v);if(!Number.isSafeInteger(n)||Math.abs(n)>1000000)throw Error('Values must be integers between -1000000 and 1000000.');if(method==='binary'&&n!==0&&n!==1)throw Error('Binary outcomes must be 0, 1 or blank (missing).');return n}
function normalise(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Expected a study object.');
 if(input.schemaVersion&&input.schemaVersion!=='0.3')throw Error('Unsupported schema version.');
 const method=input.method??'binary',direction=input.direction??'higher';
 if(!['binary','integer'].includes(method)||!['higher','lower'].includes(direction))throw Error('Unsupported method or direction.');
 const alpha=Number(input.alpha??5),minNet=Number(input.minNet??0);
 if(![1,5,10].includes(alpha)||!Number.isInteger(minNet)||minNet<0||minNet>100)throw Error('Invalid analysis thresholds.');
 if(!Array.isArray(input.rows)||input.rows.length<1||input.rows.length>LIMIT)throw Error('Provide 1–100 observation rows.');
 const ids=new Set();
 const rows=input.rows.map(r=>{
  if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Invalid observation object.');
  const id=str(r.id,150);if(!id||ids.has(id))throw Error('Missing or duplicate pair ID: '+id);ids.add(id);
  return {id,control:value(r.control,method),treatment:value(r.treatment,method),source:str(r.source,2000),observedAt:str(r.observedAt,100)};
 });
 const flags=Object.fromEntries(FLAGS.map(([k])=>[k,input.flags?.[k]===true]));
 const meta=Object.fromEntries(META.map(k=>[k,str(input[k])]));
 return {schemaVersion:'0.3',...meta,method,direction,alpha,minNet,synthetic:input.synthetic!==false,flags,rows};
}
function sample(name='citations',preset='weak'){
 const t=TEMPLATES[name]??TEMPLATES.citations;
 const counts=preset==='strong'?[8,0,2,2]:preset==='null'?[3,3,3,3]:[6,1,2,3];
 const [b,c,d,e]=counts;
 const pairs=[...Array(b).fill([0,1]),...Array(c).fill([1,0]),...Array(d).fill([1,1]),...Array(e).fill([0,0])];
 const rows=pairs.map((p,i)=>{
  let [a,z]=p;if(t.method==='integer'){if(t.direction==='lower'){a=10-p[0];z=10-p[1]}else{a=p[0]*2;z=p[1]*2}}
  return {id:'Q'+String(i+1).padStart(2,'0'),control:a,treatment:z,source:'Synthetic teaching fixture',observedAt:''};
 });
 return normalise({...t,surface:'Simulated AI visibility',synthetic:true,rows});
}
// RFC-style CSV parser, including quoted commas, quotes and line breaks.
function csvCells(text){
 const rows=[];let row=[],cell='',quoted=false,closed=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
  if(closed&&c!==','&&c!=='\r'&&c!=='\n')throw Error('Unexpected text after closing quote.');
  if(c==='"'){if(cell.length||closed)throw Error('Unexpected CSV quote.');quoted=true}
  else if(c===','){row.push(cell);cell='';closed=false}
  else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';closed=false}
  else cell+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote.');if(cell.length||row.length||closed){row.push(cell);rows.push(row)}
 return rows.filter(r=>r.some(c=>c.trim()!==''));
}
function importText(text,current){
 if(typeof text!=='string'||text.length>500000)throw Error('Input exceeds 500 KB.');
 text=text.replace(/^\uFEFF/,'').trim();if(!text)throw Error('No input.');
 let input;
 if(text[0]==='{'||text[0]==='['){
  const j=JSON.parse(text);const record=j['lab:record']?.['@value']??j;
  input=Array.isArray(record)?{...current,rows:record,synthetic:false}:{...current,...record,synthetic:record.synthetic!==false};
  if(!Array.isArray(input.rows))throw Error('JSON requires a rows array.');
 }else{
  const [header,...data]=csvCells(text);
  if(!header)throw Error('CSV header missing.');
  const h=header.map(x=>x.trim());
  if(new Set(h).size!==h.length||!['id','control','treatment'].every(k=>h.includes(k))||h.some(k=>!['id','control','treatment','source','observedAt'].includes(k)))throw Error('CSV headers: id,control,treatment[,source,observedAt].');
  input={...current,synthetic:false,rows:data.map((r,i)=>{
   if(r.length!==h.length)throw Error('Wrong column count on data row '+(i+1));
   return Object.fromEntries(h.map((k,j)=>[k,r[j]]));
  })};
 }
 // Imported declarations must be reviewed again; never trust an imported verdict.
 return normalise({...input,flags:{}});
}
function choose(n,k){if(k>n)return 0n;let c=1n;for(let i=0;i<k;i++)c=c*BigInt(n-i)/BigInt(i+1);return c}
function exact(b,c){const n=b+c,d=2n**BigInt(n);let t=0n;for(let i=0;i<=Math.min(b,c);i++)t+=choose(n,i);const num=2n*t>d?d:2n*t;return [num,d]}
function validDate(v){return /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(v)&&Number.isFinite(Date.parse(v))}
function measure(study){
 const complete=study.rows.filter(r=>r.control!==null&&r.treatment!==null);
 let b=0,c=0;for(const r of complete){const diff=(r.treatment-r.control)*(study.direction==='higher'?1:-1);if(diff>0)b++;if(diff<0)c++}
 const n=complete.length,[num,den]=exact(b,c);
 const original=complete.reduce((a,r)=>a+r.control,0),treated=complete.reduce((a,r)=>a+r.treatment,0);
 const analysisPass=b>c&&100n*num<=BigInt(study.alpha)*den&&100*(b-c)>=study.minNet*n;
 const metadataComplete=['hypothesis','metric','control','treatment','unit','surface','protocolUrl'].every(k=>!!study[k]);
 const sourceRecordsComplete=study.rows.every(r=>!!r.source&&validDate(r.observedAt));
 const missing=study.rows.length-n;
 const ready=analysisPass&&!missing&&metadataComplete&&sourceRecordsComplete&&FLAGS.every(([k])=>study.flags[k]);
 return {n,total:study.rows.length,missing,b,c,ties:n-b-c,num:num.toString(),den:den.toString(),p:Number(num)/Number(den),original,treated,net:n?(b-c)/n:null,analysisPass,metadataComplete,sourceRecordsComplete,ready,mayAssertEmpirical:false};
}
function graph(study,m){
 return {'@context':{'lab':'https://example.org/search-phenomics/lab/','prov':'http://www.w3.org/ns/prov#'},'@id':'_:study','@type':'lab:PairedVisibilityStudy','lab:record':{'@type':'@json','@value':study},'lab:hypothesis':study.hypothesis,'lab:metric':study.metric,'lab:method':study.method,'lab:synthetic':study.synthetic,'lab:surface':study.surface,'lab:observations':study.rows.map((r,i)=>({'@id':'_:pair'+i,'@type':'lab:MatchedObservation','lab:pairId':r.id,'lab:controlOutcome':r.control,'lab:treatmentOutcome':r.treatment,'lab:sourceReceipt':r.source,'prov:generatedAtTime':r.observedAt||null})),'lab:analysis':{'@type':'lab:ExactPairedAnalysis','lab:completePairs':m.n,'lab:missingPairs':m.missing,'lab:gains':m.b,'lab:losses':m.c,'lab:pNumerator':m.num,'lab:pDenominator':m.den,'lab:netFavorableShare':m.net,'lab:conditionalReviewGate':m.ready,'lab:empiricalClaimAuthorized':false},'lab:externallyReviewed':false};
}
const LEAN_CORE="-- Search Phenomics Workbench: bounded exact paired tests.\n-- Imported observations and declarations are not authenticated by Lean.\nset_option maxRecDepth 8192\nset_option maxHeartbeats 4000000\n\nabbrev Row := Option Int × Option Int\n\ndef complete (rows : List Row) : List (Int × Int) :=\n  rows.filterMap (fun r =>\n    match r.1, r.2 with\n    | some a, some b => some (a, b)\n    | _, _ => none)\n\ndef gains (rows : List Row) (higher : Bool) : Nat :=\n  ((complete rows).filter (fun x =>\n    if higher then decide (x.2 > x.1) else decide (x.2 < x.1))).length\n\ndef losses (rows : List Row) (higher : Bool) : Nat :=\n  ((complete rows).filter (fun x =>\n    if higher then decide (x.2 < x.1) else decide (x.2 > x.1))).length\n\n-- Multiplicative binomial recurrence: division is exact at each step for k ≤ n.\ndef chooseExact (n k : Nat) : Nat :=\n  if k > n then 0 else\n    (List.range k).foldl (fun acc i => acc * (n - i) / (i + 1)) 1\n\ndef denominator (rows : List Row) (higher : Bool) : Nat :=\n  2 ^ (gains rows higher + losses rows higher)\n\ndef numerator (rows : List Row) (higher : Bool) : Nat :=\n  let b := gains rows higher\n  let c := losses rows higher\n  min (denominator rows higher)\n    (2 * (List.range (min b c + 1)).foldl\n      (fun acc k => acc + chooseExact (b + c) k) 0)\n\ndef validValue (binary : Bool) (x : Option Int) : Bool :=\n  match x with\n  | none => true\n  | some v => if binary then decide (v = 0 ∨ v = 1)\n              else decide (-1000000 ≤ v ∧ v ≤ 1000000)\n\nstructure Study where\n  rows : List Row\n  binary : Bool\n  higher : Bool\n  alphaPercent : Nat\n  minNetPercent : Nat\n  protocol : Bool\n  holdout : Bool\n  independent : Bool\n  provenance : Bool\n  analysisPlan : Bool\n  metadataComplete : Bool\n  sourceRecordsComplete : Bool\n  synthetic : Bool\n  externallyReviewed : Bool\n\ndef wellFormed (s : Study) : Bool :=\n  decide (0 < s.rows.length ∧ s.rows.length ≤ 100 ∧\n    (s.alphaPercent = 1 ∨ s.alphaPercent = 5 ∨ s.alphaPercent = 10) ∧\n    s.minNetPercent ≤ 100) &&\n  s.rows.all (fun r => validValue s.binary r.1 && validValue s.binary r.2)\n\ndef analysisPass (s : Study) : Bool :=\n  wellFormed s &&\n  decide (gains s.rows s.higher > losses s.rows s.higher ∧\n    100 * numerator s.rows s.higher ≤ s.alphaPercent * denominator s.rows s.higher ∧\n    100 * (gains s.rows s.higher - losses s.rows s.higher) ≥\n      s.minNetPercent * (complete s.rows).length)\n\ndef readyForReview (s : Study) : Bool :=\n  analysisPass s &&\n  decide ((complete s.rows).length = s.rows.length) &&\n  s.protocol && s.holdout && s.independent && s.provenance &&\n  s.analysisPlan && s.metadataComplete && s.sourceRecordsComplete\n\ndef mayAssertEmpirical (s : Study) : Bool :=\n  readyForReview s && !s.synthetic && s.externallyReviewed\n\ntheorem no_unreviewed_claim (s : Study) (h : s.externallyReviewed = false) :\n    mayAssertEmpirical s = false := by simp [mayAssertEmpirical, h]\n\ntheorem no_synthetic_claim (s : Study) (h : s.synthetic = true) :\n    mayAssertEmpirical s = false := by simp [mayAssertEmpirical, h]\n\n-- Generated examples below check the browser's expected results.\n";
function proof(s,m){
 const tf=x=>x?'true':'false',opt=x=>x===null?'none':'some ('+x+' : Int)';
 const rows=s.rows.map(r=>'('+opt(r.control)+', '+opt(r.treatment)+')').join(',\n    ');
 return LEAN_CORE+'\n'+[
 'def study : Study := {',
 '  rows := ['+rows+']',
 '  binary := '+tf(s.method==='binary'),
 '  higher := '+tf(s.direction==='higher'),
 '  alphaPercent := '+s.alpha,
 '  minNetPercent := '+s.minNet,
 ...FLAGS.map(([k])=>'  '+k+' := '+tf(s.flags[k])),
 '  metadataComplete := '+tf(m.metadataComplete),
 '  sourceRecordsComplete := '+tf(m.sourceRecordsComplete),
 '  synthetic := '+tf(s.synthetic),
 '  externallyReviewed := false',
 '}',
 'example : wellFormed study = true := by decide',
 'example : study.rows.length = '+m.total+' := by decide',
 'example : (complete study.rows).length = '+m.n+' := by decide',
 'example : gains study.rows study.higher = '+m.b+' := by decide',
 'example : losses study.rows study.higher = '+m.c+' := by decide',
 'example : numerator study.rows study.higher = '+m.num+' := by decide',
 'example : denominator study.rows study.higher = '+m.den+' := by decide',
 'example : analysisPass study = '+tf(m.analysisPass)+' := by decide',
 'example : readyForReview study = '+tf(m.ready)+' := by decide',
 'example : mayAssertEmpirical study = false := by decide',
 '-- Negative control: uncomment to challenge the kernel.',
 '-- example : mayAssertEmpirical study = true := by decide',''
 ].join('\n');
}
