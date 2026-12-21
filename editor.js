"use strict";

let activeRun;
function cancelRun() {
  activeRun?.abort();
}

// Runs in a disposable worker inside an opaque-origin frame, never in the app.
function runChecks() {
  self.onmessage = async ({data:{source,fn,inputs,immutable},ports:[port]}) => {
    try {
      const solve = new Function(`"use strict";\n${source}\nreturn ${fn};`)();
      if (typeof solve !== "function") throw new TypeError(`Нужна функция ${fn}`);
      const results = [];
      for (const input of inputs) {
        try {
          const initial = immutable && JSON.stringify(input);
          const result = await solve(input);
          if (immutable && JSON.stringify(input) !== initial) {
            throw new Error("Изменились исходные данные. Создай независимую копию.");
          }
          if (Array.isArray(input) && result === input) {
            throw new Error("Верни новый массив, а не исходный.");
          }
          results.push({value:structuredClone(result)});
        } catch (error) {
          results.push({error:String(error)});
        }
      }
      port.postMessage({results});
    } catch (error) {
      port.postMessage({error:String(error)});
    }
  };
  self.postMessage("ready");
}

function execute(source,game,signal) {
  return new Promise((resolve,reject) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.setAttribute("sandbox","allow-scripts");
    const channel = new MessageChannel();
    let timer = setTimeout(() => finish(null,"Не удалось запустить среду JavaScript. Повтори запуск."),10000);
    function finish(data,error) {
      clearTimeout(timer);
      channel.port1.close();
      frame.remove();
      if (error) reject(new Error(error));
      else resolve(data);
    }
    signal.addEventListener("abort",() => finish(null,"Запуск отменён"),{once:true});
    channel.port1.onmessage = ({data}) => {
      if (data === "ready") {
        clearTimeout(timer);
        timer = setTimeout(() => finish(null,"Время вышло. Проверь циклы и незавершённые Promise."),2500);
      } else finish(data.results,data.error);
    };
    frame.onload = () => frame.contentWindow.postMessage({
      source,fn:game.fn,inputs:game.tests.map(([input]) => input),immutable:game.immutable
    },"*",[channel.port2]);
    // Only the static runner is part of srcdoc. Student text travels through a port.
    frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'">
      <script>
      onmessage = ({data,ports:[port]}) => {
        try {
          const blob = new Blob([${JSON.stringify(`(${runChecks})();`)}],{type:"text/javascript"});
          const worker = new Worker(URL.createObjectURL(blob));
          worker.onerror = event => port.postMessage({error:event.message || "Ошибка запуска Worker"});
          worker.onmessage = event => {
            if (event.data !== "ready") return;
            worker.onmessage = null;
            port.postMessage("ready");
            worker.postMessage(data,[port]);
          };
        } catch (error) { port.postMessage({error:String(error)}); }
      };
      </script>`;
    document.body.append(frame);
  });
}

function highlight(source,preview) {
  const tokens = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|function|return|let|var|if|else|for|while|async|await|true|false|null|undefined|throw|new|class|extends|this|super|instanceof|static|try|catch|finally|yield|typeof|of|in|switch|case|default|import|export)\b|\b\d+(?:\.\d+)?n?\b|=>/g;
  const fragment = document.createDocumentFragment();
  let offset = 0;
  for (const token of source.matchAll(tokens)) {
    fragment.append(source.slice(offset,token.index));
    const span = document.createElement("span");
    span.className = /^[/]/.test(token[0]) ? "comment" : /^['"`]/.test(token[0]) ? "string" :
      /^\d/.test(token[0]) ? "number" : "keyword";
    span.textContent = token[0];
    fragment.append(span);
    offset = token.index+token[0].length;
  }
  fragment.append(source.slice(offset)+"\n");
  preview.replaceChildren(fragment);
}

function codeEditor(initial) {
  const wrapper = document.createElement("div");
  wrapper.className = "js-editor";
  wrapper.innerHTML = `<pre aria-hidden="true"></pre><textarea aria-label="Код JavaScript" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea>`;
  controls.append(wrapper);
  const input = wrapper.querySelector("textarea");
  const preview = wrapper.querySelector("pre");
  input.value = initial;
  input.onscroll = () => {
    preview.scrollTop = input.scrollTop;
    preview.scrollLeft = input.scrollLeft;
  };
  input.oninput = () => {
    highlight(input.value,preview);
    input.onscroll();
  };
  input.oninput();
  return input;
}

function matchesExpected(actual,expected) {
  if (expected === null || typeof expected !== "object") return actual === expected;
  if (actual === null || typeof actual !== "object" || Array.isArray(actual) !== Array.isArray(expected)) return false;
  if (Array.isArray(expected) && actual.length !== expected.length) return false;
  const keys = Object.keys(expected);
  return keys.length === Object.keys(actual).length &&
    keys.every(k => Object.hasOwn(actual,k) && matchesExpected(actual[k],expected[k]));
}

function describeValue(value) {
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "number") return String(value);
  const visited = new WeakSet();
  return JSON.stringify(value,(_,item) => {
    if (typeof item === "bigint") return `${item}n`;
    if (item && typeof item === "object") {
      if (visited.has(item)) return "[ссылка]";
      visited.add(item);
    }
    return item;
  }) ?? String(value);
}

function studio(game) {
  const draftKey = `qa-evolution:code:${game.id}`;
  let initial = game.starter;
  try { initial = localStorage.getItem(draftKey) ?? initial; }
  catch (error) { storageError(error); }
  const input = codeEditor(initial);
  const note = document.createElement("small");
  note.className = "draft";
  controls.append(note);
  function saveDraft() {
    try {
      if (input.value === game.starter) localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey,input.value);
      note.textContent = input.value === game.starter ? "Исходный пример" : "Код сохранён в браузере";
    } catch (error) {
      note.textContent = `Код не сохранён: ${error.message}`;
    }
  }
  note.textContent = initial === game.starter ? "Исходный пример" : "Код восстановлен";
  input.addEventListener("input",saveDraft);
  input.onkeydown = event => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      go.click();
    }
    if (event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.isComposing && !input.readOnly) {
      event.preventDefault();
      const line = input.value.slice(0,input.selectionStart).split("\n").at(-1);
      const indent = line.match(/^\s*/)[0] + (line.trimEnd().endsWith("{") ? "  " : "");
      input.setRangeText("\n"+indent,input.selectionStart,input.selectionEnd,"end");
      input.dispatchEvent(new Event("input"));
    }
  };
  $("reset").onclick = () => {
    cancelRun();
    input.value = game.starter;
    saveDraft();
    openGame(game.id);
  };
  const rows = game.tests.map(([arg,expected]) => {
    const row = document.createElement("div");
    row.className = "case";
    const output = document.createElement("span");
    row.append(`${game.fn}(${JSON.stringify(arg)}) → ${JSON.stringify(expected)}`,output);
    scene.append(row);
    return output;
  });
  function clearResults() {
    rows.forEach(row => row.textContent = "");
    $("trace").textContent = "Вызов → ожидаемый результат";
    $("feedback").textContent = "";
  }
  clearResults();
  input.addEventListener("input",clearResults);
  go.textContent = "▶ Запустить тесты";
  go.onclick = async () => {
    clearResults();
    const run = new AbortController();
    activeRun = run;
    go.disabled = true;
    input.readOnly = true;
    $("trace").textContent = "Проверяем…";
    try {
      const results = await execute(input.value,game,run.signal);
      if (run.signal.aborted) return;
      const checks = game.tests.map(([,expected],i) => {
        const result = results[i];
        const ok = !Object.hasOwn(result,"error") && matchesExpected(result.value,expected);
        rows[i].className = ok ? "success" : "miss";
        rows[i].textContent = ok ? "✓" : result.error !== undefined ?
          `✗ ${result.error.slice(0,160)}` : `✗ Получено: ${describeValue(result.value).slice(0,100)}`;
        return ok;
      });
      $("trace").textContent = `Пройдено ${checks.filter(Boolean).length} из ${checks.length}`;
      if (checks.every(Boolean)) win();
      else {
        const failed = results.findIndex(result => Object.hasOwn(result,"error"));
        $("feedback").textContent = failed < 0 ? "Сравни ответ функции с ожидаемым результатом в отмеченных строках." :
          `Вызов №${failed+1} завершился ошибкой. ${results[failed].error.slice(0,160)}`;
      }
    } catch (error) {
      if (!run.signal.aborted) {
        $("trace").textContent = "Проверка остановлена";
        $("feedback").textContent = error.message;
      }
    } finally {
      if (activeRun === run) {
        activeRun = undefined;
        go.disabled = false;
        input.readOnly = false;
      }
    }
  };
}
