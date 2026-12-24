"use strict";

addWorkshop({
  title:tr("Beyond the horizon"),icon:"∞",badge:tr("Investigator"),
  description:tr("Generators, modules and JavaScript edge cases"),
  guide:"Meta_programming",example:tr("Test an empty stream, characters outside the Basic Multilingual Plane and an ID too large for a safe integer."),
  items:[
    {
      topic:"generators",name:tr("Pause"),title:tr("Two generator steps"),predict:true,
      intro:tr("A generator produces one result at a time. What is the value property of the second result from next()?"),
      sample:`function* pulses() {
  yield 3;
  yield 7;
  return 9;
}
const it = pulses();
it.next();
return it.next().value;`,options:[3,7,9],
      hint:tr("The first call to next() paused at yield 3. The second call resumes there."),
      win:tr("In step two, we get 7 and done: false. The third will return 9 and done: true.")
    },
    {
      topic:"async-iterators-generators",name:tr("Stream"),title:tr("Read an asynchronous stream"),fn:"collect",
      intro:tr("The generator sends signals asynchronously. Fix the loop to wait for each value."),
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
      hint:tr("Replace for (...) with for await (...)."),
      win:tr("for await…of waits for each step of the asynchronous iterator.")
    },
    {
      topic:"modules-intro",name:tr("Boundaries"),title:tr("Variable behind the wall"),
      intro:tr("Read both modules. What happens in the second one if secret isn't declared anywhere else?"),
      sample:`// a.js
const secret = 4;

// b.js
import "./a.js";
console.log(typeof secret);`,
      options:["number","undefined","4"],answer:1,
      misses:[tr("Loading a module doesn't bring its local names into your scope."),"",tr("typeof returns a type name, not the value itself.")],
      hint:tr("The first module doesn't export secret. Applied to an undeclared identifier, typeof returns a string."),
      win:tr("Modules have separate scopes. A side-effect import doesn't create a local binding for secret.")
    },
    {
      topic:"import-export",name:tr("Imports"),title:tr("Put two files together"),
      intro:tr("Choose the import for the named export. Use the local name twice in the second file."),
      sample:`// math.js
export const double = n => n * 2;
// main.js
// ... ${tr("import statement")} ...
twice(3);`,
      options:["import twice from './math.js'","import { twice } from './math.js'","import { double as twice } from './math.js'"],answer:2,
      misses:[tr("math.js has no default export."),tr("The file exports double, not twice.")],
      hint:tr("Put the original name in braces and use as to give it a local alias."),
      win:tr("An imported name can differ from the exported name.")
    },
    {
      topic:"modules-dynamic-imports",name:tr("Loading"),title:tr("Imports on demand"),
      intro:tr("When clicked, the button should wait for the module to load and call its named export draw. Choose the missing line."),
      sample:`async function click() {
  // ... ${tr("loading")} ...
  draw();
}`,
      options:["const {draw} = await import('./chart.js');","const {draw} = import('./chart.js');","import {draw} from './chart.js';"],answer:0,
      misses:["",tr("import() returns a promise, which has no draw property."),tr("A static import declaration can't go inside a function.")],
      hint:tr("Dynamic import() returns a promise that resolves to the module namespace object."),
      win:tr("After await, you can destructure the result. Test what happens when the module fails to load too.")
    },
    {
      topic:"proxy",name:tr("Observation"),title:tr("What did the sensor see?"),predict:true,
      intro:tr("The get trap counts property reads. How many times will it run?"),
      sample:`let reads = 0;
const sensor = new Proxy({n: 3}, {
  get(target, key, receiver) {
    reads++;
    return Reflect.get(target, key, receiver);
  }
});
const total = sensor.n + sensor.n;
return reads;`,options:[1,2,6],
      hint:tr("Count reads of n, not the sum of the values."),win:tr("Two reads triggered the get trap twice. Reflect.get reads the property from the target.")
    },
    {
      topic:"eval",name:tr("JSON data"),title:tr("Text is not a program"),
      intro:tr("This code should parse valid JSON without executing the input as code. What should replace eval?"),
      sample:`const text = '{"count":2}';
// ${tr("Expect an object with the field")} count`,
      options:["JSON.stringify(text)","Number(text)","JSON.parse(text)"],answer:2,
      misses:[tr("That produces another string."),tr("This text doesn't represent a number.")],
      hint:tr("Use a parser for the data format, not a code evaluator."),
      win:tr("JSON.parse reads data without executing code. Next, check that count is a number.")
    },
    {
      topic:"currying-partials",name:tr("Currying"),title:tr("A function in two stages"),fn:"applyRate",
      intro:tr("scale takes a multiplier and returns a function that takes a value. Fix the call to multiply n by 3."),
      starter:`const scale = k => value => k * value;
function applyRate(n) {
  return scale(3, n);
}`,tests:[[2,6],[0,0],[-1,-3]],
      hint:tr("Call the function returned by scale(3) with n."),
      win:tr("scale(3)(n) — two consecutive calls. The first returns the configured function.")
    },
    {
      topic:"reference-type",name:tr("Receiver"),title:tr("Comma and context"),predict:true,
      intro:tr("The script runs in strict mode. What does the call using the comma operator return?"),
      sample:`const lamp = {
  n: 5,
  get() { return this?.n ?? 0; }
};
return (0, lamp.get)();`,options:[5,0,1],
      hint:tr("The comma operator returns the function value without keeping lamp as its receiver."),
      win:tr("lamp.get() would use lamp as its receiver. When the function is called separately here, this is undefined.")
    },
    {
      topic:"bigint",name:tr("Large ID"),title:tr("Increment without losing precision"),fn:"nextId",
      intro:tr("A large integer ID arrives as a string. Add one and return a string. Don't convert the ID to Number."),
      starter:`function nextId(text) {
  return String(Number(text) + 1);
}`,tests:[["7","8"],["9007199254740992","9007199254740993"],["99999999999999999999","100000000000000000000"]],
      hint:tr("Replace Number with BigInt and 1 with 1n."),
      win:tr("BigInt keeps the integer exact. You can't add a Number directly to a BigInt.")
    },
    {
      topic:"unicode",name:tr("Unicode"),title:tr("Count the code points"),fn:"points",
      intro:tr("The rocket emoji takes two UTF-16 code units. Return the number of code points instead of the number of code units."),
      starter:`function points(text) {
  return text.length;
}`,tests:[["A",1],["🚀",1],["A🚀B",3],["e\u0301",2],["",0]],
      hint:tr("Spread the string into an array with [...text] and read its length."),
      win:tr("A string iterator yields code points. A letter and a combining accent can look like one character but count as two code points.")
    },
    {
      topic:"weakref-finalizationregistry",name:tr("Final challenge"),title:tr("An unreliable timer"),
      intro:tr("A teammate expects a weakly referenced object to disappear after one second. How can you test the behavior without relying on garbage collection timing?"),
      sample:`// getLabel(ref) ${tr("calls")} ref.deref()
// ${tr("If the object is gone, it displays «no")}»`,
      options:[tr("Wait exactly a second"),tr("Use two test doubles: one returns the object and one returns undefined"),tr("Wait for a FinalizationRegistry callback before each check")],answer:1,
      misses:[tr("Garbage collection doesn't follow a guaranteed schedule."),"",tr("A finalizer isn't guaranteed to run at a particular time either.")],
      hint:tr("Test both possible results of deref() without depending on the garbage collector."),
      win:tr("You can test both outcomes deterministically. You can't rely on when garbage collection or a finalizer will run.")
    }
  ]
});
