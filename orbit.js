"use strict";

const orbitLessons = [
  {
    id:"callback",name:tr("A challenge"),title:tr("On command, not before"),mode:"javascript",
    intro:tr("The remote itself calls the transmitted function with the number n. He has now been handed the result of the call. Correct the last line."),
    fn:"launch",starter:`function launch(n) {
  function onReady(callback) {
    return callback(n);
  }
  function ignite(x) { return x + 1; }
  return onReady(ignite(n));
}`,
    tests:[[0,1],[3,4],[9,10]],
    hint:tr("Pass it in onReady function ignite, bracketless."),
    win:tr("Callback — function that is called from another function. Here's a synchronized call: callback in itself does not mean a delay.")
  },
  {
    id:"countdown",name:tr("Timer"),title:tr("Countdown"),
    intro:tr("The watch model takes one step per second. Select a repeat timer and start counting from three to zero."),
    hint:tr("setTimeout trigger tick once. setInterval He will continue the call until he is stopped."),
    win:tr("The interval must be stopped through clearInterval. In a real browser, latency is not a guarantee of accurate time.")
  },
  {
    id:"settle",name:tr("Promise"),title:tr("Who's the first one?"),
    intro:tr("Send the alert through resolve, Then try to cancel it through reject. See what happens to the state Promise."),
    hint:tr("If the first signal was reject, start over ↺. It is not possible to change the decision already made."),
    win:tr("The first call with the usual value completed Promise. Subsequent reject I've changed nothing.")
  },
  {
    id:"chain",name:tr("Chain"),title:tr("Lost charge"),mode:"javascript",
    intro:tr("The first handler doubles the charge, the second adds one. Why at the end NaN? Return the lost value."),
    fn:"supply", starter:`function supply(n) {
  return Promise.resolve(n)
    .then(x => { x * 2; })
    .then(x => x + 1);
}`,
    tests:[[0,1],[4,9],[10,21]],
    hint:tr("In brackets need a clear bracket return. Without him, the next one then receiver undefined."),
    win:tr("Inside then processor's output. The next link gets exactly him.")
  },
  {
    id:"recover",name:tr("Reserve"),title:tr("Standby channel"),mode:"javascript",
    intro:tr("Return 'backup' on signal loss. Keep 'connected' on success. The error handler currently returns nothing."),
    fn:"channel",starter:`function channel(online) {
  const link = online
    ? Promise.resolve("connected")
    : Promise.reject(new Error("offline"));
  return link.catch(() => {});
}`,
    tests:[[true,"connected"],[false,"backup"]],
    hint:tr("Use () => 'backup' inside catch. This model has only one expected error."),
    win:tr("Meaning of catch chain-restore. In the auto test, process only the expected failure, do not hide the remaining errors.")
  },
  {
    id:"queue",name:tr("queue"),title:tr("Put things in order"),
    intro:tr("Click on the letters in order of appearance in the console. First, the normal code is executed. Who's next: Promise timer?"),
    hint:tr("Synchronous A and D go first. Then the microtask C, timer B."),
    win:tr("Processor then queuing up microtasks. When the current code is finished, it is processed to the timer task.")
  },
  {
    id:"parallel",name:tr("Launch"),title:tr("Stay in three seconds"),
    intro:tr("Engine and antenna checks are independent. Choose a circuit in which both are completed no later than the third second. On a scale, a time model."),
    hint:tr("Start both operations first. Promise.all They're waiting for results together."),
    win:tr("With a parallel start, the duration is given by a longer operation. If one ends in a mistake, Promise.all will deviate, but will not cancel another.")
  },
  {
    id:"bridge",name:tr("Bridge"),title:tr("Transfer the signal to Promise"),mode:"javascript",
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
    hint:tr("Before resolve(value) add a line if (err) return reject(err);"),
    win:tr("Now both branches callback Transformed: Data completes Promise Successfully, the error dismisses it.")
  },
  {
    id:"awaitSignal",name:tr("Waiting"),title:tr("Forgotten await"),mode:"javascript",
    intro:tr("AI compared Promise linearly. Correct one line so that the result is true only in response «OK»."),
    fn:"ready",starter:`async function ready(text) {
  const reply = Promise.resolve(text);
  return reply === "OK";
}`,
    tests:[["OK",true],["WAIT",false],["",false]],
    hint:tr("Put it down await beforehand Promise.resolve(text). Then reply line."),
    win:tr("Negative checks were green, even without a negative check await. A positive test revealed an error.")
  },
  {
    id:"fault",name:tr("Failure"),title:tr("Find out your mistake"),mode:"javascript",
    intro:tr("The radar error must also be an instance RadarError, regular Error. Add Inheritance to Class Advertising."),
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
    win:tr("Inheritance allows you to separately handle a familiar failure, while maintaining a common type Error.")
  },
  {
    id:"landing",name:tr("Landing"),title:tr("Catch the rejection"),mode:"javascript",
    intro:tr("Rejected Promise leave try before it works catch. Wait for an answer inside try. Save the mark from finally."),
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
    hint:tr("Replace the line return task.then(...) on await task; Leave it return events end-of-function."),
    win:tr("await Turned deviation into an exception inside try. Block finally It was accomplished with success and with error.")
  },
  {
    id:"allSignals",name:tr("Final challenge"),title:tr("Gather telemetry"),mode:"javascript",
    intro:tr("Every signal comes as Promise. Wait for everyone and return the array of doubled numbers in the original order. An empty batch is also permissible."),
    fn:"telemetry",starter:`async function telemetry(values) {
  const tasks = values.map(async n => n * 2);
  // Collect the responses
}`,
    tests:[[[4,1,0],[8,2,0]],[[3,-1,3],[6,-2,6]],[[],[]]],
    hint:tr("Apply Promise.all massif tasks And give it back. One await There are no elements waiting in front of the array."),
    win:tr("Promise.all Maintained the order of input tasks. Explain to the mentor why await values.map(async …) It doesn't give you an array of answers.")
  }
];
lessons.push(...orbitLessons);
worlds.push({title:tr("Orbit"),engine:"orbit",icon:"☄",description:tr("Asynchronous signals, queues and error handling"),ids:orbitLessons.map(g=>g.id)});
skills.push(
  [tr("Asynchronous JavaScript"),["callback","countdown","settle","chain","queue","parallel","bridge","awaitSignal","allSignals"],"Using_promises",
    tr("Before checking the result, wait for action. Independent queries can be run together, but don't run the second one before the first one if it needs a response from the first one.")],
  [tr("Error handling"),["recover","fault","landing"],"Control_flow_and_error_handling",
    tr("Check that the service returned the expected error. Clear the data, put it in finally.")]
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
    go.textContent = tr("Check it out");
    go.onclick = () => {
      if (order.join("")==="ADCB") win();
      else {
        wrongChoice();
        $("feedback").textContent = tr("Compare synchronous calls with delayed calls. Get a new order.");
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
      screen.textContent = calls[0]==="resolve" ? tr("fulfilled · ready") : tr("rejected · refusal");
      code.textContent = `new Promise((resolve, reject) => {\n${calls.map(x=>`  ${x}("${x==="resolve"?tr("ready"):tr("refusal")}");`).join("\n")}\n});`;
      go.disabled = calls.length < 2;
    });
    go.textContent = tr("Check it out");
    go.onclick = () => {
      if (calls[0]==="resolve") win();
      else {
        wrongChoice();
        $("feedback").textContent = tr("The first was rejection. Press ↺ and change the order.");
      }
    };
  } else if (game.id === "parallel") {
    function choose(parallel) {
      code.textContent = parallel ? "await Promise.all([\n  antenna(), engine()\n]);" : "await antenna();\nawait engine();";
      screen.innerHTML = `<div class="timeline"><span>${tr("antennae")}</span><b>2 ${tr("s")}</b><span>${tr("Engine")}</span><b>3 ${tr("s")}</b></div>`;
      screen.querySelector(".timeline").classList.toggle("parallel",parallel);
      $("trace").textContent = `${tr("Both checks are ready")} ${parallel ? 3 : 5} ${tr("s")}`;
      for (const [index,button] of [...row.children].entries()) button.setAttribute("aria-pressed",!!index===parallel);
      go.onclick = () => {
        if (parallel) win();
        else {
          wrongChoice();
          $("feedback").textContent = tr("Engine awaits completion of antenna inspection. Remove the wait between launches.");
        }
      };
    }
    buttons([tr("Take turns"),tr("Together")],label=>choose(label===tr("Together")));
    choose(false);
    go.textContent = tr("Check it out");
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
        $("feedback").textContent = tr("One call, and the countdown stopped 2.");
      }
    };
  }
}
