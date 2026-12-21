"use strict";

const factoryLessons = [
  {
    id:"beltIndex", name:tr("Index"), title:tr("Get the third detail"),
    intro:tr("Click on the cell number under the conveyor. The third detail on the left is the golden seven."),
    input:[1,3,7,2], options:[0,1,2,3], target:[7],
    formula:i=>`parts[${i}]`, transform:(parts,i)=>[parts[i]],
    hint:tr("The first detail is the index 0. The other one — 1. What is the index of the third?"),
    win:tr("In an array of four details, indexes from 0 before 3.")
  },
  {
    id:"beltQueue", name:tr("queue"), title:tr("First came, first left"),
    intro:tr("Send the first detail to check. There should be a queue tail on the exit tape: 3, 7, 2."),
    input:[1,3,7,2], options:["pop","shift"],target:[3,7,2],
    formula:m=>`parts.${m}();\n// ${tr("Remainder on the tape")}`,
    transform:(parts,m)=>{ parts[m](); return parts; },
    hint:tr("pop() remove the last detail, shift() — first."),
    win:tr("Both commands change the array. Each experiment starts with a fresh copy.")
  },
  {
    id:"beltFilter", name:tr("Shito"), title:tr("Miss the big ones"),
    intro:tr("The warehouse needs parts the size of 5 inclusively. Keep order and both fives."),
    input:[2,5,7,1,5],options:[">","<",">="],target:[5,7,5],
    formula:op=>`parts.filter(n => n ${op} 5)`,
    transform:(parts,op)=>parts.filter(n=>op===">" ? n>5 : op==="<" ? n<5 : n>=5),
    hint:tr("Compare the result for the part with the size exactly 5."),
    win:tr("filter Select elements without changing their meaning. Repeats persist.")
  },
  {
    id:"beltMap", name:tr("Press"), title:tr("Double every detail"),
    intro:tr("There should be as many details left. Double the value on each."),
    input:[2,1,3,4],options:["+ 2","* 2","- 1"],target:[4,2,6,8],
    formula:op=>`parts.map(n => n ${op})`,
    transform:(parts,op)=>parts.map(n=>op==="+ 2" ? n+2 : op==="* 2" ? n*2 : n-1),
    hint:tr("Two and + 2, and * 2 quadruple. Check on one."),
    win:tr("map returns a new array of the same length. Each value passes through a function.")
  },
  {
    id:"beltSum", name:tr("Libra"), title:tr("Weigh the whole batch"),
    intro:tr("Start from scratch and collect the total weight of parts in one number. Under the tape you can see how the amount changes."),
    input:[2,1,4,3], options:["−","+","×"], target:[10],
    formula:op=>`parts.reduce(\n  (sum, n) => sum ${{"−":"-","×":"*","+":"+"}[op]} n, 0\n)`,
    transform:(parts,op,trace)=>[parts.reduce((sum,n)=>{
      const next = op==="+" ? sum+n : op==="−" ? sum-n : sum*n;
      trace.push(next);
      return next;
    },0)],
    hint:tr("Second argument reduce — starting-weight. You need to add the weight of every detail."),
    win:tr("reduce transfers the accumulated value to the next step. An empty batch would return the initial zero.")
  },
  {
    id:"beltSort", name:tr("A revue of AI"), title:tr("Why 10 less 2?"), mode:"javascript",
    intro:tr("AI sorted numbers as text. Correct the comparison: you need numbers by increase. Save the original array."),
    fn:"sortParts",immutable:true,starter:"function sortParts(parts) {\n  return [...parts].sort();\n}",
    tests:[[[3,1,2],[1,2,3]],[[10,2,1],[1,2,10]],[[0,-2,-10,0],[-10,-2,0,0]],[[],[]]],
    hint:tr("sort() compares string representations. Pass it in sort function (a, b) => a - b."),
    win:tr("Without a line comparison function «10» front «2». Copy through spread protected the original array from sorting.")
  },
  {
    id:"beltSet", name:tr("dublin"), title:tr("One copy each"), mode:"javascript",
    intro:tr("Leave the first appearance of each number. Receipt order is important. Replace one line."),
    fn:"unique",starter:"function unique(parts) {\n  return [...parts];\n}",
    tests:[[[3,1,3,2,1],[3,1,2]],[[0,0],[0]],[[7],[7]],[[],[]]],
    hint:tr("new Set(parts) Stores unique values in order of addition. Wrap him in [...], to obtain a massif."),
    win:tr("Set Removes repeat values, but does not sort. That's how you check for repeats ID answerable API.")
  },
  {
    id:"beltWalk", name:tr("Bypass"), title:tr("Read the stamp"), mode:"javascript",
    intro:tr("The code is engraved on the details of one letter. The cycle is now taking indices. Replace in a design that takes values."),
    fn:"stamp",starter:"function stamp(letters) {\n  let text = '';\n  for (const ch in letters) {\n    text += ch;\n  }\n  return text;\n}",
    tests:[[["O","K"],"OK"],[["A","1","A"],"A1A"],[[],""]],
    hint:tr("for…of uses an array iterator. for…in lists the keys of properties."),
    win:tr("for…of value. You can also walk around the lines, Set and other iterable objects.")
  },
  {
    id:"beltMapKeys", name:tr("Warehouse"), title:tr("Count the boxes"), mode:"javascript",
    intro:tr("There are red and blue boxes in the warehouse. Correct the recount in Map. Return the pair: how many red, how much blue."),
    fn:"boxes",starter:`function boxes(colors) {
  const totals = new Map();
  for (const c of colors) {
    totals.set(c, 1);
  }
  return [totals.get("red") ?? 0,
    totals.get("blue") ?? 0];
}`,
    tests:[[["red","blue"],[1,1]],[["blue","blue"],[0,2]],[["red","blue","red"],[2,1]],[[],[0,0]]],
    hint:tr("Instead of a constant unit, write down (totals.get(c) ?? 0) + 1."),
    win:tr("Every key Map retains its value. Updating the counter saves the number of past appearances.")
  },
  {
    id:"beltStock", name:tr("Remains"), title:tr("Names or numbers?"), mode:"javascript",
    intro:tr("The scoreboard waits for an array of quantities, and receives cell names. Choose the appropriate method Object."),
    fn:"amounts",starter:"function amounts(stock) {\n  return Object.keys(stock);\n}",
    tests:[[{A:4,B:0},[4,0]],[{X:3,Y:5,Z:8},[3,5,8]],[{},[]]],
    hint:tr("keys return the key, values — significance, entries — pair. All you need is values."),
    win:tr("Object.values drops no zeros. The empty cell also got on the scoreboard.")
  },
  {
    id:"beltSwap", name:tr("Exchange"), title:tr("Turn the pair over"), mode:"javascript",
    intro:tr("Sensor sent me [width, height]. Unpack the pair and bring it back [height, width]."),
    fn:"rotate",starter:"function rotate(pair) {\n  const [width, height] = pair;\n  return [width, height];\n}",
    tests:[[[2,4],[4,2]],[[8,1],[1,8]],[[0,3],[3,0]]],
    hint:tr("In line with return set up height beforehand width. The first line has given names to both meanings."),
    win:tr("Destructuring links variables to array positions. You chose a different order for the result.")
  },
  {
    id:"beltBatch", name:tr("Final challenge"), title:tr("Launch your line"), mode:"javascript",
    intro:tr("Leave the details out 5 and then double the size of each. Return the new array without changing the original. Save the replays."),
    fn:"batch",immutable:true,starter:"function batch(parts) {\n  // Filter first, then press\n}",
    tests:[[[2,5,7,1,5],[10,14,10]],[[3,4],[]],[[9,5],[18,10]],[[],[]]],
    hint:tr("Connect methods to a point: parts.filter(...).map(...). Conditionalities n >= 5 double-size."),
    win:tr("Line ready! Explain to the mentor at which input the filter shift and the press will change the result.")
  }
];
lessons.push(...factoryLessons);
worlds.push({title:tr("Factory"),engine:"factory",icon:"⚙",description:tr("From the conveyor of parts to chains filter and map"),
  ids:factoryLessons.map(game=>game.id)});
skills.push(
  [tr("Array processing"),["beltIndex","beltQueue","beltFilter","beltMap","beltSum","beltSort","beltBatch"],"Indexed_collections",
    tr("Select the goods in stock, get their prices and compare the total with the amount in the basket. Separately check the blank list.")],
  [tr("Collections and iteration"),["beltSet","beltWalk","beltMapKeys","beltStock","beltSwap"],"Keyed_collections",
    tr("Compare the length of the list ID sized Set. If they differ, there are repeated responses ID.")]
);
badges.push(["beltBatch","⚙",tr("Line engineer"),tr("Run the array processing chain")]);

function factory(game) {
  if (game.mode === "javascript") return studio(game);
  function belt(label,parts) {
    const line = document.createElement("div");
    line.className = "belt";
    line.setAttribute("aria-label",label);
    for (const part of parts) {
      const piece = document.createElement("b");
      piece.textContent = part;
      if (part === 7) piece.className = "goldPiece";
      line.append(piece);
    }
    scene.append(label,line);
  }
  const row = document.createElement("div");
  row.className = "row";
  const code = document.createElement("pre");
  controls.append(row,code);
  function select(option) {
    for (const button of row.children) button.setAttribute("aria-pressed",button.textContent===String(option));
    const trace = [];
    const output = game.transform([...game.input],option,trace);
    scene.replaceChildren();
    belt(tr("Entrance"),game.input);
    belt(tr("Exit"),output);
    $("trace").textContent = trace.length ? `0 → ${trace.join(" → ")}` : `${tr("Purpose")}: [${game.target.join(", ")}]`;
    code.textContent = `const parts = [${game.input.join(", ")}];\n${game.formula(option)}`;
    $("feedback").textContent = "";
    go.onclick = () => {
      if (matchesExpected(output,game.target)) win();
      else {
        wrongChoice();
        $("feedback").textContent = `${tr("It worked")} [${output.join(", ")}]. ${tr("We need to")} [${game.target.join(", ")}].`;
      }
    };
  }
  for (const option of game.options) {
    const button = document.createElement("button");
    button.textContent = option;
    button.onclick = () => select(option);
    row.append(button);
  }
  go.textContent = tr("Check it out");
  select(game.options[0]);
}
