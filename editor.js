"use strict";

let activeRun;
function cancelRun() {
  activeRun?.abort();
}

function checkMessages() {
  return {
    missing:tr("Expected function"),
    changed:tr("The input changed. Make an independent copy."),
    same:tr("Return a new array, not the input.")
  };
}

// Runs in a disposable worker inside an opaque-origin frame, never in the app.
function runChecks() {
  self.onmessage = async ({data:{source,fn,inputs,immutable,messages},ports:[port]}) => {
    try {
      const solve = new Function(`"use strict";\n${source}\nreturn ${fn};`)();
      if (typeof solve !== "function") throw new TypeError(`${messages.missing} ${fn}`);
      const results = [];
      for (const input of inputs) {
        try {
          const initial = immutable && JSON.stringify(input);
          const result = await solve(input);
          if (immutable && JSON.stringify(input) !== initial) {
            throw new Error(messages.changed);
          }
          if (Array.isArray(input) && result === input) {
            throw new Error(messages.same);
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

function explainCodeError(message,source) {
  let hint;
  if (/SyntaxError/.test(message)) {
    hint = /=\s*;?\s*$/.test(source) ? tr("A value is missing after =. Try a number or a variable name.")
      : tr("Check for missing quotes, brackets or an unfinished expression.");
  } else if (/is not defined|before initialization/.test(message)) {
    hint = tr("Check the variable name and declare it before using it.");
  } else if (/assignment to constant/i.test(message)) {
    hint = tr("A const cannot be reassigned. Use let if the value must change.");
  } else if (/is not a function/.test(message)) {
    hint = tr("Only functions can be called with (). Check the name before the parentheses.");
  }
  return hint ? `${hint}\n${message}` : message;
}

function execute(source,game,signal) {
  return new Promise((resolve,reject) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.setAttribute("sandbox","allow-scripts");
    const channel = new MessageChannel();
    let timer = setTimeout(() => finish(null,tr("Could not start JavaScript. Try again.")),10000);
    function finish(data,error) {
      clearTimeout(timer);
      channel.port1.close();
      frame.remove();
      if (error) reject(new Error(error));
      else resolve(data);
    }
    signal.addEventListener("abort",() => finish(null,tr("Launch canceled")),{once:true});
    channel.port1.onmessage = ({data}) => {
      if (data === "ready") {
        clearTimeout(timer);
        timer = setTimeout(() => finish(null,tr("Time's up. Check cycles and unfinished Promise.")),2500);
      } else finish(data.results,data.error);
    };
    frame.onload = () => frame.contentWindow.postMessage({
      source,fn:game.fn,inputs:game.tests.map(([input]) => input),immutable:game.immutable,messages:checkMessages()
    },"*",[channel.port2]);
    // Only the static runner is part of srcdoc. Student text travels through a port.
    frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'">
      <script>
      onmessage = ({data,ports:[port]}) => {
        try {
          const blob = new Blob([${JSON.stringify(`(${runChecks})();`)}],{type:"text/javascript"});
          const worker = new Worker(URL.createObjectURL(blob));
          worker.onerror = event => port.postMessage({error:event.message || "${tr("Launch error")} Worker"});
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

function codeEditor(initial,host=controls) {
  const wrapper = document.createElement("div");
  wrapper.className = "js-editor";
  wrapper.innerHTML = `<pre aria-hidden="true"></pre><textarea aria-label="${tr("Code")} JavaScript" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea>`;
  host.append(wrapper);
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
      if (visited.has(item)) return tr("[reference]");
      visited.add(item);
    }
    return item;
  }) ?? String(value);
}

function studio(game) {
  const draftKey = profileKey(`qa-evolution:code:${game.id}`);
  let initial = game.starter;
  try { initial = pilotStorage.getItem(draftKey) ?? initial; }
  catch (error) { storageError(error); }
  const input = codeEditor(initial);
  const note = document.createElement("small");
  note.className = "draft";
  controls.append(note);
  let draftRevision = 0;
  async function saveDraft() {
    const revision = ++draftRevision;
    try {
      if (input.value === game.starter) pilotStorage.removeItem(draftKey);
      else pilotStorage.setItem(draftKey,input.value);
      await cacheWrites;
      if (revision!==draftRevision) return;
      if (cacheFailure) throw cacheFailure;
      note.textContent = input.value === game.starter ? tr("Starter code") : tr("Saved");
    } catch (error) {
      note.textContent = `${tr("Code not saved")}: ${error.message}`;
    }
  }
  note.textContent = initial === game.starter ? tr("Starter code") : tr("Code restored");
  const entry = journal?.entries[game.id];
  let restore;
  if (entry?.passed && entry.code!==undefined) {
    restore = action(tr("Load saved solution"),()=>{
      if (input.value!==game.starter && !confirm(tr("Replace your current draft with the saved solution?"))) return;
      input.value = entry.code;
      input.dispatchEvent(new Event("input"));
      input.focus();
    });
    const updateRestore = ()=>{ restore.hidden = input.value===entry.code; };
    input.addEventListener("input",updateRestore);
    updateRestore();
    controls.append(restore);
  }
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
  const caseLabel = game.caseLabel ?? ((arg,expected)=>`${game.fn}(${JSON.stringify(arg)}) → ${JSON.stringify(expected)}`);
  const resultLabel = game.resultLabel ?? describeValue;
  const rows = game.tests.map(([arg,expected])=>node("div",caseLabel(arg,expected)));
  if (game.extraCase) rows.push(node("div"));
  const field = worldAt(game.id)?.robotZone!==undefined ? trainingField(game,input) : null;
  for (const [i,row] of rows.entries()) {
    row.className = "case";
    if (field) field.addCase(row,i);
    else scene.append(row);
  }
  function clearResults() {
    delete input.sosError;
    for (const row of rows) row.querySelector("span")?.remove();
    if (game.extraCase) rows.at(-1).textContent = tr("One new input on every run");
    $("trace").textContent = field ? "" : tr("A challenge → expectation");
    $("feedback").textContent = "";
  }
  clearResults();
  input.addEventListener("input",clearResults);
  go.textContent = tr("▶ Run tests");
  go.onclick = async () => {
    clearResults();
    const run = new AbortController();
    activeRun = run;
    go.disabled = true;
    input.readOnly = true;
    field?.busy(true);
    if (restore) restore.disabled = true;
    $("trace").textContent = tr("Checking…");
    try {
      const tests = game.extraCase ? [...game.tests,game.extraCase()] : game.tests;
      const results = await execute(game.wrap ? game.wrap(input.value) : input.value,{...game,tests},run.signal);
      if (run.signal.aborted) return;
      if (game.extraCase) rows.at(-1).textContent = caseLabel(...tests.at(-1));
      const checks = tests.map(([,expected],i) => {
        const result = results[i];
        const ok = !Object.hasOwn(result,"error") && matchesExpected(result.value,expected);
        const output = node("span");
        output.className = ok ? "success" : "miss";
        output.textContent = ok ? "✓" : result.error !== undefined ?
          `✗ ${result.error.slice(0,160)}` : `✗ ${tr("Got it")}: ${String(resultLabel(result.value)).slice(0,100)}`;
        rows[i].append(output);
        return ok;
      });
      $("trace").textContent = `${tr("Completed")} ${checks.filter(Boolean).length} ${tr("of")} ${checks.length}`;
      if (field) {
        await field.play(tests,results,checks,run.signal);
        if (run.signal.aborted) return;
      }
      if (checks.every(Boolean)) {
        await cacheWrites;
        if (!cacheFailure && !run.signal.aborted) await win();
      }
      else {
        const failed = results.findIndex(result => Object.hasOwn(result,"error"));
        input.sosError = rows[failed<0 ? checks.indexOf(false) : failed].textContent.slice(0,1000);
        $("feedback").textContent = failed < 0 ? field ? tr("Check the failed input in Test cases.") : tr("Compare the function response with the expected result in the marked lines.") :
          `${tr("Test case")} ${failed+1}: ${explainCodeError(results[failed].error.slice(0,160),input.value)}`;
      }
    } catch (error) {
      if (!run.signal.aborted) {
        $("trace").textContent = tr("Check stopped");
        input.sosError = error.message.slice(0,1000);
        $("feedback").textContent = explainCodeError(error.message,input.value);
      }
    } finally {
      if (activeRun === run) {
        activeRun = undefined;
        go.disabled = !!cacheFailure;
        input.readOnly = false;
        field?.busy(false);
        if (restore) restore.disabled = input.disabled;
      }
    }
  };
}
