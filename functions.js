"use strict";

addWorkshop({
  title:tr("Function workshop"),icon:"ƒ",badge:tr("Master of functions"),
  description:tr("Stack, closures and call context"),
  guide:"Functions",example:tr("Give each test its own attempt counter so neither test changes the other's state."),
  items:[
    {
      topic:"recursion",name:tr("Stack"),title:tr("The call stack"),fn:"sum",
      intro:tr("Add the numbers from 1 through n. The calls sum(2) → sum(1) → sum(0) need a stopping point. Fix the base case."),
      starter:`function sum(n) {
  if (n === 0) return 1;
  return n + sum(n - 1);
}`,
      tests:[[0,0],[1,1],[3,6],[5,15]],
      hint:tr("When n is 0, there are no numbers to add. What should the sum be?"),
      win:tr("The calls return in reverse order: sum(0) → 0, sum(1) → 1, sum(2) → 3.")
    },
    {
      topic:"rest-parameters-spread",name:tr("Spread"),title:tr("Unpack the package"),fn:"size",
      intro:tr("count counts arguments. Pass each array element separately to get the number of parts."),
      starter:`function size(parts) {
  function count(...items) {
    return items.length;
  }
  return count(parts);
}`,
      tests:[[[1,2,3],3],[[],0],[["x"],1]],
      hint:tr("Call count(...parts). In the declaration, ... collects arguments. In the call, it spreads the array."),
      win:tr("Without spread, an array counts as one argument even when it's empty.")
    },
    {
      topic:"closure",name:tr("Memory"),title:tr("Two independent feeders"),interact:feedPets,
      intro:tr("Feed Pix three times and Lux once. Each button calls a separate function. Watch the counters."),
      hint:tr("Each feeder has its own variable n. If you give out an extra portion, press ↺ to restart."),
      win:tr("Both functions use the same code, but each remembers its own n. That's a closure.")
    },
    {
      topic:"var",name:tr("Scope"),title:tr("What does the first button see?"),predict:true,
      intro:tr("The functions run after the loop ends. What number will the first function return?"),
      sample:`const buttons = [];
for (var i = 0; i < 3; i++) {
  buttons.push(() => i);
}
return buttons[0]();`,options:[0,2,3],
      hint:tr("With var, every function shares one variable. What is i when the loop stops?"),
      win:tr("By the time the function runs, i is 3. With let, each iteration would have its own binding.")
    },
    {
      topic:"global-object",name:tr("Global scope"),title:tr("Where is the signal stored?"),predict:true,
      intro:tr("A local variable and a global property have the same name. What will this code return in the simulator's worker?"),
      sample:`globalThis.signalLevel = 4;
const signalLevel = 9;
return signalLevel - globalThis.signalLevel;`,options:[0,5,9],
      hint:tr("The local constant doesn't overwrite the property on globalThis."),
      win:tr("globalThis refers to the global object in the current environment. A browser worker has no window object.")
    },
    {
      topic:"function-object",name:tr("Name"),title:tr("A named function"),predict:true,
      intro:tr("badge holds a named function expression. What does the function's name property contain?"),
      sample:`const badge = function pulse(n) {
  return n;
};
return badge.name;`,options:["badge","pulse","n"],
      hint:tr("Look at the name right after function."),
      win:tr("Functions have properties. The explicit name pulse stays the same even when badge refers to the function.")
    },
    {
      topic:"new-function",name:tr("Visibility"),title:tr("Forgotten variable"),predict:true,
      intro:tr("Predict the result. Here the Function constructor receives fixed example code, not user input."),
      sample:`const localFactor = 5;
const inspect = new Function(
  "return typeof localFactor"
);
return inspect();`,options:["number","undefined","string"],
      hint:tr("The Function constructor creates a function with access to global scope, not the caller's local scope."),
      win:tr("The generated function doesn't capture localFactor. Prefer an ordinary function declaration when possible.")
    },
    {
      topic:"call-apply-decorators",name:tr("Wrapper"),title:tr("Preserve the receiver"),fn:"meter",
      intro:tr("The wrapper lost the method's receiver and second argument. Fix only the call to read using apply."),
      starter:`function meter(n) {
  function read(a,b) {
    return this.base + a + b;
  }
  const sensor = {base:n};
  const args = [1,2];
  return read(args);
}`,
      tests:[[0,3],[5,8],[-1,2]],
      hint:tr("read.apply(sensor, args) sets this to sensor and passes the arguments in args."),
      win:tr("apply takes an array-like list of arguments. With call, you'd write read.call(sensor, ...args).")
    },
    {
      topic:"bind",name:tr("Binding"),title:tr("A detached method"),fn:"click",
      intro:tr("The method was passed without its object. Bind it to the original panel so pressing the button returns the panel's ID."),
      starter:`function click(id) {
  const panel = {
    id, read() { return this.id; }
  };
  const press = panel.read;
  return press();
}`,
      tests:[[3,3],[0,0],[17,17]],
      hint:tr("Replace panel.read with panel.read.bind(panel) when you define press."),
      win:tr("bind returns a new function with a fixed value of this. You can call it later.")
    },
    {
      topic:"arrow-functions",name:tr("Arrow function"),title:tr("Whose number is it?"),predict:true,
      intro:tr("The arrow function was created inside a.make() and then passed to another object. Which number does it remember?"),
      sample:`const a = {
  id: 2, make() { return () => this.id; }
};
const b = {id: 7, read: a.make()};
return b.read();`,options:[7,2,0],
      hint:tr("An arrow function uses this from the scope where it was created."),
      win:tr("Inside make, this was a. Calling the arrow function through b doesn't change that.")
    }
  ]
});

function feedPets() {
  function feeder() {
    let n = 0;
    return () => ++n;
  }
  const table = document.createElement("div");
  table.className = "pets";
  scene.append(table);
  const code = document.createElement("pre");
  highlight(feeder.toString()+"\nconst a = feeder();\nconst b = feeder();",code);
  const row = document.createElement("div");
  row.className = "row";
  controls.append(code,row);
  const counts = [0,0];
  [tr("Pix"),tr("Lux")].forEach((name,i)=>{
    const next = feeder();
    const card = petImage({name,fur:i?"gold":"mint",collar:{color:"violet"}});
    const counter = document.createElement("div");
    counter.textContent = "0";
    card.append(counter);
    table.append(card);
    const button = document.createElement("button");
    button.textContent = i ? tr("b() · Lux") : tr("a() · Pix");
    button.onclick = () => {
      counts[i] = next();
      counter.textContent = `${counts[i]} · ${"●".repeat(Math.min(6,counts[i]))}`;
      $("feedback").textContent = "";
      tone(440+i*100);
    };
    row.append(button);
  });
  go.textContent = tr("Check");
  go.onclick = () => {
    if (counts[0]===3 && counts[1]===1) win();
    else $("feedback").textContent = tr("Feed Pix three times and Lux once. Press ↺ to reset.");
  };
}
