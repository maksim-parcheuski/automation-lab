const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = file => fs.readFileSync(path.join(__dirname,file),"utf8");
const scripts = [...read("index.html").matchAll(/<script defer src="([^"]+)"/g)].map(match=>match[1]);
const storage = new Map();
const context = vm.createContext({
  structuredClone,
  localStorage: {
    getItem:key=>storage.get(key) ?? null,
    setItem:(key,value)=>storage.set(key,value)
  }
});
for (const file of scripts) {
  const script = new vm.Script(read(file),{filename:file});
  if (file !== "lab.js") script.runInContext(context);
}
const course = vm.runInContext(`({lessons,worlds,topics,skills,badges,byId,prerequisite,complete,
  cleared,done,resumeLesson,lastKey,legacyProgress,matchesExpected,runChecks,gitState,gitStep,
  availableSignals,reachableMission,checkPacket,newPacket,newEntry,reportFor,requireNewer,
  reportChanges,flightStats,radarCases,radarCode,scanVersions,routesQA,assignRoute,assignedMissions,nextRouteMission})`,context);

test("only the owner's GitHub provider identity grants administrative access",()=>{
  const owner = vm.runInContext("isLanguageOwner",context);
  assert.equal(owner(null),false);
  assert.equal(owner({user_metadata:{user_name:"maksim-parcheuski"}}),false);
  assert.equal(owner({identities:[{provider:"github",id:"123"}]}),false);
  assert.equal(owner({identities:[{provider:"email",id:"91889214"}]}),false);
  assert.equal(owner({identities:[{provider:"github",id:"91889214"}]}),true);
});

test("additional Russian access follows the verified account grant and revocation",async()=>{
  const allowed = vm.runInContext("canUseRussian",context);
  let grant = "student";
  const client = {from:()=>({select(){return this;},eq(field,id){
    assert.equal(field,"user_id");
    return {maybeSingle:async()=>({data:id===grant ? {user_id:id} : null})};
  }})};
  assert.equal(await allowed(client,null),false);
  assert.equal(await allowed(client,{id:"other"}),false);
  assert.equal(await allowed(client,{id:"student"}),true);
  grant = null;
  assert.equal(await allowed(client,{id:"student"}),false);
  assert.equal(await allowed(client,{identities:[{provider:"github",id:"91889214"}]}),true);
});

test("every English UI and lesson string has both translations",()=>{
  const dictionary = vm.runInContext("translations",context);
  const keys = [];
  for (const file of scripts) {
    if (file==="translations.js") continue;
    for (const [,literal] of read(file).matchAll(/\btr\(("(?:[^"\\]|\\.)*")\)/g)) keys.push(JSON.parse(literal));
  }
  for (const text of keys) {
    assert.doesNotMatch(text,/[а-яё]/i);
    assert.ok(dictionary[text]?.[0] && dictionary[text]?.[1],text);
  }
});

test("localized courses keep the same mission IDs, code and test inputs",()=>{
  const snapshot = "JSON.stringify(lessons.map(g=>[g.id,g.starter,g.tests]))";
  for (const lang of ["en","ru"]) {
    const localized = vm.createContext({structuredClone,localStorage:context.localStorage});
    for (const file of scripts) {
      if (file!=="lab.js") vm.runInContext(read(file),localized,{filename:file});
      if (file==="locale.js") vm.runInContext(`language="${lang}"`,localized);
    }
    assert.equal(vm.runInContext(snapshot,localized),vm.runInContext(snapshot,context));
    assert.equal(vm.runInContext("lessons[0].title",localized),lang==="en" ? "Collect the star" : "Забери звезду");
  }
});

test("fleet separates last activity, earlier SOS and migrated victories by world",()=>{
  const report = {entries:{loop:{last:50},step:{last:20,sos:true,passed:15},color:{last:0,passed:1}}};
  const robot = course.flightStats(report,["step","route","loop"]);
  assert.equal(robot.latest,"loop");
  assert.equal(robot.sos,"step");
  assert.equal(robot.passed,1);
  const migrated = course.flightStats(report,["color"]);
  assert.equal(migrated.latest,undefined);
  assert.equal(migrated.passed,1);
  assert.equal(migrated.sos,undefined);
});

test("expedition order survives jsonb reordering and older replies without an order",()=>{
  const plan = course.assignRoute(course.newPacket("reply","00000000-0000-4000-a000-000000000002"),["step","route","loop"]);
  plan.entries = Object.fromEntries(Object.entries(plan.entries).reverse());
  assert.deepEqual([...course.assignedMissions(plan)],["step","route","loop"]);
  plan.entries.step.assigned = false;
  assert.deepEqual([...course.assignedMissions(plan)],["route","loop"]);
  delete plan.order;
  assert.deepEqual([...course.assignedMissions(plan)],["loop","route"]);
});

test("each radar code challenge catches a flawed check and accepts a working one",async()=>{
  const checks = {
    "radar-counter":({before,after})=>after===before+1,
    "radar-text":text=>text.toLowerCase().trim()==="ready",
    "radar-list":({expected,actual})=>JSON.stringify(expected)===JSON.stringify(actual)
  };
  for (const game of course.radarCode) {
    const starter = vm.runInNewContext(`${game.starter};verify`);
    assert.ok(game.tests.some(([input,ok])=>starter(input)!==ok),game.topic);
    for (const [input,ok] of game.tests) assert.equal(checks[game.topic](input),ok,game.topic);
  }
});

test("assigning a route retains earlier reviews and does not edit a saved packet in place",()=>{
  const plan = course.newPacket("reply","00000000-0000-4000-a000-000000000001");
  plan.entries.step = {assigned:false,status:"understood",comment:"Объясни ход"};
  const result = course.assignRoute(plan,["step","route"]);
  assert.equal(result.entries.step.comment,"Объясни ход");
  assert.equal(result.entries.step.status,"understood");
  assert.equal(result.entries.route.assigned,true);
  assert.equal(plan.entries.step.assigned,false);
  assert.ok(!plan.entries.route);
});

test("route navigation crosses worlds and starts with missing preparation",()=>{
  const {cleared,nextRouteMission} = course;
  try {
    assert.equal(nextRouteMission(["double"]),"color");
    cleared.add("color");
    assert.equal(nextRouteMission(["color","probe"]),"probe");
    assert.equal(nextRouteMission(["double"]),"charge");
    assert.equal(nextRouteMission(["color"]),undefined);
  } finally { cleared.clear(); }
});

test("each radar puzzle needs exactly the advertised number of signals",()=>{
  for (const game of course.radarCases) {
    let minimum = Infinity;
    for (let mask=1;mask<2**game.inputs.length;mask++) {
      const ids = game.inputs.map((_,i)=>i).filter(i=>mask & (1<<i));
      if (course.scanVersions(game,ids).every(Boolean)) minimum = Math.min(minimum,ids.length);
    }
    assert.equal(minimum,game.budget,game.topic);
  }
});

test("a fresh pilot can finish each route without leaving it for prerequisites",()=>{
  for (const [title,,ids] of course.routesQA) {
    try {
      for (const id of ids) {
        assert.ok(course.byId.has(id),id);
        assert.equal(course.prerequisite(id),null,`${title}: ${id}`);
        course.cleared.add(id);
      }
    } finally { course.cleared.clear(); }
  }
});

test("crew notifications announce new SOS and wins only once, not historical wins",()=>{
  const first = {name:"Луна",entries:{step:{passed:1}}};
  const next = {name:"Луна",entries:{step:{passed:1,sos:true},route:{passed:10}}};
  assert.equal(course.reportChanges(null,first).length,1);
  const news = course.reportChanges(first,next);
  assert.equal(news.length,2);
  assert.match(news[0],/SOS/);
  assert.match(news[1],/Пройдено/);
  assert.equal(course.reportChanges(next,next).length,0);
});

test("auto-save updates only the existing consented report and never includes solutions",async()=>{
  const calls = [];
  const request = {
    update(body){ calls.push(body); return this; },
    eq(field,value){ calls.push([field,value]); return this; },
    select(){return this;},
    maybeSingle(){return {data:null};}
  };
  const send = vm.runInContext(`async client=>{
    cloudUser={id:"owner",user_metadata:{user_name:"qa-pilot"}};
    cloudClient=client;
    journal={pilot:"pilot",updated:10,entries:{step:{...newEntry(),code:"private"}}};
    try { await sendProgress("mentor",false,true); }
    finally { cloudUser=cloudClient=journal=undefined; }
  }`,context);
  await assert.rejects(send({from:()=>request}),/Доступ відкликано/);
  assert.equal(calls[0].packet.github,"qa-pilot");
  assert.equal(calls[0].packet.entries.step.code,undefined);
  assert.deepEqual(calls.slice(1),[["owner","owner"],["pilot","pilot"],["captain","mentor"]]);
});

test("reports leave successful code private unless explicitly included",()=>{
  const log = course.newPacket("report","00000000-0000-4000-a000-000000000001");
  log.name = "Луна";
  log.entries.step = {...course.newEntry(),note:"Вопрос",sos:true,passed:10,code:"up();"};
  const shared = course.checkPacket(course.reportFor(log,false),"report");
  assert.equal(shared.entries.step.sos,true);
  assert.equal(shared.entries.step.note,"Вопрос");
  assert.ok(!Object.hasOwn(shared.entries.step,"code"));
  assert.equal(course.reportFor(log,true).entries.step.code,"up();");
});

test("imports reject invalid statistics, skipped prerequisites and stale versions",()=>{
  const report = course.newPacket("report","00000000-0000-4000-a000-000000000002");
  report.name = "Марс";
  report.entries.double = {...course.newEntry(),passed:10};
  assert.throws(()=>course.checkPacket(report,"report"),/обов’язкові/);
  report.entries = {step:{...course.newEntry(),runs:-1}};
  assert.throws(()=>course.checkPacket(report,"report"),/Некоректний запис/);
  assert.throws(()=>course.requireNewer(report,{updated:1}),/новіша/);
  const reply = course.newPacket("reply",report.pilot);
  reply.entries.step = {assigned:true,status:"invented",comment:""};
  assert.throws(()=>course.checkPacket(reply,"reply"),/Некоректний запис/);
});

test("galaxy signals and locked destinations respect the entire prerequisite chain",()=>{
  const {availableSignals,reachableMission,cleared} = course;
  assert.equal(reachableMission("double"),"color");
  assert.ok(!availableSignals().includes("probe"));
  cleared.add("color");
  try {
    assert.equal(reachableMission("double"),"charge");
    assert.ok(availableSignals().includes("probe"));
    assert.ok(!availableSignals().includes("color"));
  } finally { cleared.delete("color"); }
});

test("commits capture staged content, not newer edits",()=>{
  const state = course.gitState("git-snapshot");
  const run = cmd=>course.gitStep("git-snapshot",state,cmd);
  run('commit -m "Fix count"');
  assert.equal(state.head["test.js"],2);
  assert.equal(state.passed,false);
  assert.match(run("diff"),/\+ checkCount\(3\)/);
  run("add test.js");
  run('commit -m "Fix count"');
  assert.equal(state.head["test.js"],3);
  assert.equal(state.passed,true);
});

test("publishing requires a reviewed test-only commit and preserves local notes",()=>{
  const state = course.gitState("git-publish");
  const run = cmd=>course.gitStep("git-publish",state,cmd);
  run("switch -c qa/cart");
  run("add test.js");
  run("diff --staged");
  run("add .");
  run('commit -m "Fix count"');
  run("push -u origin qa/cart");
  assert.equal(state.published,false);
  run("restore --staged notes.txt");
  assert.doesNotMatch(run("diff --staged"),/notes/);
  run('commit -m "Fix count"');
  assert.equal(state.passed,false);
  run("push -u origin qa/cart");
  assert.equal(state.passed,true);
  assert.equal(state.head["notes.txt"],1);
  assert.equal(state.files["notes.txt"],2);
});

test("each topic links to practice and every lesson has a unique home and skill",()=>{
  const {lessons,worlds,topics,skills,byId,badges} = course;
  assert.equal(new Set(topics.map(t=>t.slug)).size,94);
  assert.equal(byId.size,lessons.length);
  for (const topic of topics) {
    assert.ok(topic.ids.length,topic.slug);
    for (const id of topic.ids) assert.ok(byId.has(id),`${topic.slug} → ${id}`);
  }
  for (const [id] of badges) assert.ok(byId.has(id),id);
  for (const [skill,ids] of skills) {
    for (const id of ids) assert.ok(byId.has(id),`${skill} → ${id}`);
  }
  for (const lesson of lessons) {
    assert.equal(worlds.flatMap(w=>w.ids).filter(id=>id===lesson.id).length,1,lesson.id);
    assert.ok(skills.some(([,ids])=>ids.includes(lesson.id)),lesson.id);
  }
});

test("prerequisites unlock a reachable path and resuming advances within a world",()=>{
  const {prerequisite,complete,worlds,cleared,lessons,done,lastKey,resumeLesson} = course;
  assert.equal(prerequisite("probe"),"color");
  storage.set(lastKey,"paintPet");
  assert.equal(resumeLesson(),"paintPet");
  complete("paintPet");
  assert.equal(resumeLesson(),"petKey");
  while (cleared.size < lessons.length) {
    const available = worlds.flatMap(w=>w.ids).filter(id=>!done(id) && !prerequisite(id));
    assert.ok(available.length,"unreachable lessons");
    available.forEach(complete);
  }
  assert.equal(resumeLesson(),undefined);
});

test("old saves keep the original IDs even when new worlds are added",()=>{
  storage.set("qa-evolution:lab:v1","6");
  assert.deepEqual([...course.legacyProgress()],["step","route","loop","color","probe","test"]);
  storage.set("qa-evolution:lab:v2",JSON.stringify({robot:2,bonus:2}));
  assert.deepEqual([...course.legacyProgress()],["step","route","color","probe"]);
  storage.set("qa-evolution:lab:v3",JSON.stringify({robot:1,sandbox:2,box:2}));
  assert.deepEqual([...course.legacyProgress()],["step","color","charge","probe","test"]);
});

test("nested results ignore key order but distinguish missing values, types and sparse arrays",()=>{
  const match = course.matchesExpected;
  assert.ok(match({b:2,a:[{x:3}]},{a:[{x:3}],b:2}));
  assert.ok(!match({a:[{x:"3"}]},{a:[{x:3}]}));
  assert.ok(!match({a:1,b:2},{a:1}));
  assert.ok(!match(Array(1),[undefined]));
});

test("one rejected call or mutated input does not hide the remaining checks",async()=>{
  context.self = {postMessage(){}};
  course.runChecks();
  let response;
  await context.self.onmessage({
    data:{
      fn:"check",immutable:true,inputs:[{id:0},{id:1},{id:2}],messages:vm.runInContext("checkMessages()",context),
      source:`async function check(obj) {
        if (!obj.id) throw new Error("missing");
        if (obj.id===1) obj.id++;
        return {id:obj.id};
      }`
    },
    ports:[{postMessage(data){response=data;}}]
  });
  assert.match(response.results[0].error,/missing/);
  assert.match(response.results[1].error,/Вхідні дані/);
  assert.equal(response.results[2].value.id,2);
});

test("every prediction has exactly one matching answer when executed",async()=>{
  for (const lesson of course.lessons.filter(l=>l.predict)) {
    const result = await vm.runInNewContext(`(async()=>{"use strict";${lesson.sample}})()`,{});
    assert.equal(lesson.options.filter(option=>option===result).length,1,lesson.id);
  }
});
