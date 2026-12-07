import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('index.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const end=script.indexOf("$('weak').onclick");
assert.ok(end>0);
const ctx=vm.createContext({});
vm.runInContext(script.slice(0,end),ctx);
const results=vm.runInContext(`
const tests=[];
for (const [name,g,l,both,neither] of [['weak',6,1,2,3],['strong',8,0,2,2],['null',3,3,3,3],['reverse',0,8,2,2],['zero',0,0,6,6]]) {
 pairs=[...Array(g).fill([false,true]),...Array(l).fill([true,false]),...Array(both).fill([true,true]),...Array(neither).fill([false,false])];
 for (const complete of [false,true]) {
   flags=Object.fromEntries(definitions.map(([k])=>[k,complete]));
   const m=metrics();
   tests.push({name,complete,m,graph:makeGraph(m),lean:makeLean(m)});
 }
}
JSON.stringify(tests)`,ctx);
fs.mkdirSync('generated',{recursive:true});
for(const t of JSON.parse(results)){
 const expected={weak:.125,strong:.0078125,null:1,reverse:.0078125,zero:1}[t.name];
 assert.equal(t.m.p,expected);
 assert.equal(t.m.eligible,t.name==='strong'&&t.complete);
 assert.equal(t.graph['lab:synthetic'],true);
 assert.equal(t.graph['lab:realWorldClaimAdmissible'],false);
 assert.equal(t.graph['lab:observations'].length,12);
 fs.writeFileSync('generated/'+t.name+'-'+t.complete+'.lean',t.lean);
}
console.log('PASS: 10 scenarios; exact test, policy, evidence export; Lean fixtures generated');
