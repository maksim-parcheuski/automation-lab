"use strict";

// These are small teaching models, not an interpreter for learner code.
// Each frame records the active line and visible state at a teaching breakpoint.
const walkthroughs = {
  "memory-trace":{
    title:tr("When does a snapshot change?"),
    theory:tr("Assignment reads the right side now. A number copied into another variable does not follow later changes. const prevents reassignment, not changes to other variables."),
    question:tr("Which line must run before a payment to prove how much was charged?"),
    cases:[5,20,40],
    practice:{
      prompt:tr("A refund increases cash by refund. Save the old balance in before, then update cash. Both variables are checked."),
      ...statementTask(["cash","refund"],"[before, cash]",""),
      tests:[[[12,3],[12,15]],[[0,8],[0,8]],[[75,0],[75,75]],[[23,19],[23,42]]]
    },
    build(cost){
      const balance = 40-cost;
      return {
        code:`let cash = 40;\nconst before = cash;\ncash = cash - ${cost};\nconst spent = before - cash;`,
        frames:[[1,{cash:40}],[2,{cash:40,before:40}],[3,{cash:balance,before:40}],[4,{cash:balance,before:40,spent:cost}]],
        result:"spent"
      };
    }
  },
  "types-trace":{
    title:tr("Same digits, different operation"),
    theory:tr("A form gives you text. With a string operand, + joins text. Converting the joined result cannot undo that decision. Compare the values and their types."),
    question:tr("Why would checking only the final type miss the bug?"),
    cases:["4","04","0"],
    practice:{
      prompt:tr("price and tax are numeric strings. Declare due as their numeric sum plus a $2 fee."),
      ...statementTask(["price","tax"],"due",""),
      tests:[[["8","2"],12],[["05","0"],7],[["2.50","0.25"],4.75],[["0","0"],2]]
    },
    build(raw){
      const state = {raw,joined:raw+2};
      return {
        code:`const raw = "${raw}";\nconst joined = raw + 2;\nconst late = Number(joined);\nconst early = Number(raw) + 2;`,
        frames:[[1,{raw}],[2,state],[3,{...state,late:Number(state.joined)}],[4,{...state,late:Number(state.joined),early:Number(raw)+2}]],
        result:"early"
      };
    }
  },
  "math-trace":{
    title:tr("One fee or many?"),
    theory:tr("Parentheses change which costs repeat. Compare two formulas for $8 tickets with a single $3 booking fee. Look for an input where both formulas agree by accident."),
    question:tr("What is the smallest positive quantity that exposes the extra fee?"),
    cases:[1,2,5],
    practice:{
      prompt:tr("Each box holds four samples. Declare loose as the number left after packing all full boxes from count."),
      ...statementTask(["count"],"loose",""),
      tests:[[[10],2],[[0],0],[[16],0],[[3],3],[[29],1]]
    },
    build(n){
      const bill = n*8+3;
      return {
        code:`const n = ${n};\nconst bill = n * 8 + 3;\nconst bug = n * (8 + 3);\nconst excess = bug - bill;`,
        frames:[[1,{n}],[2,{n,bill}],[3,{n,bill,bug:n*11}],[4,{n,bill,bug:n*11,excess:n*11-bill}]],
        result:"excess"
      };
    }
  },
  "compare-equal":{
    title:tr("Minimum age"),
    theory:tr("A boundary is where the expected decision changes. Compare the last rejected value, the threshold and the first value above it. Strict > rejects equality; >= accepts it."),
    question:tr("Which single input distinguishes the two rules?"),
    cases:[9,10,11],
    practice:{
      prompt:tr("Declare allowed for parcels weighing strictly less than 10 kg. kg is numeric text."),
      ...statementTask(["kg"],"allowed",""),
      tests:[[["5"],true],[["10"],false],[["9.99"],true],[["100"],false]]
    },
    build(age){
      return {
        code:`const age = ${age};\nconst strict = age > 10;\nconst inclusive = age >= 10;`,
        frames:[[1,{age}],[2,{age,strict:age>10}],[3,{age,strict:age>10,inclusive:age>=10}]],
        result:"inclusive"
      };
    }
  },
  "logic-both":{
    title:tr("A skipped check"),
    theory:tr("&& stops on the first falsy operand. || stops on the first truthy operand. The right side may never run. Here checked records whether the address check ran; the address is valid."),
    question:tr("Does a rejected unpaid parcel prove that address validation ran?"),
    cases:[false,true],
    practice:{
      prompt:tr("Declare notify. Send an alert for a failed or late order, unless muted. All three inputs are booleans."),
      ...statementTask(["failed","late","muted"],"notify",""),
      tests:Array.from({length:8},(_,i)=>[[!!(i&4),!!(i&2),!!(i&1)],[2,4,6].includes(i)])
    },
    build(paid){
      return {
        code:`const paid = ${paid};\nlet checked = false;\nconst ship = paid && (\n  checked = true\n);`,
        frames:[[1,{paid}],[2,{paid,checked:false}],...(paid?[[4,{paid,checked:true}]]:[]),[3,{paid,checked:paid,ship:paid}]],
        result:"ship"
      };
    }
  },
  "branch-order":{
    title:tr("Which rule wins?"),
    theory:tr("Only the first matching branch of an if / else if chain runs. Independent if statements can both run. Compare a premium points tier with the ordinary tier."),
    question:tr("What changes if you check the lower threshold first?"),
    cases:[4,5,10],
    practice:{
      prompt:tr("Declare fee. Members always pay $0. Other customers pay $3 from $60 and $8 below $60. Inputs: member and total."),
      ...statementTask(["member","total"],"fee",""),
      tests:[[[false,25],8],[[true,0],0],[[false,60],3],[[true,80],0],[[false,59.99],8]]
    },
    build(points){
      const tier = points>=10?2:points>=5?1:0;
      return {
        code:`const points = ${points};\nlet tier = 0;\nif (points >= 10)\n  tier = 2;\nelse if (points >= 5)\n  tier = 1;\nconst bonus = tier * 5;`,
        frames:[[1,{points}],[2,{points,tier:0}],[3,{points,tier:0}],...(tier===2?[[4,{points,tier}]]:
          [[5,{points,tier:0}],...(tier===1?[[6,{points,tier}]]:[])]),[7,{points,tier,bonus:tier*5}]],
        result:"bonus"
      };
    }
  },
  "loop-retry":{
    title:tr("Watch the loop stop"),
    theory:tr("A while loop checks before entering. Track both the remaining work and the accumulated result. The last condition check does not run the body."),
    question:tr("What would happen if the counter never decreased?"),
    cases:[0,1,3],
    practice:{
      prompt:tr("A retry waits 1 second, then 2, then 3 and so on. Declare seconds as the total wait for n retries. Try a loop."),
      ...statementTask(["n"],"seconds",""),
      tests:[[[3],6],[[0],0],[[1],1],[[4],10],[[12],78]]
    },
    build(n){
      const frames = [[1,{left:n}],[2,{left:n,total:0}]];
      for (let left=n;left>=0;left--) {
        const total = (n-left)*2;
        frames.push([3,{left,total}]);
        if (left) frames.push([4,{left,total:total+2}],[5,{left:left-1,total:total+2}]);
      }
      return {code:`let left = ${n};\nlet total = 0;\nwhile (left > 0) {\n  total = total + 2;\n  left = left - 1;\n}`,frames,result:"total"};
    }
  },
  "fn-call":{
    title:tr("Inside the call stack"),
    theory:tr("A call pauses its caller and creates a frame with local parameters. The most recent call returns first. Follow the stack from left to right as each result goes back to its caller."),
    question:tr("When does the local parameter x stop being available?"),
    cases:[0,3,8],
    practice:{
      prompt:tr("Write remaining(used). Return the number of attempts left out of five, never below zero. used is a nonnegative integer."),
      fn:"remaining",tests:[[2,3],[0,5],[5,0],[6,0],[4,1]]
    },
    build(n){
      return {
        code:`function twice(x) {\n  return x * 2;\n}\nfunction quote(n) {\n  const net = twice(n);\n  return net + 1;\n}\nconst bill = quote(${n});`,
        frames:[[8,{},"main"],[4,{n},"main → quote"],[1,{n,x:n},"main → quote → twice"],
          [2,{n,x:n,return:n*2},"main → quote → twice"],[5,{n,net:n*2},"main → quote"],
          [6,{n,net:n*2,return:n*2+1},"main → quote"],[8,{bill:n*2+1},"main"]],
        result:"bill"
      };
    }
  },
  "checkout-round":{
    title:tr("The one-cent cliff"),
    theory:tr("Work in integer cents. Round the discounted subtotal before applying a threshold. A one-cent increase can remove an entire shipping charge."),
    question:tr("Which pair of inputs belongs in a regression test, and why?"),
    cases:[499,500,501],
    practice:{
      prompt:tr("Write invoice(cents) for a different store. Apply 20% off, round to cents, then add 100 cents below 400. Return integer cents."),
      fn:"invoice",tests:[[100,180],[499,499],[500,400],[501,401],[502,402],[0,100]]
    },
    build(cents){
      const net = Math.round(cents*80/100), fee = net<400?100:0;
      return {
        code:`const cents = ${cents};\nconst net = Math.round(cents * 80 / 100);\nconst fee = net < 400 ? 100 : 0;\nconst bill = net + fee;`,
        frames:[[1,{cents}],[2,{cents,net}],[3,{cents,net,fee}],[4,{cents,net,fee,bill:net+fee}]],
        result:"bill"
      };
    }
  },
  "record-key":{
    title:tr("Two names, one object"),
    theory:tr("Object assignment copies a reference. Both names can point to the same object. A spread creates a new outer object. Compare the object IDs as you edit the draft."),
    question:tr("Would a shallow copy also protect a nested address?"),
    cases:["source","{...source}"],
    build(expression){
      const shared = expression==="source";
      const refs = {source:"→ #1",draft:shared?"→ #1":"→ #2"};
      return {
        code:`const source = {qty:1};\nconst draft = ${expression};\ndraft.qty = 3;\nconst original = source.qty;`,
        frames:[[1,{source:"→ #1","#1.qty":1}],[2,{...refs,"#1.qty":1,...(shared?{}:{"#2.qty":1})}],
          [3,{...refs,"#1.qty":shared?3:1,...(shared?{}:{"#2.qty":3})}],[4,{original:shared?3:1}]],
        result:"original"
      };
    }
  },
  "queue-order":{
    title:tr("When does then run?"),
    theory:tr("A fulfilled promise schedules its then callback as a microtask. It waits for synchronous work to finish. A timer is a later task, even with zero delay."),
    question:tr("Why is a zero-delay timer not the same as a synchronous call?"),
    cases:["T → P","P → T"],
    build(order){
      const timer = 'setTimeout(() => { log += "T"; }, 0);';
      const promise = 'Promise.resolve().then(() => { log += "P"; });';
      const first = order==="T → P";
      return {
        code:`let log = "";\n${first?timer:promise}\n${first?promise:timer}\nlog += "S";`,
        frames:[[1,{log:""},"main"],[2,{log:""},first?"main · T":"main · P"],[3,{log:""},"main · P → T"],
          [4,{log:"S"},"main · P → T"],[first?3:2,{log:"SP"},"Promise · T"],[first?2:3,{log:"SPT"},"Timer"]],
        result:"log"
      };
    }
  }
};

function openGuide(section) {
  const dialog = $("lessonGuide");
  for (const button of $("guideSections").children) {
    const id = button.getAttribute("aria-controls");
    button.setAttribute("aria-pressed",id===section);
    $(id).hidden = id!==section;
    if (id===section) $("guideTitle").textContent = button.textContent;
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function renderWalkthrough(world) {
  const panel = $("walkthrough");
  const lesson = walkthroughs[world.ids[0]];
  panel.replaceChildren();
  $("soloPanel").replaceChildren();
  $("casePanel").replaceChildren();
  $("showCases").hidden = world.robotZone===undefined;
  for (const button of $("guideSections").children) {
    const id = button.getAttribute("aria-controls");
    button.hidden = id==="soloPanel" ? !lesson?.practice : id==="casePanel" && $("showCases").hidden;
    button.onclick = ()=>openGuide(id);
  }
  panel.hidden = !lesson;
  if (!lesson) return;
  const inputs = node("div");
  inputs.className = "row";
  const code = node("pre");
  const state = node("div");
  state.setAttribute("aria-live","polite");
  const buttons = node("div");
  buttons.className = "row";
  const back = action(tr("Step back"),()=>draw(index-1));
  const next = action(tr("Step forward"),()=>draw(index+1));
  buttons.append(back,next);
  let model,index;
  function draw(i) {
    index = i;
    const [line,values,stack] = model.frames[i];
    const previous = model.frames[i-1]?.[1] ?? {};
    code.replaceChildren();
    model.code.split("\n").forEach((text,n)=>{
      const row = node("span",`${n===line-1?"▶":" "} ${text}`);
      if (n===line-1) row.setAttribute("aria-current","step");
      code.append(row,"\n");
    });
    const cells = node("div");
    cells.className = "memoryCells";
    for (const [key,value] of Object.entries(values)) {
      const changed = previous[key]!==value;
      const cell = node("code",`${changed?"Δ ":""}${key} = ${JSON.stringify(value)}`);
      if (changed) cell.className = "changed";
      cells.append(cell);
    }
    const label = `${i+1}/${model.frames.length} · ${tr("Δ changed")}`;
    state.replaceChildren(node("small",stack ? `${label} · ${stack}` : label),cells);
    back.disabled = !i;
    next.disabled = i===model.frames.length-1;
  }
  lesson.cases.forEach(value=>{
    const button = action(typeof value==="string" && world.ids[0]!=="types-trace" ? value : JSON.stringify(value),()=>{
      for (const other of inputs.children) other.setAttribute("aria-pressed",other===button);
      model = lesson.build(value);
      draw(0);
    });
    inputs.append(button);
  });
  panel.append(node("b",lesson.title),node("p",lesson.theory),node("small",tr("Choose an input. Predict the next change before stepping.")),inputs,code,state,buttons,node("p",lesson.question));
  if (lesson.practice) $("soloPanel").append(independentPractice(lesson.practice));
  inputs.firstElementChild.click();
}

let practiceRun;
function independentPractice(game) {
  const box = node("div");
  const input = node("textarea");
  input.rows = 5;
  input.spellcheck = false;
  input.setAttribute("aria-label",tr("Independent practice"));
  const label = game.caseLabel ?? ((arg,value)=>`${game.fn}(${arg}) → ${value}`);
  const result = node("div");
  result.setAttribute("role","status");
  const run = action(tr("▶ Run tests"),async()=>{
    const controller = new AbortController();
    practiceRun = controller;
    run.disabled = input.readOnly = true;
    result.textContent = tr("Checking…");
    try {
      const source = game.wrap ? game.wrap(input.value) : input.value;
      const outcomes = await execute(source,game,controller.signal);
      const failure = outcomes.findIndex((out,i)=>out.error || !matchesExpected(out.value,game.tests[i][1]));
      if (failure<0) {
        result.textContent = `✓ ${outcomes.length}/${game.tests.length}`;
      } else {
        const out = outcomes[failure];
        const actual = out.error ?? `${tr("The result")}: ${describeValue(out.value)}`;
        result.textContent = `✗ ${label(...game.tests[failure])}\n${actual.slice(0,180)}`;
      }
    } catch (error) {
      if (!controller.signal.aborted) result.textContent = error.message;
    } finally {
      if (practiceRun===controller) practiceRun = undefined;
      run.disabled = input.readOnly = false;
    }
  });
  input.oninput = ()=>{result.textContent = "";};
  box.append(node("p",game.prompt),node("pre",label(...game.tests[0])),
    node("small",tr("One example is visible. Other cases reveal the first failure. This scratchpad does not save or award stars.")),input,run,result);
  return box;
}
