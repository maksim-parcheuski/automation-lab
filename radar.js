"use strict";

const radarCases = [
  {
    topic:"radar-edge",name:tr("Threshold"),title:tr("One extra step"),
    lesson:tr("A boundary test checks what happens exactly at the threshold."),
    intro:tr("The shield should activate at 5 units or more. The AI tested 4 and 6. You have one more test before launch. Which charge will expose the bug?"),
    inputs:[3,4,5,6,7],budget:1,expected:x=>x>=5,
    bugs:[[tr("Threshold excluded: x > 5"),x=>x>5]],
    hint:tr("Try the exact charge at which the shield should turn on."),win:tr("At 5, the rule x >= 5 turns the shield on. The faulty rule x > 5 leaves it off. Both rules agree at 4 and 6."),
    discuss:tr("If the threshold moves to 10, which three values would you test and why?")
  },
  {
    topic:"radar-band",name:tr("corridor"),title:tr("Two edges of the lock"),
    lesson:tr("The range has two boundaries. Checking the middle doesn't catch a mistake on the edges."),
    intro:tr("Gateway misses numbers from 2 before 6 inclusively. Two versions have different breakdowns. Spending no more than two signals."),
    inputs:[1,2,3,4,5,6,7],budget:2,expected:x=>x>=2 && x<=6,
    bugs:[[tr("Lower boundary excluded"),x=>x>2 && x<=6],[tr("Upper boundary excluded"),x=>x>=2 && x<6]],
    hint:tr("One break at the entrance, the other at the exit."),win:tr("The boundaries are important. In the real set, add neighbouring values outside the range."),
    discuss:tr("What bug will detect 7, but miss both of the selected tests?")
  },
  {
    topic:"radar-type",name:tr("Twin"),title:tr("Two identical zeros"),
    lesson:tr("Similar records can represent different types of values."),
    intro:tr("The lock must be opened only by a number 0. One version compares through ==, The second one accepts any number. Choose two signals."),
    inputs:[0,"0",1,"1",null],budget:2,expected:x=>x===0,
    bugs:[[tr("A loose comparison: x == 0"),x=>x==0],[tr("Only the type was checked"),x=>typeof x==="number"]],
    hint:tr("You need a string like zero and a number that is not zero."),win:tr("The string '0' catches type coercion. The number 1 catches a check that looks only at the type."),
    discuss:tr("What happens if you pass it on false every version?")
  },
  {
    topic:"radar-pair",name:tr("Sensors"),title:tr("Blind spot"),
    lesson:tr("For two conditions, it is useful to change each input independently."),
    intro:tr("Launch is allowed when both sensors are equal 1. One autopilot sees only the left, the second only the right. The third one uses OR."),
    inputs:[[0,0],[1,1],[1,0],[0,1]],budget:2,expected:([a,b])=>!!(a && b),
    bugs:[[tr("Looks only left"),([a])=>!!a],[tr("Looks just to the right"),([,b])=>!!b],[tr("Or instead of and"),([a,b])=>!!(a || b)]],
    hint:tr("When sensors agree, all implementations respond in the same way."),win:tr("Two mixed pairs catch three defects at once. Green checks [0,0] and [1,1] I wouldn't tell a single one."),
    discuss:tr("What versions would still pass if only [1,0]?")
  },
  {
    topic:"radar-zero",name:tr("Backup"),title:tr("AI has lost zero"),
    lesson:tr("False meaning and lack of meaning are different situations."),
    intro:tr("Return the number of impulses as is. Only null and undefined substitute 3. AI suggested x || 3. In other versions, one of the absences was forgotten."),
    inputs:[3,undefined,0,1,null,9],budget:3,expected:x=>x??3,
    bugs:[["x || 3",x=>x||3],[tr("Only for null"),x=>x===null ? 3 : x],[tr("Only for undefined"),x=>x===undefined ? 3 : x]],
    hint:tr("Check the engine switched off and both variants of the missing signal."),win:tr("Zero - command not to make impulses. Condition? preserves."),
    discuss:tr("Which test protects against replacement? on || next-refactor?")
  },
  {
    topic:"radar-sort",name:tr("All right"),title:tr("The imaginary order"),
    lesson:tr("Data must distinguish the correct sorting from similar algorithms."),
    intro:tr("Sort numbers by ascending, saving repetitions. In one array, catch three defects. Comparing the whole result, not just the length."),
    inputs:[[1,2,3],[10,2],[2,2,10],[10,2,2],[3,2,1]],budget:1,
    expected:a=>[...a].sort((a,b)=>a-b),
    bugs:[[tr("Comparison of lines"),a=>[...a].sort()],[tr("Deleted replays"),a=>[...new Set(a)].sort((a,b)=>a-b)],[tr("Not sorted"),a=>a]],
    hint:tr("You need to repeat at the same time, incorrect initial order and different length of writing numbers."),
    win:tr("One successful example tested three properties. Separate tests are still useful for accurate diagnosis."),
    discuss:tr("Why the array [2,2,10] will not catch the lack of sorting?")
  },
  {
    topic:"radar-state",name:tr("Memory"),title:tr("Trace of the last launch"),
    lesson:tr("A sequence of actions finds errors that are invisible in one state."),
    intro:tr("The counter starts at 0. + adds 1 and R resets it to 0. Find one sequence that exposes both bugs: ignoring a reset and freezing after a reset."),
    inputs:["+","R","++R","R+","++R+"],budget:1,expected:s=>s.split("R").at(-1).length,
    bugs:[[tr("Reset missed"),s=>s.replaceAll("R","").length],[tr("After the discharge, it hovered"),s=>s.includes("R") ? 0 : s.length]],
    hint:tr("Accumulate the charge before the reset and try to add the charge after it."),win:tr("Nana ++R+ expected 1. You can't reset it 3, hovering — 0."),
    discuss:tr("How to check the condition immediately after the reset, without waiting for the last action?")
  },
  {
    topic:"radar-final",name:tr("combo"),title:tr("Three signals for five breakdowns"),
    lesson:tr("Minimum Set Looks for Behavior Differences, Not Just Runs Code."),
    intro:tr("Only integers from 1 before 5 inclusively. Pick up to three checks. Inside the range there is a special case - a fraction."),
    inputs:[0,1,2,2.5,3,4,5,6],budget:3,expected:x=>Number.isInteger(x) && x>=1 && x<=5,
    bugs:[[tr("Forgotten 1"),x=>Number.isInteger(x)&&x>1&&x<=5],[tr("Forgotten 5"),x=>Number.isInteger(x)&&x>=1&&x<5],
      [tr("Missed the fraction"),x=>x>=1&&x<=5],[tr("Only even ones are accepted"),x=>Number.isInteger(x)&&x>=1&&x<=5&&x%2===0],
      [tr("Always allowed"),()=>true]],
    hint:tr("Two edges and one inappropriate signal between them."),win:tr("All five known breakdowns caught. This is not proof of the absence of other errors. Find a sixth for the captain."),
    discuss:tr("Come up with a flawed implementation that passes your set. Which test will expose her?")
  }
];

const radarCode = [
  {
    topic:"radar-counter",name:tr("Counter"),title:tr("A test that's always green"),
    lesson:tr("Turn the requirement into a transition test between two states."),
    intro:tr("After one click, the counter increases exactly by 1. AI checker misses double-click. Fix it verify: true just for the right result."),
    fn:"verify",starter:`function verify({before, after}) {
  return after > before;
}`,
    tests:[[{before:0,after:1},true],[{before:4,after:5},true],[{before:1,after:3},false],
      [{before:2,after:2},false],[{before:0,after:"1"},false]],
    hint:tr("Comparison after s before + 1. Check and type through ===."),
    win:tr("You caught an extra magnification, no change, and a string instead of a number."),
    discuss:tr("If only we could check after === 1, In what initial state will the test be wrong?")
  },
  {
    topic:"radar-text",name:tr("Status"),title:tr("Does 'not ready' count as 'ready'?"),
    lesson:tr("The partial coincidence of the text sometimes hides the opposite meaning."),
    intro:tr("Accept only 'ready', ignoring case and surrounding spaces. The AI checks for a substring. Run the code and find a false positive."),
    fn:"verify",starter:`function verify(text) {
  return text.toLowerCase().includes("ready");
}`,
    tests:[["ready",true],[" READY ",true],["Not ready",false],["already",false],["",false]],
    hint:tr("trim() removes extreme gaps, toLowerCase() lowercase. Compare the whole result."),
    win:tr("Checking does not confuse successful completion with waiting. V Playwright distinguish toHaveText and toContainText."),
    discuss:tr("When the check of the substring will be more useful than a complete match?")
  },
  {
    topic:"radar-list",name:tr("Final challenge"),title:tr("Same length, different loads"),
    lesson:tr("Check the composition, order and number of items, not a single property of the collection."),
    intro:tr("Two arrays of numbers ID shall be in order, including repetitions. Fix a test that only compares length. You can't change the entrances."),
    fn:"verify",immutable:true,starter:`function verify({expected, actual}) {
  return actual.length === expected.length;
}`,
    tests:[[{expected:[3,7],actual:[3,7]},true],[{expected:[3,7],actual:[7,3]},false],
      [{expected:[2,2],actual:[2,9]},false],[{expected:[4],actual:[4,1]},false],
      [{expected:[],actual:[]},true],[{expected:[5,6],actual:[5]},false]],
    hint:tr("Save the length check. Add it through && challenge actual.every((id, i) => id === expected[i])."),
    win:tr("Now the test rejects the substitution, permutation, unnecessary and missing elements. You checked your own check."),
    discuss:tr("If order is no longer important, how to compare arrays without losing repetitions and changing inputs?")
  }
];

addWorkshop({
  title:tr("Bug radar"),track:"radar",icon:"◎",badge:tr("Bug hunter"),
  description:tr("Choose the minimum test that distinguishes broken versions from true ones"),
  guide:"https://stryker-mutator.io/docs/",example:tr("Change one condition in the study version of the program. If the tests are still green, check the data and expectations."),
  items:[...radarCases.map(game=>({...game,interact:bugRadar})),...radarCode].map(game=>({...game,doc:""}))
});

function radarValue(value) {
  return value===undefined ? "undefined" : JSON.stringify(value);
}
function scanVersions(game,indices) {
  return game.bugs.map(([name,run])=>{
    for (const i of indices) {
      const input = game.inputs[i];
      const expected = game.expected(input);
      const actual = run(input);
      if (!matchesExpected(expected,actual)) return {name,input,expected,actual};
    }
    return null;
  });
}
function bugRadar(game) {
  const selected = new Set();
  const scope = node("div");
  scope.className = "sweep";
  scope.setAttribute("aria-hidden","true");
  const dots = game.bugs.map((_,i)=>{
    const dot = node("i");
    const angle = i*2.4+.3;
    dot.style.left = `${50+Math.cos(angle)*(19+i*5)}%`;
    dot.style.top = `${50+Math.sin(angle)*(19+i*5)}%`;
    scope.append(dot);
    return dot;
  });
  const grid = node("div");
  grid.className = "scanner";
  const targets = game.bugs.map((_,i)=>{
    const target = node("div",`◌ ${tr("Version")} ${i+1} · ${tr("no data")}`);
    grid.append(target);
    return target;
  });
  scene.append(scope,grid);
  const signals = node("div");
  signals.className = "signalsQA";
  const expected = node("pre");
  controls.append(signals,expected);
  function update() {
    [...signals.children].forEach((button,i)=>{
      button.setAttribute("aria-pressed",selected.has(i));
      button.disabled = !selected.has(i) && selected.size===game.budget;
    });
    expected.textContent = selected.size ? [...selected].map(i=>`${radarValue(game.inputs[i])} → ${radarValue(game.expected(game.inputs[i]))}`).join("\n") : tr("Choose an input to see the expected result.");
    $("trace").textContent = `${tr("Signals")}: ${selected.size} / ${game.budget} · ${tr("Press again to remove")}`;
    go.disabled = !selected.size;
    $("feedback").textContent = "";
    targets.forEach((target,i)=>{
      dots[i].className = "";
      target.className = "";
      target.textContent = `◌ ${tr("Version")} ${i+1} · ${tr("scanner")}`;
    });
  }
  game.inputs.forEach((input,i)=>signals.append(action(radarValue(input),()=>{
    if (selected.has(i)) selected.delete(i);
    else selected.add(i);
    update();
  })));
  go.textContent = tr("◎ Scan");
  go.onclick = ()=>{
    const hits = scanVersions(game,selected);
    hits.forEach((hit,i)=>{
      dots[i].className = hit ? "found" : "unknown";
      targets[i].className = hit ? "caught" : "missed";
      targets[i].textContent = hit ?
        `✓ ${hit.name}\n${radarValue(hit.input)} → ${radarValue(hit.actual)} ${tr("instead of")} ${radarValue(hit.expected)}` :
        `○ ${tr("Version")} ${i+1} ${tr("passed all the selected tests")}`;
    });
    $("trace").textContent = `${tr("Found")}: ${hits.filter(Boolean).length} / ${hits.length}`;
    if (hits.every(Boolean)) win();
    else {
      wrongChoice();
      $("feedback").textContent = tr("There are undetected defects. Remove the signal and try another one.");
    }
  };
  update();
}
