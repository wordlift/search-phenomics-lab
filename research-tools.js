'use strict';
// Same pure functions for the human starter and WebMCP. No network or local study access.
function planQuestion(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Provide a question object.');
 const hypothesis=str(input.hypothesis,2000);if(!hypothesis)throw Error('Enter a falsifiable hypothesis.');
 const template=input.template??'citations';
 if(!Object.hasOwn(TEMPLATES,template))throw Error('Choose a supported outcome template.');
 const t=TEMPLATES[template];
 return {...t,hypothesis,template,surface:str(input.surface),protocolUrl:str(input.protocolUrl),
 method:t.method,direction:t.direction,alpha:5,minNet:0,
 instructions:'Define the endpoint and comparison before collecting evidence. Use one independent matched unit per row; group repeated prompts. No unpaired or clustered inference. Default alpha 0.05 is illustrative, not preregistered.',
 csvHeader:'id,control,treatment,source,observedAt',
 evidenceRequired:'Supply actual matched observations. Do not invent missing outcomes or turn unknown values into zero.',
 ...(template==='journey'?{journeyGuide:{stages:['Discovery','Destination exploration','Knowledge retrieval','Planning','Live conditions','Capability invocation','Evaluation','Booking / goal completion'],observability:['HTTP/Cloudflare logs','Application telemetry and trace IDs','Semantic entities, resources and capabilities'],eventFields:['timestamp','operator','identityConfidence','journeyId','journeyIdConfidence','activity','protocol','resource','entity','stage','status','outcome','duration'],endpoint:'Define a goal in advance; score 1 only when a permitted goal has a verified completion receipt, 0 only for an observed failure, and blank for unobservable or ambiguous outcomes. A crawler request, a 200 response or a booking availability lookup is not a booking. Do not infer identity or link independent sessions without evidence.',comparison:'Compare matched independent goal scenarios with a fixed observation window. Aggregate requests into journeys before testing; use a verified correlation ID when possible, disclose inferred links and exclude ambiguous cases from confirmatory analysis. Raw journey reconstruction is descriptive and is not implemented by this paired test.'}}:{})};
}
function guidedStudy(input){
 const p=planQuestion(input);
 if(typeof input.evidence!=='string'||!input.evidence.trim())throw Error('Add actual paired observations or use the explicitly synthetic example.');
 const s=normalise({...p,synthetic:true,rows:[{id:'empty',control:null,treatment:null}]});
 let raw=input.evidence.trim();
 // Simple two-column lines; preserve explicit CSV/JSON for provenance.
 if(/^(?:[+-]?\d+|)\s*,\s*(?:[+-]?\d+|)(?:\r?\n(?:[+-]?\d+|)\s*,\s*(?:[+-]?\d+|))*$/.test(raw)){
  raw='id,control,treatment\n'+raw.split(/\r?\n/).map((line,i)=>'P'+(i+1)+','+line).join('\n');
 }
 const imported=importText(raw,s);
 if(imported.method!==p.method||imported.direction!==p.direction)throw Error('Imported study method/direction differs from the selected template. Use the full workbench for custom designs.');
 return normalise({...imported,hypothesis:p.hypothesis,flags:{}});
}
function explainStudy(s){
 const m=measure(s);
 const reasons=[];
 if(!m.analysisPass)reasons.push('Statistical threshold or favorable direction not met.');
 if(m.missing)reasons.push('Incomplete pairs.');
 if(!m.metadataComplete)reasons.push('Missing study metadata/protocol.');
 if(!m.sourceRecordsComplete)reasons.push('Missing source records or dates.');
 if(!FLAGS.every(([k])=>s.flags[k]))reasons.push('Design and provenance declarations unconfirmed.');
 return {method:s.method==='binary'?'Exact paired McNemar':'Exact paired sign test',synthetic:s.synthetic,completePairs:m.n,missingPairs:m.missing,control:s.method==='binary'&&m.n?m.original/m.n:null,treatment:s.method==='binary'&&m.n?m.treated/m.n:null,gains:m.b,losses:m.c,ties:m.ties,netFavorableShare:m.net,exactP:{numerator:m.num,denominator:m.den,decimal:m.p},analysisPass:m.analysisPass,conditionalReviewGate:m.ready,empiricalClaimAuthorized:false,leanExecuted:false,reasons,limitations:'Retrospective results are exploratory; test assumes independent matched units and exchangeable discordant directions. No causal inference or source authentication.'};
}
const questionSchema={type:'object',properties:{hypothesis:{type:'string',minLength:1,maxLength:2000,description:'User thesis, not invented evidence.'},template:{type:'string',enum:Object.keys(TEMPLATES),default:'citations',description:'Select a compatible paired outcome; unsupported study designs must not be forced into this test.'},surface:{type:'string'},protocolUrl:{type:'string'}},required:['hypothesis'],additionalProperties:false};
const evidenceSchema={...questionSchema,properties:{...questionSchema.properties,evidence:{type:'string',maxLength:500000,description:'User-authorized paired CSV, JSON, or lines of control,treatment values. Blank = missing. No synthetic observations unless explicitly marked.'}},required:['hypothesis','evidence']};
function researchTools(stage){
 const wrap=fn=>input=>{try{return fn(input)}catch(e){return {error:e.message}}};
 const tool=(name,description,inputSchema,fn,untrusted=false)=>({name,description,inputSchema,annotations:{readOnlyHint:true,untrustedContentHint:untrusted},execute:wrap(fn)});
 const tools=[
 tool('list_research_methods','List supported AI visibility outcomes and test limitations. Start here to choose a valid paired design.',{type:'object',properties:{},additionalProperties:false},()=>({templates:TEMPLATES,limit:LIMIT,...(typeof ajaTools==='function'?{observational:{mode:'AJA journey analysis',limit:AJA_MAX,tools:ajaTools().map(t=>t.name)}}:{}),unsupported:['unpaired groups','clustered or repeated independent rows','continuous outcomes without integer scale','causal attribution from before/after alone']})),
 tool('plan_visibility_study','Create a draft paired study protocol from a user hypothesis. No search calls or generated observations.',questionSchema,planQuestion,true),
 tool('analyze_visibility_evidence','Analyze only evidence explicitly supplied in this call. Return exact paired statistics, limitations and abstention status. Does not read the open page study or run Lean.',evidenceSchema,input=>explainStudy(guidedStudy(input))),
 tool('generate_lean_verification','Generate Lean 4 source for explicitly supplied paired evidence, including exact counts and fraction. Does not execute Lean or upload data. Use a local kernel for restricted data.',evidenceSchema,input=>{const s=guidedStudy(input);return {analysis:explainStudy(s),lean:proof(s,measure(s)),kernelExecuted:false}}),
 tool('export_research_graph','Build provisional JSON-LD from explicitly supplied evidence. No publishing or network access.',evidenceSchema,input=>{const s=guidedStudy(input);return graph(s,measure(s))},true)
 ];
 if(typeof stage==='function')tools.push({name:'prepare_visibility_study',description:'Prepare the user-authorized evidence for display in the playground. Shows a preview and requires the human to load it; does not replace existing study, execute Lean or publish.',inputSchema:evidenceSchema,annotations:{readOnlyHint:false,untrustedContentHint:true},execute:wrap(input=>{const s=guidedStudy(input);stage(s);return {status:'awaiting_user_review',pairs:s.rows.length,synthetic:s.synthetic,empiricalClaimAuthorized:false}})});
 if(typeof ajaTools==='function')tools.push(...ajaTools());
 return tools;
}
async function registerResearchTools(context,stage){
 if(!context||typeof context.registerTool!=='function')return {available:false,registered:[],errors:[]};
 const registered=[],errors=[];
 for(const t of researchTools(stage)){try{await context.registerTool(t);registered.push(t.name)}catch(e){errors.push({tool:t.name,error:String(e)})}}
 return {available:true,registered,errors};
}
