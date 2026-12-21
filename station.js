"use strict";

function station(game) {
  if (game.mode === "javascript") return studio(game);
  if (game.mode === "logic") return signalPanel(game);
  if (game.mode === "dialogs") return transmission();
  greeting();
}

function greeting() {
  scene.innerHTML = `<span class="antenna" aria-hidden="true">◉</span><div class="output">Ожидаю сообщение…</div>`;
  controls.innerHTML = `<pre>alert("<input aria-label="Сообщение" maxlength="24" autocomplete="off" spellcheck="false">");</pre>`;
  const field = controls.querySelector("input");
  const output = scene.querySelector(".output");
  field.oninput = () => {
    $("feedback").textContent = "";
    output.textContent = "Ожидаю сообщение…";
  };
  field.onkeydown = event => {
    if (event.key === "Enter") go.click();
  };
  go.onclick = async () => {
    const run = new AbortController();
    activeRun = run;
    go.disabled = field.disabled = true;
    try {
      const source = `function send() {
        let message;
        const alert = text => { message = text; };
        alert(${JSON.stringify(field.value)});
        return message;
      }`;
      const [result] = await execute(source,{fn:"send",tests:[[null]]},run.signal);
      if (run.signal.aborted) return;
      if (Object.hasOwn(result,"error")) throw new Error(result.error);
      const message = result.value;
      output.textContent = `Сообщение: ${JSON.stringify(message)}`;
      if (message === "Привет") win();
      else {
        field.disabled = false;
        $("feedback").textContent = "Спутник ждёт слово Привет. Проверь регистр и пробелы.";
      }
    } catch (error) {
      if (!run.signal.aborted) {
        field.disabled = false;
        $("feedback").textContent = error.message;
      }
    } finally {
      if (activeRun === run) {
        activeRun = undefined;
        go.disabled = false;
      }
    }
  };
}

function transmission() {
  const outcomes = ["Отмена ввода","Отказ от отправки","Сообщение отправлено"];
  const seen = new Set();
  const log = document.createElement("div");
  log.className = "output";
  scene.append(log);
  const rows = outcomes.map(label => {
    const row = document.createElement("div");
    row.className = "case";
    row.textContent = `○ ${label}`;
    scene.append(row);
    return row;
  });
  function finish(index,value) {
    seen.add(index);
    rows[index].textContent = `✓ ${outcomes[index]}`;
    rows[index].classList.add("success");
    $("trace").textContent = `Исходов: ${seen.size} / 3`;
    log.textContent = value;
    if (seen.size === 3) win();
    else promptStep();
  }
  function promptStep() {
    controls.innerHTML = `<pre>const text = prompt("Сигнал");</pre>
      <label>Сигнал <input class="signalText" maxlength="32" autocomplete="off"></label>
      <button>Отмена</button>`;
    controls.querySelector("button").onclick = () => finish(0,"prompt → null");
    go.textContent = "OK →";
    go.onclick = () => {
      const text = JSON.stringify(controls.querySelector("input").value);
      log.textContent = `prompt → ${text}`;
      controls.innerHTML = `<pre>const ok = confirm("Отправить?");</pre><button>Не отправлять</button>`;
      controls.querySelector("button").onclick = () => finish(1,`prompt → ${text}\nconfirm → false`);
      go.textContent = "Отправить";
      go.onclick = () => finish(2,`prompt → ${text}\nconfirm → true`);
    };
  }
  log.textContent = "Журнал диалога";
  promptStep();
}

function signalPanel(game) {
  const operations = {
    "&&": (a,b) => a && b,
    "||": (a,b) => a || b,
    "??": (a,b) => a ?? b
  };
  controls.innerHTML = `<div class="row"></div><pre></pre>`;
  const row = controls.querySelector(".row");
  go.textContent = "Проверить";
  function select(op) {
    for (const button of row.children) button.setAttribute("aria-pressed",button.textContent === op);
    controls.querySelector("pre").textContent = game.expression.replace("?",op);
    scene.replaceChildren();
    $("feedback").textContent = "";
    const wrong = [];
    game.inputs.forEach(([a,b],i) => {
      const actual = operations[op](a,b);
      const match = actual === game.expected[i];
      const line = document.createElement("div");
      line.className = "case signal";
      const lamp = document.createElement("i");
      lamp.className = actual ? "on" : "";
      const status = document.createElement("span");
      status.className = match ? "success" : "miss";
      status.textContent = match ? "✓" : `нужно ${game.expected[i]}`;
      line.append(lamp,`${a} ${op} ${b} → ${actual}`,status);
      scene.append(line);
      if (!match) wrong.push(i+1);
    });
    $("trace").textContent = `Совпало: ${game.inputs.length-wrong.length} / ${game.inputs.length}`;
    go.onclick = () => {
      if (wrong.length) $("feedback").textContent = `Посмотри на строку №${wrong[0]}. Попробуй другой оператор.`;
      else win();
    };
  }
  for (const op of game.choices) {
    const button = document.createElement("button");
    button.textContent = op;
    button.onclick = () => select(op);
    row.append(button);
  }
  select(game.choices[0]);
}
