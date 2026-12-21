"use strict";

function orbs() {
  scene.innerHTML = `<div class="orbs"><div><div class="orb"><i style="width:70%;--color:gold"></i></div>${tr("Sample")}</div>
    <div><div class="orb"><i id="copy"></i></div>${tr("Your copy")}</div></div>`;
  controls.innerHTML = `<label>${tr("Size")} <input id="size" type="range" min="10" max="100" step="10" value="40"></label>
    <label>${tr("Colour")} <select id="color"><option value="tomato">${tr("Red")}</option><option value="gold">${tr("Golden")}</option><option value="cyan">${tr("Blue")}</option></select></label><pre></pre>`;
  function update() {
    const size = $("size").value;
    const color = $("color").value;
    $("copy").style.width = `${size}%`;
    $("copy").style.setProperty("--color",color);
    controls.querySelector("pre").textContent = `let size = ${size};\nlet color = "${color}";`;
    $("feedback").textContent = "";
  }
  $("size").oninput = $("color").onchange = update;
  update();
  go.textContent = tr("Compare");
  go.onclick = () => {
    const size = $("size").valueAsNumber;
    if (size !== 70) $("feedback").textContent = size < 70 ? tr("Copy smaller than sample.") : tr("Copy larger than sample.");
    else if ($("color").value !== "gold") $("feedback").textContent = tr("Size matched. It's all about picking up the color.");
    else win();
  };
}

function experiment(mode) {
  scene.setAttribute("aria-live","polite");
  const code = document.createElement("pre");
  const values = [];
  let evaluate;
  function choice(title, options) {
    const index = values.push(options[0])-1;
    const group = document.createElement("div");
    group.className = "row";
    group.setAttribute("role","group");
    group.setAttribute("aria-label",title);
    controls.append(group);
    options.forEach((value,i) => {
      const button = document.createElement("button");
      button.textContent = typeof value === "string" && /^\d+$/.test(value) ? JSON.stringify(value) : String(value);
      button.setAttribute("aria-pressed",i===0);
      button.onclick = () => {
        for (const item of group.children) item.setAttribute("aria-pressed",item===button);
        values[index] = value;
        update();
      };
      group.append(button);
    });
  }

  function lights(count,total,columns,caption) {
    const panel = document.createElement("div");
    panel.className = "lamps";
    panel.style.setProperty("--columns",columns);
    for (let i=0; i<total; i++) {
      const bulb = document.createElement("i");
      if (i<count) bulb.className = "lit";
      panel.append(bulb);
    }
    const label = document.createElement("div");
    label.textContent = caption;
    scene.append(panel,label);
  }

  switch (mode) {
    case "charge":
      choice(tr("Operator"),["-","+"]);
      choice(tr("Number of"),[1,2,3,4]);
      evaluate = (op,n) => {
        const result = op === "+" ? 4+n : 4-n;
        code.textContent = `const start = 4;\nlet light = start ${op} ${n};`;
        lights(result,8,4,`${tr("horite")}: ${result} · ${tr("Purpose")}: 7`);
        return result === 7 ? "" : result < 7 ? tr("Not enough lights yet.") : tr("One extra fire.");
      };
      break;
    case "rows":
      choice(tr("Rows"),[1,2,3,4]);
      evaluate = rows => {
        code.textContent = `let rows = ${rows};\nlet light = rows * 3;`;
        lights(rows*3,12,3,`${rows} × 3 = ${rows*3}`);
        return rows === 4 ? "" : tr("There are empty seats left. Add a row.");
      };
      break;
    case "string":
      choice(tr("First-rate"),["2",2]);
      choice(tr("Second importance"),[3,"3"]);
      evaluate = (a,b) => {
        const result = a+b;
        code.textContent = `let a = ${JSON.stringify(a)};\nlet b = ${JSON.stringify(b)};\na + b`;
        if (typeof result === "string") {
          scene.innerHTML = `<div class="digits">${JSON.stringify(result)}</div><div>string · ${tr("line")}</div>`;
          return tr("It's a text. Check the quotation marks for both values.");
        }
        lights(result,5,5,tr("5 · number · number"));
        return "";
      };
      break;
    case "boolean":
      choice(tr("Nutrition"),[false,true]);
      evaluate = on => {
        code.textContent = `let power = ${on};`;
        lights(Number(on),1,1,on ? tr("Included") : tr("Off"));
        return on ? "" : tr("Power is off. Change the meaning power.");
      };
      break;
    case "strict":
      choice(tr("Second importance"),[7,"8","7"]);
      evaluate = value => {
        const equal = "7" === value;
        code.textContent = `"7" === ${JSON.stringify(value)}`;
        lights(Number(equal),1,1,`string ${tr("and")} ${typeof value} → ${equal}`);
        return equal ? "" : value === 7 ? tr("The values are different types.") : tr("Type matched and text differed.");
      };
      break;
    case "threshold":
      choice(tr("Comparison"),[">",">=","===","<"]);
      evaluate = op => {
        code.textContent = `let power = signal ${op} 5;`;
        const compare = {">":n=>n>5, ">=":n=>n>=5, "===":n=>n===5, "<":n=>n<5};
        const signals = [4,5,6];
        const panel = document.createElement("div");
        panel.className = "lamps signals";
        scene.append(panel);
        for (const n of signals) {
          const on = compare[op](n);
          const bulb = document.createElement("i");
          if (on) bulb.className = "lit";
          const label = document.createElement("span");
          label.textContent = `${n} · ${on}`;
          bulb.append(label);
          panel.append(bulb);
        }
        const wrong = signals.find(n=>compare[op](n) !== (n>=5));
        return wrong ? `${tr("Check the signal")} ${wrong}. ${tr("The lamp should")} ${wrong<5 ? tr("fade out") : tr("burn")}.` : "";
      };
      break;
    case "formula": {
      code.innerHTML = `let light = <input id="formula" aria-label="${tr("Expression")}" maxlength="24" value="n + 2" spellcheck="false" autocapitalize="off">;`;
      const input = code.querySelector("input");
      input.oninput = update;
      evaluate = () => {
        const match = input.value.trim().match(/^(n|[0-9])\s*([+*-])\s*(n|[0-9])$/);
        if (!match) {
          scene.textContent = tr("Enter an expression, for example n + 1");
          return tr("Use two meanings (n or number) and sign +, - or *.");
        }
        const [,left,op,right] = match;
        let error = "";
        for (const n of [2,4]) {
          const a = left === "n" ? n : Number(left);
          const b = right === "n" ? n : Number(right);
          const result = op === "+" ? a+b : op === "-" ? a-b : a*b;
          if (result < 0 || result > 12) {
            const warning = document.createElement("div");
            warning.textContent = `n = ${n} → ${result} · ${tr("Off the scale")} 0–12 · ${tr("Purpose")}: ${2*n}`;
            scene.append(warning);
          } else {
            lights(result,Math.max(result,2*n),4,`n = ${n} → ${result} · ${tr("Purpose")}: ${2*n}`);
          }
          if (result !== 2*n && !error) error = `${tr("Primary")} n = ${n} ${tr("need to")} ${2*n}, ${tr("not")} ${result}.`;
        }
        return error;
      };
      break;
    }
  }
  controls.append(code);
  function update() {
    scene.replaceChildren();
    $("feedback").textContent = "";
    const error = evaluate(...values);
    go.onclick = () => {
      if (error) {
        wrongChoice();
        $("feedback").textContent = error;
      }
      else win();
    };
  }
  go.textContent = tr("Check it out");
  update();
}

function machine(mode) {
  const broken = n => Math.abs(n*2);
  const correct = n => n*2;
  scene.innerHTML = `<div class="box">?</div><div class="output">2 → ?</div>`;
  const output = scene.querySelector(".output");
  const testing = mode === "test";
  let input = 2, expected = 4;
  function options(title, values, initial, select) {
    const group = document.createElement("div");
    group.className = "row";
    controls.append(title, group);
    for (const n of values) {
      const button = document.createElement("button");
      button.textContent = n;
      button.setAttribute("aria-pressed",n === initial);
      button.onclick = () => {
        for (const item of group.children) item.setAttribute("aria-pressed",item === button);
        select(n);
        $("feedback").textContent = "";
        $("trace").textContent = "";
        output.textContent = `${input} → ?`;
        update();
      };
      group.append(button);
    }
  }
  options(tr("Entrance"),[-3,-1,0,2,5],input,n => input=n);
  if (testing) options(tr("Expected response"),[-6,-2,0,4,10],expected,n => expected=n);
  const code = document.createElement("pre");
  controls.append(code);
  function update() {
    code.textContent = testing ? `expect(double(${input})).toBe(${expected});` : `double(${input})`;
  }
  update();
  go.textContent = testing ? tr("▶  Run the test") : tr("Check the number");
  go.onclick = () => {
    const actual = broken(input);
    const target = correct(input);
    if (!testing) {
      output.textContent = `${input} → ? → ${actual}`;
      $("trace").textContent = `${tr("Expected")}: ${input} × 2 = ${target}`;
      if (actual !== target) win();
      else $("feedback").textContent = tr("Here's the right answer. Try another number.");
      return;
    }
    const verdict = n => `${n} · ${n === expected ? tr("✓ passed") : tr("✗ fell")}`;
    output.textContent = `${tr("Correct")}: ${verdict(target)}\n${tr("Broken")}: ${verdict(actual)}`;
    if (target !== expected || actual === expected) wrongChoice();
    if (target !== expected) $("feedback").textContent = tr("Test rejects correct answer. Check the expected number.");
    else if (actual === expected) $("feedback").textContent = tr("Both cars passed the test. Choose an entrance that distinguishes them.");
    else win();
  };
}

