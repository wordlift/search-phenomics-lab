import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-features=WebMCP,WebMCPTesting','--enable-blink-features=WebMCP,WebMCPTesting']});
fs.mkdirSync('browser-results',{recursive:true});
const report={browser:browser.version(),url:process.env.WEBMCP_TEST_URL||'http://127.0.0.1:8765/',tests:[]};
const check=(name,fn)=>{fn();report.tests.push({name,pass:true});console.log('PASS:',name)};
try{
 const page=await browser.newPage({viewport:{width:1280,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(report.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!document.getElementById('agentStatus').textContent.includes('Checking'));
 report.api=await page.evaluate(()=>({secure:isSecureContext,documentAPI:typeof document.modelContext,discover:typeof document.modelContext?.getTools,invoke:typeof document.modelContext?.executeTool,legacy:typeof navigator.modelContext,status:document.getElementById('agentStatus').textContent}));
 console.log('Native API:',JSON.stringify(report.api));
 check('native document WebMCP API available',()=>{assert.equal(report.api.discover,'function');assert.equal(report.api.invoke,'function')});
 const discovered=await page.evaluate(async()=>{const t=await document.modelContext.getTools();return t.map(x=>({name:x.name,inputSchema:x.inputSchema,annotations:x.annotations}))});
 report.discovered=discovered;
 check('all six tools discovered from browser registry',()=>assert.deepEqual(discovered.map(x=>x.name).sort(),['analyze_visibility_evidence','export_research_graph','generate_lean_verification','list_research_methods','plan_visibility_study','prepare_visibility_study'].sort()));
 async function call(name,input){
   return page.evaluate(async({name,input})=>{
     const ctx=document.modelContext,tool=(await ctx.getTools()).find(x=>x.name===name);
     if(!tool)throw Error('Missing native tool: '+name);
     let result;try{result=await ctx.executeTool(tool,input)}catch(e){if(!String(e.message).startsWith('Failed to parse input'))throw e;result=await ctx.executeTool(tool,JSON.stringify(input))}
     return typeof result==='string'?JSON.parse(result):result;
   },{name,input});
 }
 const input={hypothesis:'Synthetic citation test',template:'citations',evidence:JSON.stringify({synthetic:true,rows:Array.from({length:8},(_,i)=>({id:'Q'+i,control:0,treatment:1}))})};
 const methods=await call('list_research_methods',{});
 check('method discovery',()=>{assert.equal(methods.limit,100);assert.ok(methods.templates.rank)});
 const plan=await call('plan_visibility_study',{hypothesis:input.hypothesis,template:'citations'});
 check('draft plan does not invent observations',()=>{assert.equal(plan.method,'binary');assert.equal(plan.rows,undefined)});
 const analysis=await call('analyze_visibility_evidence',input);
 report.analysis=analysis;
 check('exact paired statistics and abstention',()=>{assert.equal(analysis.gains,8);assert.equal(analysis.losses,0);assert.equal(analysis.exactP.decimal,.0078125);assert.equal(analysis.synthetic,true);assert.equal(analysis.empiricalClaimAuthorized,false);assert.equal(analysis.leanExecuted,false)});
 const invalid=await call('analyze_visibility_evidence',{...input,evidence:'0,2'});
 check('reject invalid binary evidence',()=>assert.ok(invalid.error));
 const missing=await call('analyze_visibility_evidence',{...input,evidence:'0,1\n,0'});
 check('missing outcome remains missing',()=>assert.equal(missing.missingPairs,1));
 const proof=await call('generate_lean_verification',input);
 check('actual generated Lean source, not claimed execution',()=>{assert.equal(proof.kernelExecuted,false);assert.ok(proof.lean.includes('example : numerator study.rows study.higher = 2 := by decide'))});
 fs.writeFileSync('browser-results/native.lean',proof.lean);
 const graph=await call('export_research_graph',input);
 check('JSON-LD export preserves synthetic status',()=>{assert.equal(graph['lab:synthetic'],true);assert.equal(graph['lab:analysis']['lab:empiricalClaimAuthorized'],false)});
 const journeyPlan=await call('plan_visibility_study',{hypothesis:'Synthetic journey completion',template:'journey'});
 check('native journey template includes evidence protocol',()=>{assert.equal(journeyPlan.journeyGuide.stages.length,8);assert.equal(journeyPlan.method,'binary')});
 const journeyAnalysis=await call('analyze_visibility_evidence',{hypothesis:'Synthetic journey completion',template:'journey',evidence:JSON.stringify({synthetic:true,rows:[{id:'P1',control:0,treatment:1},{id:'P2',control:null,treatment:0}]})});
 check('native journey analysis preserves unknown outcome',()=>{assert.equal(journeyAnalysis.gains,1);assert.equal(journeyAnalysis.missingPairs,1);assert.equal(journeyAnalysis.empiricalClaimAuthorized,false)});
 await page.locator('#quickTemplate').selectOption('journey');
 await page.locator('#quickQuestion').fill('Can agents complete a verified goal?');
 await page.locator('#journeyGuide').waitFor({state:'visible'});
 const prompt=await page.locator('#researchPrompt').textContent();
 check('dynamic journey prompt includes selected thesis and safeguards',()=>{assert.ok(prompt.includes('Can agents complete a verified goal?'));assert.ok(prompt.includes('template: journey'));assert.ok(prompt.includes('availability check is not a booking'))});
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);
 await page.locator('#copyResearchPrompt').click();
 await page.waitForFunction(()=>document.getElementById('promptStatus').textContent.includes('Prompt copied'));
 const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
 check('copy prompt writes exact text',()=>assert.equal(clipboard,prompt));
 const links=await page.locator('.assistant-link').evaluateAll(nodes=>nodes.map(n=>({href:n.href,loaded:n.querySelector('img').complete&&n.querySelector('img').naturalWidth>0})));
 check('assistant links and local SVG marks load',()=>{assert.deepEqual(links.map(x=>x.href),['https://chatgpt.com/','https://claude.ai/new']);assert.ok(links.every(x=>x.loaded))});
 const before=await page.locator('#f-hypothesis').inputValue();
 const staged=await call('prepare_visibility_study',input);
 check('agent staging waits for human approval',()=>assert.equal(staged.status,'awaiting_user_review'));
 assert.equal(await page.locator('#f-hypothesis').inputValue(),before);
 await page.locator('#agentPreview').waitFor({state:'visible'});
 await page.screenshot({path:'browser-results/staged.png',fullPage:false});
 await page.locator('#acceptAgent').click();
 await page.locator('#quickResult').waitFor({state:'visible'});
 check('human approval loads study and updates UI',()=>{});
 assert.equal(await page.locator('#f-hypothesis').inputValue(),input.hypothesis);
 assert.equal(await page.locator('#quickCounts').textContent(),'8 / 0');
 await page.screenshot({path:'browser-results/loaded.png',fullPage:false});
 check('no page JavaScript errors',()=>assert.deepEqual(errors,[]));
 console.log('Native WebMCP tests completed');
}finally{
 fs.writeFileSync('browser-results/report.json',JSON.stringify(report,null,2));
 await browser.close();
}
