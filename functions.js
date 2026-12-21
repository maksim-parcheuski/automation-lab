"use strict";

addWorkshop({
  title:tr("Function workshop"),icon:"ƒ",badge:tr("Master of functions"),
  description:tr("Stack, closures and call context"),
  guide:"Functions",example:tr("Create a separate attempt counter for each test. Two tests should not change each other's condition."),
  items:[
    {
      topic:"recursion",name:tr("Stack"),title:tr("The Challenge Ladder"),fn:"sum",
      intro:tr("Add the numbers from 1 before n. In a chain sum(2) → sum(1) → sum(0) last-stage. Fix the base case."),
      starter:`function sum(n) {
  if (n === 0) return 1;
  return n + sum(n - 1);
}`,
      tests:[[0,0],[1,1],[3,6],[5,15]],
      hint:tr("Primary n = 0 no-compound. What should be added to the result?"),
      win:tr("Challenges come back in reverse order: sum(0) → 0, sum(1) → 1, sum(2) → 3.")
    },
    {
      topic:"rest-parameters-spread",name:tr("Assembly"),title:tr("Unpack the package"),fn:"size",
      intro:tr("Function count massifies. Pass each element separately to get the number of details."),
      starter:`function size(parts) {
  function count(...items) {
    return items.length;
  }
  return count(parts);
}`,
      tests:[[[1,2,3],3],[[],0],[["x"],1]],
      hint:tr("Call me count(...parts). In the ad. And when it comes to it, it opens up."),
      win:tr("An array without unpacking is one argument, even if it is empty.")
    },
    {
      topic:"closure",name:tr("Memory"),title:tr("Two independent feeders"),interact:feedPets,
      intro:tr("Feed Peaks three times and Lux one. Each button has its own function. Watch the two counters."),
      hint:tr("Each feeder has its own variable n. If you give out an extra portion, start again through ↺."),
      win:tr("Both functions are created according to the same template, but remember different variables n. It's a circuit.")
    },
    {
      topic:"var",name:tr("Area"),title:tr("How many buttons will see?"),predict:true,
      intro:tr("Functions will be called after the cycle is completed. What number will return the first one?"),
      sample:`const buttons = [];
for (var i = 0; i < 3; i++) {
  buttons.push(() => i);
}
return buttons[0]();`,options:[0,2,3],
      hint:tr("Ugh var common variable. What is it i cycle stop?"),
      win:tr("By the time the call came in i anyway 3. S let Each iteration would have a separate binding.")
    },
    {
      topic:"global-object",name:tr("Globe"),title:tr("Where the mark lives?"),predict:true,
      intro:tr("The local variable and the property of the global object are called the same. What will return the code in a separate learning stream?"),
      sample:`globalThis.signalLevel = 4;
const signalLevel = 9;
return signalLevel - globalThis.signalLevel;`,options:[0,5,9],
      hint:tr("The local constant does not overwrite the property globalThis."),
      win:tr("globalThis addresses the global object of the current environment. In a browser Worker no window.")
    },
    {
      topic:"function-object",name:tr("Name"),title:tr("Function with passport"),predict:true,
      intro:tr("In the variable badge This is a named functional expression. What name is written in the property name?"),
      sample:`const badge = function pulse(n) {
  return n;
};
return badge.name;`,options:["badge","pulse","n"],
      hint:tr("Look at the name right after function."),
      win:tr("Functions have their properties. Explicit name pulse This is true even when the link is in badge.")
    },
    {
      topic:"new-function",name:tr("Visibility"),title:tr("Forgotten variable"),predict:true,
      intro:tr("Predicting the outcome. Designer Function here receives only the finished educational text, without user data."),
      sample:`const localFactor = 5;
const inspect = new Function(
  "return typeof localFactor"
);
return inspect();`,options:["number","undefined","string"],
      hint:tr("The constructor function sees the global domain, but not the creator’s local environment."),
      win:tr("Unlike a closure, Function non-grabbing localFactor. In normal code, prefer explicitly declared functions.")
    },
    {
      topic:"call-apply-decorators",name:tr("Wrapper"),title:tr("Save the recipient"),fn:"meter",
      intro:tr("The wrapper lost the context of the method and the second argument. Just fix the call read through apply."),
      starter:`function meter(n) {
  function read(a,b) {
    return this.base + a + b;
  }
  const sensor = {base:n};
  const args = [1,2];
  return read(args);
}`,
      tests:[[0,3],[5,8],[-1,2]],
      hint:tr("read.apply(sensor, args) transmit and this, and list of arguments."),
      win:tr("apply massively. S call The same challenge would look like read.call(sensor, ...args).")
    },
    {
      topic:"bind",name:tr("Tethering"),title:tr("The torn button"),fn:"click",
      intro:tr("The method was transferred separately from the object. Secure the original panel behind it so that the press returns its number."),
      starter:`function click(id) {
  const panel = {
    id, read() { return this.id; }
  };
  const press = panel.read;
  return press();
}`,
      tests:[[3,3],[0,0],[17,17]],
      hint:tr("Replace panel.read on panel.read.bind(panel) where it's created press."),
      win:tr("bind returns a new function with a fixed this. You can call it in later.")
    },
    {
      topic:"arrow-functions",name:tr("Shooter"),title:tr("Whose number is it?"),predict:true,
      intro:tr("The attached arrow is created when calling a.make(). Then it was transferred to another object. What number does she remember?"),
      sample:`const a = {
  id: 2, make() { return () => this.id; }
};
const b = {id: 7, read: a.make()};
return b.read();`,options:[7,2,0],
      hint:tr("Shooter takes this the environment in which it was created."),
      win:tr("Inside make significance this was a. A challenge through b Does not change the context of the arrow.")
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
  [tr("Peaks"),tr("Suite")].forEach((name,i)=>{
    const next = feeder();
    const card = petImage({name,fur:i?"gold":"mint",collar:{color:"violet"}});
    const counter = document.createElement("div");
    counter.textContent = "0";
    card.append(counter);
    table.append(card);
    const button = document.createElement("button");
    button.textContent = i ? tr("b() · Suite") : tr("a() · Peaks");
    button.onclick = () => {
      counts[i] = next();
      counter.textContent = `${counts[i]} · ${"●".repeat(Math.min(6,counts[i]))}`;
      $("feedback").textContent = "";
      tone(440+i*100);
    };
    row.append(button);
  });
  go.textContent = tr("Check it out");
  go.onclick = () => {
    if (counts[0]===3 && counts[1]===1) win();
    else $("feedback").textContent = tr("We need to 3 peeks-fresh 1 for Lux. ↺ drop-off.");
  };
}
