"use strict";

const factoryLessons = [
  {
    id:"beltIndex", name:tr("Index"), title:tr("Get the third part"),
    intro:tr("Select the cell number below the conveyor. The third part from the left is the gold seven."),
    input:[1,3,7,2], options:[0,1,2,3], target:[7],
    formula:i=>`parts[${i}]`, transform:(parts,i)=>[parts[i]],
    hint:tr("The first part is at index 0 and the second at index 1. What's the index of the third?"),
    win:tr("An array of four parts has indexes 0 through 3.")
  },
  {
    id:"beltQueue", name:tr("Queue"), title:tr("First in, first out"),
    intro:tr("Send the first part for inspection. Leave 3, 7, 2 on the conveyor in that order."),
    input:[1,3,7,2], options:["pop","shift"],target:[3,7,2],
    formula:m=>`parts.${m}();\n// ${tr("Parts left on the conveyor")}`,
    transform:(parts,m)=>{ parts[m](); return parts; },
    hint:tr("pop() removes the last part. shift() removes the first."),
    win:tr("Both commands change the array. Each experiment starts with a fresh copy.")
  },
  {
    id:"beltFilter", name:tr("Filter"), title:tr("Keep the large parts"),
    intro:tr("Keep parts of size 5 or larger, including both fives. Preserve their order."),
    input:[2,5,7,1,5],options:[">","<",">="],target:[5,7,5],
    formula:op=>`parts.filter(n => n ${op} 5)`,
    transform:(parts,op)=>parts.filter(n=>op===">" ? n>5 : op==="<" ? n<5 : n>=5),
    hint:tr("Check what happens to a part of size 5."),
    win:tr("filter selects elements without changing their values. It preserves duplicates.")
  },
  {
    id:"beltMap", name:tr("Press"), title:tr("Double every part"),
    intro:tr("Keep the same number of parts and double each value."),
    input:[2,1,3,4],options:["+ 2","* 2","- 1"],target:[4,2,6,8],
    formula:op=>`parts.map(n => n ${op})`,
    transform:(parts,op)=>parts.map(n=>op==="+ 2" ? n+2 : op==="* 2" ? n*2 : n-1),
    hint:tr("Adding 2 and multiplying by 2 both turn 2 into 4. Try an input of 1."),
    win:tr("map returns a new array of the same length. Each value passes through a function.")
  },
  {
    id:"beltSum", name:tr("Scales"), title:tr("Weigh the whole batch"),
    intro:tr("Start at zero and add up the weights of all the parts. Watch the running total below the conveyor."),
    input:[2,1,4,3], options:["−","+","×"], target:[10],
    formula:op=>`parts.reduce(\n  (sum, n) => sum ${{"−":"-","×":"*","+":"+"}[op]} n, 0\n)`,
    transform:(parts,op,trace)=>[parts.reduce((sum,n)=>{
      const next = op==="+" ? sum+n : op==="−" ? sum-n : sum*n;
      trace.push(next);
      return next;
    },0)],
    hint:tr("The second argument to reduce sets the initial total. Add each part's weight to it."),
    win:tr("reduce transfers the accumulated value to the next step. An empty batch would return the initial zero.")
  },
  {
    id:"beltSort", name:tr("AI code review"), title:tr("Why does 10 come before 2?"), mode:"javascript",
    intro:tr("The AI sorted numbers as text. Sort them in ascending numeric order without changing the original array."),
    fn:"sortParts",immutable:true,starter:"function sortParts(parts) {\n  return [...parts].sort();\n}",
    tests:[[[3,1,2],[1,2,3]],[[10,2,1],[1,2,10]],[[0,-2,-10,0],[-10,-2,0,0]],[[],[]]],
    hint:tr("By default, sort() compares strings. Pass it the comparison function (a, b) => a - b."),
    win:tr("As text, \"10\" comes before \"2\". Copying with spread kept sort() from changing the original array.")
  },
  {
    id:"beltSet", name:tr("Duplicates"), title:tr("One copy each"), mode:"javascript",
    intro:tr("Keep only the first occurrence of each number in its original order. Replace one line."),
    fn:"unique",starter:"function unique(parts) {\n  return [...parts];\n}",
    tests:[[[3,1,3,2,1],[3,1,2]],[[0,0],[0]],[[7],[7]],[[],[]]],
    hint:tr("new Set(parts) keeps unique values in insertion order. Use spread inside [...] to get an array."),
    win:tr("A Set removes duplicates without sorting. Use it to check for duplicate IDs in an API response.")
  },
  {
    id:"beltWalk", name:tr("Iteration"), title:tr("Read the stamp"), mode:"javascript",
    intro:tr("Each part carries one letter. The loop currently reads indexes. Change it to read values."),
    fn:"stamp",starter:"function stamp(letters) {\n  let text = '';\n  for (const ch in letters) {\n    text += ch;\n  }\n  return text;\n}",
    tests:[[["O","K"],"OK"],[["A","1","A"],"A1A"],[[],""]],
    hint:tr("for…of uses the array's iterator. for…in lists enumerable property keys."),
    win:tr("for…of reads values. It also works with strings, sets and other iterables.")
  },
  {
    id:"beltMapKeys", name:tr("Warehouse"), title:tr("Count the boxes"), mode:"javascript",
    intro:tr("Fix the Map that counts the boxes. Return a pair with the red count first and the blue count second."),
    fn:"boxes",starter:`function boxes(colors) {
  const totals = new Map();
  for (const c of colors) {
    totals.set(c, 1);
  }
  return [totals.get("red") ?? 0,
    totals.get("blue") ?? 0];
}`,
    tests:[[["red","blue"],[1,1]],[["blue","blue"],[0,2]],[["red","blue","red"],[2,1]],[[],[0,0]]],
    hint:tr("Replace the fixed count of 1 with (totals.get(c) ?? 0) + 1."),
    win:tr("Each Map key has its own count. Reading the previous count before adding one preserves earlier occurrences.")
  },
  {
    id:"beltStock", name:tr("Inventory"), title:tr("Names or numbers?"), mode:"javascript",
    intro:tr("The display needs an array of quantities but gets the bin names instead. Choose the right Object method."),
    fn:"amounts",starter:"function amounts(stock) {\n  return Object.keys(stock);\n}",
    tests:[[{A:4,B:0},[4,0]],[{X:3,Y:5,Z:8},[3,5,8]],[{},[]]],
    hint:tr("Object.keys returns keys, Object.values returns values and Object.entries returns pairs. You only need the values."),
    win:tr("Object.values keeps zeros, so empty bins appear on the display too.")
  },
  {
    id:"beltSwap", name:tr("Exchange"), title:tr("Swap the pair"), mode:"javascript",
    intro:tr("The sensor sends [width, height]. Unpack the pair and return [height, width]."),
    fn:"rotate",starter:"function rotate(pair) {\n  const [width, height] = pair;\n  return [width, height];\n}",
    tests:[[[2,4],[4,2]],[[8,1],[1,8]],[[0,3],[3,0]]],
    hint:tr("Put height before width in the return statement. The first line already names both values."),
    win:tr("Destructuring links variables to array positions. You chose a different order for the result.")
  },
  {
    id:"beltBatch", name:tr("Final challenge"), title:tr("Launch your line"), mode:"javascript",
    intro:tr("Keep parts of size 5 or larger, then double their sizes. Return a new array without changing the original. Keep duplicates."),
    fn:"batch",immutable:true,starter:"function batch(parts) {\n  // Filter first, then press\n}",
    tests:[[[2,5,7,1,5],[10,14,10]],[[3,4],[]],[[9,5],[18,10]],[[],[]]],
    hint:tr("Chain the methods: parts.filter(...).map(...). Check n >= 5 before doubling."),
    win:tr("Your line is ready. Give your mentor an input where swapping the filter and the press changes the result.")
  }
];
lessons.push(...factoryLessons);
worlds.push({title:tr("Factory"),engine:"factory",icon:"⚙",description:tr("From conveyor belts to chains of filter and map"),
  ids:factoryLessons.map(game=>game.id)});
skills.push(
  [tr("Array processing"),["beltIndex","beltQueue","beltFilter","beltMap","beltSum","beltSort","beltBatch"],"Indexed_collections",
    tr("Select in-stock products, get their prices and compare the total with the cart total. Test an empty list too.")],
  [tr("Collections and iteration"),["beltSet","beltWalk","beltMapKeys","beltStock","beltSwap"],"Keyed_collections",
    tr("Compare the length of the ID array with the size of a Set made from it. A difference means the response contains duplicate IDs.")]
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
    belt(tr("Input"),game.input);
    belt(tr("Output"),output);
    $("trace").textContent = trace.length ? `0 → ${trace.join(" → ")}` : `${tr("Target")}: [${game.target.join(", ")}]`;
    code.textContent = `const parts = [${game.input.join(", ")}];\n${game.formula(option)}`;
    $("feedback").textContent = "";
    go.onclick = () => {
      if (matchesExpected(output,game.target)) win();
      else {
        wrongChoice();
        $("feedback").textContent = `${tr("Got")} [${output.join(", ")}]. ${tr("Expected")} [${game.target.join(", ")}].`;
      }
    };
  }
  for (const option of game.options) {
    const button = document.createElement("button");
    button.textContent = option;
    button.onclick = () => select(option);
    row.append(button);
  }
  go.textContent = tr("Check");
  select(game.options[0]);
}
