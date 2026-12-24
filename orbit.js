"use strict";

const orbitLessons = [
  {
    id:"callback",name:tr("Callback"),title:tr("On command, not before"),mode:"javascript",
    intro:tr("onReady calls the function you pass in with the number n. Right now it receives the result of a call instead. Fix the last line."),
    fn:"launch",starter:`function launch(n) {
  function onReady(callback) {
    return callback(n);
  }
  function ignite(x) { return x + 1; }
  return onReady(ignite(n));
}`,
    tests:[[0,1],[3,4],[9,10]],
    hint:tr("Pass ignite to onReady without calling it."),
    win:tr("A callback is a function you pass to another function to call. Here it runs synchronously. Callbacks don't always involve a delay.")
  },
  {
    id:"countdown",name:tr("Timer"),title:tr("Countdown"),
    intro:tr("The simulated clock ticks once per second. Choose a repeating timer and count down from three to zero."),
    hint:tr("setTimeout calls tick once. setInterval keeps calling it until you stop it."),
    win:tr("Stop the interval with clearInterval. In a browser, a timer delay doesn't guarantee an exact execution time.")
  },
  {
    id:"settle",name:tr("Promise"),title:tr("Which signal counts?"),
    intro:tr("Call resolve, then try to reject the same promise. Watch what happens to its state."),
    hint:tr("If you called reject first, restart with ↺. A settled promise can't change state."),
    win:tr("The first call fulfilled the promise with a value. The later call to reject had no effect.")
  },
  {
    id:"chain",name:tr("Chain"),title:tr("Lost charge"),mode:"javascript",
    intro:tr("The first handler doubles the charge and the second adds one. Why is the result NaN? Return the missing value."),
    fn:"supply", starter:`function supply(n) {
  return Promise.resolve(n)
    .then(x => { x * 2; })
    .then(x => x + 1);
}`,
    tests:[[0,1],[4,9],[10,21]],
    hint:tr("An arrow function with a block body needs an explicit return. Otherwise the next then handler receives undefined."),
    win:tr("The first then handler now returns the doubled charge, so the next handler can add one.")
  },
  {
    id:"recover",name:tr("Recovery"),title:tr("Standby channel"),mode:"javascript",
    intro:tr("Return 'backup' on signal loss. Keep 'connected' on success. The error handler currently returns nothing."),
    fn:"channel",starter:`function channel(online) {
  const link = online
    ? Promise.resolve("connected")
    : Promise.reject(new Error("offline"));
  return link.catch(() => {});
}`,
    tests:[[true,"connected"],[false,"backup"]],
    hint:tr("Use () => 'backup' inside catch. This model has only one expected error."),
    win:tr("Returning a value from catch lets the chain continue. In automated tests, handle only expected failures and rethrow unexpected errors.")
  },
  {
    id:"queue",name:tr("Queue"),title:tr("Predict the console output"),
    intro:tr("Select the letters in the order they appear in the console. After the synchronous code, which runs first: the promise handler or the timer?"),
    hint:tr("A and D run synchronously. Then comes microtask C, followed by timer B."),
    win:tr("The then handler runs as a microtask after the synchronous code finishes and before the timer task.")
  },
  {
    id:"parallel",name:tr("Launch"),title:tr("Finish in three seconds"),
    intro:tr("The engine and antenna checks are independent. Choose a schedule that finishes both within three seconds. The timeline shows simulated time."),
    hint:tr("Start both checks, then wait for both results with Promise.all."),
    win:tr("When both checks start together, the slower one determines the total time. If one fails, Promise.all rejects but doesn't cancel the other check.")
  },
  {
    id:"bridge",name:tr("Bridge"),title:tr("Wrap a callback in a promise"),mode:"javascript",
    intro:tr("The old radar uses a callback. Inside the Promise, pass errors to reject and values to resolve. On error, expect 'failure'."),
    fn:"radar",starter:`function radar(n) {
  function read(cb) {
    if (n < 0) cb(new Error("failure"));
    else cb(null, n);
  }
  return new Promise((resolve, reject) => {
    read((err, value) => {
      resolve(value);
    });
  }).catch(err => err.message);
}`,
    tests:[[7,7],[0,0],[-1,"failure"]],
    hint:tr("Before resolve(value), add this line: if (err) return reject(err);"),
    win:tr("The callback now handles both outcomes: a value fulfills the promise and an error rejects it.")
  },
  {
    id:"awaitSignal",name:tr("Waiting"),title:tr("Forgotten await"),mode:"javascript",
    intro:tr("An AI assistant compared a promise with a string. Fix one line so the function returns true only for the response \"OK\"."),
    fn:"ready",starter:`async function ready(text) {
  const reply = Promise.resolve(text);
  return reply === "OK";
}`,
    tests:[["OK",true],["WAIT",false],["",false]],
    hint:tr("Put await before Promise.resolve(text) so reply holds a string."),
    win:tr("The negative cases passed even without await. The positive case exposed the bug.")
  },
  {
    id:"fault",name:tr("Failure"),title:tr("Identify a radar error"),mode:"javascript",
    intro:tr("A radar error must be an instance of both RadarError and Error. Update the class declaration to inherit from Error."),
    fn:"classify",starter:`class RadarError {}
function classify(failed) {
  const err = failed
    ? new RadarError()
    : new Error();
  return [err instanceof RadarError,
          err instanceof Error];
}`,
    tests:[[true,[true,true]],[false,[false,true]]],
    hint:tr("Change the first line to class RadarError extends Error {}."),
    win:tr("Inheritance lets you handle radar failures separately while still treating them as errors.")
  },
  {
    id:"landing",name:tr("Landing"),title:tr("Catch the rejection"),mode:"javascript",
    intro:tr("The function returns a promise before catch can handle its rejection. Wait for the result inside try and keep the event recorded by finally."),
    fn:"land",starter:`async function land(ok) {
  const events = [];
  try {
    const task = ok ? Promise.resolve()
      : Promise.reject(new Error("wind"));
    return task.then(() => events);
  } catch (err) {
    events.push(err.message);
  } finally {
    events.push("stop");
  }
  return events;
}`,
    tests:[[true,["stop"]],[false,["wind","stop"]]],
    hint:tr("Replace return task.then(...) with await task; and keep return events at the end of the function."),
    win:tr("With await, a rejection throws inside try. The finally block runs on both success and failure.")
  },
  {
    id:"allSignals",name:tr("Final challenge"),title:tr("Gather telemetry"),mode:"javascript",
    intro:tr("Each signal arrives as a promise. Wait for all of them and return the doubled numbers in the original order. Handle an empty batch too."),
    fn:"telemetry",starter:`async function telemetry(values) {
  const tasks = values.map(async n => n * 2);
  // Collect the responses
}`,
    tests:[[[4,1,0],[8,2,0]],[[3,-1,3],[6,-2,6]],[[],[]]],
    hint:tr("Return Promise.all(tasks). Using await on an array doesn't wait for its elements."),
    win:tr("Promise.all preserves input order. Explain to your mentor why await values.map(async …) still gives you an array of promises.")
  }
];
lessons.push(...orbitLessons);
worlds.push({title:tr("Orbit"),engine:"orbit",icon:"☄",description:tr("Asynchronous signals, queues and error handling"),ids:orbitLessons.map(g=>g.id)});
skills.push(
  [tr("Asynchronous JavaScript"),["callback","countdown","settle","chain","queue","parallel","bridge","awaitSignal","allSignals"],"Using_promises",
    tr("Wait for an operation to finish before checking its result. Run independent requests together, but wait if one needs the result of another.")],
  [tr("Error handling"),["recover","fault","landing"],"Control_flow_and_error_handling",
    tr("Verify that the service returned the expected error. Put cleanup code in finally.")]
);
badges.push(["allSignals","☄",tr("Dispatcher"),tr("Collect telemetry from all channels")]);

function orbit(game) {
  if (game.mode === "javascript") return studio(game);
  const code = document.createElement("pre");
  const row = document.createElement("div");
  row.className = "row";
  controls.append(code,row);
  const screen = document.createElement("div");
  screen.className = "output";
  scene.append(screen);
  function buttons(labels,click) {
    for (const label of labels) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = () => {
        $("feedback").textContent = "";
        click(label,button);
      };
      row.append(button);
    }
  }
  if (game.id === "queue") {
    code.textContent = `console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(
  () => console.log("C")
);
console.log("D");`;
    const order = [];
    go.disabled = true;
    screen.textContent = "·   ·   ·   ·";
    buttons(["A","B","C","D"],(letter,key)=>{
      key.disabled = true;
      order.push(letter);
      screen.textContent = order.join(" → ");
      go.disabled = order.length < 4;
    });
    go.textContent = tr("Check");
    go.onclick = () => {
      if (order.join("")==="ADCB") win();
      else {
        wrongChoice();
        $("feedback").textContent = tr("Separate synchronous calls from scheduled callbacks, then try a different order.");
        lock(false);
        go.disabled = true;
        order.length = 0;
      }
    };
  } else if (game.id === "settle") {
    code.textContent = tr("new Promise((resolve, reject) => {\n  // Select the signals\n});");
    screen.textContent = tr("pending · wait for the signal");
    const calls = [];
    go.disabled = true;
    buttons(["resolve","reject"],(label,button)=>{
      calls.push(label);
      button.disabled = true;
      screen.textContent = calls[0]==="resolve" ? tr("fulfilled · ready") : tr("rejected · failure");
      code.textContent = `new Promise((resolve, reject) => {\n${calls.map(x=>`  ${x}("${x==="resolve"?tr("ready"):tr("failure")}");`).join("\n")}\n});`;
      go.disabled = calls.length < 2;
    });
    go.textContent = tr("Check");
    go.onclick = () => {
      if (calls[0]==="resolve") win();
      else {
        wrongChoice();
        $("feedback").textContent = tr("You called reject first. Press ↺ and reverse the order.");
      }
    };
  } else if (game.id === "parallel") {
    function choose(parallel) {
      code.textContent = parallel ? "await Promise.all([\n  antenna(), engine()\n]);" : "await antenna();\nawait engine();";
      screen.innerHTML = `<div class="timeline"><span>${tr("Antenna")}</span><b>2 ${tr("s")}</b><span>${tr("Engine")}</span><b>3 ${tr("s")}</b></div>`;
      screen.querySelector(".timeline").classList.toggle("parallel",parallel);
      $("trace").textContent = `${tr("Both checks finish in")} ${parallel ? 3 : 5} ${tr("s")}`;
      for (const [index,button] of [...row.children].entries()) button.setAttribute("aria-pressed",!!index===parallel);
      go.onclick = () => {
        if (parallel) win();
        else {
          wrongChoice();
          $("feedback").textContent = tr("The engine check waits for the antenna check to finish. Start them together instead.");
        }
      };
    }
    buttons([tr("In sequence"),tr("Together")],label=>choose(label===tr("Together")));
    choose(false);
    go.textContent = tr("Check");
  } else if (game.id === "countdown") {
    let repeating;
    function choose(name) {
      repeating = name==="setInterval";
      screen.textContent = "3";
      code.textContent = repeating ?
        "let n = 3;\nconst id = setInterval(() => {\n  if (--n === 0) clearInterval(id);\n}, 1000);" :
        "let n = 3;\nsetTimeout(() => { --n; }, 1000);";
      for (const button of row.children) button.setAttribute("aria-pressed",button.textContent===name);
    }
    buttons(["setTimeout","setInterval"],choose);
    choose("setTimeout");
    go.onclick = async () => {
      lock(true);
      go.disabled = true;
      $("feedback").textContent = "";
      for (let n=2;n>=0;n--) {
        await new Promise(resolve=>setTimeout(resolve,1000));
        if (!screen.isConnected) return;
        screen.textContent = String(n);
        tone(420+n*100);
        if (!repeating) break;
      }
      go.disabled = false;
      if (repeating) win();
      else {
        lock(false);
        wrongChoice();
        $("feedback").textContent = tr("The timer fired once and the countdown stopped at 2.");
      }
    };
  }
}
