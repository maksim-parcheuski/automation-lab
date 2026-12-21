"use strict";

addWorkshop({
  title:tr("Launch pad"),icon:"⌁",badge:tr("Reviewer"),
  description:tr("Tools, debugging and the first test review"),
  guide:"Introduction",example:tr("First reproduce the failure and save the input data. After correction, repeat the same test."),
  items:[
    {
      topic:"intro",name:tr("Wednesday"),title:tr("One language, two environments"),
      intro:tr("Transfer the script from the browser to the usual Node.js libraryless. What line requires a browser page?"),
      sample:`const n = 3;
const label = String(n);
document.title = label;`,
      options:["const n = 3;","const label = String(n);","document.title = label;"],answer:2,
      misses:[tr("Variable declaration works in both environments."),tr("String available in language.")],
      hint:tr("The browser has a document with a page, the usual process Node.js He's gone."),
      win:tr("Language doesn't make it document. This object gives you a browser environment.")
    },
    {
      topic:"manuals-specifications",name:tr("Sources"),title:tr("Check the AI's advice"),
      intro:tr("The AI claims that sort() stacked. Where is the fastest way to find a description of the method with examples and a mutation warning?"),
      sample:`const a = [2, 1];
const b = a.sort();
// a ${tr("left")} [2, 1]?`,
      options:[tr("Reference MDN posture Array.prototype.sort"),tr("Formatter settings"),tr("Operator's certificate const")],answer:0,
      misses:["",tr("Formatter changes the design, not the behavior of method."),tr("const does not prohibit changing the contents of the array.")],
      hint:tr("Look for the method name, not the ad keyword."),
      win:tr("MDN Useful for example, the specification ECMAScript — precision-coded. sort It changes the array and returns it."),
      reading:["https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort",tr("Check by MDN: sort")]
    },
    {
      topic:"code-editors",name:tr("Editorial"),title:tr("Complement the challenge"),fn:"normalize",
      intro:tr("The editor highlighted the keyword, but the bracket was lost. Run the example, fix the syntax and repeat the run through Ctrl or ⌘ + Enter."),
      starter:`function normalize(text) {
  return text.trim(;
}`,
      tests:[[" a ","a"],["   ",""],["QA","QA"]],
      hint:tr("At the call trim() There must be a closing bracket before the semicolon."),
      win:tr("Backlight helps to read, but syntax checks engine. The code is saved in the browser.")
    },
    {
      topic:"devtools",name:tr("Console"),title:tr("What the console will show?"),
      intro:tr("Console simulator: Predict the value of the line return. Pay attention to the type of result."),
      sample:`const input = "42";
return typeof input;`,predict:true,options:["number","string","object"],
      hint:tr("The quotation marks set the line. typeof type-name."),
      win:tr("Try the same experiment in the same way Console browser: typeof \"42\". Console computes expression without return.")
    },
    {
      topic:"debugging-chrome",name:tr("Pause"),title:tr("Catch the change"),
      intro:tr("Debugger model. We need to see the value x after doubling, but before subtraction. Before which line to put the stop point?"),
      sample:"1   let x = 3;\n2   x *= 2;\n3   x -= 1;\n4   console.log(x);",
      options:[tr("Line 2"),tr("Line 3"),tr("Line 4")],answer:1,
      misses:[tr("Pause before multiplication: x = 3."),"",tr("Subtraction already done: x = 5.")],
      hint:tr("The debugger stops before executing the marked line."),
      win:tr("Pause before the line 3 significance x equally 6. V DevTools It can be seen in Scope.")
    },
    {
      topic:"coding-style",name:tr("Style"),title:tr("Choose a clear name"),
      intro:tr("The logical variables are called is or has use camelCase. How to name the result?"),
      sample:`const x = cart.length === 0;
if (x) showEmptyMessage();`,
      options:["cart_count","hasItems","isCartEmpty"],answer:2,
      misses:[tr("It is not a number, but a logical value. It's not a name yet camelCase."),tr("hasItems He says the opposite: with an empty basket x truthfully.")],
      hint:tr("Put the empty basket in. The name must be read as a true statement."),
      win:tr("isCartEmpty The type of result and the meaning of the test.")
    },
    {
      topic:"comments",name:tr("Meaning"),title:tr("Leave one note"),
      intro:tr("Under the contract, the external service accepts no more 20 request. What Comment Will Help You Not Break Integration When Refactoring?"),
      sample:`const batchSize = 20;
send(rows.slice(0, batchSize));`,
      options:[tr("// Limit API: before 20 request"),tr("// Create a constant"),tr("// Cut the array")],answer:0,
      misses:["",tr("The announcement is already visible in the code."),tr("slice codewise. The reason for the restriction remains a mystery.")],
      hint:tr("A useful note explains the reason for the decision."),
      win:tr("Restrictions on external services cannot be learned from syntax. That's the one that should have been written down.")
    },
    {
      topic:"ninja-code",name:tr("Refactoring"),title:tr("Unravel the denials"),fn:"canEnter",
      intro:tr("Author tangled in denials. Verney true Only for active and non-blocked profiles."),
      starter:`function canEnter(user) {
  return !(!user.active && user.blocked);
}`,
      tests:[[{active:true,blocked:false},true],[{active:false,blocked:false},false],[{active:true,blocked:true},false],[{active:false,blocked:true},false]],
      hint:tr("Read the rule from left to right: user.active && !user.blocked."),
      win:tr("Four combinations of the two flags helped verify that the condition expresses the desired rule.")
    },
    {
      topic:"testing-mocha",name:tr("Test"),title:tr("Green test without verification"),
      intro:tr("Revision of the fragment Mocha. Adoption assert.equal readily available. Which line instead of a comment will find an error?"),
      sample:`function twice(n) { return n + 2; }
it("${tr("doubles")}", () => {
  // ${tr("check-up")}
});`,
      options:["twice(3);","assert.equal(twice(3), 6);","assert.equal(twice(2), 4);"],answer:1,
      misses:[tr("One call doesn't check anything. The returned number is not compared to the expected number."),"",tr("For two, addition and doubling give 4. The mistake will go unnoticed.")],
      hint:tr("You need an appropriate entrance and a comparison. What number will return twice(3)?"),
      win:tr("The function returns 5 instead 6. A good test falls on a broken implementation. This is an example, not a launch Mocha.")
    },
    {
      topic:"polyfills",name:tr("Versions"),title:tr("Old browser"),
      intro:tr("After the build, the old browser already reads the syntax, but the method at missing. What to add for compatibility without changing the call?"),
      sample:`[1, 2].at(-1);
// TypeError: ...at is not a function`,
      options:[tr("Replace the indentations"),tr("Strict regimen"),tr("Connect the polyfill Array.prototype.at")],answer:2,
      misses:[tr("Retreats don't add methods."),tr("A strict regime does not create the missing API.")],
      hint:tr("Transpilation changes syntax. There's a missing method here."),
      win:tr("Polyphile adds to the implementation of the method. Once connected, check the behavior on the oldest supported version.")
    }
  ]
});
