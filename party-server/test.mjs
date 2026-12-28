import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {webcrypto} from "node:crypto";
class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env;}}
class Storage{constructor(){this.map=new Map();}async get(k){const v=this.map.get(k);return v===undefined?undefined:structuredClone(v);}async put(k,v){this.map.set(k,structuredClone(v));}async transaction(fn){return fn(this);}async setAlarm(n){this.alarmAt=n;}async deleteAll(){this.map.clear();}}
const path=process.argv[2]||"party-worker.mjs",source=fs.readFileSync(path,"utf8").replace('import { DurableObject } from "cloudflare:workers";','').replace("export class PartyRoom","class PartyRoom").replace("export default {","const worker={")+"\nthis.PartyRoom=PartyRoom;this.worker=worker;";
const context={DurableObject,crypto:webcrypto,Response,Request,URL,console,structuredClone};vm.runInNewContext(source,context);
const rooms=new Map();const env={ROOMS:{idFromName(c){return c;},get(c){if(!rooms.has(c))rooms.set(c,new context.PartyRoom({storage:new Storage()},{}));return rooms.get(c);}},ASSETS:{fetch(){return new Response("static");}}};
async function call(method,url,payload,token){const headers={};if(token)headers.authorization="Bearer "+token;if(payload!==undefined)headers["content-type"]="application/json";const response=await context.worker.fetch(new Request("https://example.test"+url,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload)}),env);return {status:response.status,body:await response.json()};}
const created=await call("POST","/api/rooms",{});assert.equal(created.status,200);const host=created.body.token,code=created.body.state.code,base="/api/rooms/"+code+"/";assert.equal(code.length,6);
assert.equal((await call("GET",base+"state")).status,401);
const a=await call("POST",base+"join",{name:"Ala"}),b=await call("POST",base+"join",{name:"Bartek"});
assert.equal(a.status,200);assert.equal(b.status,200);assert.equal((await call("POST",base+"join",{name:"ala"})).status,409);
const pa=a.body.token,pb=b.body.token;
assert.equal((await call("POST",base+"action",{action:"start",mode:"quiz"},pa)).status,403);
let current=await call("POST",base+"action",{action:"start",mode:"quiz",count:5,seconds:30},host);
assert.equal(current.status,200);assert.equal(current.body.phase,"question");assert.equal("correct" in current.body.question,false);assert.equal(current.body.result,null);
const storage=rooms.get(code).ctx.storage;
const internal=await storage.get("room"),right=internal.rounds[0].correct;
const answer=(token,value,roundId=current.body.roundId)=>call("POST",base+"action",{action:"answer",value,roundId},token);
let first=await answer(pa,right);assert.equal(first.body.answered,1);
let duplicate=await answer(pa,(right+1)%4);assert.equal(duplicate.body.me.answer,right);
assert.equal((await answer(pb,right,"wrong-round")).status,409);
let result=await answer(pb,(right+1)%4);assert.equal(result.body.phase,"reveal");assert.equal(result.body.result.right,right);assert.equal(result.body.players.find(p=>p.name==="Ala").score,100);
assert.equal((await answer(pa,right)).status,409);
for(let i=1;i<5;i++){current=await call("POST",base+"action",{action:"next"},host);assert.equal(current.body.phase,"question");await call("POST",base+"action",{action:"reveal"},host);}
current=await call("POST",base+"action",{action:"next"},host);assert.equal(current.body.phase,"finished");
current=await call("POST",base+"action",{action:"start",mode:"estimate"},host);const s=await storage.get("room"),correct=s.rounds[0].correct;
await answer(pa,correct);result=await answer(pb,correct+10);assert.equal(result.body.result.right,correct);assert.equal(result.body.players.find(p=>p.name==="Ala").score,200);
for(let i=1;i<5;i++){await call("POST",base+"action",{action:"next"},host);await call("POST",base+"action",{action:"reveal"},host);}await call("POST",base+"action",{action:"next"},host);
for(const mode of ["choice","who"]){current=await call("POST",base+"action",{action:"start",mode,count:5},host);assert.equal(current.body.phase,"question");await answer(pa,0);result=await answer(pb,0);assert.equal(result.body.phase,"reveal");assert.equal(result.body.result.right[0],0);for(let i=1;i<5;i++){await call("POST",base+"action",{action:"next"},host);await call("POST",base+"action",{action:"reveal"},host);}await call("POST",base+"action",{action:"next"},host);}
current=await call("POST",base+"action",{action:"start",mode:"quiz"},host);
const expired=await storage.get("room");expired.deadline=Date.now()-1;await storage.put("room",expired);const timed=await call("GET",base+"state",undefined,pa);assert.equal(timed.body.phase,"reveal");
console.log("PASS: creation, two players, host permissions, hidden correct answer, duplicate answer, stale round, scores, four games, five rounds, expiry timer.");
const solo=await call("POST","/api/rooms",{solo:true});assert.equal(solo.status,200);assert.equal(solo.body.state.role,"solo");assert.equal(solo.body.state.players.length,3);assert.equal(solo.body.state.players.filter(p=>p.bot).length,2);
const sb="/api/rooms/"+solo.body.state.code+"/",st=solo.body.token;
assert.equal((await call("POST",sb+"join",{name:"Gość"})).status,403);
for(const mode of ["quiz","estimate","choice","who"]){
 let s=await call("POST",sb+"action",{action:"start",mode,count:5,seconds:30},st);
 assert.equal(s.status,200);assert.equal(s.body.role,"solo");assert.equal(s.body.answered,2);
 for(let i=0;i<5;i++){
  const room=await rooms.get(solo.body.state.code).ctx.storage.get("room"),q=room.rounds[i];
  const ans=mode==="quiz"||mode==="estimate"?q.correct:0;
  let r=await call("POST",sb+"action",{action:"answer",value:ans,roundId:s.body.roundId},st);
  assert.equal(r.status,200);assert.equal(r.body.phase,"reveal");assert.equal(r.body.result.answers.length,3);assert.equal(r.body.role,"solo");
  if(mode==="quiz"||mode==="estimate")assert.ok(r.body.result.winners.includes(r.body.me.id));
  s=await call("POST",sb+"action",{action:"next"},st);assert.equal(s.status,200);
 }
 assert.equal(s.body.phase,"finished");
}
assert.equal((await call("POST",sb+"action",{action:"lobby"},st)).body.phase,"lobby");
console.log("PASS: solo room with two bots, privacy, four complete games, scoring, next round and lobby.");
const difficultyRoom=await call("POST","/api/rooms",{solo:true});assert.equal(difficultyRoom.status,200);const db="/api/rooms/"+difficultyRoom.body.state.code+"/",dt=difficultyRoom.body.token;
let d=await call("POST",db+"action",{action:"start",mode:"quiz",difficulty:"hard",count:5,seconds:30},dt);
assert.equal(d.body.question.level,"hard");assert.equal(d.body.difficulty,"hard");assert.equal(d.body.result,null);assert.equal("explanation" in d.body.question,false);
const seen=new Set();
for(let gameNumber=0;gameNumber<2;gameNumber++){
 if(gameNumber)d=await call("POST",db+"action",{action:"start",mode:"quiz",difficulty:"hard",count:5},dt);
 for(let i=0;i<5;i++){
  assert.equal(d.body.question.level,"hard");assert.equal(seen.has(d.body.question.prompt),false);seen.add(d.body.question.prompt);
  const inner=await rooms.get(difficultyRoom.body.state.code).ctx.storage.get("room");
  let answer=await call("POST",db+"action",{action:"answer",value:inner.rounds[i].correct,roundId:d.body.roundId},dt);
  assert.equal(answer.body.phase,"reveal");assert.ok(answer.body.result.explanation.length>0);
  d=await call("POST",db+"action",{action:"next"},dt);
 }assert.equal(d.body.phase,"finished");
}
d=await call("POST",db+"action",{action:"start",mode:"quiz",difficulty:"medium",count:20},dt);
assert.equal(d.body.total,20);assert.equal(d.body.question.level,"medium");
console.log("PASS: harder question levels, 20-round quiz, no repeats over two games, explanations hidden until reveal.");