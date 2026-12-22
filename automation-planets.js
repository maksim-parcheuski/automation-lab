"use strict";

function toolReview(id,topic,title,intro,sample,options,answer,why,reading) {
  return {id,topic,title,intro,sample,options,answer,reading,name:tr("Review"),hint:why,win:why,
    misses:options.map((_,i)=>i===answer ? "" : why)};
}

const automationPlanets = [
  labPlanet("Node.js · npm","▶","Modules",tr("Read a package script and select the right module export."),[
    toolReview("runner-script","modules-intro",tr("Reproduce CI locally"),
      tr("Node.js runs JavaScript outside the browser. npm ci installs the locked dependencies. Which command then runs the declared regression script?"),
      '{\n  "scripts": {\n    "regression": "node --test test/orders.test.js"\n  }\n}',
      ["npm ci","npm run regression","node regression"],1,tr("npm run selects a script by its exact key."),
      ["https://docs.npmjs.com/cli/commands/npm-run","npm run ↗"]),
    toolReview("runner-import","import-export",tr("Wire the test helper"),
      tr("Named exports use braces on import. A default export does not. Choose the import that makes the assertion work."),
      "// fee.mjs\nexport const fee = n => n < 100 ? 10 : 0;\n\n// test.mjs\nassert.equal(fee(100), 0);",
      ['import fee from "./fee.mjs";','import { price } from "./fee.mjs";','import { fee } from "./fee.mjs";'],2,
      tr("Match the named export and include the relative path and extension."),
      ["https://nodejs.org/api/esm.html","Node.js ESM ↗"]),
    {
      id:"runner-project",topic:"testing-mocha",title:tr("Did any tests run?"),
      intro:tr("Check a simulated Node test summary. Return true only for exit code 0, at least one passed test and zero failures. Skipped tests do not count as passes."),
      fn:"green",starter:"function green(run) {\n  return run.exit === 0;\n}",
      tests:[[{exit:0,passed:0,failed:0,skipped:4},false],[{exit:0,passed:2,failed:1},false],[{exit:1,passed:3,failed:0},false],[{exit:0,passed:1,failed:0,skipped:2},true]],
      extraCase:()=>[{exit:0,passed:2+Math.floor(Math.random()*40),failed:0},true],
      hint:tr("Check the exit code, passed count and failed count together."),
      win:tr("An empty run cannot approve the release."),
      discuss:tr("What would you inspect if CI reports success but discovers no tests?"),
      reading:["https://nodejs.org/api/test.html","node:test ↗"]
    }
  ],(a,b)=>[
    [`const suite={passed:${a}, skipped:${b}};\nreturn suite.passed;`,a,tr("Only passed tests count, not skipped ones.")],
    [`const fee=n=>n<100?${b}:0;\nreturn fee(${a});`,b,tr("The amount is below the free shipping threshold.")],
    [`const r={exit:0,passed:${a},failed:${b}};\nreturn r.exit===0 && !r.failed ? r.passed : r.failed;`,b]
  ]),
  labPlanet("TypeScript","TS","Grammar_and_types",tr("Separate static types from runtime evidence."),[
    toolReview("typed-union","types",tr("A status with two shapes"),
      tr("In TypeScript a union permits multiple types. Narrow it before using type-specific operations. Which expression accepts number 200 but not text?"),
      "function ok(status: number | string): boolean {\n  // ...\n}",
      ["Number(status) === 200","status == 200",'typeof status === "number" && status === 200'],2,
      tr("Conversion would hide a wrong response type."),
      ["https://www.typescriptlang.org/docs/handbook/2/narrowing.html","TypeScript · Narrowing ↗"]),
    toolReview("typed-assert","types",tr("A cast is not validation"),
      tr("A type assertion disappears at runtime. What value does the JavaScript engine actually read?"),
      'type Row = { qty: number };\nconst row = JSON.parse(\'{"qty":"2"}\') as Row;\nconsole.log(row.qty + 1);',
      ['"21"',"3","TypeError"],0,tr("The JSON field remains text. Adding a number concatenates it."),
      ["https://www.typescriptlang.org/docs/handbook/2/everyday-types.html","TypeScript · Type assertions ↗"]),
    {
      id:"typed-project",topic:"object",title:tr("Guard an unknown response"),
      intro:tr("Implement the runtime part in JavaScript. Accept a non-null object with a positive safe integer id and a boolean paid. Extra fields are allowed. Return a boolean, never the input."),
      fn:"isOrder",starter:"function isOrder(value) {\n  return Boolean(value?.id && value?.paid);\n}",
      tests:[[null,false],[[],false],[{},false],[{id:2,paid:false},true],[{id:"2",paid:true},false],[{id:1,paid:1},false],[{id:0,paid:true},false],[{id:1.5,paid:true},false],[{id:1},false]],
      extraCase:()=>[{id:1+Math.floor(Math.random()*100),paid:true,tag:"qa"},true],
      hint:tr("Check the type of paid, not its truthiness. Reject null before reading fields."),
      win:tr("Both true and false are valid payment flags."),
      discuss:tr("Which runtime checks would still be necessary after migrating to TypeScript?")
    }
  ],(a,b)=>[
    [`const x="${a}";\nreturn typeof x==="number" ? ${a} : ${b};`,b],
    [`return Number("${a}" + ${b});`,a*10+b],
    [`const r={id:${a},paid:false};\nreturn typeof r.paid==="boolean" ? r.id : 0;`,a]
  ]),
  labPlanet("HTTP · API","⇄","Using_promises",tr("Test transport, status and response body independently."),[
    forecast("http-status","comparison",tr("A fulfilled failure"),
      tr("An HTTP 404 normally fulfills fetch; a network failure rejects it. The ok flag covers 200 through 299. What does this simulated request return?"),
      "try {\n  const res = await Promise.resolve({status:404, ok:false});\n  return res.ok ? 1 : res.status;\n} catch { return 0; }",[0,1,404],
      tr("A fulfilled request still needs a status assertion.")),
    {
      id:"http-probe",topic:"logical-operators",name:tr("Test design"),title:tr("Two green impostors"),
      intro:tr("Creation requires both status 201 and the requested id 7. Expose a status-only check and a body-only check using two responses."),
      interact:bugRadar,inputs:[{status:201,id:7},{status:201,id:8},{status:200,id:7},{status:400,id:0}],budget:2,
      expected:r=>r.status===201&&r.id===7,bugs:[["status === 201",r=>r.status===201],["id === 7",r=>r.id===7]],
      hint:tr("Violate one condition at a time."),
      win:tr("Both false positives are reproducible.")
    },
    {
      id:"http-project",topic:"async-await",title:tr("Verify a creation response"),
      intro:tr("Implement verify(response). Require status 201 and JSON with numeric id 7. Await response.json() only for 201. Return false for malformed JSON. The harness records body reads."),
      fn:"inspectResponse",starter:"async function verify(response) {\n  return response.status === 201;\n}",
      wrap:code=>`${code}
async function inspectResponse({status,body}) {
  let reads=0;
  const ok=await verify({status,async json(){reads++; return JSON.parse(body);}});
  return {ok,reads};
}`,
      tests:[[201,'{"id":7}',true],[200,'{"id":7}',false],[204,"",false],[201,"{",false],[201,"null",false],[201,'{"id":"7"}',false]]
        .map(([status,body,ok])=>[{status,body},{ok,reads:status===201?1:0}]),
      extraCase:()=>[{status:201,body:JSON.stringify({id:8+Math.floor(Math.random()*100)})},{ok:false,reads:1}],
      hint:tr("Return early for a wrong status. Await JSON inside try, catch SyntaxError and compare id strictly."),
      win:tr("A success status with the wrong resource can no longer pass."),
      discuss:tr("Why is a status-only assertion insufficient for a creation endpoint?"),
      reading:["https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch","Fetch ↗"]
    }
  ],(a,b)=>[
    [`const r=await Promise.resolve({status:${400+b}});\nreturn r.status;`,400+b],
    [`const r={status:201,id:${a}};\nreturn r.status===201 && r.id===${b} ? 0 : r.id;`,a],
    [`const r={json:async()=>({id:${b}})};\nreturn (await r.json()).id;`,b]
  ]),
  labPlanet("CI · Release","✓","Control_flow_and_error_handling",tr("Decide whether a checkout regression can ship."),[
    toolReview("release-install","coding-style",tr("A clean CI runner"),
      tr("A fresh runner has a lockfile but no dependencies or browsers. Choose the sequence that installs both before running the Playwright suite."),
      "package-lock.json\nplaywright.config.ts\ntests/checkout.spec.ts",
      ["npx playwright test","npm ci && npx playwright install --with-deps && npx playwright test","npm ci && npm run build"],1,
      tr("Install pinned packages before browser binaries, then run the tests."),
      ["https://playwright.dev/docs/ci","Playwright · CI ↗"]),
    forecast("release-retry","array-methods",tr("A green retry"),
      tr("Each row lists outcomes in attempt order. A failure followed by a pass is flaky. How many flaky rows does this filter identify?"),
      'const runs = [["pass"], ["fail","pass"], ["fail","fail"]];\nreturn runs.filter(r => r[0] === "fail" &&\n  r[r.length-1] === "pass").length;',[0,1,2],
      tr("Compare first and last outcomes rather than counting the final passes.")),
    {
      id:"release-spec",topic:"testing-mocha",name:tr("Test design"),title:tr("Write the shipping regression"),
      intro:tr("Write a boolean test suite for fee(subtotal). Shipping is $10 below $100 and free from $100. Return true for correct implementations and false for every broken version. Include cents and check the result type."),
      fn:"runSuite",starter:"function suite(fee) {\n  return fee(50) === 10;\n}",
      wrap:code=>`${code}
function runSuite(version) {
  const versions = {
    standard: n => n < 100 ? 10 : 0,
    equivalent: n => n >= 100 ? 0 : 10,
    exclusive: n => n <= 100 ? 10 : 0,
    rounded: n => Math.round(n) < 100 ? 10 : 0,
    flat: () => 10,
    text: n => n < 100 ? "10" : "0",
    reversedAbove: n => n === 100 ? 0 : 10
  };
  return suite(versions[version]);
}`,
      tests:[["standard",true],["equivalent",true],["exclusive",false],["rounded",false],["flat",false],["text",false],["reversedAbove",false]],
      hint:tr("Assert exact numeric fees just below, at and above the boundary. Combine the assertions with &&."),
      win:tr("Your tests distinguish two correct implementations from five regressions."),
      discuss:tr("Which implementation survives if you remove the test at exactly $100?")
    },
    {
      id:"release-project",topic:"array-methods",title:tr("Project · Release gate"),
      intro:tr("Return 'block' for an empty suite, an empty attempt list or any final result other than 'pass'. Otherwise return 'review' if any earlier attempt failed, or 'ship' for a clean run. Block takes priority."),
      fn:"gate",starter:'function gate(runs) {\n  return runs.every(r => r.at(-1) === "pass") ? "ship" : "block";\n}',
      tests:[[[],"block"],[[[]],"block"],[[["pass"],["pass"]],"ship"],[[["skip"]],"block"],[[["fail","pass"]],"review"],
        [[["pass","fail","pass"]],"review"],[[["fail","pass"],["fail"]],"block"],[[["pass","fail"]],"block"]],
      extraCase:()=>{const runs = Array.from({length:2+Math.floor(Math.random()*10)},()=>["pass"]);runs[1]=["fail","pass"];return [runs,"review"];},
      hint:tr("Check blockers across the entire suite first. Then use some and includes to find prior failures."),
      win:tr("The release gate distinguishes missing evidence, regressions, flaky tests and clean runs."),
      discuss:tr("Prepare a handoff: failing case, evidence, expected behavior and release recommendation."),
      reading:["https://playwright.dev/docs/test-retries","Playwright · Retries ↗"]
    }
  ],(a,b)=>[
    [`const exits=[0,${b},0];\nreturn exits.find(code=>code!==0) ?? 0;`,b,tr("find returns the first matching exit code.")],
    [`const r=["fail","pass"];\nreturn r[0]!==r.at(-1) ? ${a} : 0;`,a],
    [`const runs=[["pass"],["fail"]];\nreturn runs.every(r=>r.at(-1)==="pass") ? ${a} : ${b};`,b]
  ])
];
