const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = vm.createContext({
  structuredClone,localStorage:{getItem:()=>null,setItem(){}}
});
const source = name=>fs.readFileSync(`${__dirname}/${name}`,"utf8");
for (const [,name] of source("index.html").matchAll(/<script defer src="([^"]+)"/g)) {
  if (name!=="lab.js") vm.runInContext(source(name),app,{filename:name});
}
const {newEntry,checkPacket,reportFor,toggleSOS,fleetProgress,releasedIds} = vm.runInContext(
  "({newEntry,checkPacket,reportFor,toggleSOS,fleetProgress,releasedIds})",app);

test("SOS consent is per request and captain, separate from solutions and team progress",()=>{
  const captain = crypto.randomUUID();
  const item = {...newEntry(),code:"passing solution"};
  const log = {pilot:crypto.randomUUID(),name:"Pilot",updated:1,entries:{step:item}};
  const snapshot = {code:"unfinished draft",error:"SyntaxError"};
  toggleSOS(item,snapshot,captain);
  item.sosAt = 1;
  const shared = checkPacket(reportFor(log,false,captain),"report").entries.step;
  assert.deepEqual({...shared.sosAttachment},snapshot);
  assert.equal(shared.code,undefined);
  assert.equal(shared.sosCaptain,undefined);
  assert.equal(reportFor(log,true,crypto.randomUUID()).entries.step.sosAttachment,undefined);
  assert.doesNotMatch(JSON.stringify(fleetProgress(log)),/draft|SyntaxError|solution/);
  toggleSOS(item);
  assert.equal(item.sosAttachment,undefined);
  toggleSOS(item);
  item.sosAt = 2;
  assert.equal(reportFor(log,true,captain).entries.step.sosAttachment,undefined);
  assert.equal(shared.sosAttachment.code,"unfinished draft");
  for (const invalid of [{...snapshot,code:"x".repeat(20001)},{...snapshot,error:42},{...snapshot,other:1}]) {
    item.sosAttachment = invalid;
    assert.throws(()=>checkPacket({...log,type:"report",version:1},"report"),/Incorrect recording/);
  }
});

test("Slack receives only an authenticated new SOS, a known mission link and its scope",async()=>{
  const {notify} = await import("./supabase/functions/sos-slack/notify.mjs");
  const secret = crypto.randomUUID();
  const env = key=>({SOS_WEBHOOK_SECRET:secret,SLACK_WEBHOOK_URL:"https://hooks.slack.com/services/test",
    SOS_SITE_URL:"https://example.org/lab/"})[key];
  const sent = [];
  const call = async (mission,token=secret,type="INSERT",kind="team",callsign="Rover")=>{
    const request = new Request("https://example.org/",{method:"POST",headers:{"x-sos-secret":token},
      body:JSON.stringify({schema:"public",table:"qa_sos_alerts",type,record:{mission,kind,callsign,note:"private",code:"private"}})});
    return (await notify(request,env,async (_,options)=>{ sent.push(JSON.parse(options.body)); return {ok:true}; })).status;
  };
  assert.equal(await call(releasedIds[0],"wrong"),401);
  assert.equal(await call(releasedIds[0],secret,"UPDATE"),400);
  await call("unknown");
  await call("foo|<!channel>");
  assert.equal(sent.length,0);
  for (const id of releasedIds) {
    assert.equal(await call(id),204);
    assert.ok(sent.at(-1)?.text.includes(`https://example.org/lab/#mission=${id}|`));
  }
  await call(releasedIds[0],secret,"INSERT","personal");
  assert.match(sent.at(-1).text,/personal · Rover/);
  await call(releasedIds[0],secret,"INSERT","team","<!channel>");
  assert.match(sent.at(-1).text,/team · Pilot/);
  assert.doesNotMatch(JSON.stringify(sent),/private/);
});
