"use strict";

const corePlanets = [
  {
    title:tr("Memory"),icon:"◫",guide:"Grammar_and_types",
    description:tr("Trace assignments and swap two shipment IDs without losing either one."),
    example:tr("Save the balance before a payment. Reading it twice after the payment cannot tell you what changed."),
    items:[
      {
        id:"memory-trace",topic:"variables",name:tr("Experiment"),title:tr("Where did the fuel go?"),
        intro:tr("Read from top to bottom. let creates a name you can reassign. const keeps its first assignment. The right side of = is read before the left side changes. Step through the log, then predict the last line."),
        lines:[["let fuel = 80;","fuel",80],["const saved = fuel;","saved",80],["fuel = 15;","fuel",15],["fuel = saved;","fuel",80]],
        hint:tr("saved copied the number 80. Changing fuel did not change saved."),
        win:tr("The backup restored 80. A copied number is not a live link.")
      },
      {
        id:"memory-predict",topic:"variables",name:tr("Prediction"),title:tr("The missing receipt"),
        intro:tr("A test records a balance in dollars. return shows the final result. Which balance will the receipt show?"),
        sample:"let balance = 120;\nconst receipt = balance;\nbalance = 75;\nreturn receipt;",
        predict:true,options:[75,120,45],
        hint:tr("Read the line that creates receipt. No subtraction takes place."),
        win:tr("The receipt still shows $120. The current balance is $75.")
      },
      {
        id:"memory-review",topic:"variables",name:tr("Review AI code"),title:tr("A green test that proves nothing"),
        intro:tr("AI wrote a test for a refund. Both readings show $90, even though the original balance was $40. Which edit captures the original balance?"),
        sample:"let balance = 40;\nbalance = 90;\nconst before = balance;\nconst after = balance;",
        options:[tr("Move before above the refund."),tr("Change before from const to let."),tr("Set before to 40 in every test.")],
        answer:0,misses:["",tr("Changing the declaration does not change when the value is read."),tr("Try a customer starting with $65. A fixed answer would hide the defect.")],
        hint:tr("Capture the starting state before the action under test."),
        win:tr("A useful test observes the state on both sides of the action.")
      },
      {
        id:"memory-swap",topic:"variables",name:tr("Practice"),title:tr("Incident 01 · Swapped parcels"),
        intro:tr("The scanner supplies two different parcel IDs, left and right. The code loses one ID. Rewrite the assignments so the parcels swap places. The test reads both IDs in order. Do not hard-code them."),
        starter:"left = right;\nright = left;",fn:"swap",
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
      {
        id:"types-trace",topic:"types",name:tr("Experiment"),title:tr("Two different twos"),
        intro:tr("Quotes make a string. Without quotes, 2 is a number. With text, + joins the values. With two numbers it adds them. Number converts numeric text. Step through the scanner and predict the total."),
        lines:[['const raw = "2";',"raw","2"],["const label = raw + 3;","label","23"],["const qty = Number(raw);","qty",2],["const total = qty + 3;","total",5]],
        hint:tr("qty is a number, not the original string."),
        win:tr("The label is text, but the total is the number 5.")
      },
      {
        id:"types-predict",topic:"types",name:tr("Prediction"),title:tr("What did the API receive?"),
        intro:tr("typeof returns the type name as text. Predict the type of the result, not the type of the first value."),
        sample:'const fee = 5;\nconst price = "12";\nreturn typeof (fee + price);',
        predict:true,options:["number","string","boolean"],
        hint:tr("One string is enough to turn + into a text join. A boolean is true or false."),
        win:tr("5 + \"12\" produces the string \"512\". The order changes the text, not its type.")
      },
      {
        id:"types-review",topic:"type-conversions",name:tr("Review AI code"),title:tr("The $125 delivery"),
        intro:tr("Delivery costs $5. AI converted the result to a number, but a $12 order still costs $125. Choose the calculation that works for any numeric price string."),
        sample:'const price = "12";\nconst fee = 5;\nreturn Number(price + fee);',
        options:["price + Number(fee)","Number(price) + fee","Number(fee + price)"],answer:1,
        misses:[tr("The fee is already numeric. The price is still text."),"",tr("That joins the values into 512 before converting.")],
        hint:tr("Convert the text before adding the fee."),
        win:tr("A numeric result alone does not prove that the calculation was correct.")
      },
      {
        id:"types-checkout",topic:"type-conversions",name:tr("Practice"),title:tr("Incident 02 · Checkout"),
        intro:tr("Two fields, price and shipping, contain valid dollar amounts as text. Write a line declaring total as their numeric sum. Both fields can change. The test reads total automatically."),
        starter:"const total = price + shipping;",fn:"checkout",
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
