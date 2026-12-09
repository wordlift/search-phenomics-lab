import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('workbench.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
const result=run('JSON.stringify((()=>{const out=[];const add=(name,s)=>{const m=measure(s);out.push({name,m,lean:proof(s,m),graph:graph(s,m)})}; for(const name of Object.keys(TEMPLATES))for(const p of ["weak","strong","null"])add(name+"-"+p,sample(name,p));const strong=sample("citations","strong");const real=normalise({...strong,synthetic:false,protocolUrl:"protocol-v1",rows:strong.rows.map(r=>({...r,source:"receipt",observedAt:"2026-12-01"})),flags:Object.fromEntries(FLAGS.map(([k])=>[k,true]))});add("ready",real);add("missing",normalise({...real,rows:real.rows.map((r,i)=>i===0?{...r,control:null}:r)}));add("min-effect",normalise({...real,minNet:90}));add("alpha",normalise({...real,alpha:1}));add("reverse",normalise({...real,direction:"lower"}));add("large",normalise({...real,rows:Array.from({length:100},(_,i)=>({id:String(i),control:0,treatment:i<65?1:0,source:"receipt",observedAt:"2026-12-01"}))}));add("mixed-large",normalise({...real,rows:Array.from({length:100},(_,i)=>({id:String(i),control:i<50?0:1,treatment:i<50?1:0,source:"receipt",observedAt:"2026-12-01"}))}));add("all-missing",normalise({...real,rows:[{id:"Q",control:null,treatment:null}]}));return out})())');
const rows=JSON.parse(result);
for(const t of rows){assert.equal(t.m.mayAssertEmpirical,false);assert.equal(t.graph['lab:analysis']['lab:empiricalClaimAuthorized'],false);if(t.name.endsWith('-weak'))assert.equal(t.m.p,.125);if(t.name.endsWith('-strong'))assert.equal(t.m.p,.0078125);if(t.name.endsWith('-null'))assert.equal(t.m.p,1);if(t.name==='ready')assert.equal(t.m.ready,true);if(['missing','min-effect','reverse','all-missing'].includes(t.name))assert.equal(t.m.ready,false);assert.ok(t.lean.startsWith(fs.readFileSync('lean/Workbench.lean','utf8')));fs.mkdirSync('generated',{recursive:true});fs.writeFileSync('generated/workbench-'+t.name+'.lean',t.lean)}
assert.equal(run('importText("id,control,treatment,source,observedAt\\nQ1,0,1,\\\"a,b\\\",2026-12-01\\nQ2,,0,,",sample()).rows[0].source'),'a,b');
assert.equal(run('importText("id,control,treatment\\nQ1,,0",sample()).rows[0].control'),null);
assert.equal(run('importText(JSON.stringify(graph(sample(),measure(sample()))),sample()).synthetic'),true);
assert.equal(run('importText(JSON.stringify({...sample(),flags:{protocol:true}}),sample()).flags.protocol'),false);
for(const csv of ['id,control,treatment\nQ1,0,2','id,control,treatment\nQ1,0,1\nQ1,1,1','id,control,treatment\nQ1,0','id,control,treatment\nQ1,0,"1','id,control,treatment\nQ1,0,1,extra'])assert.throws(()=>run('importText('+JSON.stringify(csv)+',sample())'));
assert.equal(run('measure(sample("rank","strong")).b'),8);
for(let b=0;b<=12;b++)for(let c=0;c<=12-b;c++){const x=run('exact('+b+','+c+').map(String).join("/")');let n=b+c,tail=0;for(let i=0;i<2**n;i++){let k=0;for(let j=0;j<n;j++)k+=(i>>j)&1;if(k<=Math.min(b,c)||k>=Math.max(b,c))tail++}assert.equal(x,tail+'/'+2**n)}
console.log('PASS: '+rows.length+' generated workbench scenarios; 91 independent exact tests; strict import and abstention checks');

assert.throws(()=>run('normalise({...sample(),rows:[{id:"Q",control:[],treatment:1}]})'));
assert.throws(()=>run('normalise({...sample(),rows:[{id:"Q",control:true,treatment:1}]})'));
