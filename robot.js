"use strict";

const bot = `<svg class="bot" viewBox="0 0 70 70" role="img" aria-label="Робот">
  <path d="M35 18V8" stroke="#cdfcea" stroke-width="4"/><circle cx="35" cy="6" r="5" fill="#ffda77"/>
  <rect x="4" y="26" width="62" height="21" rx="8" fill="#4abb9c"/>
  <rect x="11" y="14" width="48" height="43" rx="15" fill="#91ffda"/>
  <rect x="16" y="21" width="38" height="27" rx="10" fill="#15203b"/>
  <path d="M27 31v6m16-6v6" stroke="#aeffe1" stroke-width="5" stroke-linecap="round"/>
  <path d="M23 60v3m24-3v3" stroke="#72dcc3" stroke-width="10" stroke-linecap="round"/>
</svg>`;

function robot(game) {
  const {start,mode,limit = 8} = game;
  let {goal,walls} = game;
  const grid = document.createElement("div");
  grid.className = "grid";
  scene.append(grid);
  const moves = { "↑": [-5,"up"], "→":[1,"move"], "↓":[5,"down"], "←":[-1,"left"] };
  let route = mode === "route" ? [] : ["→"];
  let programSteps;
  const directions = Object.keys(moves);
  const name = arrow => moves[arrow][1];
  function draw() {
    grid.replaceChildren();
    for (let i=0; i<15; i++) {
      const tile = document.createElement("div");
      tile.className = "tile";
      if (walls.includes(i)) tile.classList.add("wall");
      if (i === start) tile.innerHTML = bot;
      if (i === goal) {
        tile.classList.add("target");
        tile.innerHTML = '<span class="star">★</span>';
      }
      grid.append(tile);
    }
    $("trace").textContent = mode === "final" ? `Поле ${walls === game.walls ? 1 : 2} из 2` : "Старт";
  }
  draw();
  const program = document.createElement("pre");
  controls.append(program);
  function edit() {
    ({goal,walls} = game);
    draw();
    $("feedback").textContent = "";
    program.textContent = route.map(x => `${moves[x][1]}();`).join("\n") || "// Нажми стрелку";
    go.disabled = !route.length;
  }
  if (mode === "route") {
    const row = document.createElement("div");
    row.className = "row";
    for (const symbol of [...Object.keys(moves),"⌫"]) {
      const button = document.createElement("button");
      button.textContent = symbol;
      button.onclick = () => {
        if (symbol === "⌫") route.pop();
        else if (route.length < limit) route.push(symbol);
        else {
          $("feedback").textContent = `Лимит: ${limit}. Удали лишний шаг через ⌫.`;
          return;
        }
        edit();
      };
      row.append(button);
    }
    controls.prepend(row);
    edit();
  } else if (game.initial) {
    const block = [...game.initial];
    const row = document.createElement("div");
    row.className = "row";
    controls.prepend(row);
    function assemble() {
      route = mode === "fix" ? block : [...block,...block];
      edit();
      const body = block.map(a => `  ${name(a)}();`).join("\n");
      if (mode === "repeat") program.textContent = `for (let i = 0; i < 2; i++) {\n${body}\n}`;
      if (mode === "function") program.textContent = `function dive() {\n${body}\n}\ndive();\ndive();`;
    }
    block.forEach((arrow,i) => {
      const button = document.createElement("button");
      button.textContent = arrow;
      button.onclick = () => {
        block[i] = directions[(directions.indexOf(block[i])+1)%4];
        button.textContent = block[i];
        assemble();
      };
      row.append(button);
    });
    assemble();
  } else if (mode === "sensor") {
    program.innerHTML = `for (let i = 0; i < 3; i++) {\n  if (wall()) {\n    <select aria-label="При яме"><option>down</option><option>up</option><option>move</option></select>();\n  }\n  move();\n}`;
    programSteps = () => Array(3).fill([`?${program.querySelector("select").value}`, "move"]).flat();
    program.querySelector("select").onchange = () => { draw(); $("feedback").textContent = ""; };
  } else if (mode === "blank") {
    program.innerHTML = `up();\nmove();\n<input aria-label="Имя команды" spellcheck="false" placeholder="…">();\nup();`;
    programSteps = () => ["up","move",program.querySelector("input").value.trim(),"up"];
  } else if (mode === "code" || mode === "final") {
    const editor = document.createElement("textarea");
    editor.rows = mode === "final" ? 4 : 6;
    editor.spellcheck = false;
    editor.autocapitalize = "off";
    editor.setAttribute("aria-label","Код робота");
    editor.placeholder = "move();";
    editor.value = game.starter ?? "";
    program.replaceChildren(editor);
    if (mode === "final") {
      program.prepend("function step() {\n");
      program.append("}\nfor (let i = 0; i < 4; i++) {\n  step();\n}");
    }
    editor.oninput = () => {
      ({goal,walls} = game);
      draw();
      $("feedback").textContent = "";
    };
    // Interpret only the commands taught here, never arbitrary browser code.
    programSteps = () => {
      const lines = editor.value.trim().split(/\n/).map(line => line.trim()).filter(Boolean);
      const body = lines.map(line => {
        if (mode === "final" && /^if\s*\(\s*wall\(\)\s*\)\s*\{\s*up\(\);?\s*\}$/.test(line)) return "?up";
        return line.match(/^(\w+)\(\);?$/)?.[1];
      });
      return mode === "final" ? Array(4).fill(body).flat() : body;
    };
  } else if (mode === "loop") {
    controls.insertAdjacentHTML("afterbegin",`<label>Шагов: <output></output><input type="range" min="1" max="6" value="2"></label>`);
    const range = controls.querySelector("input");
    range.oninput = () => {
      route = Array(range.valueAsNumber).fill("→");
      edit();
      controls.querySelector("output").textContent = range.value;
      program.textContent = `for (let i = 0; i < ${range.value}; i++) {\n  move();\n}`;
    };
    range.oninput();
  } else edit();

  async function play(steps) {
    draw();
    let position = start;
    let count = 0;
    for (const step of steps) {
      const conditional = step.startsWith("?");
      if (conditional && !walls.includes(position+1)) continue;
      const arrow = directions.find(a => name(a) === step.replace("?",""));
      await new Promise(resolve => setTimeout(resolve,320));
      if (!grid.isConnected) return false;
      const [delta,command] = moves[arrow];
      const next = position + delta;
      count++;
      const field = mode === "final" ? `Поле ${walls === game.walls ? 1 : 2} · ` : "";
      $("trace").textContent = `${field}Шаг ${count} · ${conditional ? "wall() → true · " : ""}${command}()`;
      if (!grid.children[next] || (Math.abs(delta) === 1 && Math.floor(next/5) !== Math.floor(position/5))) {
        $("feedback").textContent = "Дальше край поля. Сократи путь.";
        break;
      }
      if (walls.includes(next)) {
        $("feedback").textContent = `На шаге ${count} яма. Попробуй обойти её.`;
        break;
      }
      grid.children[position].classList.add("path");
      grid.children[position].innerHTML = position === goal ? '<span class="star">★</span>' : "";
      position = next;
      grid.children[position].innerHTML = bot;
      tone(340+count*45);
    }
    if ($("feedback").textContent) return false;
    if (position !== goal) $("feedback").textContent = "Маршрут закончился не на звезде. Измени шаги.";
    else if (game.limit && count > limit) $("feedback").textContent = `Цель достигнута за ${count} шагов. Сократи путь до ${limit}.`;
    return !$("feedback").textContent;
  }

  go.onclick = async () => {
    const steps = programSteps ? programSteps() : route.map(name);
    const invalid = steps.findIndex(step => !directions.some(a => name(a) === step ||
      (mode === "sensor" || mode === "final") && `?${name(a)}` === step));
    if (invalid !== -1 || !steps.length || steps.length > 24) {
      $("feedback").textContent = mode === "blank" ? "Впиши только имя команды без скобок." :
        invalid !== -1 ? `Не распознана команда №${invalid+1}. Пиши каждую команду с новой строки, например up(); Условие целиком — в одной строке.` :
        "Добавь команды. Лимит — 24 инструкции с учётом повторов.";
      return;
    }
    lock(true);
    go.disabled = true;
    $("feedback").textContent = "";
    ({goal,walls} = game);
    let success = await play(steps);
    if (success && game.second) {
      $("trace").textContent = "Первое поле пройдено! Проверяем второе…";
      await new Promise(resolve => setTimeout(resolve,800));
      if (!grid.isConnected) return;
      ({goal,walls} = game.second);
      success = await play(steps);
    }
    if (!grid.isConnected) return;
    go.disabled = false;
    if (success) {
      $("trace").textContent = "★ Звезда собрана";
      win();
    } else {
      lock(false);
    }
  };
}

