import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('lab-001.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const end=script.indexOf("$('weak').onclick");
assert.ok(end>0);
const ctx=vm.createContext({});
vm.runInContext(script.slice(0,end),ctx);
const results=vm.runInContext(`
const tests=[];
function setRows(g,l,both,neither){
  pairs=[...Array(g).fill([false,true]),...Array(l).fill([true,false]),...Array(both).fill([true,true]),...Array(neither).fill([false,false])];
}
for (const [name,g,l,both,neither] of [['weak',6,1,2,3],['strong',8,0,2,2],['null',3,3,3,3],['reverse',0,8,2,2],['zero',0,0,6,6],['below',5,0,3,4],['above',6,0,3,3]]) {
 setRows(g,l,both,neither);
 for (const complete of [false,true]) {
   flags=Object.fromEntries(definitions.map(([k])=>[k,complete]));
   const m=metrics();
   tests.push({name,complete,m,graph:makeGraph(m),lean:makeLean(m)});
 }
}
setRows(8,0,2,2);
for(const [missing] of definitions){
 flags=Object.fromEntries(definitions.map(([k])=>[k,k!==missing]));
 const m=metrics();
 tests.push({name:'missing-'+missing,complete:false,m,graph:makeGraph(m),lean:makeLean(m)});
}
const exhaustive=[];
for(let g=0;g<=12;g++)for(let l=0;l<=12-g;l++){
 setRows(g,l,0,12-g-l);exhaustive.push({g,l,p:exactP(g,l)});
}
JSON.stringify({tests,exhaustive})`,ctx);
const {tests,exhaustive}=JSON.parse(results);
// Independent reference: enumerate every fair-coin sequence, not Pascal recurrence.
for(const {g,l,p} of exhaustive){
 const n=g+l;let tails=0;
 for(let mask=0;mask<2**n;mask++){
  let ones=0;for(let i=0;i<n;i++)ones+=(mask>>i)&1;
  if(ones<=Math.min(g,l)||ones>=Math.max(g,l))tails++;
 }
 assert.equal(p,tails/2**n);
}
assert.equal(exhaustive.length,91);
const core=fs.readFileSync('lean/ClaimGate.lean','utf8').split('-- Strong signal,')[0];
fs.mkdirSync('generated',{recursive:true});
for(const t of tests){
 const expected=t.name.startsWith('missing-')?.0078125:{weak:.125,strong:.0078125,null:1,reverse:.0078125,zero:1,below:.0625,above:.03125}[t.name];
 assert.equal(t.m.p,expected);
 assert.equal(t.m.eligible,(t.name==='strong'||t.name==='above')&&t.complete);
 assert.equal(t.graph['lab:synthetic'],true);
 assert.equal(t.graph['lab:realWorldClaimAdmissible'],false);
 assert.equal(t.graph['lab:observations'].length,12);
 assert.ok(t.lean.startsWith(core),'Browser Lean and static Lean policy differ');
 assert.ok(t.lean.includes('pairs := ['));
 assert.ok(t.lean.includes('example : exactNumerator toy.pairs'));
 assert.ok(t.lean.includes('example : exactDenominator toy.pairs'));
 fs.writeFileSync('generated/'+t.name+'-'+t.complete+'.lean',t.lean);
}
assert.equal(tests.length,19);
console.log('PASS: 91 exact-p combinations, 19 scenarios; source parity, evidence export; Lean fixtures generated');
