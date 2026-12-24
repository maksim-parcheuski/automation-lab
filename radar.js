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
    topic:"radar-band",name:tr("Corridor"),title:tr("Both ends of the range"),
    lesson:tr("A range has two boundaries. Testing the middle won't catch errors at either end."),
    intro:tr("The gate accepts numbers from 2 through 6. Two versions have different bugs. Expose both with at most two signals."),
    inputs:[1,2,3,4,5,6,7],budget:2,expected:x=>x>=2 && x<=6,
    bugs:[[tr("Lower boundary excluded"),x=>x>2 && x<=6],[tr("Upper boundary excluded"),x=>x>=2 && x<6]],
    hint:tr("One bug affects the lower boundary and the other affects the upper boundary."),win:tr("You tested both boundaries. In a full test suite, add the neighboring values just outside the range."),
    discuss:tr("Which bug would a test with 7 catch that both selected tests would miss?")
  },
  {
    topic:"radar-type",name:tr("Twin"),title:tr("Two kinds of zero"),
    lesson:tr("Similar records can represent different types of values."),
    intro:tr("Only the number 0 should open the lock. One version uses == and another accepts any number. Choose two signals."),
    inputs:[0,"0",1,"1",null],budget:2,expected:x=>x===0,
    bugs:[[tr("A loose comparison: x == 0"),x=>x==0],[tr("Only the type was checked"),x=>typeof x==="number"]],
    hint:tr("Try zero as a string and a nonzero number."),win:tr("The string '0' catches type coercion. The number 1 catches a check that looks only at the type."),
    discuss:tr("What would each version do with false?")
  },
  {
    topic:"radar-pair",name:tr("Sensors"),title:tr("Blind spot"),
    lesson:tr("For two conditions, it is useful to change each input independently."),
    intro:tr("Both sensors must read 1 to allow launch. One autopilot checks only the left sensor, one checks only the right and a third uses OR."),
    inputs:[[0,0],[1,1],[1,0],[0,1]],budget:2,expected:([a,b])=>!!(a && b),
    bugs:[[tr("Checks only the left sensor"),([a])=>!!a],[tr("Checks only the right sensor"),([,b])=>!!b],[tr("OR instead of AND"),([a,b])=>!!(a || b)]],
    hint:tr("When sensors agree, all implementations respond in the same way."),win:tr("Two mixed pairs exposed all three bugs. Testing only [0,0] and [1,1] would have missed every bug."),
    discuss:tr("Which versions would pass if you tested only [1,0]?")
  },
  {
    topic:"radar-zero",name:tr("Backup"),title:tr("The AI dropped zero"),
    lesson:tr("A falsy value isn't necessarily a missing value."),
    intro:tr("Keep the pulse count unchanged unless it's null or undefined. In those two cases, use 3. The AI suggested x || 3. Each other version handles only one missing value."),
    inputs:[3,undefined,0,1,null,9],budget:3,expected:x=>x??3,
    bugs:[["x || 3",x=>x||3],[tr("Only for null"),x=>x===null ? 3 : x],[tr("Only for undefined"),x=>x===undefined ? 3 : x]],
    hint:tr("Test zero pulses and both ways the signal can be missing."),win:tr("Zero means no pulses. The ?? operator preserves it."),
    discuss:tr("Which test would catch someone replacing ?? with || during a refactor?")
  },
  {
    topic:"radar-sort",name:tr("Sorting"),title:tr("Almost sorted"),
    lesson:tr("Choose data that distinguishes correct numeric sorting from similar algorithms."),
    intro:tr("Sort numbers in ascending order and preserve duplicates. Find one array that exposes three bugs. Compare the full result, not just its length."),
    inputs:[[1,2,3],[10,2],[2,2,10],[10,2,2],[3,2,1]],budget:1,
    expected:a=>[...a].sort((a,b)=>a-b),
    bugs:[[tr("String comparison"),a=>[...a].sort()],[tr("Duplicates removed"),a=>[...new Set(a)].sort((a,b)=>a-b)],[tr("Not sorted"),a=>a]],
    hint:tr("Use unsorted input with duplicates and numbers that have different digit counts."),
    win:tr("One successful example tested three properties. Separate tests are still useful for accurate diagnosis."),
    discuss:tr("Why won't [2,2,10] catch a missing sort step?")
  },
  {
    topic:"radar-state",name:tr("Memory"),title:tr("After the last launch"),
    lesson:tr("A sequence of actions finds errors that are invisible in one state."),
    intro:tr("The counter starts at 0. + adds 1 and R resets it to 0. Find one sequence that exposes both bugs: ignoring a reset and freezing after a reset."),
    inputs:["+","R","++R","R+","++R+"],budget:1,expected:s=>s.split("R").at(-1).length,
    bugs:[[tr("Ignores reset"),s=>s.replaceAll("R","").length],[tr("Freezes after reset"),s=>s.includes("R") ? 0 : s.length]],
    hint:tr("Add some charge before the reset, then try adding more after it."),win:tr("For ++R+ the expected result is 1. Ignoring reset gives 3 and freezing after reset gives 0."),
    discuss:tr("How could you check the state immediately after reset, before the last action?")
  },
  {
    topic:"radar-final",name:tr("Combination"),title:tr("Three signals, five bugs"),
    lesson:tr("A minimal test set distinguishes different behaviors, not just different lines of code."),
    intro:tr("Accept only integers from 1 through 5. Choose up to three checks. Look for an invalid value inside the range too."),
    inputs:[0,1,2,2.5,3,4,5,6],budget:3,expected:x=>Number.isInteger(x) && x>=1 && x<=5,
    bugs:[[tr("Excludes 1"),x=>Number.isInteger(x)&&x>1&&x<=5],[tr("Excludes 5"),x=>Number.isInteger(x)&&x>=1&&x<5],
      [tr("Accepts fractions"),x=>x>=1&&x<=5],[tr("Accepts only even numbers"),x=>Number.isInteger(x)&&x>=1&&x<=5&&x%2===0],
      [tr("Always accepts"),()=>true]],
    hint:tr("Test both boundaries and an invalid number between them."),win:tr("You caught all five known bugs. That doesn't rule out others. Find a sixth example for your captain."),
    discuss:tr("Describe a broken implementation that passes your tests. Which new test would catch it?")
  }
];

const radarCode = [
  {
    topic:"radar-counter",name:tr("Counter"),title:tr("A test that's always green"),
    lesson:tr("Turn the requirement into a transition test between two states."),
    intro:tr("One click should increase the counter by exactly 1. The AI's check misses a double increment. Fix verify so it returns true only for the correct change."),
    fn:"verify",starter:`function verify({before, after}) {
  return after > before;
}`,
    tests:[[{before:0,after:1},true],[{before:4,after:5},true],[{before:1,after:3},false],
      [{before:2,after:2},false],[{before:0,after:"1"},false]],
    hint:tr("Compare after with before + 1. Use === to check the type too."),
    win:tr("You caught a double increment, an unchanged counter and a string instead of a number."),
    discuss:tr("For which starting value would checking only after === 1 give the wrong result?")
  },
  {
    topic:"radar-text",name:tr("Status"),title:tr("Does 'not ready' count as 'ready'?"),
    lesson:tr("A substring match can hide the opposite meaning."),
    intro:tr("Accept only 'ready', ignoring case and surrounding spaces. The AI checks for a substring. Run the code and find a false positive."),
    fn:"verify",starter:`function verify(text) {
  return text.toLowerCase().includes("ready");
}`,
    tests:[["ready",true],[" READY ",true],["Not ready",false],["already",false],["",false]],
    hint:tr("Use trim() to remove surrounding spaces and toLowerCase() to normalize case. Compare the entire result."),
    win:tr("Your check now distinguishes success from a pending status. In Playwright, compare toHaveText with toContainText."),
    discuss:tr("When would a substring check be more useful than an exact match?")
  },
  {
    topic:"radar-list",name:tr("Final challenge"),title:tr("Same length, different loads"),
    lesson:tr("Check the composition, order and number of items, not a single property of the collection."),
    intro:tr("The numeric IDs in both arrays must match in order, including duplicates. Fix the length-only check without changing either input."),
    fn:"verify",immutable:true,starter:`function verify({expected, actual}) {
  return actual.length === expected.length;
}`,
    tests:[[{expected:[3,7],actual:[3,7]},true],[{expected:[3,7],actual:[7,3]},false],
      [{expected:[2,2],actual:[2,9]},false],[{expected:[4],actual:[4,1]},false],
      [{expected:[],actual:[]},true],[{expected:[5,6],actual:[5]},false]],
    hint:tr("Keep the length check and add && actual.every((id, i) => id === expected[i])."),
    win:tr("You tested your own assertion. It now rejects replaced, reordered, extra and missing items."),
    discuss:tr("If order no longer matters, how can you compare arrays without losing duplicates or changing the inputs?")
  }
];

addWorkshop({
  title:tr("Bug radar"),track:"radar",icon:"◎",badge:tr("Bug hunter"),
  description:tr("Choose the smallest set of tests that distinguishes faulty versions from the correct one"),
  guide:"https://stryker-mutator.io/docs/",example:tr("Change one condition in a practice implementation. If the tests still pass, review the inputs and expected results."),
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
      target.textContent = `◌ ${tr("Version")} ${i+1} · ${tr("Scanner")}`;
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
      $("feedback").textContent = tr("Some bugs escaped detection. Remove a signal and try another one.");
    }
  };
  update();
}
