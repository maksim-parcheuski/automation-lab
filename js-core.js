"use strict";

function blackoutTask(task,charge,backup,restore) {
  const reset = tr("Call blackout() exactly once.");
  return {...task,wrap:code=>`function solve([initial]) {
    let ${charge} = initial, resets = 0;
    const blackout = () => { resets++; ${charge} = 0; };
    const copy = (() => {
      ${code}
      return ${backup};
    })();
    if (resets !== 1) throw new Error(${JSON.stringify(reset)});
    return copy === initial && ${charge} === ${restore ? "initial" : "0"} ? initial : 0;
  }`,stepWrap:code=>`function solve([${charge}]) {
    const blackout = () => { ${charge} = 0; };
    ${code}
  }`};
}

const corePlanets = [
  {
    title:tr("Memory"),icon:"◫",guide:"Grammar_and_types",
    description:tr("Power up the robot, save a backup and swap two cargo tags."),
    example:tr("Save the balance before a payment. Reading it twice after the payment cannot tell you what changed."),
    items:[
      robotTask("memory-trace","variables","Last spark","One spark per step. Change 2 to reach the star. let names the charge energy.",
        [],"energy","let energy = 2;",[[[],4]],"Count the gaps, not the tiles.","The robot read energy and took exactly four steps."),
      robotTask("memory-predict","variables","Plug in the spare","The dock supplies a different spare battery on each run. Replace the zero on line 2 with the name of that input.",
        ["spare"],"energy","let energy = 1;\nenergy = 0;",[[[4],4],[[2],2],[[3],3]],"Read the right side of = first. Then replace the old energy.","With let you can change the value without declaring it twice."),
      blackoutTask(robotTask("memory-review","variables","Blackout","blackout() resets energy to zero. Save energy in saved before the call, then restore it.",
        ["energy"],"energy","blackout();\nconst saved = energy;\nenergy = saved;",[[[4],4],[[3],3],[[1],1]],"Capture the starting state before the action under test.","The backup survives the blackout. A copied number is not a live link."),"energy","saved",true),
      {
        id:"memory-swap",topic:"variables",name:tr("Practice"),title:tr("Incident 01 · Swapped parcels"),
        intro:tr("Swap left and right without losing either ID. The IDs change on each flight."),
        starter:"left = right;\nright = left;",fn:"swap",inputs:["left","right"],
        caseLabel:([left,right],[a,b])=>`left = ${left}, right = ${right}\n→ left = ${a}, right = ${b}`,
        resultLabel:value=>Array.isArray(value) ? `left = ${describeValue(value[0])}, right = ${describeValue(value[1])}` : describeValue(value),
        wrap:code=>`function swap([left, right]) {\n${code}\nreturn [left, right];\n}`,
        extraCase:()=>{
          const a = 100+Math.floor(Math.random()*900);
          const b = 1000+Math.floor(Math.random()*9000);
          return [[a,b],[b,a]];
        },
        tests:[[[13,27],[27,13]],[[42,0],[0,42]],[[8,91],[91,8]]],
        hint:tr("Keep the original left ID in a temporary const before overwriting it."),
        win:tr("Both parcels survived the swap. Now verify a different pair."),
        discuss:tr("Why would two identical IDs make a poor test?")
      }
    ]
  },
  {
    title:tr("Value types"),icon:"◇",guide:"Grammar_and_types",
    description:tr("Distinguish text from numbers and repair a checkout total."),
    example:tr("A form field returns text. Check the type before using its value in a calculation."),
    items:[
      robotTask("types-trace","types","Overload!","Run the charger. Why does it show “23” instead of 5? Quotes turn 2 into text. Remove them and run again.",
        [],"energy",'const cell = "2";\nconst energy = cell + 3;',[[[],5]],"With text, + joins. With numbers, + adds.","Five sparks, not the label “23”."),
      robotTask("types-predict","types","Scanner lock","A number opens the lock. A string must not. typeof cell tells you the type. Fix the type name between the quotes.",
        ["cell"],"open",'const open = typeof cell === "string";',[[[2],true],[["2"],false],[[0],true]],"Compare typeof cell to \"number\" using ===.","A zero can be a number too."),
      robotTask("types-review","type-conversions","Hot wiring","AI converted the charge too late. Use Number(cell) before adding the boost.",
        ["cell","boost"],"energy","const energy = Number(cell + boost);",[[["2",3],5],[["03",1],4],[["0",2],2]],"Convert cell first, then add boost.","Convert before adding. Once joined, the digits are one value."),
      {
        id:"types-checkout",topic:"type-conversions",name:tr("Practice"),title:tr("Incident 02 · Checkout"),
        intro:tr("Fix total: add price and shipping as numbers. Both arrive as text."),
        starter:"const total = price + shipping;",fn:"checkout",inputs:["price","shipping"],
        caseLabel:([price,shipping],expected)=>`price = "${price}", shipping = "${shipping}"\n→ total = ${expected}`,
        wrap:code=>`function checkout([price, shipping]) {\n${code}\nreturn total;\n}`,
        extraCase:()=>{
          const price = 20+Math.floor(Math.random()*80);
          const fee = 6+Math.floor(Math.random()*10);
          return [[String(price),String(fee)],price+fee];
        },
        tests:[[["12","5"],17],[["0","7"],7],[["09","0"],9],[["2.50","1.25"],3.75]],
        hint:tr("Apply Number to each field separately."),
        win:tr("The checkout handles free shipping, leading zeros and fractional amounts."),
        discuss:tr("Which test would catch a hard-coded $5 fee? What should happen with an empty field?")
      }
    ]
  },
  ...foundationPlanets
];

const schoolStages = [
  {title:tr("JS Foundations"),description:tr("Learn JavaScript, then build and test a checkout function."),planets:corePlanets},
  {title:tr("Working with data"),description:tr("Turn raw order data into a verified receipt."),planets:dataPlanets},
  {title:tr("Advanced JavaScript"),description:tr("Build isolated helpers and handle asynchronous failures."),planets:advancedPlanets},
  {title:tr("Automation engineering"),description:tr("Take a regression from a local test to a release decision."),
    planets:[automationPlanets[0],worlds.find(w=>w.track==="git"),...automationPlanets.slice(1,-1),
      worlds.find(w=>w.track==="browser"),automationPlanets.at(-1)]}
];
const schoolPlanets = schoolStages.flatMap(stage=>stage.planets);
for (const [index,planet] of corePlanets.slice(0,5).entries()) {
  planet.robotZone = index;
  planet.items.at(-1).name = tr("Bug hunt");
}
const newPlanets = schoolPlanets.filter(planet=>!planet.track);
const prerequisites = [];
for (const planet of schoolPlanets) {
  if (planet.track) {
    prerequisites.push(...planet.ids);
    continue;
  }
  planet.ids = planet.items.map(item=>item.id);
  planet.engine = "workshop";
  planet.requires = prerequisites.slice();
  prerequisites.push(...planet.ids);
  lessons.push(...planet.items);
  skills.push([planet.title,planet.ids,planet.guide,planet.example]);
  badges.push([planet.ids.at(-1),planet.icon,planet.title,planet.description]);
}
worlds.unshift(...newPlanets);
const schoolRoutes = schoolStages.map(({title,description,planets})=>
  [title,description,planets.flatMap(planet=>planet.ids)]);
const coreIds = schoolRoutes[0][2];

function traceValues(game) {
  const code = node("pre");
  code.className = "snippet";
  const values = node("div");
  values.className = "memoryCells";
  values.setAttribute("aria-live","polite");
  scene.append(code,values);
  const cells = new Map();
  const last = game.lines.at(-1);
  const label = node("label",`${last[1]} = `);
  const answer = node("input");
  answer.type = "number";
  answer.inputMode = "numeric";
  label.append(answer);
  label.hidden = true;
  controls.append(label);
  let index = 0;
  function draw() {
    code.replaceChildren();
    game.lines.forEach(([line],i)=>{
      const row = node("span",line);
      if (i===index) row.setAttribute("aria-current","step");
      code.append(row,"\n");
    });
    const predict = index===game.lines.length-1;
    label.hidden = !predict;
    go.textContent = predict ? tr("▶ Check the forecast") : tr("Execute line")+" "+(index+1);
    go.disabled = predict && answer.value==="";
  }
  answer.oninput = ()=>{ go.disabled = answer.value===""; };
  go.onclick = ()=>{
    const [,key,value] = game.lines[index];
    if (!label.hidden && answer.valueAsNumber!==value) {
      wrongChoice();
      $("feedback").textContent = game.hint;
      return;
    }
    if (!cells.has(key)) {
      cells.set(key,node("code"));
      values.append(cells.get(key));
    }
    cells.get(key).textContent = `${key} = ${JSON.stringify(value)}`;
    if (++index===game.lines.length) {
      code.querySelector("[aria-current]").removeAttribute("aria-current");
      win();
    } else draw();
  };
  draw();
}
