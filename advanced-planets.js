"use strict";

const advancedPlanets = [
  labPlanet(tr("Isolated state"),"ƒ","Closures",tr("Give each test its own counter and callback."),[
    forecast("state-rest","rest-parameters-spread",tr("A variable batch"),
      tr("...values collects trailing arguments into an array. At a call site ... expands an array into arguments."),
      'function count(label, ...values) {\n  return values.length;\n}\nreturn count("run", ...[3, 4], 5);',[2,3,4],
      tr("The named parameter consumes the first argument.")),
    forecast("state-close","closure",tr("Two independent runs"),
      tr("A returned function remembers the variables of its enclosing call. Each factory call creates fresh state."),
      "function make() {\n  let n = 0;\n  return () => ++n;\n}\nconst a = make(), b = make();\na(); a();\nreturn b();",[0,1,3],
      tr("Only calls to the same closure share its counter.")),
    {
      id:"state-project",topic:"closure",title:tr("Independent ticket numbers"),
      intro:tr("Repair make(start). Each call to the returned function must increment its own counter and return the new value. The harness runs A, B, A, B for each pair of starting numbers."),
      fn:"runPair",starter:"let n;\nfunction make(start) {\n  n = start;\n  return () => ++n;\n}",
      wrap:code=>`${code}\nfunction runPair([x,y]) {const a=make(x), b=make(y); return [a(),b(),a(),b()];}`,
      tests:[[[0,0],[1,1,2,2]],[[9,1],[10,2,11,3]],[[-1,2],[0,3,1,4]]],
      extraCase:()=>{const x = Math.floor(Math.random()*100);return [[x,0],[x+1,1,x+2,2]];},
      hint:tr("Declare the changing value inside the factory, outside the callback."),
      win:tr("Interleaved runs no longer share a sequence."),
      discuss:tr("Why would testing one counter at a time miss this bug?")
    }
  ],(a,b)=>[
    [`function f(x,...rest){return x+rest.length;}\nreturn f(${a},1,2);`,a+2],
    [`function make(){let n=${a};return ()=>++n;}\nconst next=make(); next(); return next();`,a+2],
    [`function make(n){return ()=>++n;}\nconst x=make(${a}),y=make(${b}); x(); return y();`,b+1]
  ]),
  labPlanet(tr("Test fixtures"),"⬡","Using_classes",tr("Trace property lookup and keep the right receiver."),[
    forecast("fixture-proto","prototype-inheritance",tr("Inherited timeout"),
      tr("Object.create links a new object to a prototype. Reading a missing property searches that prototype. An own property shadows it."),
      "const base = {timeout:30};\nconst test = Object.create(base);\ntest.timeout = 5;\nreturn base.timeout;",[5,30,35],
      tr("Writing an own property here leaves the prototype unchanged.")),
    forecast("fixture-this","bind",tr("Detached method"),
      tr("A method reads this from its receiver. bind fixes the receiver even if the method is called separately."),
      "const page = {id:7, read(){return this.id;}};\nconst read = page.read.bind({id:9});\nreturn read();",[7,9,null],
      tr("Look at the object passed to bind, not where the method was written.")),
    {
      id:"fixture-project",topic:"class",title:tr("A page per test"),
      intro:tr("new calls the constructor. Store the initial count on this. Each click() must add one and return the count. The harness calls first, second, first on two instances."),
      fn:"runPages",starter:"class Page {\n  constructor(count) { this.count = count; }\n  click() { return this.count + 1; }\n}",
      wrap:code=>`${code}\nfunction runPages([x,y]){const a=new Page(x),b=new Page(y);return [a.click(),b.click(),a.click()];}`,
      tests:[[[0,0],[1,1,2]],[[3,8],[4,9,5]],[[10,1],[11,2,12]]],
      hint:tr("Update this.count before returning it. Avoid shared static state."),
      win:tr("Each instance remembers its own clicks."),
      discuss:tr("Which state belongs to a page instance rather than the whole test suite?")
    }
  ],(a,b)=>[
    [`const x={n:${a}}; const y=Object.create(x);\ny.n=${b}; return x.n;`,a],
    [`function read(){return this.n;}\nreturn read.bind({n:${b}})();`,b],
    [`class Run {constructor(){this.n=${a};} step(){return ++this.n;}}\nconst r=new Run(); r.step(); return r.step();`,a+2]
  ]),
  labPlanet(tr("Failure paths"),"!","Control_flow_and_error_handling",tr("Distinguish malformed JSON from a failed business rule."),[
    forecast("failure-throw","try-catch",tr("A broken payload"),
      tr("throw interrupts a try block. catch handles the error. finally runs even after failure. Follow the score."),
      'let score = 0;\ntry { JSON.parse("{"); score = 9; }\ncatch (e) { score = 2; }\nfinally { score++; }\nreturn score;',[1,3,10],
      tr("Invalid JSON skips the next statement in try. Then finally runs.")),
    forecast("failure-kind","custom-errors",tr("Classify the incident"),
      tr("extends creates a specialized error. instanceof also recognizes its parent class. Which branch wins?"),
      "class InvalidOrder extends Error {}\nconst e = new InvalidOrder();\nif (e instanceof Error) return 1;\nif (e instanceof InvalidOrder) return 2;\nreturn 0;",[0,1,2],
      tr("Check the specific error before the more general one.")),
    {
      id:"failure-project",topic:"try-catch",title:tr("Triage incoming messages"),
      intro:tr("Return 'syntax' for malformed JSON, 'shape' for valid JSON without a positive safe integer id, otherwise 'ok'. Do not treat a valid null as malformed."),
      fn:"triage",starter:'function triage(raw) {\n  const data = JSON.parse(raw);\n  return data.id ? "ok" : "shape";\n}',
      tests:[["{","syntax"],["","syntax"],["null","shape"],["[]","shape"],['{"id":"7"}',"shape"],['{"id":-1}',"shape"],['{"id":1.1}',"shape"],['{"id":8}',"ok"]],
      extraCase:()=>[JSON.stringify({id:1+Math.floor(Math.random()*500)}),"ok"],
      hint:tr("Catch only parsing failures. Check data?.id after parsing."),
      win:tr("A missing field and a broken document now produce different reports."),
      discuss:tr("Why should an unexpected programming error escape the parser?")
    }
  ],(a,b)=>[
    [`let x=0; try { throw Error(); } catch { x=${a}; } finally { x++; }\nreturn x;`,a+1],
    [`class E extends Error {}\nreturn new E() instanceof Error ? ${a} : ${b};`,a],
    [`try { return JSON.parse("null")?.id ?? ${b}; } catch { return ${a}; }`,b]
  ]),
  labPlanet(tr("Promise queue"),"↝","Using_promises",tr("Trace microtasks, chained results and rejected requests."),[
    forecast("queue-order","microtask-queue",tr("The late callback"),
      tr("A Promise represents a future result. then schedules a microtask even for a resolved promise. await pauses this function until its continuation runs."),
      "let n = 1;\nconst task = Promise.resolve().then(() => { n *= 2; });\nn += 3;\nawait task;\nreturn n;",[2,5,8],
      tr("Synchronous lines finish before queued callbacks.")),
    forecast("queue-recover","promise-error-handling",tr("Recovered or rejected?"),
      tr("A rejection skips success handlers until catch. Returning a value from catch fulfills the next promise."),
      'return Promise.reject("offline")\n  .then(() => 99)\n  .catch(() => 4)\n  .then(n => n + 1);',[4,5,100],
      tr("Follow the rejection to catch, then resume the success path.")),
    {
      id:"queue-project",topic:"promise-api",title:tr("Wait for every quote"),
      intro:tr("The harness gives quotes an array of promises. Promise.all preserves input order but rejects on any failure. Return all prices with null only for rejected entries. The examples use null to simulate rejection."),
      fn:"runQuotes",starter:"async function quotes(tasks) {\n  return Promise.all(tasks);\n}",
      wrap:code=>`${code}\nasync function runQuotes(values){return quotes(values.map(x=>x===null?Promise.reject(Error("offline")):Promise.resolve(x)));}`,
      tests:[[[],[]],[[0,3],[0,3]],[[null,4,null,0],[null,4,null,0]],[[null],[null]]],
      extraCase:()=>{const n = Math.floor(Math.random()*50);return [[n,null,n+1],[n,null,n+1]];},
      hint:tr("Map each task to task.catch(() => null) before calling Promise.all."),
      win:tr("One unavailable quote no longer erases successful results."),
      discuss:tr("When should one rejected promise fail the whole operation?")
    }
  ],(a,b)=>[
    [`let x=${a}; Promise.resolve().then(()=>x++);\nreturn x;`,a],
    [`return Promise.reject(0).catch(()=>${b}).then(x=>x+1);`,b+1],
    [`const values=await Promise.all([Promise.resolve(${a}),${b}]);\nreturn values[1];`,b]
  ]),
  labPlanet(tr("Async recovery"),"↻","Using_promises",tr("Retry transient failures without hiding permanent ones."),[
    forecast("retry-await","async-await",tr("An early return"),
      tr("An async function always returns a promise. To catch a rejection inside this try block, await it there."),
      "async function load() {\n  try { return await Promise.reject(7); }\n  catch (code) { return code + 1; }\n}\nreturn load();",[0,7,8],
      tr("await turns rejection into a throw at that line.")),
    forecast("retry-index","callbacks",tr("A request is a function"),
      tr("Passing a function as a callback lets the caller decide when to start a request. Count actual calls, not references."),
      "let calls = 0;\nconst send = () => ++calls;\nconst jobs = [send, send, send];\njobs[1]();\nreturn calls;",[0,1,3],
      tr("Only parentheses invoke the callback.")),
    {
      id:"retry-project",topic:"async-await",title:tr("Project · Bounded retry"),
      intro:tr("Implement load(send). Await send() for a status. Retry only 503, at most twice. Return the last status. A simulated rejection (null) must propagate. Results show status and actual calls; a propagated rejection appears as null."),
      fn:"runLoad",starter:"async function load(send) {\n  return send();\n}",
      wrap:code=>`${code}
async function runLoad(statuses) {
  let calls = 0;
  const offline = Error("offline");
  async function send() {
    const status = statuses[calls++];
    if (status === null) throw offline;
    if (status === undefined) throw Error("Unexpected call");
    return status;
  }
  try {
    const status = await load(send);
    if (status === null) throw Error("Expected a rejected promise, not null");
    return {status,calls};
  }
  catch (e) { if (e !== offline) throw e; return {status:null,calls}; }
}`,
      tests:[[[200],{status:200,calls:1}],[[503,200],{status:200,calls:2}],[[503,503,201],{status:201,calls:3}],
        [[503,503,503,200],{status:503,calls:3}],[[400,200],{status:400,calls:1}],[[null],{status:null,calls:1}],[[503,null],{status:null,calls:2}]],
      extraCase:()=>{const status = 400+Math.floor(Math.random()*50);return [[503,status,200],{status,calls:2}];},
      hint:tr("Stop on a non-503 status or the third attempt. Let unexpected errors propagate."),
      win:tr("The retry limit is verified by call count as well as outcome."),
      discuss:tr("Why can retrying a payment be riskier than retrying a read?")
    }
  ],(a,b)=>[
    [`try { return await Promise.reject(${b}); } catch (n) { return n+${a}; }`,a+b],
    [`let x=${a}; const fn=()=>++x; const copy=fn;\ncopy(); return x;`,a+1],
    [`let n=0; for (const code of [503,${a},503]) {\n  n++; if (code!==503) break;\n}\nreturn n+${b};`,2+b]
  ])
];
