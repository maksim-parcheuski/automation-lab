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
    setItem:(key,value)=>storage.set(key,value),
    removeItem:key=>storage.delete(key)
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

test("each world has a three-question check with runnable JS examples and varying answers",async()=>{
  const {checkQuestions,checkDue} = vm.runInContext("({checkQuestions,checkDue})",context);
  for (const world of course.worlds) {
    const id = world.ids.at(-1);
    assert.equal(checkDue(id),true,id);
    const questions = checkQuestions(id,10,9);
    assert.equal(questions.length,3);
    assert.notDeepEqual(questions.map(q=>q[2]),checkQuestions(id,39,3).map(q=>q[2]));
    for (const [prompt,code,expected] of questions) {
      assert.ok(prompt && code && Number.isSafeInteger(expected) && (expected>=0 || world.engine==="machine"),id);
      if (code.includes("return ")) {
        assert.equal(await vm.runInNewContext(`(async()=>{${code}})()`),expected,code);
      }
    }
  }
});

test("first flight checkpoints use the machines already encountered and explain missed answers",()=>{
  const questions = vm.runInContext("checkQuestions",context);
  for (const [a,b] of [[10,2],[49,9]]) {
    const machine = questions("test",a,b);
    const shield = questions("radar-edge",a,b);
    for (const set of [machine,shield,questions("loop",a,b)]) {
      assert.equal(set.length,3);
      assert.ok(set.every(([,,,explanation])=>explanation));
    }
    assert.equal(machine[1][2],-2*b);
    const candidates = machine[2][1].split(", ").map(Number);
    assert.deepEqual(candidates.filter(x=>x*2!==Math.abs(x*2)),[machine[2][2]]);
    assert.equal(shield[0][2],a);
    assert.equal(shield[1][2],a+b-1);
    assert.ok(shield.every(([,code])=>!code.includes("?")));
  }
});

test("orbit markers group pilots by world without including docked pilots or parsing names",()=>{
  const groupPilots = vm.runInContext("groupPilots",context);
  const pilots = [{location:"step",name:"QA + Dev"},{location:""},{location:"step",name:"Nova"},{location:"color"}];
  const groups = groupPilots(pilots);
  assert.equal(groups.size,2);
  const index = id=>course.worlds.findIndex(world=>world.ids.includes(id));
  assert.deepEqual([...groups.get(index("step"))],[pilots[0],pilots[2]]);
  assert.deepEqual([...groups.get(index("color"))],[pilots[3]]);
});

test("mistakes stay in the report without triggering an exam; checkpoints retain the first score",()=>{
  const {checkDue,emptyCheck,gradeCheck} = vm.runInContext("({checkDue,emptyCheck,gradeCheck})",context);
  const log = {...course.newPacket("report","00000000-0000-4000-a000-000000000001"),name:""};
  const item = course.newEntry();
  log.entries.intro = item;
  assert.equal(checkDue("intro",item),false);
  item.check = {...emptyCheck(),mistakes:1};
  const report = course.checkPacket(JSON.parse(JSON.stringify(course.reportFor(log,false))),"report");
  assert.equal(report.entries.intro.check.mistakes,1);
  assert.equal(checkDue("intro",report.entries.intro),false);
  assert.equal(checkDue("pw-locator",item),false);
  assert.equal(checkDue("intro",item,{request:10}),true);
  item.check = gradeCheck(item.check,0,2);
  assert.equal(checkDue("intro",item),false);
  assert.equal(checkDue("loop",item),true);
  item.check = gradeCheck(item.check,0,3);
  assert.equal(checkDue("loop",item),false);
  assert.equal(item.check.first,2);
  assert.equal(item.check.attempts,2);
  assert.equal(item.check.mistakes,1);
  item.check.last = 4;
  assert.throws(()=>course.checkPacket(log,"report"));
});

test("past stars survive; each captain request requires its own passing score",()=>{
  const {checkDue,gradeCheck} = vm.runInContext("({checkDue,gradeCheck})",context);
  const item = {...course.newEntry(),passed:1};
  assert.equal(checkDue("loop",item),false);
  const plan = course.newPacket("reply","00000000-0000-4000-a000-000000000001");
  plan.entries.loop = {assigned:false,status:"pending",comment:"",request:12};
  const review = course.checkPacket(plan,"reply").entries.loop;
  assert.equal(checkDue("loop",item,review),true);
  item.check = gradeCheck(undefined,12,3);
  assert.equal(checkDue("loop",item,review),false);
  review.request++;
  assert.equal(checkDue("loop",item,review),true);
  item.check = gradeCheck(item.check,13,2);
  assert.equal(checkDue("loop",item,review),true);
  review.request = "invalid";
  assert.throws(()=>course.checkPacket(plan,"reply"));
});

test("fleet progress shares metrics but no code, project requests or personal messages",()=>{
  const progress = vm.runInContext("fleetProgress",context);
  const entry = {...course.newEntry(),note:"private",sos:true,sosAt:40,code:"private",passed:10,
    check:{attempts:1,first:3,last:3,mistakes:0,request:123}};
  const snapshot = progress({pilot:"one",name:"Nova",updated:5,entries:{step:entry}});
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot.progress.step)),{
    runs:0,hints:0,passed:10,check:{attempts:1,first:3,last:3,mistakes:0}
  });
});

test("team sync retries a failed snapshot only for its original account and pilot",async()=>{
  const sends = [];
  const client = {from:()=>({
    update(data){ sends.push(data.revision); return this; },
    eq(){ return this; },
    lte(){ return sends.length===1 ? {error:new Error("offline")} : {error:null}; }
  })};
  const sync = vm.runInContext(`(client,id,pilot,updated,retry)=>{
    cloudClient=client;
    cloudUser={id};
    journal={pilot,updated,entries:{}};
    return syncTeamProgress(retry);
  }`,context);
  try {
    await assert.rejects(sync(client,"owner","pilot",10,false),/offline/);
    await sync(client,"other","pilot",12,true);
    await sync(client,"owner","other",12,true);
    assert.deepEqual(sends,[10]);
    await sync(client,"owner","pilot",12,true);
    await sync(client,"owner","pilot",12,true);
    assert.deepEqual(sends,[10,12]);
  } finally {
    vm.runInContext("cloudUser=cloudClient=journal=undefined",context);
  }
});

test("two wins during a team upload deliver the newest snapshot last",async()=>{
  const sends = [];
  let release;
  const first = new Promise(resolve=>{ release=resolve; });
  const client = {from:()=>({
    update(data){ sends.push(data.revision); return this; },
    eq(){ return this; },
    lte(){ return sends.length===1 ? first : {error:null}; }
  })};
  const sync = vm.runInContext(`async (client,release)=>{
    cloudClient=client;
    cloudUser={id:"owner"};
    journal={pilot:"pilot",updated:10,entries:{}};
    try {
      const first=syncTeamProgress();
      journal.updated=11;
      const second=syncTeamProgress();
      journal.updated=12;
      const third=syncTeamProgress();
      release({error:null});
      await Promise.all([first,second,third]);
      await syncTeamProgress(true);
    } finally { cloudUser=cloudClient=journal=undefined; }
  }`,context);
  await sync(client,release);
  assert.deepEqual(sends,[10,12]);
});

test("cloud lists follow the actual server page cap and never hide a failed page",async()=>{
  const readPages = vm.runInContext("readPages",context);
  const rows = [1,2,3,4,5];
  let failure;
  const select = options=>({
    order(){ return this; },
    range(start,end){
      if (start && failure) return {error:failure};
      return {data:rows.slice(start,Math.min(end+1,start+2)),count:options.count ? rows.length : null};
    }
  });
  assert.deepEqual([...await readPages(select,["pilot"])],rows);
  failure = new Error("connection lost");
  await assert.rejects(readPages(select,["pilot"]),failure);
});

test("crew search combines the full roster with the SOS filter and supports GitHub handles",()=>{
  const matches = vm.runInContext("crewMatches",context);
  const members = Array.from({length:500},(_,i)=>({report:{
    pilot:`id-${i}`,name:`Pilot ${i}`,entries:{step:{sos:i%20===0}}
  }}));
  members[499].report.github = "LateArrival";
  assert.deepEqual(matches(members," @latearrival ",false),[members[499]]);
  assert.deepEqual(matches(members,"id-480",true),[members[480]]);
  assert.deepEqual(matches(members,"pilot 499",true),[]);
  assert.equal(matches(members,"",true).length,25);
});

test("captain polling skips unchanged reports but reloads revised replies and locally removed pilots",async()=>{
  const requested = [];
  const reports = ["unchanged","changed","deleted"].map(pilot=>({pilot,sync_revision:"v1"}));
  const client = {from(table) {
    let rows = table==="qa_reports" ? reports : [{pilot:"changed",sync_revision:"v2"}];
    return {
      select(){ return this; },eq(){ return this; },order(){ return this; },
      in(column,ids){
        requested.push([...ids]);
        rows = rows.filter(row=>ids.includes(row[column]));
        return this;
      },
      range(){ return {data:rows,count:rows.length}; }
    };
  }};
  const run = vm.runInContext(`async client=>{
    cloudUser={id:"captain"};
    cloudClient=client;
    try {
      for (const pilot of ["unchanged","changed","deleted"]) {
        crew[pilot]={};
        crewRevisions.set(pilot,{member:crew[pilot],report:"v1"});
      }
      delete crew.deleted;
      await crewChanges("captain");
    } finally {
      crewRevisions.clear();
      delete crew.unchanged;
      delete crew.changed;
      cloudClient=cloudUser=undefined;
    }
  }`,context);
  await run(client);
  assert.deepEqual(requested,[["changed","deleted"],["changed","deleted"]]);
});

test("cloud defaults to offline outside the production site and only opts in to loopback locally",()=>{
  function config(origin,key,pathname="/automation-lab/") {
    return vm.runInNewContext(`${read("cloud.js")}\nsupabaseUrl`,{location:{origin,pathname},localStorage:{getItem:()=>key}});
  }
  assert.equal(config("http://localhost:8000"),"");
  assert.equal(config("http://127.0.0.1:8000","sb_publishable_test"),"http://127.0.0.1:54321");
  assert.equal(config("https://preview.example","sb_publishable_test"),"");
  assert.equal(config("https://maksim-parcheuski.github.io",null,"/preview/"),"");
  assert.match(config("https://maksim-parcheuski.github.io"),/^https:\/\/.+\.supabase\.co$/);
});

async function installTestSchema(exec) {
  await exec(`
    create schema auth;
    create role anon;
    create role authenticated;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    create table auth.identities(user_id uuid,provider text,provider_id text);
    create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
  `);
  for (const name of fs.readdirSync(path.join(__dirname,"supabase/migrations")).sort()) {
    if (name.endsWith(".sql")) await exec(read(`supabase/migrations/${name}`));
  }
}

if (process.env.QA_LOAD_TESTS==="1") {
  test("concurrent PostgreSQL sessions: team orbit, private feedback and reward races",async t=>{
    const Postgres = require("embedded-postgres").default;
    const directory = fs.mkdtempSync("/tmp/qa-flight-");
    const server = new Postgres({
      databaseDir:directory,persistent:false,user:"postgres",password:crypto.randomUUID(),
      authMethod:"scram-sha-256",postgresFlags:["-h","","-k",directory],onLog:()=>{}
    });
    await server.initialise();
    await server.start();
    const clients = [];
    t.after(async()=>{
      await Promise.all(clients.map(client=>client.end()));
      await server.stop();
    });
    async function connect() {
      const client = server.getPgClient("postgres",directory);
      await client.connect();
      clients.push(client);
      return client;
    }
    const admin = await connect();
    await installTestSchema(sql=>admin.query(sql));
    const captain = crypto.randomUUID();
    const team = crypto.randomUUID();
    const pilots = Array.from({length:500},()=>crypto.randomUUID());
    const progress = Object.fromEntries(course.lessons.map(({id},index)=>[id,{
      passed:1700000000000+index,runs:index%10+1,hints:index%3
    }]));
    await admin.query("insert into auth.users select unnest($1::uuid[])",[[captain,...pilots]]);
    await admin.query("insert into qa_teams(id,name,captain,route) values ($1,'Test flight',$2,'step')",[team,captain]);
    await admin.query(`insert into qa_members(team,learner,pilot,progress)
      select $1,id,gen_random_uuid(),$2 from auth.users where id<>$3`,[team,JSON.stringify(progress),captain]);
    async function login(id) {
      const client = await connect();
      await client.query("select set_config('app.uid',$1,false)",[id]);
      await client.query("set role authenticated");
      return client;
    }
    const [lead,otherTab,...crew] = await Promise.all([captain,captain,...pilots.slice(0,20)].map(login));
    const orbit = async (client,cmd,payload={})=>{
      const {rows} = await client.query("select qa_orbit($1,$2,$3) as state",[team,cmd,JSON.stringify(payload)]);
      return rows[0].state;
    };
    await crew[0].query("insert into qa_project_notes(team,learner,mission,note,sos) values ($1,$2,'step','Help',true)",[team,pilots[0]]);
    assert.equal((await crew[1].query("select * from qa_project_notes")).rowCount,0);
    await lead.query("update qa_project_notes set answer='Count the steps' where team=$1",[team]);
    assert.equal((await crew[0].query("select answer from qa_project_notes")).rows[0].answer,"Count the steps");
    const timings = [];
    const start = performance.now();
    await Promise.all(crew.map(async client=>{
      for (let i=0;i<10;i++) {
        const begin = performance.now();
        const state = await orbit(client,"ping",{location:"step",paint:1,hull:"shuttle"});
        timings.push(performance.now()-begin);
        assert.equal(state.participants,500);
        assert.equal(state.finished,500);
        assert.equal(state.pilots.filter(p=>p.self).length,1);
      }
    }));
    const elapsed = performance.now()-start;
    timings.sort((a,b)=>a-b);
    t.diagnostic(`500 learners, 20 concurrent sessions, ${timings.length} heartbeats: ${(1000*timings.length/elapsed).toFixed(1)}/s, p95 ${timings[Math.ceil(timings.length*.95)-1].toFixed(1)} ms`);
    const fleet = await orbit(lead,"read");
    assert.equal(fleet.pilots.length,20);
    await orbit(lead,"wave",{target:fleet.pilots[0].id});
    assert.equal((await orbit(crew[0],"read")).events[0].kind,"wave");
    const rewards = await Promise.allSettled([lead,otherTab].map(client=>orbit(client,"expedition",{route:"step"})));
    assert.equal(rewards.filter(r=>r.status==="fulfilled").length,1);
    assert.match(rewards.find(r=>r.status==="rejected").reason.message,/already rewarded/);
    const payments = await admin.query("select count(*)::int as n,sum(amount)::int as total from qa_ledger where kind='expedition'");
    assert.deepEqual(payments.rows,[{n:500,total:100000}]);
    const purchases = await Promise.allSettled([lead,otherTab].map(client=>client.query("select qa_wallet('buy','ion')")));
    assert.equal(purchases.filter(r=>r.status==="fulfilled").length,1);
    assert.match(purchases.find(r=>r.status==="rejected").reason.message,/Insufficient QC/);
    assert.equal((await lead.query("select qa_wallet() as wallet")).rows[0].wallet.balance,0);
  });
}

if (process.env.QA_DB_TESTS==="1") {
  test("expedition migration refreshes stored completions without changing saves or pending invitations",async t=>{
    const {PGlite} = require("@electric-sql/pglite");
    const db = new PGlite();
    t.after(()=>db.close());
    const [team,captain,pilot,pending] = Array.from({length:4},()=>crypto.randomUUID());
    const ids = [...course.routesQA[0][2],...vm.runInContext("releasedIds",context)];
    const progress = Object.fromEntries(ids.map(id=>[id,{passed:2}]));
    await installTestSchema(async sql=>{
      if (sql===read("routes.sql")) {
        await db.query("insert into auth.users values ($1),($2),($3)",[captain,pilot,pending]);
        await db.query("insert into qa_teams(id,name,captain,route) values ($1,'Existing',$2,'step')",[team,captain]);
        await db.query("insert into qa_members(team,learner,pilot,progress) values ($1,$2,$2,$3),($1,$4,null,'{}')",
          [team,pilot,JSON.stringify(progress),pending]);
      }
      await db.exec(sql);
    });
    const saved = await db.query("select route,progress,completed_routes from qa_teams join qa_members on team=id order by pilot nulls last");
    assert.deepEqual(saved.rows,[
      {route:"step",progress,completed_routes:["memory-trace","step"]},
      {route:"step",progress:{},completed_routes:[]}
    ]);
  });

  test("private profile migration keeps oversized saves and samples history across UTC days",async t=>{
    const {PGlite} = require("@electric-sql/pglite");
    const db = new PGlite();
    t.after(()=>db.close());
    const owner = crypto.randomUUID();
    const snapshot = {"journal:1":JSON.stringify(course.newPacket("report",crypto.randomUUID()))};
    const save = (revision,draft)=>db.query("select qa_save_profile($1,$2,$3) as rev",
      [owner,revision,JSON.stringify({...snapshot,"code:step":draft})]);
    await installTestSchema(async sql=>{
      if (sql===read("retention.sql")) {
        await db.query("insert into auth.users values ($1)",[owner]);
        await db.query("select set_config('app.uid',$1,false)",[owner]);
        await save(0,"a".repeat(1048576));
      }
      await db.exec(sql);
    });
    await assert.rejects(save(1,"é".repeat(524288)),/exceeds 1 MiB/);
    assert.equal((await db.query("select length(snapshot->>'code:step') as size from qa_profiles")).rows[0].size,1048576);
    await save(1,"smaller");
    assert.equal((await db.query("select length(snapshot->>'code:step') as size from qa_profile_history")).rows[0].size,1048576);
    await db.exec(`delete from qa_profile_history;
      insert into qa_profile_history
        select account,i,snapshot,((now() at time zone 'UTC')::date - 9 + (i-1)/2
          + time '12:00' + interval '1 hour'*(i%2)) at time zone 'UTC'
        from qa_profiles cross join generate_series(1,18) i;
      update qa_profiles set revision=19`);
    await save(19,"new checkpoint");
    await save(20,"rapid edit");
    const revisions = async()=> (await db.query("select revision::int from qa_profile_history order by revision")).rows.map(r=>r.revision);
    assert.deepEqual(await revisions(),[6,8,10,12,14,16,18,19]);
    await db.exec("update qa_profile_history set saved_at=saved_at-interval '10 minutes' where revision=19");
    await save(21,"later");
    assert.equal((await revisions()).at(-1),21);
  });

  test("private profile sync survives offline restart, restores a new device and detects conflicting edits",async t=>{
    const {PGlite} = require("@electric-sql/pglite");
    const {IDBFactory} = require("fake-indexeddb");
    const db = new PGlite();
    t.after(()=>db.close());
    await installTestSchema(sql=>db.exec(sql));
    const owner = crypto.randomUUID(), captain = crypto.randomUUID();
    await db.query("insert into auth.users values ($1),($2)",[owner,captain]);
    await db.exec("set role authenticated");
    const login = id=>db.query("select set_config('app.uid',$1,false)",[id]);
    await login(owner);
    let offline = false;
    const client = {
      from(table) {
        assert.ok(["qa_profiles","qa_reports","qa_members"].includes(table));
        return {
          select(){return this;},eq(){return this;},
          not(){return this;},order(){return this;},limit(){return this;},
          async maybeSingle(){
            if (offline) return {error:new Error("offline")};
            return {data:(await db.query(`select * from ${table}`)).rows[0] ?? null};
          }
        };
      },
      async rpc(name,{owner_id,expected,content}) {
        assert.equal(name,"qa_save_profile");
        if (offline) return {error:new Error("offline")};
        const result = await db.query("select qa_save_profile($1,$2,$3) as revision",[owner_id,expected,JSON.stringify(content)]);
        return {data:result.rows[0].revision};
      }
    };
    async function boot(indexedDB,legacy={},consent=false) {
      const elements = {};
      const tab = vm.createContext({crypto,Blob,structuredClone,indexedDB,client,owner,confirm:()=>consent,
        localStorage:{length:Object.keys(legacy).length,key:i=>Object.keys(legacy)[i],getItem:key=>legacy[key] ?? null},
        setTimeout:()=>0,clearTimeout:()=>{},setInterval:()=>0,window:{addEventListener(){}}});
      const run = source=>vm.runInContext(source,tab);
      let restored;
      for (const file of scripts) {
        if (file==="lab.js") continue;
        vm.runInContext(read(file),tab,{filename:file});
        if (file==="locale.js") {
          run("profileAccount=owner; cloudUser={id:owner}; cloudClient=client");
          try { restored = await run("prepareProfile()"); }
          catch (error) {
            if (!offline || !run("profileState.revision")) throw error;
          }
        }
      }
      tab.document = {getElementById:id=>elements[id]??={},addEventListener(){}};
      run("loadJournal()");
      run("startProfileSync")(restored);
      await run("profileUpload");
      await run("cacheWrites");
      t.after(()=>run("profileDB.close()"));
      return run;
    }
    const guest = {...course.newPacket("report",crypto.randomUUID()),name:"Guest"};
    const legacy = {"qa-evolution:journal:1":JSON.stringify(guest),"qa-evolution:crew:1":"private roster",
      "qa-evolution:code:example":"guest draft"};
    const empty = await boot(new IDBFactory(),legacy);
    assert.equal(empty("journal.name"),"");
    assert.equal(empty('profileState.values["code:example"]'),undefined);
    await db.exec("reset role; delete from qa_profiles; set role authenticated");
    const disk = new IDBFactory();
    const first = await boot(disk,legacy,true);
    assert.notEqual(first("journal.pilot"),guest.pilot);
    assert.equal(first("journal.name"),"Guest");
    assert.equal(first('profileState.values["code:example"]'),"guest draft");
    assert.equal(first("pilotStorage.getItem(crewKey)"),null);
    first(`journal.entries.step={...newEntry(),passed:10,note:"my note"};
      saveJournal(); complete("step");
      pilotStorage.setItem(hullKey,"shuttle");
      pilotStorage.setItem(profileKey("qa-evolution:code:double"),"private draft");
      persistCrew({});`);
    await first("syncProfile()");
    assert.equal(first("profileState.revision"),2);
    assert.equal((await db.query("select * from qa_reports")).rowCount,0);
    const second = await boot(new IDBFactory());
    assert.equal(second("journal.pilot"),first("journal.pilot"));
    assert.equal(second("journal.entries.step.note"),"my note");
    assert.equal(second('done("step")'),true);
    assert.equal(second("pilotStorage.getItem(hullKey)"),"shuttle");
    assert.equal(second('pilotStorage.getItem(profileKey("qa-evolution:code:double"))'),"private draft");
    assert.equal(second("pilotStorage.getItem(crewKey)"),null);
    offline = true;
    first('journal.name="Offline pilot"; saveJournal()');
    await first("syncProfile()");
    assert.equal(first("profileState.pending"),true);
    const restarted = await boot(disk);
    assert.equal(restarted("journal.name"),"Offline pilot");
    offline = false;
    await restarted("syncProfile()");
    assert.equal(restarted("profileState.revision"),3);
    second('journal.name="Other changes"; saveJournal()');
    await second("syncProfile()");
    assert.equal(second("profileConflict.revision"),3);
    assert.equal(second("profileState.pending"),true);
    assert.equal(second('profileLog(profileConflict.snapshot).name'),"Offline pilot");
    const shared = restarted("reportFor(journal,false)");
    await db.query("insert into qa_reports(pilot,owner,captain,packet) values ($1,$2,$3,$4)",
      [shared.pilot,owner,captain,JSON.stringify(shared)]);
    await login(captain);
    assert.equal((await db.query("select * from qa_reports")).rowCount,1);
    assert.equal((await db.query("select * from qa_profiles")).rowCount,0);
    assert.equal((await db.query("select * from qa_profile_history")).rowCount,0);
    await assert.rejects(client.rpc("qa_save_profile",{owner_id:owner,expected:3,
      content:second("profileState.values")}),/Account changed/);
    await login(owner);
    await db.query("delete from qa_reports where owner=$1",[owner]);
    assert.equal((await db.query("select * from qa_profiles")).rowCount,1);
    for (let i=0;i<6;i++) {
      restarted('journal.name+="!"; saveJournal()');
      await restarted("syncProfile()");
    }
    assert.equal(restarted("profileState.revision"),9);
    assert.equal((await db.query("select * from qa_profile_history")).rowCount,1);
    restarted('pilotStorage.setItem(profileKey("qa-evolution:code:double"),"é".repeat(524288))');
    await restarted("syncProfile()");
    assert.equal(restarted("profileState.pending"),true);
    assert.match(restarted('document.getElementById("profileStatus").textContent'),/1 MiB/);
    await db.exec("reset role; delete from qa_profiles; set role authenticated");
    await db.query("insert into qa_reports(pilot,owner,captain,packet) values ($1,$2,$3,$4)",
      [shared.pilot,owner,captain,JSON.stringify(shared)]);
    const upgraded = await boot(new IDBFactory(),legacy,true);
    assert.equal(upgraded("journal.pilot"),shared.pilot);
    assert.equal(upgraded("journal.entries.step.note"),"my note");
    assert.equal(upgraded('profileState.values["code:example"]'),undefined);

    const save = client.rpc;
    client.rpc = async(...args)=>{
      const response = await save(...args);
      upgraded('journal.name="Edited during upload"; saveJournal()');
      return response;
    };
    upgraded('journal.name="In flight"; saveJournal()');
    await upgraded("syncProfile()");
    assert.equal(upgraded("profileState.pending"),true);
    client.rpc = async(...args)=>{
      await save(...args);
      throw new Error("Response lost after commit");
    };
    await upgraded("syncProfile()");
    assert.equal(upgraded("profileState.pending"),true);
    client.rpc = save;
    await upgraded("syncProfile()");
    assert.equal(upgraded("profileState.pending"),false);
    assert.equal(upgraded("profileState.revision"),3);
    const restored = await boot(new IDBFactory());
    assert.equal(restored("journal.name"),"Edited during upload");
  });

  test("multiplayer migrations and workflows in PostgreSQL",async t=>{
    const {PGlite} = require("@electric-sql/pglite");
    const db = new PGlite();
    t.after(()=>db.close());
    await installTestSchema(sql=>db.exec(sql));
    const [captain,one,two,pending,team,other] = Array.from({length:6},()=>crypto.randomUUID());
    for (const id of [captain,one,two,pending]) await db.query("insert into auth.users values ($1)",[id]);
    const packet = course.newPacket("report",crypto.randomUUID());
    const added = await db.query("insert into qa_reports(pilot,owner,captain,packet) values ($1,$2,$3,$4) returning sync_revision",
      [packet.pilot,one,captain,JSON.stringify(packet)]);
    packet.entries.step = {...course.newEntry(),code:"example"};
    const revised = await db.query("update qa_reports set packet=$1 returning sync_revision",[JSON.stringify(packet)]);
    assert.notEqual(added.rows[0].sync_revision,revised.rows[0].sync_revision);
    for (const id of [team,other]) {
      await db.query("insert into qa_teams(id,name,captain,route) values ($1,$2,$3,'step')",[id,id,captain]);
    }
    for (const [id,user] of [[team,one],[team,two],[team,captain],[team,pending],[other,one]]) {
      await db.query("insert into qa_members(team,learner,pilot) values ($1,$2,$3)",
        [id,user,user===pending ? null : crypto.randomUUID()]);
    }
    async function asUser(user,sql,params=[]) {
      await db.query("select set_config('app.uid',$1,false)",[user]);
      await db.exec("set role authenticated");
      try {
        return (await db.query(sql,params)).rows;
      } finally { await db.exec("reset role"); }
    }
    await t.test("crew cards require consent and captain removal revokes access without deleting project membership",async()=>{
      const peer = course.newPacket("report",crypto.randomUUID());
      await db.query("insert into qa_reports(pilot,owner,captain,packet) values ($1,$2,$3,$4)",
        [peer.pilot,two,captain,JSON.stringify(peer)]);
      await db.query("insert into qa_replies(pilot,captain,packet) values ($1,$2,$3)",
        [peer.pilot,captain,JSON.stringify(course.newPacket("reply",peer.pilot))]);
      const directory = async user=>(await asUser(user,"select qa_crew_directory() as data"))[0].data;
      const card = {pilot:peer.pilot,name:"Nova",stage:1,achievements:4,paint:2,hull:"rocket",note:"private"};
      const change = async cmd=>(await asUser(two,"select qa_crew_card($1,$2) as active",[cmd,JSON.stringify(card)]))[0].active;
      assert.equal(await directory(pending),null);
      assert.equal((await directory(one)).captain,captain.slice(0,8));
      assert.equal(await change("ping"),false);
      assert.equal((await directory(one)).private,2);
      assert.equal(await change("share"),true);
      assert.deepEqual((await directory(one)).pilots,[{name:"Nova",stage:1,achievements:4,paint:2,hull:"rocket",self:false,online:true,confirmed:0}]);
      const moderate = async (user,hide=null)=>(await asUser(user,"select qa_moderate_callsign($1,$2) as hidden",[peer.pilot,hide]))[0].hidden;
      await assert.rejects(moderate(one,true),/Crew captain required/);
      assert.equal(await moderate(captain,true),true);
      await assert.rejects(moderate(two,false),/Crew captain required/);
      card.name = "Renamed";
      await change("hide");
      await change("share");
      assert.equal(await moderate(captain),true);
      assert.equal((await directory(one)).pilots[0].name,null);
      const sendSOS = async sos=>{
        peer.entries["memory-trace"] = {...course.newEntry(),sos,note:"Private details"};
        peer.updated++;
        await db.query("update qa_reports set packet=$1 where pilot=$2",[JSON.stringify(peer),peer.pilot]);
      };
      await sendSOS(true);
      await sendSOS(true);
      const alerts = async()=> (await db.query("select callsign from qa_sos_alerts where kind='personal' order by callsign nulls first")).rows;
      assert.deepEqual(await alerts(),[{callsign:null}]);
      assert.equal(await moderate(captain,false),false);
      await sendSOS(false);
      await sendSOS(true);
      assert.deepEqual(await alerts(),[{callsign:null},{callsign:"Renamed"}]);
      assert.equal((await directory(one)).pilots[0].name,"Renamed");
      await db.exec("update qa_crew_cards set seen=now()-interval '2 minutes'");
      assert.equal((await directory(one)).pilots[0].online,false);
      await change("hide");
      assert.equal(await change("ping"),false);
      await change("share");
      const remove = user=>asUser(user,"delete from qa_reports where pilot=$1 returning pilot",[peer.pilot]);
      assert.deepEqual(await remove(one),[]);
      assert.equal((await remove(captain)).length,1);
      assert.equal(await directory(two),null);
      assert.equal(await change("ping"),false);
      assert.deepEqual(await asUser(captain,"select pilot from qa_replies where pilot=$1",[peer.pilot]),[]);
      assert.equal((await asUser(two,"select team from qa_members")).length,1);
    });
    await t.test("project feedback is private and stale answers cannot overwrite an edited question",async()=>{
      const snapshot = {code:"let energy =",error:"SyntaxError"};
      const [note] = await asUser(one,`insert into qa_project_notes(team,learner,mission,note,sos,sos_attachment)
        values ($1,$2,'step','First question',true,$3) returning sync_revision`,[team,one,JSON.stringify(snapshot)]);
      assert.deepEqual(await asUser(two,"select note from qa_project_notes"),[]);
      const answer = "update qa_project_notes set answer='Try again' where sync_revision=$1 returning sync_revision";
      const [response] = await asUser(captain,answer,[note.sync_revision]);
      assert.deepEqual(await asUser(captain,"select sos_attachment from qa_project_notes"),[{sos_attachment:snapshot}]);
      assert.notEqual(response.sync_revision,note.sync_revision);
      await asUser(one,"update qa_project_notes set note='Updated question'");
      assert.deepEqual(await asUser(captain,answer,[response.sync_revision]),[]);
      assert.deepEqual(await asUser(one,"select answer,sos from qa_project_notes"),[{answer:"",sos:true}]);
      await asUser(one,"update qa_project_notes set sos=false");
      assert.deepEqual(await asUser(captain,"select sos_attachment from qa_project_notes"),[{sos_attachment:null}]);
    });
    async function orbit(user,cmd="read",payload={},id=team) {
      const [result] = await asUser(user,"select qa_orbit($1,$2,$3) as data",[id,cmd,JSON.stringify(payload)]);
      return result.data;
    }
    const progress = (user,ids)=>asUser(user,"update qa_members set progress=$1 where learner=$2",
      [JSON.stringify(Object.fromEntries(ids.map(id=>[id,{passed:1}]))),user]);
    await t.test("private wallets preserve equipment and balances across declined purchases",async()=>{
      const wallet = async (user,operation="read",sku=null)=>
        (await asUser(user,"select qa_wallet($1,$2) as data",[operation,sku]))[0].data;
      assert.equal((await wallet(one)).balance,100);
      await assert.rejects(wallet(one,"buy","orbit"),/Insufficient QC/);
      const bought = await wallet(one,"buy","ion");
      assert.deepEqual([bought.balance,bought.equipped],[0,["ion"]]);
      assert.deepEqual((await wallet(one,"remove","ion")).equipped,[]);
      assert.deepEqual((await wallet(one,"equip","ion")).equipped,["ion"]);
      const separate = await wallet(two);
      assert.deepEqual([separate.balance,separate.equipped],[100,[]]);
    });
    await t.test("orbit shares the selected model only within the joined team and expires inactive ships",async()=>{
      const ping = (user,hull)=>orbit(user,"ping",{location:"step",paint:0,hull});
      const legacy = await ping(one);
      assert.equal(legacy.pilots[0].hull,"rocket");
      for (const hull of ["saucer","shuttle","freighter"]) {
        await ping(one,hull);
        assert.equal((await orbit(two)).pilots[0].hull,hull);
      }
      assert.deepEqual((await orbit(captain,"read",{},other)).pilots,[]);
      const target = legacy.pilots[0].id;
      assert.equal((await orbit(two,"wave",{target})).events[0].kind,"wave");
      await assert.rejects(orbit(two,"thanks",{target}),/Wait 5 seconds/);
      assert.equal((await orbit(captain,"help",{target})).events[0].kind,"help");
      await db.exec("update qa_signal_limits set sent=now()-interval '6 seconds'");
      assert.equal((await orbit(two,"thanks",{target})).events[0].kind,"thanks");
      await db.exec("update qa_beacons set seen=now()-interval '61 seconds'");
      assert.deepEqual((await orbit(two)).pilots,[]);
      await assert.rejects(orbit(two,"wave",{target}),/Pilot offline/);
    });
    await t.test("expedition rewards require every mission and pay once across teams",async()=>{
      await assert.rejects(orbit(pending),/Team access required/);
      await assert.rejects(orbit(one,"expedition",{route:"step"}),/Captain only/);
      await assert.rejects(orbit(captain,"expedition",{route:"color"}),/Refresh expedition/);
      for (const [title,,ids] of course.routesQA) {
        const route = ids[0];
        await db.query("update qa_teams set route=$1",[route]);
        await progress(one,ids);
        for (const missing of ids) {
          await progress(two,ids.filter(id=>id!==missing));
          const state = await orbit(captain);
          assert.deepEqual([state.finished,state.participants,state.canReward],[1,2,false],`${title}: ${missing}`);
        }
        await assert.rejects(orbit(captain,"expedition",{route}),/Expedition incomplete/);
        await progress(two,ids);
        assert.equal((await orbit(captain)).canReward,true);
        await orbit(captain,"expedition",{route});
        assert.equal((await orbit(one)).rewarded,true);
        await assert.rejects(orbit(captain,"expedition",{route}),/already rewarded/);
        await assert.rejects(orbit(captain,"expedition",{route},other),/already rewarded/);
      }
      const awards = await db.query("select account,amount from qa_ledger where kind='expedition'");
      assert.equal(awards.rows.length,2*course.routesQA.length);
      assert.ok(awards.rows.every(row=>[one,two].includes(row.account) && row.amount===200));
    });
    await t.test("a late joiner must finish the route and only receives their own payout",async()=>{
      const ids = course.routesQA.at(-1)[2];
      const route = ids[0];
      const entries = Object.fromEntries(ids.map(id=>[id,{passed:1}]));
      entries[route].passed = "1";
      await asUser(pending,"update qa_members set pilot=$1,progress=$2 where team=$3 and learner=$4",
        [crypto.randomUUID(),JSON.stringify(entries),team,pending]);
      const state = await orbit(captain);
      assert.deepEqual([state.finished,state.participants,state.canReward],[2,3,false]);
      await assert.rejects(orbit(captain,"expedition",{route}),/Expedition incomplete/);
      await progress(pending,ids);
      assert.equal((await orbit(captain)).canReward,true);
      await orbit(captain,"expedition",{route});
      assert.equal((await orbit(pending)).rewarded,true);
      const rewards = await db.query("select account from qa_ledger where kind='expedition' and reference=$1",[route]);
      assert.deepEqual(rewards.rows.map(row=>row.account).sort(),[one,two,pending].sort());
    });
    await t.test("the raid requires a relay, enforces cooldown and pays each contributor once",async()=>{
      let raid = await orbit(captain,"launch");
      const strike = (pilot,answer)=>orbit(pilot,"strike",{answer,stage:raid.stage,season:raid.season,seed:raid.seed});
      raid = await strike(one,raid.seed);
      raid = await strike(one,raid.seed+1);
      assert.equal(raid.handoff,true);
      await assert.rejects(strike(one,raid.seed-3),/Another pilot/);
      raid = await strike(two,0);
      assert.ok(raid.cooldown>0);
      await assert.rejects(strike(two,raid.seed-3),/cooldown/);
      await db.exec("update qa_attempts set retry_at=now()-interval '1 second'");
      const victory = await strike(two,raid.seed-3);
      assert.deepEqual([victory.stage,victory.energy],[3,3]);
      await assert.rejects(strike(two,raid.seed-3),/Refresh raid/);
      assert.equal((await db.query("select * from qa_ledger where kind='raid' and amount=100")).rows.length,2);
    });
    await t.test("confirming a contract awards the mission and bonus once in the same transaction",async()=>{
      const dispatch = "select qa_dispatch($1,$2,'step','analyst')";
      const award = "select qa_award($1,$2,'step')";
      await asUser(captain,dispatch,[team,one]);
      assert.equal((await orbit(one)).contract,"step");
      assert.equal((await orbit(two)).contract,null);
      await progress(one,[]);
      await assert.rejects(asUser(captain,award,[team,one]),/Mission not completed/);
      await progress(one,["step"]);
      await asUser(captain,award,[team,one]);
      assert.equal((await orbit(one)).contract,null);
      await assert.rejects(asUser(captain,award,[other,one]),/duplicate key/);
      assert.equal((await orbit(one,"read",{},other)).energy,0);
      const payments = await db.query("select kind,amount from qa_ledger where account=$1 and reference='step' and kind in ('mission','contract') order by kind",[one]);
      assert.deepEqual(payments.rows,[{kind:"contract",amount:25},{kind:"mission",amount:50}]);
    });
    await t.test("project notes follow the current captain and are removed with membership",async()=>{
      await db.query("insert into auth.identities values ($1,'github','91889214')",[pending]);
      const read = "select note from qa_project_notes where team=$1";
      assert.deepEqual(await asUser(pending,read,[team]),[]);
      await asUser(pending,"select qa_change_captain($1,$2)",[team,two]);
      assert.deepEqual(await asUser(captain,read,[team]),[]);
      assert.deepEqual(await asUser(two,read,[team]),[{note:"Updated question"}]);
      await asUser(two,"delete from qa_members where team=$1 and learner=$2",[team,one]);
      assert.deepEqual(await asUser(two,read,[team]),[]);
      await assert.rejects(orbit(one),/Team access required/);
      assert.equal((await orbit(one,"read",{},other)).participants,1);
    });
  });
}

test("the live expedition covers all released lessons without duplicating the personal route",()=>{
  const {releasedIds,released,learningRoutes,coreRoute} = vm.runInContext("({releasedIds,released,learningRoutes,coreRoute})",context);
  const live = course.routesQA.filter(([, ,ids])=>ids.every(released));
  assert.equal(live.length,1);
  assert.equal(releasedIds.length,21);
  assert.deepEqual(live[0][2],releasedIds);
  const personal = learningRoutes.filter(([, ,ids])=>ids[0]===releasedIds[0]);
  assert.equal(personal.length,1);
  assert.equal(personal[0],coreRoute);
});

test("a team route counts only learners who individually finished every mission",()=>{
  const {teamProgress,teamRoute} = vm.runInContext("({teamProgress,teamRoute})",context);
  for (const route of course.routesQA) assert.equal(teamRoute({route:route[2][0]}),route);
  const step = {passed:1},route = {passed:2};
  const members = [{pilot:"a",progress:{step}},{pilot:"b",progress:{route}},{pilot:null,progress:{}}];
  assert.match(teamProgress(members,["step","route"]),/0\/2$/);
  members[0].progress.route = route;
  assert.match(teamProgress(members,["step","route"]),/1\/2$/);
});

test("only the owner's GitHub provider identity grants administrative access",()=>{
  const owner = vm.runInContext("isLanguageOwner",context);
  assert.equal(owner(null),false);
  assert.equal(owner({user_metadata:{user_name:"maksim-parcheuski"}}),false);
  assert.equal(owner({identities:[{provider:"github",id:"123"}]}),false);
  assert.equal(owner({identities:[{provider:"email",id:"91889214"}]}),false);
  assert.equal(owner({identities:[{provider:"github",id:"91889214"}]}),true);
});

test("switching accounts keeps guest progress, drafts, ship, feedback and captain data separate",()=>{
  const store = new Map([["qa-evolution:lab:v1","1"]]);
  const browser = account=>{
    const tab = vm.createContext({crypto,structuredClone,account,localStorage:{
      getItem:key=>store.get(key) ?? null,
      setItem:(key,value)=>store.set(key,String(value))
    }});
    for (const file of scripts) {
      if (file==="lab.js") continue;
      vm.runInContext(read(file),tab,{filename:file});
      if (file==="cloud.js") vm.runInContext("profileAccount=account",tab);
    }
    vm.runInContext("loadJournal()",tab);
    return expression=>vm.runInContext(expression,tab);
  };
  const guest = browser();
  assert.equal(guest('done("step")'),true);
  const first = browser("first");
  assert.equal(first("cleared.size"),0);
  first(`complete("step");
    journal.name="Pilot A";
    localStorage.setItem(journalKey,JSON.stringify(journal));
    localStorage.setItem(replyKey,JSON.stringify(newPacket("reply",journal.pilot)));
    persistCrew({[journal.pilot]:{report:journal,reply:newPacket("reply",journal.pilot)}});
    localStorage.setItem(hullKey,"shuttle");
    localStorage.setItem(profileKey("qa-evolution:code:double"),"draft");
    localStorage.setItem(lastKey,"step");
    localStorage.setItem(routeKey,"step");`);
  const second = browser("second");
  assert.notEqual(first("journal.pilot"),second("journal.pilot"));
  assert.equal(second("cleared.size"),0);
  assert.equal(second("journal.name"),"");
  assert.equal(second("Object.keys(crew).length"),0);
  assert.equal(second("reply"),null);
  assert.ok(second('[lastKey,routeKey,hullKey,profileKey("qa-evolution:code:double")].every(k=>localStorage.getItem(k)===null)'));
  const back = browser("first");
  assert.equal(back("journal.pilot"),first("journal.pilot"));
  assert.equal(back("reply.pilot"),first("journal.pilot"));
  assert.equal(back("Object.keys(crew).length"),1);
  assert.equal(back('localStorage.getItem(profileKey("qa-evolution:code:double"))'),"draft");
  assert.equal(back("localStorage.getItem(hullKey)"),"shuttle");
  assert.equal(browser()("journal.pilot"),guest("journal.pilot"));
});

test("a different session hides the old profile and reloads without handing it to the new account",()=>{
  for (const [before,after] of [["a","b"],["a",undefined],[undefined,"b"]]) {
    let reloads = 0;
    const tab = vm.createContext({before,after,clearTimeout,location:{reload(){ reloads++; }}});
    vm.runInContext(read("cloud.js"),tab);
    tab.document = {body:{hidden:false}};
    vm.runInContext("profileAccount=before; useSession(before ? {user:{id:before}} : null)",tab);
    assert.equal(reloads,0);
    const oldKey = vm.runInContext('profileKey("journal")',tab);
    assert.equal(vm.runInContext("useSession(after ? {user:{id:after}} : null)",tab),false);
    assert.equal(tab.document.body.hidden,true);
    assert.equal(reloads,1);
    assert.equal(vm.runInContext("cloudUser",tab),undefined);
    assert.equal(vm.runInContext('profileKey("journal")',tab),oldKey);
  }
});

test("language access joins shared reports by account, not by pilot or display name",()=>{
  const members = vm.runInContext("languageMembers",context);
  const rows = members([
    {owner:"one",pilot:"two",name:"Nova",login:"alpha"},
    {owner:"two",pilot:"one",name:"Nova",login:"beta"}
  ],[{user_id:"two"},{user_id:"outside"}]);
  assert.deepEqual(Array.from(rows,r=>[r.id,r.login,r.allowed]),[
    ["two","@beta",true],["outside","",true],["one","@alpha",false]
  ]);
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
  for (const planet of vm.runInContext("corePlanets.filter(p=>p.robotZone!==undefined)",context)) {
    for (const game of planet.items) keys.push(game.title,game.intro,game.hint,game.win);
    for (const trial of vm.runInContext("escapeTrials",context)(planet.robotZone,0)) keys.push(trial.intro);
  }
  for (const text of keys) {
    assert.doesNotMatch(text,/[а-яё]/i);
    assert.ok(dictionary[text]?.[0] && dictionary[text]?.[1],text);
  }
});

test("English lesson copy avoids known machine translation errors",()=>{
  const mistranslations = /\b(?:commissions?|committ|commite|class advertising|Wednesday|libraryless|Polyphile|massif(?:ies)?|Verney|Shito|horite|peeks-fresh|launchless Playwright)\b/i;
  for (const text of Object.keys(vm.runInContext("translations",context))) {
    assert.doesNotMatch(text,mistranslations);
  }
});

test("localized courses keep the same mission IDs, code and test inputs",()=>{
  const snapshot = "JSON.stringify(lessons.map(g=>[g.id,g.starter,g.tests]))";
  assert.equal(course.lessons[0].title,"Collect the star");
  for (const lang of ["uk","ru"]) {
    const localized = vm.createContext({structuredClone,localStorage:context.localStorage});
    for (const file of scripts) {
      if (file!=="lab.js") vm.runInContext(read(file),localized,{filename:file});
      if (file==="locale.js") vm.runInContext(`language="${lang}"`,localized);
    }
    assert.equal(vm.runInContext(snapshot,localized),vm.runInContext(snapshot,context));
    assert.equal(vm.runInContext("lessons[0].title",localized),lang==="uk" ? "Забери зірку" : "Забери звезду");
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

test("legacy stars stay saved but do not count toward live topics, achievements or reports",()=>{
  const {progressLabel,coreIds,releasedIds,releasedBadges,reportSummary,paints} =
    vm.runInContext("({progressLabel,coreIds,releasedIds,releasedBadges,reportSummary,paints})",context);
  const before = [...course.cleared];
  try {
    course.cleared.clear();
    for (const id of ["step","color","memory-trace"]) course.cleared.add(id);
    assert.equal(progressLabel(coreIds),"1/21");
    assert.equal(progressLabel(course.topics.find(t=>t.slug==="variables").ids),"1/4");
    assert.equal(progressLabel(["color","step"]),"Coming soon");
    assert.match(reportSummary({entries:{step:{passed:1,sos:true},"memory-trace":{passed:1}}}),/★ 1\/21 · SOS: 1/);
    for (const id of releasedIds) course.cleared.add(id);
    assert.equal(progressLabel(releasedBadges.map(([id])=>id)),"5/5");
    assert.equal(progressLabel(coreIds),"21/21");
    assert.ok(paints.every(([,cost])=>cost<=releasedIds.length));
    assert.ok(course.done("step"));
  } finally {
    course.cleared.clear();
    for (const id of before) course.cleared.add(id);
  }
});

test("pilot overview skips unreleased assignments and resolves preparation for playable ones",()=>{
  const {pilotNext,coreRoute}=vm.runInContext("({pilotNext,coreRoute})",context);
  const target={route:coreRoute};
  const plan={entries:{formula:{assigned:true}}};
  assert.equal(pilotNext(plan,target).id,"memory-trace");
  plan.entries["memory-swap"]={assigned:true};
  assert.equal(pilotNext(plan,target).route[2].join(),"memory-swap");
  assert.equal(pilotNext(plan,target).id,"memory-trace");
  assert.equal(pilotNext(null,target).id,"memory-trace");
  assert.equal(pilotNext(null,{last:"step"}).id,"memory-trace");
});

test("mission analytics count active pilots once and exclude untouched entries",()=>{
  const stats = vm.runInContext("missionStats",context);
  const members = [{runs:3,passed:100,hints:2},{runs:1,hints:0},{runs:0,hints:0}]
    .map(entry=>({report:{entries:{example:entry}}}));
  assert.deepEqual({...stats(members,"example")},{started:2,passed:1,average:2,hinted:0.5});
  assert.equal(stats(members,"other").average,null);
});

test("empty and line-deleted starters cannot earn a mission star or break a shield",()=>{
  const games = course.lessons.filter(game=>game.fn && game.tests && typeof game.starter==="string");
  const trials = vm.runInContext("robotStories.flatMap((_,i)=>escapeTrials(i,3))",context);
  for (const game of [...games,...trials]) {
    const lines = game.starter.split("\n");
    const variants = new Set(["",...lines.map((_,i)=>lines.filter((_,j)=>i!==j).join("\n"))]);
    if (game.id==="memory-review") variants.add("const saved=energy; blackout(); blackout(); energy=saved;");
    for (const code of variants) {
      const source = game.wrap ? game.wrap(code) : code;
      let passed = true;
      try {
        const scope = vm.createContext({},{microtaskMode:"afterEvaluate"});
        // A deleted handler can leave an orphaned rejection or a never-settling promise.
        vm.runInContext(`const chain = Promise.prototype.then;
          const reject = Promise.reject.bind(Promise);
          function observe(task) {
            chain.call(task, undefined, () => { globalThis.rejected = true; });
            return task;
          }
          Promise.reject = reason => observe(reject(reason));
          Promise.prototype.then = function(...args) { return observe(chain.apply(this,args)); };`,scope);
        vm.runInContext(`"use strict";\n${source}`,scope,{timeout:250});
        for (const [input,expected] of game.tests) {
          scope.testInput = structuredClone(input);
          scope.settled = false;
          vm.runInContext(`Promise.resolve(${game.fn}(testInput)).then(value=>{
            globalThis.result=value; globalThis.settled=true;
          },()=>{ globalThis.settled=false; })`,scope,{timeout:250});
          if (!scope.settled || !course.matchesExpected(scope.result,expected)) {
            passed = false;
            break;
          }
        }
      } catch (error) {
        assert.match(error.name,/Error$/);
        passed = false;
      }
      assert.equal(passed,false,`${game.id ?? game.intro}: ${code}`);
    }
  }
});

test("robot battles reject broken starters and accept general repairs on changing maps",()=>{
  const {escapeTrials,released}=vm.runInContext("({escapeTrials,released})",context);
  const repairs = [
    ["let energy=spare;","const backup=signal; blackout();","const kept=left; left=right; right=kept;"],
    ["const energy=Number(raw);","const kind=typeof signal;","const energy=Number(main)+Number(spare);"],
    ["const share=(red+blue)/2;","const energy=cells%6;","const total=(steps*2+boxes*3)*(100-off)/100;"],
    ["const open=pass===key;","const open=Number(speed)<Number(limit);","const open=charge>=min;"],
    ["const send=power&&!muted;","const wait=delay??backup;","const accept=!jammed&&(beacon||flare);"]
  ];
  for (const [zone,solutions] of repairs.entries()) {
    for (const seed of [0,1,2,3,79]) {
      for (const [index,trial] of escapeTrials(zone,seed).entries()) {
        const solve = code=>vm.runInNewContext(`${trial.wrap(code)}; solve`);
        const broken = solve(trial.starter);
        const fixed = solve(solutions[index]);
        assert.ok(trial.tests.some(([input,expected])=>!course.matchesExpected(broken(input),expected)),trial.intro);
        for (const [input,expected] of trial.tests) assert.ok(course.matchesExpected(fixed(input),expected),trial.intro);
      }
    }
  }
  for (const {id} of course.lessons) assert.equal(released(id),/^(memory|types|math|compare|logic)-/.test(id),id);
});

test("flight log keeps changed comments first and distinguishes reopened SOS",()=>{
  const {recentComments,pilotSignals}=vm.runInContext("({recentComments,pilotSignals})",context);
  const previous={entries:{step:{comment:"old"},route:{comment:"before"}}};
  const packet={entries:{step:{comment:"old",answeredSOS:1},route:{comment:"after",answeredSOS:2},loop:{comment:""}}};
  packet.commentOrder=recentComments(packet,previous);
  assert.deepEqual([...recentComments(packet,packet)],["route","step"]);
  const log={entries:{step:{sos:true,sosAt:3},route:{sos:true,sosAt:2},loop:{sos:false}}};
  assert.deepEqual(Array.from(pilotSignals(log,packet),r=>[r.id,r.answered]),[["route",true],["step",false]]);
});

test("resume starts with JS Foundations and preserves existing routes and assignments",()=>{
  const suggested = vm.runInContext("suggestedRoute",context);
  const before = [...course.cleared];
  try {
    course.cleared.clear();
    assert.equal(suggested(null,null,null)[2][0],"memory-trace");
    assert.equal(suggested(null,null,{entries:{step:{assigned:true}}})[2][0],"step");
    assert.equal(suggested(null,"git-start",null),undefined);
    for (const id of ["step","route","loop"]) course.cleared.add(id);
    assert.equal(course.nextRouteMission(suggested("step","repair",null)[2]),"color");
    assert.equal(suggested("assigned","repair",null),undefined);
    const plan = {entries:{formula:{assigned:true}}};
    assert.equal(course.nextRouteMission(suggested("assigned","repair",plan)[2]),"color");
    for (const id of course.routesQA[0][2]) course.cleared.add(id);
    assert.equal(suggested("step","repair",null),undefined);
  } finally {
    course.cleared.clear();
    for (const id of before) course.cleared.add(id);
  }
});

test("core progression gates checkout on the first project without locking existing practice",()=>{
  const {cleared,prerequisite,nextRouteMission}=course;
  const {coreIds,suggestedRoute}=vm.runInContext("({coreIds,suggestedRoute})",context);
  try {
    assert.equal(prerequisite("color"),null);
    assert.equal(course.reachableMission("types-checkout"),"memory-trace");
    for (const id of coreIds) {
      assert.equal(nextRouteMission(coreIds),id);
      assert.equal(prerequisite(id),null);
      if (id==="memory-swap") assert.equal(prerequisite("types-trace"),id);
      if (id==="types-trace") assert.equal(nextRouteMission(suggestedRoute(coreIds[0],null,null)[2]),id);
      cleared.add(id);
    }
    assert.equal(nextRouteMission(coreIds),undefined);
  } finally { cleared.clear(); }
});

test("spaced reviews respect due times, late submissions, resets and completed cycles",()=>{
  const {reviewDate,gradeRevision}=vm.runInContext("({reviewDate,gradeRevision})",context);
  const day=86400000, passed=1700000000000;
  const entry={passed,check:{passed:true,request:42}};
  assert.equal(reviewDate({passed:1}),null);
  for (const offset of [1,3,7,14]) {
    const due=passed+offset*day;
    assert.equal(reviewDate(entry),due);
    assert.equal(gradeRevision(entry,3,due-1),null);
    entry.revision=gradeRevision(entry,3,due);
  }
  assert.equal(reviewDate(entry),null);
  assert.equal(gradeRevision(entry,3,passed+30*day),null);
  delete entry.revision;
  entry.revision=gradeRevision(entry,3,passed+5*day);
  assert.equal(reviewDate(entry),passed+7*day);
  entry.revision=gradeRevision(entry,2,passed+7*day);
  assert.equal(reviewDate(entry),passed+8*day);
  assert.deepEqual(entry.check,{passed:true,request:42});
});

test("practice recommendations prioritize difficulty and retire a topic after recall",()=>{
  const plan=vm.runInContext("revisionPlan",context);
  const entries={
    "memory-trace":{passed:1,hints:5},
    "memory-swap":{passed:100,firstHinted:false,hints:1,revision:{score:1,level:0,at:200}},
    "types-trace":{passed:150,firstHinted:true},
    "types-predict":{passed:0,check:{mistakes:2}}
  };
  const result=plan(entries,90000000);
  assert.deepEqual(Array.from(result.practice,r=>r.id),["memory-swap","types-predict"]);
  assert.equal(result.due.length,1);
  assert.equal(result.unaided,1);
  assert.equal(result.hinted,1);
  entries["memory-swap"].revision={score:3,level:1,at:90000000};
  assert.deepEqual(Array.from(plan(entries,90000000).practice,r=>r.id),["types-predict"]);
});

test("personal reports include first-pass evidence but not private review history",()=>{
  const log={...course.newPacket("report","12345678-1234-1234-1234-123456789012"),name:"Pilot"};
  log.entries.step={...course.newEntry(),passed:20,firstHinted:false,revision:{at:100,level:1,score:3}};
  course.checkPacket(log,"report");
  for (const includeCode of [true,false]) {
    const {step}=course.reportFor(log,includeCode).entries;
    assert.equal(step.firstHinted,false);
    assert.equal(step.revision,undefined);
  }
  log.entries.step.revision.level=5;
  assert.throws(()=>course.checkPacket(log,"report"),/Incorrect recording/);
  delete log.entries.step.revision;
  log.entries.step.firstHinted="false";
  assert.throws(()=>course.checkPacket(log,"report"),/Incorrect recording/);
});

test("school stages resume across boundaries and reuse independent Git and browser progress",()=>{
  const {schoolRoutes,suggestedRoute}=vm.runInContext("({schoolRoutes,suggestedRoute})",context);
  const {cleared,prerequisite,nextRouteMission}=course;
  const before = [...cleared];
  cleared.clear();
  try {
    assert.equal(course.reachableMission("release-project"),"memory-trace");
    assert.equal(prerequisite("git-start"),null);
    assert.equal(prerequisite("pw-scope"),null);
    cleared.add("git-start");
    cleared.add("pw-scope");
    for (const [i,[,,ids]] of schoolRoutes.entries()) {
      for (const id of ids) {
        if (cleared.has(id)) continue;
        assert.equal(nextRouteMission(ids),id);
        assert.equal(prerequisite(id),null,id);
        cleared.add(id);
      }
      assert.equal(suggestedRoute(ids[0],ids.at(-1),null),schoolRoutes[i+1]);
    }
  } finally {
    cleared.clear();
    for (const id of before) cleared.add(id);
  }
});

test("walkthrough outcomes match the displayed programs, including microtasks before timers",async()=>{
  const labs = vm.runInContext("walkthroughs",context);
  for (const [id,lab] of Object.entries(labs)) {
    assert.equal(vm.runInContext("worldAt",context)(id).ids[0],id);
    for (const input of lab.cases) {
      const {code,frames,result} = lab.build(input);
      const timers = [];
      const scope = vm.createContext({setTimeout:fn=>timers.push(fn)});
      vm.runInContext(code,scope);
      await Promise.resolve();
      for (const fn of timers) fn();
      assert.equal(frames.at(-1)[1][result],vm.runInContext(result,scope),`${id}: ${input}`);
      for (const [line] of frames) assert.ok(code.split("\n")[line-1],id);
    }
  }
  assert.deepEqual(Array.from(labs["loop-retry"].build(0).frames,f=>f[0]),[1,2,3]);
  assert.equal(labs["logic-both"].build(false).frames.some(([line])=>line===4),false);
  assert.equal(labs["logic-both"].build(true).frames.some(([line])=>line===4),true);
});

test("independent practice checks beyond the visible example on every foundation planet",()=>{
  const solutions = {
    "memory-trace":"const before=cash; cash+=refund;",
    "types-trace":"const due=Number(price)+Number(tax)+2;",
    "math-trace":"const loose=count%4;",
    "compare-equal":"const allowed=Number(kg)<10;",
    "logic-both":"const notify=(failed||late)&&!muted;",
    "branch-order":"const fee=member?0:total>=60?3:8;",
    "loop-retry":"let seconds=0;for(let i=1;i<=n;i++)seconds+=i;",
    "fn-call":"function remaining(used){return Math.max(5-used,0);}",
    "checkout-round":"function invoice(cents){const net=Math.round(cents*0.8);return net<400?net+100:net;}"
  };
  const {corePlanets,walkthroughs}=vm.runInContext("({corePlanets,walkthroughs})",context);
  for (const planet of corePlanets) {
    const id=planet.ids[0],game=walkthroughs[id].practice,source=solutions[id];
    const solve=vm.runInNewContext(`${game.wrap?game.wrap(source):source}; ${game.fn}`);
    assert.ok(game.tests.some(([,expected])=>!course.matchesExpected(game.tests[0][1],expected)),id);
    for (const [input,expected] of game.tests) assert.ok(course.matchesExpected(solve(input),expected),id);
  }
});

test("step-by-step memory displays agree with JavaScript at every assignment",()=>{
  for (const {lines} of course.lessons.filter(game=>game.lines)) {
    const scope = vm.createContext({});
    for (const [line,key,value] of lines) {
      vm.runInContext(line,scope);
      assert.equal(vm.runInContext(key,scope),value,line);
    }
  }
});

test("core projects expose the original bugs and accept general fixes on fresh inputs",()=>{
  for (const [id,fix] of [
    ["memory-review","const saved = energy; blackout(); energy = saved;"],
    ["memory-swap","const saved = left; left = right; right = saved;"],
    ["types-checkout","const total = Number(price) + Number(shipping);"],
    ["math-bill","const total = price * units * (100 - off) / 100 + fee;"],
    ["compare-stock","const available = Number(left) >= Number(requested);"],
    ["logic-both","const open = east && west;"],
    ["logic-either","const lit = solar || battery;"],
    ["logic-probe","const launch = ready && !jammed;"],
    ["logic-default","const fee = quote ?? 7;"],
    ["logic-access","const board = !blocked && (ticket || badge);"],
    ["branch-refund","const refund = cancelled ? 80 : hours>=8 ? 40 : hours>=2 ? 10 : 0;"],
    ["loop-count","const shipped = n - Math.floor(n/3);"],
    ["fn-credit","function credit(points) {return Math.max(0,Math.floor(points/10));}"],
    ["checkout-project",`function checkout(amount,vip) {
      if (amount<0) return null;
      const cents = Math.round(amount*100);
      const net = vip ? Math.round(cents*85/100) : cents;
      return (net + (net>=10000 ? 0 : 1000))/100;
    }`]
  ]) {
    const game = course.byId.get(id);
    const run = code=>vm.runInNewContext(`"use strict"; ${game.wrap ? game.wrap(code) : code}; ${game.fn}`);
    const broken = run(game.starter), corrected = run(fix);
    assert.ok(game.tests.some(([input,expected])=>!course.matchesExpected(broken(input),expected)),id);
    for (const [input,expected] of game.extraCase ? [...game.tests,game.extraCase()] : game.tests) {
      assert.equal(course.matchesExpected(corrected(input),expected),true,id);
    }
  }
});

test("stage projects catch the starter defect and accept independent solutions in the worker",async()=>{
  const fixes = {
    "record-edit":"function pack(o){const x=structuredClone(o); x.item.qty++; return x;}",
    "field-parse":"function quantity(x){const n=Number(x);return typeof x==='string' && Number.isSafeInteger(n) && n>0 ? n : null;}",
    "cart-sum":"function revenue(rows){return rows.filter(r=>r.paid).reduce((n,r)=>n+r.price*r.qty,0);}",
    "event-count":"function arrivals({rows,cutoff}){return new Set(rows.filter(r=>Date.parse(r.at)>=Date.parse(cutoff)).map(r=>r.id)).size;}",
    "receipt-project":`function audit(raw){
      const r=JSON.parse(raw);
      if(!Array.isArray(r?.items)||!r.items.length||!Number.isSafeInteger(r.total)) return false;
      let total=0;
      for(const row of r.items){
        if(!Number.isSafeInteger(row?.qty)||row.qty<=0||!Number.isSafeInteger(row.cents)||row.cents<0) return false;
        total+=row.qty*row.cents;
      }
      return total===r.total;
    }`,
    "state-project":"function make(start){return ()=>++start;}",
    "fixture-project":"class Page {constructor(n){this.n=n;} click(){return ++this.n;}}",
    "failure-project":`function triage(raw){
      let data;
      try {data=JSON.parse(raw);} catch(e){if(e instanceof SyntaxError)return "syntax"; throw e;}
      return Number.isSafeInteger(data?.id)&&data.id>0?"ok":"shape";
    }`,
    "queue-project":"async function quotes(tasks){return Promise.all(tasks.map(t=>t.catch(()=>null)));}",
    "retry-project":"async function load(send){let n=0,code;do {code=await send();n++;} while(code===503&&n<3);return code;}",
    "runner-project":"function green(r){return r.exit===0&&r.passed>0&&r.failed===0;}",
    "typed-project":"function isOrder(x){return Number.isSafeInteger(x?.id)&&x.id>0&&typeof x.paid==='boolean';}",
    "http-project":`async function verify(r){
      if(r.status!==201)return false;
      try {return (await r.json())?.id===7;}catch(e){if(e instanceof SyntaxError)return false;throw e;}
    }`,
    "release-spec":"function suite(fee){return fee(99.99)===10 && fee(100)===0 && fee(100.01)===0;}",
    "release-project":`function gate(rows){
      if(!rows.length||rows.some(r=>r.at(-1)!=="pass"))return "block";
      return rows.some(r=>r.includes("fail"))?"review":"ship";
    }`
  };
  context.self = {postMessage(){}};
  course.runChecks();
  for (const [id,solution] of Object.entries(fixes)) {
    const game = course.byId.get(id);
    const cases = game.extraCase ? [...game.tests,game.extraCase()] : game.tests;
    for (const code of [game.starter,solution]) {
      let response;
      await context.self.onmessage({
        data:{fn:game.fn,source:game.wrap ? game.wrap(code) : code,immutable:game.immutable,
          inputs:structuredClone(cases.map(([input])=>input)),messages:vm.runInContext("checkMessages()",context)},
        ports:[{postMessage(data){response=data;}}]
      });
      assert.ok(response.results,`${id}: ${response.error}`);
      const passed = cases.every(([,expected],i)=>course.matchesExpected(response.results[i].value,expected));
      assert.equal(passed,code===solution,`${id}: ${JSON.stringify(response.results)}`);
    }
  }
});

test("retry assessment distinguishes a swallowed rejection from propagation",async()=>{
  const game = course.byId.get("retry-project");
  const source = game.wrap("async function load(send){try{return await send();}catch{return null;}}");
  const run = vm.runInNewContext(`${source}; ${game.fn}`);
  await assert.rejects(run([null]),/rejected promise/);
});

test("checkout regression tests isolate pre-discount shipping and excluded equality",()=>{
  const game = course.byId.get("checkout-probe");
  const below = game.inputs.indexOf(117.64), edge = game.inputs.indexOf(117.65);
  assert.equal(game.expected(117.64),109.99);
  assert.equal(game.expected(117.65),100);
  assert.deepEqual([...course.scanVersions(game,[below])].map(Boolean),[false,true]);
  assert.deepEqual([...course.scanVersions(game,[edge])].map(Boolean),[true,false]);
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
  for (const game of course.lessons.filter(game=>game.bugs)) {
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
  assert.match(news[1],/Completed/);
  assert.equal(course.reportChanges(next,next).length,0);
});

test("only a reply to the current SOS counts, not a previous comment or another run",()=>{
  const answered = vm.runInContext("answeredSOS",context);
  const log = course.newPacket("report","00000000-0000-4000-a000-000000000001");
  const question = {...course.newEntry(),sos:true,sosAt:10,note:"Why?"};
  log.entries.step = question;
  const sent = course.reportFor(log,false);
  const review = {comment:"Try step 2",answeredSOS:10};
  assert.equal(answered(sent.entries.step,review),true);
  question.last = 20;
  assert.equal(course.reportChanges(sent,log).length,0);
  question.note = "What next?";
  question.sosAt = 21;
  assert.equal(course.reportChanges(sent,log).length,1);
  assert.equal(answered(question,review),false);
  assert.equal(answered({...question,sos:false},{...review,answeredSOS:21}),false);
  assert.equal(answered({...question,sosAt:undefined},{comment:"old reply"}),false);
});

test("SOS queue puts the oldest unanswered question first across learners",()=>{
  const queue = vm.runInContext("pendingRequests",context);
  const members = [
    {report:{pilot:"one",entries:{step:{sos:true,sosAt:30},route:{sos:true,sosAt:10}}},
      reply:{entries:{route:{comment:"answered",answeredSOS:10}}}},
    {report:{pilot:"two",entries:{step:{sos:true,last:20},route:{sos:false,last:5}}},
      reply:{entries:{}}}
  ];
  assert.deepEqual(Array.from(queue(members),r=>`${r.pilot}:${r.id}`),["two:step","one:step"]);
});

test("send uses the saved packet's pilot and refuses local-only reports and failed uploads",async()=>{
  const send = vm.runInContext(`async (client,packet)=>{
    cloudUser={id:"captain"};
    cloudCrew.set("linked",0);
    cloudClient=client;
    reviewing="other";
    try { await sendReview(packet); return cloudCrew.get("linked"); }
    finally { cloudCrew.clear(); cloudUser=cloudClient=reviewing=undefined; }
  }`,context);
  const calls = [];
  const client = {from:table=>({upsert:row=>{calls.push([table,row]);return {error:null};}})};
  const packet = {pilot:"linked",updated:10,entries:{}};
  await assert.rejects(send(client,{...packet,pilot:"other"}));
  await assert.rejects(send(client,{...packet,updated:0}));
  assert.equal(calls.length,0);
  assert.equal(await send(client,packet),packet.updated);
  assert.equal(calls[0][0],"qa_replies");
  assert.equal(calls[0][1].pilot,"linked");
  assert.equal(calls[0][1].captain,"captain");
  assert.equal(calls[0][1].packet,packet);
  await assert.rejects(send({from:()=>({upsert:()=>({error:new Error("offline")})})},packet),/offline/);
});

test("manual sharing waits for autosave and preserves an explicitly included solution until the next edit",async()=>{
  const captain = crypto.randomUUID();
  const packets = [];
  const client = {from:()=>({upsert(row){ packets.push(row.packet); return {error:null}; }})};
  const run = vm.runInContext(`async (client,captain)=>{
    cloudClient=client;
    cloudUser={id:"owner"};
    journal={pilot:"pilot",updated:10,entries:{step:{...newEntry(),code:"solution"}}};
    const key=syncKey();
    try {
      localStorage.setItem(key,JSON.stringify({captain,sent:9}));
      let finish;
      uploading=new Promise(resolve=>{finish=resolve;});
      const pending=shareReport(captain,true);
      let duplicate;
      try { await shareReport(captain,false); }
      catch (error) { duplicate=error.message; }
      journal.entries.step.code="later draft";
      finish(10);
      uploading=undefined;
      await pending;
      await uploadProgress();
      const sent=subscription().sent;
      localStorage.removeItem(key);
      await shareReport(captain,false);
      return [duplicate,sent,subscription()];
    } finally {
      localStorage.removeItem(key);
      cloudUser=cloudClient=journal=uploading=undefined;
    }
  }`,context);
  const [duplicate,sent,link] = await run(client,captain);
  assert.match(duplicate,/Wait for/);
  assert.equal(sent,10);
  assert.equal(link,null);
  assert.equal(packets.length,2);
  assert.equal(packets[0].updated,10);
  assert.equal(packets[0].entries.step.code,"solution");
  assert.equal(packets[1].entries.step.code,undefined);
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
    try { await sendProgress("mentor"); }
    finally { cloudUser=cloudClient=journal=undefined; }
  }`,context);
  await assert.rejects(send({from:()=>request}),/Access withdrawn/);
  assert.equal(calls[0].packet.github,"qa-pilot");
  assert.equal(calls[0].packet.entries.step.code,undefined);
  assert.deepEqual(calls.slice(1),[["owner","owner"],["pilot","pilot"],["captain","mentor"]]);
});

test("a saved flight log recovers stars after an interrupted write without promoting unfinished missions",()=>{
  const log = {...course.newPacket("report",crypto.randomUUID()),name:"Pilot"};
  log.entries.step = {...course.newEntry(),passed:10};
  log.entries.route = {...course.newEntry(),runs:1};
  const {journalKey,loadJournal} = vm.runInContext("({journalKey,loadJournal})",context);
  const previous = [...course.cleared];
  try {
    storage.set(journalKey,JSON.stringify(log));
    course.cleared.clear();
    loadJournal();
    assert.deepEqual([...course.cleared],["step"]);
    assert.equal(course.prerequisite("route"),null);
    assert.equal(course.prerequisite("loop"),"route");
  } finally {
    storage.delete(journalKey);
    course.cleared.clear();
    previous.forEach(id=>course.cleared.add(id));
    vm.runInContext("journal=undefined",context);
  }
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

test("reports reject invalid statistics, skipped prerequisites and stale versions",()=>{
  const report = course.newPacket("report","00000000-0000-4000-a000-000000000002");
  report.name = "Марс";
  report.entries.double = {...course.newEntry(),passed:10};
  assert.throws(()=>course.checkPacket(report,"report"),/Required missions/);
  report.entries = {step:{...course.newEntry(),runs:-1}};
  assert.throws(()=>course.checkPacket(report,"report"),/Incorrect recording/);
  assert.throws(()=>course.requireNewer(report,{updated:1}),/more recent version/);
  const reply = course.newPacket("reply",report.pilot);
  reply.entries.step = {assigned:true,status:"invented",comment:""};
  assert.throws(()=>course.checkPacket(reply,"reply"),/Incorrect recording/);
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
  assert.match(response.results[1].error,/The input changed/);
  assert.equal(response.results[2].value.id,2);
});

test("every prediction has exactly one matching answer when executed",async()=>{
  for (const lesson of course.lessons.filter(l=>l.predict)) {
    const result = await vm.runInNewContext(`(async()=>{"use strict";${lesson.sample}})()`,{});
    assert.equal(lesson.options.filter(option=>option===result).length,1,lesson.id);
  }
});
