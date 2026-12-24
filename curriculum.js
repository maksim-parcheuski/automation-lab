"use strict";

// Article slug, original lesson label, suggested depth, available practice IDs.
const curriculum = [
  [tr("Introduction"), [
    ["intro",tr("Where JavaScript runs")],
    ["manuals-specifications",tr("Specifications and reference guides")],
    ["code-editors",tr("Setting up the editor")],
    ["devtools",tr("Developer console")]
  ]],
  [tr("Basics of language"), [
    ["hello-world",tr("First Script Launch"),0,["hello"]],
    ["structure",tr("Sequence of instructions"),0,["route","limit","blank","code"]],
    ["strict-mode",tr("Strict regime · use strict"),1,["strict"]],
    ["variables",tr("Variables · let and const"),0,["color","charge","rows"]],
    ["types",tr("Types of values · string, number, boolean"),0,["quotes","power","pair"]],
    ["alert-prompt-confirm",tr("Dialogues · alert, prompt, confirm"),1,["hello","dialogs"]],
    ["type-conversions",tr("Type conversion"),0,["quotes","convert"]],
    ["operators",tr("Arithmetic and operators"),0,["charge","rows","formula","double"]],
    ["comparison",tr("Comparisons and strict equality"),0,["pair","threshold","switchLight"]],
    ["ifelse",tr("Choice of branch · if, else and ?:"),0,["sensor","final","powerUp"]],
    ["logical-operators",tr("Logic · &&, || and !"),0,["both","alarm","invert"]],
    ["nullish-coalescing-operator",tr("Default value · ??"),0,["defaultPower","beacon"]],
    ["while-for",tr("Cycles · for and while"),0,["loop","repeat","final"]],
    ["switch",tr("Choice of option · switch"),0,["channels"]],
    ["function-basics",tr("Calls, parameters and return"),0,["step","dive","double"]],
    ["function-expressions",tr("Functions as values"),0,["functionValue"]],
    ["arrow-functions-basics",tr("Arrow functions"),0,["powerUp","echo"]],
    ["javascript-specials",tr("Repeating the basics of language"),0,["beacon"]]
  ]],
  [tr("Code quality"), [
    ["debugging-chrome",tr("Browser debugger and breakpoint")],
    ["coding-style",tr("Uniform code style")],
    ["comments",tr("Useful comments")],
    ["ninja-code",tr("Readability and anti-patterns")],
    ["testing-mocha",tr("Auto-tests with Mocha")],
    ["polyfills",tr("Compatibility, polyfills and transpilation"),1]
  ]],
  [tr("Objects"), [
    ["object",tr("Keys and properties of objects"),0,["paintPet","petKey"]],
    ["object-copy",tr("References and copying"),0,["twins","nested","rescue"]],
    ["garbage-collection",tr("Achievability and garbage collection"),1,["release"]],
    ["object-methods",tr("Methods and this"),0,["callPet","petMaker"]],
    ["constructor-new",tr("Constructors and new"),0,["petMaker"]],
    ["optional-chaining",tr("Optional chaining · ?."),0,["collar"]],
    ["symbol",tr("Unique keys · Symbol"),1,["tags"]],
    ["object-toprimitive",tr("Transforming an object into a primitive"),2,["petScore"]]
  ]],
  [tr("Built-in types and collections"), [
    ["primitives-methods",tr("Primitive methods"),0,["cleanLabel","roundLabel"]],
    ["number",tr("Numbers and accuracy of calculations"),0,["roundLabel","validReading"]],
    ["string",tr("String processing"),0,["cleanLabel","prefix"]],
    ["array",tr("Arrays and order of elements"),0,["beltIndex","beltQueue","echo"]],
    ["array-methods",tr("Array processing · filter, map, reduce"),0,["echo","beltFilter","beltMap","beltSum","beltSort","beltBatch"]],
    ["iterable",tr("Iterables"),1,["beltWalk"]],
    ["map-set",tr("Collections Map and Set"),0,["beltSet","beltMapKeys"]],
    ["weakmap-weakset",tr("Weak collections WeakMap and WeakSet"),2,["weakKeys","weakSeen"]],
    ["keys-values-entries",tr("Object.keys, values and entries"),0,["beltStock"]],
    ["destructuring-assignment",tr("Destructuring"),0,["beltSwap"]],
    ["date",tr("Date, time and time zones"),0,["zone","elapsed"]],
    ["json",tr("Serialization · JSON and toJSON"),0,["packet","decodePacket"]]
  ]],
  [tr("Advanced functions"), [
    ["recursion",tr("Recursion and call stack"),1],
    ["rest-parameters-spread",tr("Rest parameters and spread")],
    ["closure",tr("Scope and closures")],
    ["var",tr("The scope of var"),1],
    ["global-object",tr("Global object"),1],
    ["function-object",tr("Functional properties and named expressions"),1],
    ["new-function",tr("Function constructor"),2],
    ["settimeout-setinterval",tr("Timers · setTimeout and setInterval"),0,["countdown"]],
    ["call-apply-decorators",tr("Decorators, call and apply"),1],
    ["bind",tr("Binding this · bind"),1],
    ["arrow-functions",tr("Context of arrow functions"),1]
  ]],
  [tr("Property configuration"), [
    ["property-descriptors",tr("Flags and descriptors"),1],
    ["property-accessors",tr("Getters and Setters"),1]
  ]],
  [tr("Prototypes"), [
    ["prototype-inheritance",tr("Prototype chain"),1],
    ["function-prototype",tr("Properties F.prototype"),1],
    ["native-prototypes",tr("Built-in prototypes"),1],
    ["prototype-methods",tr("Prototype management and dictionaries"),2]
  ]],
  [tr("Classes"), [
    ["class",tr("Class instances")],
    ["class-inheritance",tr("Inheritance and super")],
    ["static-properties-methods",tr("Static members"),1],
    ["private-protected-properties-methods",tr("Encapsulation and Private Fields"),1],
    ["extend-natives",tr("Expansion of built-in classes"),2],
    ["instanceof",tr("Verification instanceof"),1],
    ["mixins",tr("Mixins"),2]
  ]],
  [tr("Error handling"), [
    ["try-catch",tr("Exceptions · try, catch, finally"),0,["landing"]],
    ["custom-errors",tr("Custom error classes"),1,["fault"]]
  ]],
  [tr("Asynchronous JavaScript"), [
    ["callbacks",tr("Callbacks · callbacks"),0,["callback"]],
    ["promise-basics",tr("Promise states"),0,["settle"]],
    ["promise-chaining",tr("Promise chaining · then"),0,["chain"]],
    ["promise-error-handling",tr("Handling rejected promises"),0,["recover","landing"]],
    ["promise-api",tr("Parallel operations · Promise API"),0,["parallel","allSignals"]],
    ["promisify",tr("Transition from callback to Promise"),1,["bridge"]],
    ["microtask-queue",tr("Microtask queue"),1,["queue"]],
    ["async-await",tr("Asynchronous functions · async/await"),0,["awaitSignal","landing","allSignals"]]
  ]],
  [tr("Generators and iterations"), [
    ["generators",tr("Pausing execution · yield"),1],
    ["async-iterators-generators",tr("Asynchronous iterators and generators"),2]
  ]],
  [tr("Modules"), [
    ["modules-intro",tr("Module boundaries")],
    ["import-export",tr("Import and export of values")],
    ["modules-dynamic-imports",tr("Dynamic loading · import()"),1]
  ]],
  [tr("Special topics"), [
    ["proxy",tr("Interception of operations · Proxy and Reflect"),2],
    ["eval",tr("Features eval"),2],
    ["currying-partials",tr("Currying and partial application"),2],
    ["reference-type",tr("Reference type of specification"),2],
    ["bigint",tr("Integers BigInt"),1],
    ["unicode",tr("Unicode and the interior of the lines"),1],
    ["weakref-finalizationregistry",tr("WeakRef and FinalizationRegistry"),2]
  ]]
];

const topics = curriculum.flatMap(([section,items]) => items.map(([slug,title,depth=0,ids=[]]) =>
  ({section,slug,title,level:["Core","Advanced","Expert"][depth],
    ids:[...lessons.filter(game=>game.topic===slug).map(game=>game.id),...ids]})));

function lessonLink(id) {
  const link = document.createElement("button");
  const required = prerequisite(id);
  link.disabled = !released(id) || !!required;
  link.textContent = `${done(id) ? "✓" : required ? tr("Locked ·") : "→"} ${byId.get(id).title}`;
  if (required && released(id)) link.title = `${tr("First")}: ${byId.get(required).title}`;
  if (!released(id)) link.textContent = `${comingSoon} · ${byId.get(id).title}`;
  link.onclick = () => openGame(id);
  return link;
}

function article({slug,title}) {
  const link = document.createElement("a");
  link.href = `https://javascript.info/${slug}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = `${title} ↗`;
  return link;
}

function renderResources(id) {
  const related = {repair:"debugging-chrome",shorten:"coding-style",probe:"testing-mocha",test:"testing-mocha"};
  const links = topics.filter(t => t.ids.includes(id) || t.slug === related[id]);
  $("resources").replaceChildren();
  const explanation = document.createElement("p");
  const [,,guide,example] = skills.find(([,ids]) => ids.includes(id));
  explanation.textContent = `${tr("At work")} QA: ${example}`;
  $("resources").append(explanation,...links.map(article));
  const game = byId.get(id);
  if (worldAt(id).track) {
    const link = document.createElement("a");
    link.href = guide + game.doc;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = worldAt(id).track==="radar" ? tr("Mutational testing ↗") :
      `${tr("Documentation")} ${worldAt(id).track==="git" ? "Git" : "Playwright"} ↗`;
    $("resources").append(link);
    return;
  }
  const mdn = document.createElement("a");
  mdn.href = `https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/${guide}`;
  mdn.target = "_blank";
  mdn.rel = "noopener noreferrer";
  mdn.textContent = tr("MDN guide ↗");
  $("resources").append(mdn);
  if (byId.get(id).reading) {
    const extra = document.createElement("a");
    [extra.href,extra.textContent] = byId.get(id).reading;
    extra.target = "_blank";
    extra.rel = "noopener noreferrer";
    $("resources").append(extra);
  }
}

function renderCorePlan() {
  const panel = $("corePlan");
  const expanded = new Set([...panel.querySelectorAll(":scope > details[open]")].map(el=>el.dataset.stage));
  const next = schoolPlanets.find(planet=>released(planet.ids[0]) && !planet.ids.every(done));
  panel.replaceChildren();
  for (const [stageIndex,{planets}] of schoolStages.entries()) {
    const [title,,ids] = schoolRoutes[stageIndex];
    const overview = node("details");
    overview.dataset.stage = ids[0];
    overview.open = expanded.has(ids[0]);
    const grid = node("div");
    overview.append(node("summary",`${stageIndex+1}. ${title} · ${progressLabel(ids)}`),grid);
    for (const [index,planet] of planets.entries()) {
      const card = stageCard(planet,index,title,ids);
      if (planet===next) panel.prepend(card);
      else grid.append(card);
    }
    panel.append(overview);
  }
}

function stageCard(planet,index,title,ids) {
  // Git and browser missions also have independent practice tracks.
  const preparation = planet.track && ids.slice(0,ids.indexOf(planet.ids[0])).find(id=>!done(id));
  function link(id) {
    const button = lessonLink(id);
    if (preparation) {
      button.disabled = true;
      button.title = `${tr("First")}: ${byId.get(preparation).title}`;
    }
    button.onclick = ()=>launchRoute(title,ids,id);
    return button;
  }
  const card = node("section");
  const count = planet.ids.filter(done).length;
  const first = planet.ids.find(id=>!done(id)) ?? planet.ids[0];
  const start = link(first);
  start.textContent = !released(first) ? comingSoon : start.disabled ? `${tr("First")}: ${worldAt(preparation || prerequisite(first)).title}` :
    `${count===planet.ids.length ? tr("✓ Replay") : count ? tr("Continue") : tr("Start")} →`;
  const steps = node("details");
  steps.append(node("summary",`${tr("Practice")} · ${progressLabel(planet.ids)}`));
  for (const id of planet.ids) steps.append(link(id));
  const story = robotStories[planet.robotZone];
  if (story) card.append(node("small",`${story.relic} ${story.name}`),node("p",story.story));
  card.append(node("small",`${title} / ${String(index+1).padStart(2,"0")}`),node("h2",planet.title),
    node("p",planet.description),start,steps);
  return card;
}

function showCourse(track = "js") {
  if ($("course").hidden) showPanel("course","courseLink");
  for (const button of $("tracks").children) button.setAttribute("aria-pressed",button.dataset.track===track);
  $("trackLessons").replaceChildren();
  $("corePlan").hidden = document.querySelector(".filters").hidden = $("sections").hidden = track !== "js";
  if (track === "js") {
    renderCorePlan();
    const expanded = new Set([...$("sections").querySelectorAll("details[open]")].map(group=>group.dataset.section));
    renderCourse();
    for (const group of $("sections").children) {
      if (expanded.has(group.dataset.section)) group.open = true;
    }
    return;
  }
  const world = worlds.find(w=>w.track===track);
  $("coverage").textContent = `${world.description} · ${progressLabel(world.ids)}`;
  for (const id of world.ids) {
    const game = byId.get(id);
    const row = document.createElement("div");
    row.className = "topic";
    const description = document.createElement("span");
    description.textContent = game.lesson;
    row.append(lessonLink(id),description);
    $("trackLessons").append(row);
  }
}

function lessonFormat(id) {
  const game = byId.get(id);
  if (game.bugs) return tr("Test design");
  if (game.lines) return tr("Experiment");
  if (game.fn || game.mode === "code" || game.mode === "final") return tr("Code");
  if (game.predict) return tr("Prediction");
  if (game.sample) return tr("Review");
  return tr("Experiment");
}

function renderCourse() {
  const search = $("search").value.trim().toLowerCase();
  const depth = $("depth").value;
  const status = $("status").value;
  const format = $("format").value;
  const inFormat = id => !format || lessonFormat(id) === format;
  const covered = topics.filter(t => t.ids.some(released));
  const finished = covered.filter(t => t.ids.filter(released).every(done));
  $("coverage").textContent = `${tr("Sections")}: ${new Set(covered.map(t=>t.section)).size} · ${tr("Topics on")} javascript.info: ${covered.length} · ${tr("Completed")}: ${finished.length}/${covered.length}`;
  $("sections").replaceChildren();
  for (const [section] of curriculum) {
    const matches = topics.filter(t => t.section === section &&
      `${section} ${t.title} ${t.slug} ${t.ids.map(id=>byId.get(id).title).join(" ")}`.toLowerCase().includes(search) &&
      (!depth || depth === t.level) &&
      (!format || t.ids.some(id=>released(id) && inFormat(id))) &&
      (!status || (covered.includes(t) && (status === tr("Completed") ? finished.includes(t) : !finished.includes(t)))));
    if (!matches.length) continue;
    const group = document.createElement("details");
    group.dataset.section = section;
    group.open = !!(search || status || depth || format);
    const heading = document.createElement("summary");
    heading.textContent = section;
    const tally = document.createElement("span");
    const available = matches.filter(t=>covered.includes(t));
    tally.textContent = available.length ? `${available.filter(t=>finished.includes(t)).length}/${available.length}` : comingSoon;
    heading.append(tally);
    group.append(heading);
    for (const topic of matches) {
      const row = document.createElement("div");
      row.className = "topic";
      const tag = document.createElement("small");
      tag.textContent = `${topic.level} · ${covered.includes(topic) ? `${tr("Practice")} ${progressLabel(topic.ids)}` : comingSoon}`;
      if (finished.includes(topic)) tag.className = "success";
      row.append(article(topic),tag);
      const practice = document.createElement("div");
      practice.className = "practice";
      for (const id of topic.ids.filter(inFormat)) {
        const button = lessonLink(id);
        button.textContent = `${lessonFormat(id)} · ${button.textContent}`;
        practice.append(button);
      }
      if (practice.childElementCount) row.append(practice);
      group.append(row);
    }
    $("sections").append(group);
  }
  if (!$("sections").childElementCount) $("sections").textContent = tr("No match. Change the request or filters.");
}
