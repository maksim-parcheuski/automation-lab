"use strict";

function orbs() {
  scene.innerHTML = `<div class="orbs"><div><div class="orb"><i style="width:70%;--color:gold"></i></div>Образец</div>
    <div><div class="orb"><i id="copy"></i></div>Твоя копия</div></div>`;
  controls.innerHTML = `<label>Размер <input id="size" type="range" min="10" max="100" step="10" value="40"></label>
    <label>Цвет <select id="color"><option value="tomato">Красный</option><option value="gold">Золотой</option><option value="cyan">Голубой</option></select></label><pre></pre>`;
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
  go.textContent = "Сравнить";
  go.onclick = () => {
    const size = $("size").valueAsNumber;
    if (size !== 70) $("feedback").textContent = size < 70 ? "Копия меньше образца." : "Копия больше образца.";
    else if ($("color").value !== "gold") $("feedback").textContent = "Размер совпал. Осталось подобрать цвет.";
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
      choice("Оператор",["-","+"]);
      choice("Количество",[1,2,3,4]);
      evaluate = (op,n) => {
        const result = op === "+" ? 4+n : 4-n;
        code.textContent = `const start = 4;\nlet light = start ${op} ${n};`;
        lights(result,8,4,`Горит: ${result} · Цель: 7`);
        return result === 7 ? "" : result < 7 ? "Пока не хватает огней." : "Один лишний огонь.";
      };
      break;
    case "rows":
      choice("Ряды",[1,2,3,4]);
      evaluate = rows => {
        code.textContent = `let rows = ${rows};\nlet light = rows * 3;`;
        lights(rows*3,12,3,`${rows} × 3 = ${rows*3}`);
        return rows === 4 ? "" : "Остались пустые места. Добавь ряд.";
      };
      break;
    case "string":
      choice("Первое значение",["2",2]);
      choice("Второе значение",[3,"3"]);
      evaluate = (a,b) => {
        const result = a+b;
        code.textContent = `let a = ${JSON.stringify(a)};\nlet b = ${JSON.stringify(b)};\na + b`;
        if (typeof result === "string") {
          scene.innerHTML = `<div class="digits">${JSON.stringify(result)}</div><div>string · строка</div>`;
          return "Получился текст. Проверь кавычки у обоих значений.";
        }
        lights(result,5,5,"5 · number · число");
        return "";
      };
      break;
    case "boolean":
      choice("Питание",[false,true]);
      evaluate = on => {
        code.textContent = `let power = ${on};`;
        lights(Number(on),1,1,on ? "Включено" : "Выключено");
        return on ? "" : "Питание выключено. Смени значение power.";
      };
      break;
    case "strict":
      choice("Второе значение",[7,"8","7"]);
      evaluate = value => {
        const equal = "7" === value;
        code.textContent = `"7" === ${JSON.stringify(value)}`;
        lights(Number(equal),1,1,`string и ${typeof value} → ${equal}`);
        return equal ? "" : value === 7 ? "У значений разные типы." : "Тип совпал, а текст отличается.";
      };
      break;
    case "threshold":
      choice("Сравнение",[">",">=","===","<"]);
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
        return wrong ? `Проверь сигнал ${wrong}. Лампа должна ${wrong<5 ? "погаснуть" : "гореть"}.` : "";
      };
      break;
    case "formula": {
      code.innerHTML = `let light = <input id="formula" aria-label="Выражение" maxlength="24" value="n + 2" spellcheck="false" autocapitalize="off">;`;
      const input = code.querySelector("input");
      input.oninput = update;
      evaluate = () => {
        const match = input.value.trim().match(/^(n|[0-9])\s*([+*-])\s*(n|[0-9])$/);
        if (!match) {
          scene.textContent = "Введи выражение, например n + 1";
          return "Используй два значения (n или цифру) и знак +, - или *.";
        }
        const [,left,op,right] = match;
        let error = "";
        for (const n of [2,4]) {
          const a = left === "n" ? n : Number(left);
          const b = right === "n" ? n : Number(right);
          const result = op === "+" ? a+b : op === "-" ? a-b : a*b;
          if (result < 0 || result > 12) {
            const warning = document.createElement("div");
            warning.textContent = `n = ${n} → ${result} · Вне шкалы 0–12 · Цель: ${2*n}`;
            scene.append(warning);
          } else {
            lights(result,Math.max(result,2*n),4,`n = ${n} → ${result} · Цель: ${2*n}`);
          }
          if (result !== 2*n && !error) error = `При n = ${n} нужно получить ${2*n}, а не ${result}.`;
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
      if (error) $("feedback").textContent = error;
      else win();
    };
  }
  go.textContent = "Проверить";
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
  options("Вход",[-3,-1,0,2,5],input,n => input=n);
  if (testing) options("Ожидаемый ответ",[-6,-2,0,4,10],expected,n => expected=n);
  const code = document.createElement("pre");
  controls.append(code);
  function update() {
    code.textContent = testing ? `expect(double(${input})).toBe(${expected});` : `double(${input})`;
  }
  update();
  go.textContent = testing ? "▶  Запустить тест" : "Проверить число";
  go.onclick = () => {
    const actual = broken(input);
    const target = correct(input);
    if (!testing) {
      output.textContent = `${input} → ? → ${actual}`;
      $("trace").textContent = `Ожидалось: ${input} × 2 = ${target}`;
      if (actual !== target) win();
      else $("feedback").textContent = "Здесь ответ правильный. Попробуй другое число.";
      return;
    }
    const verdict = n => `${n} · ${n === expected ? "✓ прошёл" : "✗ упал"}`;
    output.textContent = `Исправная: ${verdict(target)}\nСломанная: ${verdict(actual)}`;
    if (target !== expected) $("feedback").textContent = "Тест отклонил верный ответ. Проверь ожидаемое число.";
    else if (actual === expected) $("feedback").textContent = "Обе машины прошли тест. Выбери вход, который их различает.";
    else win();
  };
}

