"use strict";

addWorkshop({
  title:tr("Launch pad"),icon:"⌁",badge:tr("Reviewer"),
  description:tr("Tools, debugging and the first test review"),
  guide:"Introduction",example:tr("Reproduce the failure and save the inputs. After the fix, run the same test again."),
  items:[
    {
      topic:"intro",name:tr("Environment"),title:tr("One language, two environments"),
      intro:tr("You're moving a script from the browser to Node.js without extra libraries. Which line needs a browser page?"),
      sample:`const n = 3;
const label = String(n);
document.title = label;`,
      options:["const n = 3;","const label = String(n);","document.title = label;"],answer:2,
      misses:[tr("You can declare variables in both environments."),tr("String is built into JavaScript.")],
      hint:tr("A browser page has a document object. A standard Node.js process doesn't."),
      win:tr("The browser provides document. It isn't part of the JavaScript language.")
    },
    {
      topic:"manuals-specifications",name:tr("Sources"),title:tr("Check the AI's advice"),
      intro:tr("An AI assistant says sort() leaves the original array intact. Where can you quickly find examples and check whether it mutates the array?"),
      sample:`const a = [2, 1];
const b = a.sort();
// a ${tr("is still")} [2, 1]?`,
      options:[tr("MDN reference for Array.prototype.sort"),tr("Formatter settings"),tr("Reference for const declarations")],answer:0,
      misses:["",tr("A formatter changes how code looks, not how a method behaves."),tr("const prevents reassignment, not changes to the contents of an array.")],
      hint:tr("Look up the method, not the keyword used to declare the array."),
      win:tr("Use MDN for examples and the ECMAScript specification for precise rules. sort() changes the original array and returns it."),
      reading:["https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort",tr("Read about sort() on MDN")]
    },
    {
      topic:"code-editors",name:tr("Editor"),title:tr("Complete the function call"),fn:"normalize",
      intro:tr("Syntax highlighting didn't fix the missing parenthesis. Run the example, fix the syntax and run it again with Ctrl+Enter or ⌘+Enter."),
      starter:`function normalize(text) {
  return text.trim(;
}`,
      tests:[[" a ","a"],["   ",""],["QA","QA"]],
      hint:tr("Close the trim() call with a parenthesis before the semicolon."),
      win:tr("Highlighting makes code easier to read. The JavaScript engine checks the syntax. Your browser saves the code.")
    },
    {
      topic:"devtools",name:tr("Console"),title:tr("What will the console show?"),
      intro:tr("Predict what the return statement will produce. Pay attention to the type of input."),
      sample:`const input = "42";
return typeof input;`,predict:true,options:["number","string","object"],
      hint:tr("Quotation marks make the value a string. typeof returns the name of its type."),
      win:tr("Try typing typeof \"42\" in your browser console. The console evaluates the expression without return.")
    },
    {
      topic:"debugging-chrome",name:tr("Pause"),title:tr("Catch the change"),
      intro:tr("Inspect x after it doubles but before the subtraction. On which line should you set a breakpoint?"),
      sample:"1   let x = 3;\n2   x *= 2;\n3   x -= 1;\n4   console.log(x);",
      options:[tr("Line 2"),tr("Line 3"),tr("Line 4")],answer:1,
      misses:[tr("Before multiplication, x is still 3."),"",tr("The subtraction has already run, so x is 5.")],
      hint:tr("The debugger stops before executing the marked line."),
      win:tr("Just before line 3, x is 6. In DevTools, look for x in the Scope panel.")
    },
    {
      topic:"coding-style",name:tr("Style"),title:tr("Choose a clear name"),
      intro:tr("Your team uses camelCase and starts boolean names with is or has. Which name best describes the result?"),
      sample:`const x = cart.length === 0;
if (x) showEmptyMessage();`,
      options:["cart_count","hasItems","isCartEmpty"],answer:2,
      misses:[tr("This is a boolean, not a count. The name also breaks the camelCase convention."),tr("hasItems suggests the opposite: x is true when the cart is empty.")],
      hint:tr("Imagine an empty cart. The name should read like a true statement."),
      win:tr("isCartEmpty tells you both that the result is a boolean and what it checks.")
    },
    {
      topic:"comments",name:tr("Comments"),title:tr("Leave one comment"),
      intro:tr("The external API accepts at most 20 requests per batch. Which comment would help someone preserve that limit during refactoring?"),
      sample:`const batchSize = 20;
send(rows.slice(0, batchSize));`,
      options:[tr("// API limit: 20 requests per batch"),tr("// Create a constant"),tr("// Slice the array")],answer:0,
      misses:["",tr("The code already shows the constant declaration."),tr("You can see the slice call, but this doesn't explain the limit.")],
      hint:tr("A useful comment explains why you made a decision."),
      win:tr("The code doesn't tell you about the external API's limit. That's what the comment needs to explain.")
    },
    {
      topic:"ninja-code",name:tr("Refactoring"),title:tr("Simplify the negations"),fn:"canEnter",
      intro:tr("The negations obscure the rule. Return true only for active profiles that aren't blocked."),
      starter:`function canEnter(user) {
  return !(!user.active && user.blocked);
}`,
      tests:[[{active:true,blocked:false},true],[{active:false,blocked:false},false],[{active:true,blocked:true},false],[{active:false,blocked:true},false]],
      hint:tr("Read the rule from left to right: user.active && !user.blocked."),
      win:tr("Checking all four combinations of the flags verified the rule.")
    },
    {
      topic:"testing-mocha",name:tr("Test"),title:tr("A passing test that checks nothing"),
      intro:tr("Review this Mocha example. You can use assert.equal. Which line should replace the comment to catch the bug?"),
      sample:`function twice(n) { return n + 2; }
it("${tr("doubles")}", () => {
  // ${tr("add an assertion here")}
});`,
      options:["twice(3);","assert.equal(twice(3), 6);","assert.equal(twice(2), 4);"],answer:1,
      misses:[tr("Calling the function alone doesn't compare its result with the expected value."),"",tr("Adding two and doubling both give 4 for input 2, so this test misses the bug.")],
      hint:tr("Choose an input that exposes the bug and check the result. What does twice(3) return?"),
      win:tr("The function returns 5 instead of 6. A useful test fails on the broken implementation. This example illustrates Mocha without running it.")
    },
    {
      topic:"polyfills",name:tr("Versions"),title:tr("Old browser"),
      intro:tr("An older browser understands the transpiled syntax but lacks the at() method. How can you support it without changing the call?"),
      sample:`[1, 2].at(-1);
// TypeError: ...at is not a function`,
      options:[tr("Change the indentation"),tr("Enable strict mode"),tr("Add a polyfill for Array.prototype.at")],answer:2,
      misses:[tr("Indentation doesn't add methods."),tr("Strict mode doesn't provide missing APIs.")],
      hint:tr("Transpilation changes syntax. Here the browser needs a missing method."),
      win:tr("A polyfill implements the missing method. Test it in the oldest browser version you support.")
    }
  ]
});
