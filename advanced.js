"use strict";

addWorkshop({
  title:tr("Beyond the horizon"),icon:"∞",badge:tr("Investigator"),
  description:tr("Generators, modules and special cases of language"),
  guide:"Meta_programming",example:tr("Check how the code works with empty stream, characters outside the base table, and ID, which cannot be accurately written in the ordinary number."),
  items:[
    {
      topic:"generators",name:tr("Pause"),title:tr("Two steps of the generator"),predict:true,
      intro:tr("The generator does not immediately give the whole series. Which brings back the second challenge next field value?"),
      sample:`function* pulses() {
  yield 3;
  yield 7;
  return 9;
}
const it = pulses();
it.next();
return it.next().value;`,options:[3,7,9],
      hint:tr("First next stopped yield 3. The second one will continue from here."),
      win:tr("In step two, we get 7 and done: false. The third will return 9 and done: true.")
    },
    {
      topic:"async-iterators-generators",name:tr("Flow"),title:tr("Listen to the asynchronous flow"),fn:"collect",
      intro:tr("The generator emits signals asynchronously. Fix the cycle to wait for each value."),
      starter:`async function* stream(items) {
  for (const x of items) yield x;
}
async function collect(items) {
  const result = [];
  for (const x of stream(items)) {
    result.push(x);
  }
  return result;
}`,
      tests:[[[1,0,3],[1,0,3]],[[7],[7]],[[],[]]],
      hint:tr("Instead for (...) write for await (...)."),
      win:tr("for await…of waiting for the result of each step of the asynchronous iterator.")
    },
    {
      topic:"modules-intro",name:tr("Boundaries"),title:tr("Variable behind the wall"),
      intro:tr("Review of two modules. What is the result in the second module in the absence of other announcements secret?"),
      sample:`// a.js
const secret = 4;

// b.js
import "./a.js";
console.log(typeof secret);`,
      options:["number","undefined","4"],answer:1,
      misses:[tr("Loading a module does not transfer all of its local names to the current area."),"",tr("typeof does not return the value.")],
      hint:tr("secret non-export. typeof for an unannounced name returns the line."),
      win:tr("Module visibility is isolated. Imports for side effects do not create a binding secret.")
    },
    {
      topic:"import-export",name:tr("import"),title:tr("Put two files together"),
      intro:tr("Select imports for named exports. In the second file, the function should be called twice."),
      sample:`// math.js
export const double = n => n * 2;
// main.js
// ... ${tr("importation")} ...
twice(3);`,
      options:["import twice from './math.js'","import { twice } from './math.js'","import { double as twice } from './math.js'"],answer:2,
      misses:[tr("V math.js No default exports."),tr("File exports double, not twice.")],
      hint:tr("Use the original name inside the brackets and a pseudonym through as."),
      win:tr("Local name can be selected regardless of export name.")
    },
    {
      topic:"modules-dynamic-imports",name:tr("Downloading"),title:tr("Imports on demand"),
      intro:tr("The button must wait for the module to load and cause its named export draw. Select a line to skip."),
      sample:`async function click() {
  // ... ${tr("loading")} ...
  draw();
}`,
      options:["const {draw} = await import('./chart.js');","const {draw} = import('./chart.js');","import {draw} from './chart.js';"],answer:0,
      misses:["",tr("import() return Promise. He has no field draw."),tr("Static import cannot be placed inside the function.")],
      hint:tr("Dynamic import() return Promise module."),
      win:tr("After await can be unpacked. In the test, it is useful to check and download failure.")
    },
    {
      topic:"proxy",name:tr("Observation"),title:tr("What did the sensor see?"),predict:true,
      intro:tr("Trap get counts every reading of. How many times will it work?"),
      sample:`let reads = 0;
const sensor = new Proxy({n: 3}, {
  get(target, key, receiver) {
    reads++;
    return Reflect.get(target, key, receiver);
  }
});
const total = sensor.n + sensor.n;
return reads;`,options:[1,2,6],
      hint:tr("Addresses to n, not."),win:tr("Two readings, two challenges get. Reflect.get performs ordinary reading at the source object.")
    },
    {
      topic:"eval",name:tr("Data data"),title:tr("Text is not a program"),
      intro:tr("Review: instead of the execution of the text, you need to accept only the correct one JSON. How to replace eval for this contract?"),
      sample:`const text = '{"count":2}';
// ${tr("Field object expected")} count`,
      options:["JSON.stringify(text)","Number(text)","JSON.parse(text)"],answer:2,
      misses:[tr("It's gonna be another line."),tr("Such a text is not a number.")],
      hint:tr("You need a specialized format analysis, not code launch."),
      win:tr("JSON.parse reads data without executing code. After you've done this, check that count number.")
    },
    {
      topic:"currying-partials",name:tr("Setting up"),title:tr("Function in two phases"),fn:"applyRate",
      intro:tr("Function scale First you get the number, then the number. Fix the challenge: you need to multiply n on 3."),
      starter:`const scale = k => value => k * value;
function applyRate(n) {
  return scale(3, n);
}`,tests:[[2,6],[0,0],[-1,-3]],
      hint:tr("Call the result scale(3) function n."),
      win:tr("scale(3)(n) — two consecutive calls. The first returns the configured function.")
    },
    {
      topic:"reference-type",name:tr("Connection"),title:tr("Comma and context"),predict:true,
      intro:tr("The script is executed in strict mode. What value will return the call through the comma operator?"),
      sample:`const lamp = {
  n: 5,
  get() { return this?.n ?? 0; }
};
return (0, lamp.get)();`,options:[5,0,1],
      hint:tr("The comma returns the value of the function without reference to the object lamp."),
      win:tr("Direct call lamp.get() receiver. Calling a separate function here this equal undefined.")
    },
    {
      topic:"bigint",name:tr("Big one ID"),title:tr("Don't lose one"),fn:"nextId",
      intro:tr("A line comes with a big whole ID. Increase it by one and return the line. Don't transform ID into Number."),
      starter:`function nextId(text) {
  return String(Number(text) + 1);
}`,tests:[["7","8"],["9007199254740992","9007199254740993"],["99999999999999999999","100000000000000000000"]],
      hint:tr("Replace Number on BigInt, and 1 on 1n."),
      win:tr("BigInt persistence. It cannot be added to a normal number unit.")
    },
    {
      topic:"unicode",name:tr("Symbols"),title:tr("Count the code points"),fn:"points",
      intro:tr("The rocket symbol takes two units UTF-16. Return the number of code points, not the length in units UTF-16."),
      starter:`function points(text) {
  return text.length;
}`,tests:[["A",1],["🚀",1],["A🚀B",3],["e\u0301",2],["",0]],
      hint:tr("Spread the string to the array through [...text] and take it length."),
      win:tr("The iterator of the line goes by code points. A letter and a separate accent may look like a single character, but they are two dots.")
    },
    {
      topic:"weakref-finalizationregistry",name:tr("Final challenge"),title:tr("An unreliable timer"),
      intro:tr("Review of the autotest. A colleague expects that in a second, the weak link will necessarily disappear. How to Test Your Behavior Without Accidental Falls?"),
      sample:`// getLabel(ref) ${tr("reading")} ref.deref()
// ${tr("If the object has disappeared, it shows no")}»`,
      options:[tr("Wait exactly a second"),tr("Transfer two test links: one returns the object, the second — undefined"),tr("Wait callback FinalizationRegistry before each inspection")],answer:1,
      misses:[tr("Waste collection time is not guaranteed."),"",tr("Calling the finalist at the right time is also not guaranteed.")],
      hint:tr("Check out both possible outcomes deref() regardless of the work of the garbage collector."),
      win:tr("The logic of the reaction can be tested deterministically. At the time of assembly and call of the finalizer can not be relied on.")
    }
  ]
});
