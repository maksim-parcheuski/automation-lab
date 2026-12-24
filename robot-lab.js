"use strict";

const robotStories = [
  {
    name:tr("Ember · Crash landing"),boss:tr("Scrap Maw"),relic:"🔧",terrain:"☄",enemy:"🦀",
    story:tr("A meteor cracked the hull. Bring the repair kit back before Scrap Maw dismantles the ship."),
    scenes:[
      tr("I woke up in a crater. Two sparks left. The star marks my toolbox."),
      tr("Found the tool. The rescue dock swaps batteries every time I plug in."),
      tr("A magnetic storm wipes the ship’s memory. Let’s save a copy before it hits."),
      tr("The engine and antenna parcels are mixed up. Swap their tags before the crane arrives.")
    ],
    discovery:tr("Flight recorder: the antenna heard a distress call from the crystal caves."),
    ending:tr("Hull sealed! The antenna points to a signal under the ice of Prism.")
  },
  {
    name:tr("Prism · Echo caves"),boss:tr("The Mimic"),relic:"💎",terrain:"❄",enemy:"👾",
    story:tr("Trace the distress call through crystal caves. The Mimic disguises numbers as text."),
    scenes:[
      tr("The cave walls glow. My charger is reading a crystal inscription as fuel!"),
      tr("Two identical crystals, one fake. The scanner must tell them apart."),
      tr("The Mimic rewired our booster. The ice melts if we send too much power."),
      tr("A stranded miner needs a lift. Repair the payment terminal to buy a rescue cable.")
    ],
    discovery:tr("Echo log: the miner carries blueprints for a new engine."),
    ending:tr("Miner rescued! Take the engine blueprints to the Forge shipyard.")
  },
  {
    name:tr("Forge · Orbital shipyard"),boss:tr("The Tax Collector"),relic:"⚙️",terrain:"♨",enemy:"🐙",
    story:tr("Haul engine parts across the foundry. Outsmart the collector charging for every move."),
    scenes:[
      tr("We loaded the parts. Heavy cargo drains my battery faster."),
      tr("The factory takes full crates. I can keep the spare cells for our return trip."),
      tr("The crane refuses to unload. Someone doubled the launch fee."),
      tr("The shipyard offered a discount. Check the invoice before fitting our new engine.")
    ],
    discovery:tr("Workshop note: the new engine can cross the blockade, but only with a valid pass."),
    ending:tr("Engine online! One obstacle remains: the blockade around Haven.")
  },
  {
    name:tr("Haven · The blockade"),boss:tr("Gatekeeper"),relic:"🗝️",terrain:"✧",enemy:"🛸",
    story:tr("Slip past the patrol, unlock the orbital gates and bring the crew home."),
    scenes:[
      tr("The patrol is approaching. My battery is exactly at the airlock limit."),
      tr("A speed trap! The radar is comparing the digits instead of the speeds."),
      tr("The patrol sent a forged pass. Stop it without locking out our own ship."),
      tr("One shuttle left. Count the seats so nobody gets left behind.")
    ],
    discovery:tr("Beacon: the last shuttle is waiting for our crew at gate 200."),
    ending:tr("The blockade is down. Everyone is home. A new star appears on the map…")
  },
  {
    name:tr("Relay · The silent moon"),boss:tr("Signal Ghost"),relic:"📡",terrain:"ϟ",enemy:"👻",
    story:tr("A silent moon is sending two conflicting signals. Restore the relay and evacuate the outpost."),
    scenes:[
      tr("The bridge is folding under my wheels. The west switch is off!"),
      tr("The sun just set. Switch the beacon to backup power."),
      tr("Something is jamming the rescue drone. Its launch light is still green."),
      tr("The rescue terminal charged us for a free pickup. Check the AI patch."),
      tr("The last passengers are waiting. A blocked ticket just turned the gate green.")
    ],
    discovery:tr("Black box: the ghost can forge a ticket but cannot clear the block list."),
    ending:tr("Relay restored. The last shuttle is clear. A signal from the next planet splits in two…")
  }
];

function robotBoard(host,zone) {
  const story = robotStories[zone];
  const board = node("div");
  board.className = "robotBoard";
  board.dataset.zone = zone;
  const meter = node("b");
  const grid = node("div");
  grid.className = "grid";
  const tiles = Array.from({length:15},()=>node("div"));
  grid.append(...tiles);
  const pilot = node("div");
  pilot.className = "rover";
  pilot.innerHTML = bot;
  const face = node("span");
  pilot.append(face);
  const status = node("div");
  status.setAttribute("role","status");
  board.append(meter,grid,status);
  host.append(board);
  let route,cost,steps,gate,drive;
  function draw(game,[args,expected],layout=0) {
    gate = typeof expected==="boolean";
    cost = game.id==="math-trace" ? 2+args[1] : 1;
    drive = game.output==="energy" && expected>0;
    steps = drive ? expected/cost : 4;
    const paths = [[5,6,7,8,9,4],[10,11,6,7,2,3],[0,5,10,11,12,7],[14,13,8,3,2,1]];
    route = paths[layout%paths.length].slice(0,steps+1);
    for (const [i,tile] of tiles.entries()) {
      tile.textContent = !route.includes(i) && (i+layout)%3===0 ? story.terrain : "";
      tile.className = route.includes(i) ? "tile" : "tile wall";
    }
    tiles[route.at(-1)].classList.add("target");
    const star = node("span","★");
    star.className = "star";
    tiles[route.at(-1)].append(star);
    if (gate) tiles[route[2]].textContent = "🔒";
    else if (game.id==="math-trace") {
      for (let i=1;i<=args[1];i++) tiles[route[i]].textContent = "📦";
    } else if (steps>1) tiles[route[1]].textContent = story.relic;
    meter.textContent = drive ? `⚡ ${cost} × ${steps}` : gate ? `🔐 ${expected}` : `📦 → ${describeValue(expected)}`;
    status.textContent = "";
    face.textContent = "";
    pilot.dataset.mood = "";
    tiles[route[0]].append(pilot);
  }
  async function play(game,test,result,ok,signal,layout=0) {
    draw(game,test,layout);
    const value = result.value;
    const numeric = typeof value==="number" && Number.isFinite(value);
    let distance = ok ? steps : 1;
    if (gate) distance = value===true ? steps : 1;
    if (drive) distance = numeric ? Math.max(0,Math.min(steps,Math.floor(value/cost))) : 0;
    const output = result.error ?? describeValue(value);
    status.textContent = `${output.slice(0,80)} → ${describeValue(test[1])}`;
    if (gate) tiles[route[2]].textContent = value===true ? "🔓" : "🔒";
    for (let i=0;i<=distance;i++) {
      if (i && !matchMedia("(prefers-reduced-motion: reduce)").matches) await new Promise(resolve=>setTimeout(resolve,210));
      if (signal.aborted) return;
      if (drive && numeric) meter.textContent = `⚡ ${value-i*cost}`;
      if (!i) continue;
      tiles[route[i-1]].classList.add("path");
      if (!ok && i===steps) break;
      tiles[route[i]].replaceChildren(pilot);
      tone(300+i*70);
    }
    const overload = drive && (!numeric || value>test[1]);
    pilot.dataset.mood = ok ? "happy" : overload ? "hot" : "sleep";
    face.textContent = ok ? "★" : overload ? "💨" : "Zz";
    if (ok && gate && !value) status.textContent = tr("Safe stop · lock held");
    if (!ok) status.textContent = `${gate ? tr("Check the lock") : overload ? tr("Overload!") :
      drive ? tr("Out of power") : tr("Cargo mismatch")} · ${output.slice(0,60)} ≠ ${describeValue(test[1])}`;
  }
  return {draw,play,status};
}

function escapeTrials(zone,n) {
  const trial = (intro,names,out,starter,tests)=>({
    ...statementTask(names,out,starter),intro:tr(intro),tests
  });
  const a = 2+n%4, b = 2+(n+1)%4;
  const x = n+10;
  switch (zone) {
    case 0: return [
      trial("Power the wheels with the spare cell.",["spare"],"energy","let energy = 0;",[[[a],a],[[b],b]]),
      blackoutTask(trial("Save signal in backup, then call blackout() once to reset signal.",["signal"],"backup","blackout();\nconst backup = signal;",[[[x],x],[[x+1],x+1]]),"signal","backup",false),
      trial("Swap the two navigation chips. Keep both IDs.",["left","right"],"[left,right]","left = right;\nright = left;",[[[x,a],[a,x]],[[b,0],[0,b]]])
    ];
    case 1: return [
      trial("Read the text battery level as a number.",["raw"],"energy","const energy = raw;",[[[`0${a}`],a],[[String(b)],b]]),
      trial("Report the type of the incoming signal.",["signal"],"kind",'const kind = "signal";',[[[String(x)],"string"],[[x],"number"],[[false],"boolean"]]),
      trial("Add both text readings as numbers to launch.",["main","spare"],"energy","const energy = main + spare;",[[[String(a-1),"1"],a],[["0",String(b)],b]])
    ];
    case 2: return [
      trial("Split the combined cargo equally between two ships.",["red","blue"],"share","const share = red + blue / 2;",[[[x,x+2],x+1],[[2,4],3]]),
      trial("One pack holds six cells. Use only the remainder.",["cells"],"energy","const energy = cells / 6;",[[[6*x+a],a],[[12+b],b],[[18],0]]),
      trial("Charge $2 per step and $3 per box. Apply the percentage discount to the whole trip.",["steps","boxes","off"],"total","const total = steps * 2 + boxes * 3 - off;",[[[x,2,50],x+3],[[5,5,20],20],[[a,b,100],0]])
    ];
    case 3: return [
      trial("Allow only the numeric pass code, not its text copy.",["pass","key"],"open","const open = pass == key;",[[[x,x],true],[[String(x),x],false],[[x+1,x],false]]),
      trial("Open below the speed limit, never at it. Both readings are text.",["speed","limit"],"open","const open = speed < limit;",[[[String(a),String(x)],true],[["10","2"],false],[["5","5"],false]]),
      trial("Launch if charge reaches or exceeds the minimum. Check both neighbours.",["charge","min"],"open","const open = charge > min;",[[[x,x],true],[[x-1,x],false],[[x+1,x],true]])
    ];
    case 4: return [
      trial("Transmit only when powered and not muted.",["power","muted"],"send","const send = power || muted;",
        [[[true,true],false],[[true,false],true],[[false,false],false],[[false,true],false]]),
      trial("Keep a zero delay. Use backup only for a missing delay.",["delay","backup"],"wait","const wait = delay || backup;",
        [[[0,x],0],[[null,a],a],[[b,x],b],[[undefined,x],x]]),
      trial("Accept a beacon or a flare, but never a jammed signal.",["beacon","flare","jammed"],"accept","const accept = beacon || flare && !jammed;",
        Array.from({length:8},(_,i)=>{
          const flags = (i+n)%8;
          return [[!!(flags&4),!!(flags&2),!!(flags&1)],[2,4,6].includes(flags)];
        }))
    ];
  }
}

function robotBoss(dialog,zone,revision,submitScore) {
  const story = robotStories[zone];
  let seed = Math.floor(Math.random()*80);
  const close = action(tr("Close"),()=>dialog.close());
  let run;
  dialog.addEventListener("close",()=>{
    run?.abort();
    if (!dialog.open) dialog.replaceChildren();
  },{once:true});
  function draw(index) {
    const game = escapeTrials(zone,seed)[index];
    const form = node("div");
    form.className = "escape";
    const title = node("h2",`${revision ? tr("Spaced review") : story.boss} · ${index+1}/3`);
    title.id = "checkTitle";
    const armor = node("div");
    armor.className = "bossArmor";
    const enemy = node("span",story.enemy);
    const shields = [0,1,2].map(i=>{
      const segment = node("i");
      segment.className = i<index ? "broken" : "";
      return segment;
    });
    armor.append(enemy,...shields);
    form.append(title,armor,node("p",game.intro));
    const board = robotBoard(form,zone);
    const layout = (seed+index)%4;
    board.draw(game,game.tests[0],layout);
    form.append(node("code",game.caseLabel(...game.tests[0])));
    const input = codeEditor(game.starter,form);
    const submit = action(tr("▶  Run"),async()=>{
      run = new AbortController();
      const {signal} = run;
      input.readOnly = submit.disabled = true;
      try {
        const results = await execute(game.wrap(input.value),game,signal);
        if (signal.aborted || !dialog.open) return;
        const failed = results.findIndex((result,i)=>result.error!==undefined || !matchesExpected(result.value,game.tests[i][1]));
        const ok = failed===-1;
        const i = ok ? 0 : failed;
        form.querySelector("code").textContent = game.caseLabel(...game.tests[i]);
        await board.play(game,game.tests[i],results[i],ok,signal,layout);
        if (signal.aborted || !dialog.open) return;
        if (ok) {
          shields[index].className = "broken";
          armor.classList.add("hit");
          if (index===2 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            await new Promise(resolve=>setTimeout(resolve,500));
            if (signal.aborted || !dialog.open) return;
          }
        }
        if (ok && index<2) {
          submit.textContent = `★ ${tr("Next")} →`;
          submit.onclick = ()=>draw(index+1);
          submit.disabled = false;
          return;
        }
        const score = ok ? 3 : index;
        if (!submitScore(score,form,submit,close)) return;
        if (revision) {
          submit.replaceWith(node("b",`${score}/3 · ${tr("Spaced review")}`));
          close.focus();
        } else {
          submit.textContent = `${score}/3 · ${tr("Retry")}`;
          submit.onclick = ()=>{ seed = (seed+1)%80; draw(0); };
          submit.disabled = false;
        }
      } catch (error) {
        if (signal.aborted) return;
        board.status.textContent = explainCodeError(error.message,input.value);
        input.readOnly = submit.disabled = false;
      }
    });
    form.append(submit);
    dialog.replaceChildren(form,close);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    submit.focus({preventScroll:true});
  }
  draw(0);
}

// Only step through complete assignment lines. Run always executes the original source.
function stepSource(game,lines,index) {
  const names = new Set(game.inputs);
  for (const line of lines.slice(0,index+1)) {
    const match = line.match(/^\s*(?:(?:let|const|var)\s+)?([a-zA-Z_$][\w$]*)\s*=(?!=)/);
    if (match) names.add(match[1]);
  }
  return (game.stepWrap ?? game.wrap)(`${lines.slice(0,index+1).join("\n")}\nreturn {${[...names].join(",")}};`);
}

function trainingField(game,input) {
  const planet = worldAt(game.id);
  const story = robotStories[planet.robotZone];
  const chapter = planet.ids.indexOf(game.id);
  const layout = (planet.robotZone+chapter)%4;
  const radio = node("div");
  radio.className = "robotRadio";
  $("level").textContent = story.name;
  const message = node("span",story.scenes[chapter]);
  const scan = action(story.relic,()=>{
    const exploring = scan.getAttribute("aria-pressed")!=="true";
    message.textContent = exploring ? story.discovery : story.scenes[chapter];
    scan.setAttribute("aria-pressed",String(exploring));
  });
  scan.title = tr("Scan terrain");
  scan.setAttribute("aria-label",scan.title);
  scan.setAttribute("aria-pressed","false");
  radio.append(message,scan);
  scene.append(radio);
  const board = robotBoard(scene,planet.robotZone);
  const memory = node("code");
  memory.className = "robotMemory";
  const cases = $("casePanel");
  cases.append(node("p",tr("Try one input without scoring. Run tests checks every input.")));
  scene.append(memory);
  const switches = node("div");
  switches.className = "flightSwitches";
  controls.prepend(switches);
  let selected = 0;
  let line = 0;
  const buttons = game.tests.map((_,i)=>{
    const button = action(tr("Test flight"),()=>{
      selected = i;
      $("lessonGuide").close();
      experiment(false);
    });
    return button;
  });
  const step = action(tr("Execute line"),()=>experiment(true));
  async function experiment(stepping) {
    const lines = input.value.split("\n");
    const run = new AbortController();
    activeRun = run;
    busy(true);
    input.readOnly = go.disabled = true;
    try {
      const source = stepping ? stepSource(game,lines,line) : game.wrap(input.value);
      const test = game.tests[selected];
      const [snapshot] = await execute(source,{fn:game.fn,tests:[test]},run.signal);
      if (run.signal.aborted) return;
      if (snapshot.error) throw new Error(snapshot.error);
      if (!stepping) {
        reset();
        await board.play(game,test,snapshot,matchesExpected(snapshot.value,test[1]),run.signal,layout);
        if (!run.signal.aborted) $("feedback").textContent = tr("Practice only. Run all tests to earn the star.");
        return;
      }
      memory.textContent = `${line+1} ▸ ${lines[line]}\n${describeValue(snapshot.value).slice(0,180)}`;
      input.parentElement.style.setProperty("--line",line);
      input.scrollTop = Math.max(0,(line-1)*parseFloat(getComputedStyle(input).lineHeight));
      line = (line+1)%lines.length;
      $("feedback").textContent = "";
    } catch (error) {
      if (!run.signal.aborted) $("feedback").textContent = explainCodeError(error.message,stepping ? lines[line] : input.value);
    } finally {
      if (activeRun===run) {
        activeRun = undefined;
        input.readOnly = go.disabled = false;
        busy(false);
      }
    }
  }
  switches.append(controls.querySelector(".draft"),step);
  function busy(value) {
    for (const button of [...buttons,step]) button.disabled = value || input.disabled;
    switches.hidden = input.disabled;
    for (const button of buttons) button.hidden = input.disabled;
  }
  function reset(test=game.tests[selected]) {
    line = 0;
    input.parentElement.style.removeProperty("--line");
    board.draw(game,test,layout);
    memory.textContent = game.inputs.map((key,i)=>`${key} = ${describeValue(test[0][i])}`).join(", ");
  }
  reset();
  input.addEventListener("input",()=>reset());
  return {busy,addCase(row,i) {
    const flight = node("div");
    flight.className = "testFlight";
    flight.append(row);
    if (buttons[i]) flight.append(buttons[i]);
    cases.append(flight);
  },async play(tests,results,checks,signal) {
    const failed = checks.indexOf(false);
    const i = failed<0 || !checks[selected] ? selected : failed;
    if (i<game.tests.length) selected = i;
    reset(tests[i]);
    await board.play(game,tests[i],results[i],checks[i],signal,layout);
  }};
}
