const {test,before,after} = require("node:test");
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const path = require("node:path");
const site = "http://localhost:8000/";
let browser;
before(async()=>{ browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL}); });
after(async()=>{ await browser?.close(); });

async function session(t) {
  const context = await browser.newContext({reducedMotion:"reduce"});
  context.setDefaultTimeout(7000);
  const errors = [];
  context.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  t.after(async()=>{ await context.close(); assert.deepEqual(errors,[]); });
  await context.route("**/*",route=>{
    const url = new URL(route.request().url());
    if (url.host!=="localhost:8000" || !/^\/(?:[\w-]+\.(?:js|css))?$/.test(url.pathname)) return route.abort();
    return route.fulfill({path:path.join(__dirname,url.pathname.slice(1)||"index.html")});
  });
  return context;
}

async function run(page,code) {
  await page.fill("#controls textarea",code);
  await page.click("#go");
  await page.waitForFunction(()=>!document.getElementById("go").disabled);
}

test("a stalled SDK still opens a playable guest session",async t=>{
  const context = await session(t);
  let requested = false;
  await context.route("https://cdn.jsdelivr.net/**",()=>{ requested = true; });
  await context.addInitScript(()=>{ if (location.origin==="http://localhost:8000") localStorage.setItem("qa-evolution:local-publishable-key","sb_publishable_test"); });
  const page = await context.newPage();
  await page.goto(site,{waitUntil:"domcontentloaded"});
  await page.waitForSelector("#resume",{timeout:6000});
  assert.ok(requested);
  await page.click("#resume");
  assert.equal(await page.evaluate(()=>profileScope()),"guest");
});

test("links respect prerequisites, Back and Forward; syntax errors explain the missing value",async t=>{
  const page = await (await session(t)).newPage();
  await page.goto(site+"#mission=memory-review");
  await page.waitForSelector("#controls textarea");
  assert.equal(await page.evaluate(()=>current),"memory-trace");
  await page.click("#home");
  await page.click("#resume");
  assert.equal(page.url(),site+"#mission=memory-trace");
  await run(page,"let energy = ");
  assert.match(await page.innerText("#feedback"),/missing after =.*\nSyntaxError/);
  await page.goBack();
  await page.waitForSelector("#map:visible");
  await page.goForward();
  await page.waitForSelector("#play:visible");
  await page.goto(site+"#mission=branch-refund");
  await page.waitForSelector("#course:visible");
});

test("Blackout requires a backup, one reset and a restored charge",async t=>{
  const page = await (await session(t)).newPage();
  await page.goto(site+"#mission=memory-trace");
  for (const code of ["let energy=4;","let energy=spare;"]) {
    await run(page,code);
    await page.click("#go");
  }
  assert.equal(page.url(),site+"#mission=memory-review");
  for (const code of ["","const saved=energy;","const saved=energy; blackout();"]) {
    await run(page,code);
    assert.equal(await page.evaluate(()=>done(current)),false);
  }
  await run(page,"const saved=energy;\nblackout();\nenergy=saved;");
  assert.equal(await page.evaluate(()=>done(current)),true);
});

test("a second tab cannot award an unsaved star and reload recovers the latest draft",async t=>{
  const context = await session(t);
  const first = await context.newPage();
  await first.goto(site+"#mission=memory-trace");
  await first.waitForSelector("#controls textarea");
  await first.evaluate(()=>cacheWrites);
  const second = await context.newPage();
  await second.goto(first.url());
  await second.waitForSelector("#controls textarea");
  await first.fill("#controls textarea","let energy = 4;");
  await second.waitForSelector("#staleTab");
  assert.ok(await second.isDisabled("#go"));
  assert.equal(await second.evaluate(()=>done(current)),false);
  await second.click("#staleTab button");
  await second.waitForSelector("#staleTab",{state:"hidden"});
  assert.equal(await second.inputValue("#controls textarea"),"let energy = 4;");
});

test("a pilot can preview the failed draft, opt in and remove it by closing SOS",async t=>{
  const page = await (await session(t)).newPage();
  await page.goto(site+"#mission=memory-trace");
  await run(page,"let energy =");
  await page.click("#askCaptain");
  const attach = page.locator("#sosAttachment input");
  assert.equal(await attach.isChecked(),false);
  await attach.check();
  await page.click("#sos");
  const draft = await page.evaluate(()=>journal.entries[current].sosAttachment);
  assert.equal(draft.code,"let energy =");
  assert.match(draft.error,/SyntaxError/);
  await page.click("#sos");
  assert.equal(await page.evaluate(()=>journal.entries[current].sosAttachment),undefined);
});
