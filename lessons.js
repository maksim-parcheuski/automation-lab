"use strict";

const lessons = [
  {
    id:"step", name:tr("Start here"), world:tr("Robot"), title:tr("Collect the star"),
    intro:tr("The robot is one step from the goal. Run it."),
    hint:tr("move() moves the robot one cell to the right."),
    win:tr("One command, one step. Parentheses () run the command."),
    start:6, goal:7, walls:[], mode:"step"
  },
  {
    id:"route", name:tr("Path"), world:tr("Robot"), title:tr("Go around the hole"),
    intro:tr("Use the arrows to build a route. Shaded cells are pits."),
    hint:tr("Move up one cell, cross above the pit, then move back down to the star."),
    win:tr("The robot reads commands from top to bottom. That sequence of steps is an algorithm."),
    start:5, goal:8, walls:[6,7,10,11,12], mode:"route"
  },
  {
    id:"loop", name:tr("Loop"), world:tr("Robot"), title:tr("One command for the whole path"),
    intro:tr("How many steps will land the robot on the star?"),
    hint:tr("Count moves between cells, not the cells themselves."),
    win:tr("Repeating a command is called a loop. Change one number to control the whole route."),
    start:5, goal:9, walls:[], mode:"loop"
  },
  {
    id:"repair", name:tr("Repairs"), title:tr("One wrong move"), mode:"fix",
    start:10, goal:7, walls:[11,12], initial:"↑→↓",
    intro:tr("Run someone else's route. Select the incorrect arrow to rotate it."),
    hint:tr("The first two steps are correct. Move right instead of down."),
    win:tr("You reproduced the bug and fixed one command. That’s debugging.")
  },
  {
    id:"limit", name:tr("Limit"), title:tr("Just five steps"), mode:"route", limit:5,
    start:10, goal:3, walls:[5,7,8],
    intro:tr("Reach the goal in five steps. Press ⌫ to undo the last move."),
    hint:tr("Leave the bottom row at the second cell. Continue along the top row."),
    win:tr("Shortest path found. In five steps, you went three squares to the right and two up.")
  },
  {
    id:"repeat", name:tr("Rhythm"), title:tr("Two steps"), mode:"repeat",
    start:10, goal:2, walls:[5,1,12],
    intro:tr("Choose two arrows. The robot repeats the pair twice. Click an arrow to rotate it."),
    initial:"→→",
    hint:tr("Move right, then up. A loop can contain several commands."),
    win:tr("The loop repeated the entire block. Two commands became four steps.")
  },
  {
    id:"sensor", name:tr("Sensor"), title:tr("What if there's a pit ahead?"), mode:"sensor",
    start:5, goal:3, walls:[7],
    intro:tr("The robot moves right. If it detects a pit on the right, it runs one command before moving. Which command should it run?"),
    hint:tr("Move up to avoid the pit. When the path is clear, the robot skips the command inside if."),
    win:tr("The if condition was true only once. On all other steps the sensor returned false.")
  },
  {
    id:"dive", name:tr("Function"), title:tr("Teach a robot to dive"), mode:"function",
    start:0, goal:12, walls:[1,7], initial:"→→",
    intro:tr("Choose two moves for dive(). The robot calls it twice. Click an arrow to rotate it."),
    hint:tr("Move down, then right. Both calls run the same commands."),
    win:tr("You named a sequence of steps. Now you can call it from different parts of the program.")
  },
  {
    id:"blank", name:tr("Gap"), title:tr("Fill in the missing command"), mode:"blank",
    start:11, goal:3, walls:[12,2],
    intro:tr("Type the missing command name. The parentheses are already there. Use up to go up or move to go right."),
    hint:tr("After step three, the robot should be below the star. Type move."),
    win:tr("You called the right command at the right time.")
  },
  {
    id:"code", name:tr("Code"), title:tr("No more arrows"), mode:"code",
    start:6, goal:3, walls:[1,8],
    intro:tr("Write one command per line: move() goes right, up() goes up, down() goes down and left() goes left."),
    hint:tr("Try move(), then up(), then move() again. Put each command on a new line."),
    win:tr("You wrote your first robot program.")
  },
  {
    id:"shorten", name:tr("Optimize"), title:tr("Remove unnecessary steps"), mode:"code", limit:4,
    start:5, goal:9, walls:[2,12],
    starter:"move();\nup();\ndown();\nmove();\nmove();\nmove();",
    intro:tr("The path works, but the battery lasts four steps. Run the program and remove unnecessary commands."),
    hint:tr("Two adjacent steps bring the robot back to its original place."),
    win:tr("You got the same result in fewer steps. That's optimization.")
  },
  {
    id:"final", name:tr("Final challenge"), title:tr("One program, two boards"), mode:"final",
    start:10, goal:4, walls:[12,9], second:{goal:9,walls:[13]},
    intro:tr("Write the body of step(). The robot calls it four times on each board. Use move(), up() and if (wall()) { up(); } to check for a pit on the right. Write each command or complete condition on its own line."),
    hint:tr("Check the cell on the right. Move up if there is a pit. Put move(); on the next line so it always runs."),
    win:tr("Robot world complete! Next, experiment with colors and hunt for bugs.")
  },
  {
    id:"color", name:tr("Color"), world:tr("Sandbox"), title:tr("Make a copy"),
    intro:tr("Change the size and color values. Watch what happens."),
    hint:tr("The sample's diameter is 70% of the circle. Match its color too."),
    win:tr("size stores a number. color stores text. These named values are variables."),
    mode:"orbs"
  },
  {
    id:"charge", name:tr("Charge"), mode:"charge", title:tr("Light seven lights"),
    intro:tr("Four lights are on. Choose an operator and a number to light exactly seven."),
    hint:tr("Use + to add lights or − to remove them. How many more lights do you need?"),
    win:tr("4 + 3 gives 7. The original value of start stays the same.")
  },
  {
    id:"rows", name:tr("Rows"), mode:"rows", title:tr("Fill the rectangle"),
    intro:tr("Fill all 12 spaces. Each row has three lights. Adjust the number of rows."),
    hint:tr("Each row holds three lights. How many rows do you need?"),
    win:tr("JavaScript uses * for multiplication. Four rows of three make 12 lights.")
  },
  {
    id:"quotes", name:tr("Quotes"), mode:"string", title:tr("Why 23, not 5?"),
    intro:tr("One of the numbers became text. Change the values to get five lights."),
    hint:tr("Quotes make a number a string. Choose two unquoted values to add them."),
    win:tr("If either value is a string, + joins the values as text. With two numbers, it adds them.")
  },
  {
    id:"power", name:tr("Light"), mode:"boolean", title:tr("Turn on the night light"),
    intro:tr("Turn on the lamp without changing its color or size."),
    hint:tr("false means no, true means yes."),
    win:tr("true and false are the two boolean values. Write them without quotes.")
  },
  {
    id:"pair", name:tr("Pair"), mode:"strict", title:tr("Match the seven"),
    intro:tr("The lamp lights up when both values match. Find a match for the string \"7\"."),
    hint:tr("The === operator checks both value and type. Look for a seven in quotes."),
    win:tr("The number 7 and the string \"7\" look similar, but strict equality distinguishes them.")
  },
  {
    id:"threshold", name:tr("Threshold"), mode:"threshold", title:tr("Light on signal"),
    intro:tr("Each lamp has a different signal. Turn on every lamp with a signal of 5 or more."),
    hint:tr("Compare > with >= on the middle lamp. A signal of exactly 5 should turn it on."),
    win:tr("Testing the boundary distinguishes > from >=. Signals of 4 and 6 alone wouldn't reveal the difference.")
  },
  {
    id:"formula", name:tr("Formula"), mode:"formula", title:tr("Double the light"),
    intro:tr("Write one expression that lights twice as many lamps as the input n on both panels."),
    hint:tr("Use n in the expression. Try multiplying it by 2 or adding it to itself."),
    win:tr("One formula handles different inputs. In Black box, you'll test someone else's doubler.")
  },
  {
    id:"probe", name:tr("Bug"), world:tr("Black box"), title:tr("Break the doubler"),
    intro:tr("The machine should double any number. Find an input that proves it sometimes fails."),
    hint:tr("What happens if you give a number less than zero?"),
    win:tr("You found a counterexample. For a negative number, the machine has lost the sign."),
    mode:"probe"
  },
  {
    id:"test", name:tr("Test"), world:tr("Black box"), title:tr("Turn the bug into a test"),
    intro:tr("Choose an input and its expected output. Your test must pass on the working machine and fail on the broken one."),
    hint:tr("Try a negative number. Double it yourself before checking the machine."),
    win:tr("It's a regression test. If the error comes back, the check will notice it again."),
    mode:"test"
  },
  {
    id:"double", name:tr("Enhancer"), title:tr("Strengthen every signal"), mode:"javascript",
    intro:tr("The function receives a signal n. Fix one line so it always returns twice that number."),
    starter:"function double(n) {\n  return n + 2;\n}",
    fn:"double", tests:[[2,4],[0,0],[-3,-6],[5,10]],
    hint:tr("return sends back the result. Multiply n by 2 instead of adding 2."),
    win:tr("Addition passed the first test by accident. Zero and negative inputs exposed the bug.")
  },
  {
    id:"switchLight", name:tr("Sensor"), title:tr("Calibrate the sensor"), mode:"javascript",
    intro:tr("The lamp should return true at brightness 5 or higher and false below 5."),
    starter:"function glow(level) {\n  return level > 5;\n}",
    fn:"glow", tests:[[4,false],[5,true],[6,true],[0,false]],
    hint:tr("A comparison returns a boolean. Compare > with >=."),
    win:tr("Your check now handles the boundary at 5.")
  },
  {
    id:"powerUp", name:tr("Arrow function"), title:tr("Charge the batteries"), mode:"javascript",
    intro:tr("Increase the charge by one without exceeding 10. Replace the expression after the arrow. The input is an integer from 0 through 10."),
    starter:"const charge = n => n + 1;",
    fn:"charge", tests:[[0,1],[8,9],[9,10],[10,10]],
    hint:tr("In condition ? a : b, a is the result when the condition is true. Try n < 10 ? n + 1 : 10."),
    win:tr("An arrow function without braces returns the value of its expression.")
  },
  {
    id:"echo", name:tr("Echo"), title:tr("Quiet down"), mode:"javascript",
    intro:tr("Return a new array without zeros. Keep negative signals, their order and all duplicates."),
    starter:"function echo(signals) {\n  return signals.filter(n => n > 0);\n}",
    fn:"echo", tests:[[[1,0,3],[1,3]],[[0,-2,-2,1],[-2,-2,1]],[[0,0],[]],[[],[]]],
    hint:tr("filter keeps elements that satisfy the condition. Use !== to exclude zero."),
    win:tr("A negative input distinguishes “not zero” from “greater than zero”.")
  },
  {
    id:"hello", name:tr("Hey"), title:tr("Wake up the satellite"), mode:"hello",
    intro:tr("Send the satellite the word \"Hey\". Type it between the quotes and run the script."),
    hint:tr("Enter Hey with a capital H. The quotes are already there."),
    win:tr("You ran your first statement. In a browser, alert displays a message and waits for you to close it.")
  },
  {
    id:"dialogs", name:tr("Connection"), title:tr("Did the message get through?"), mode:"dialogs",
    intro:tr("Try three outcomes: cancel the prompt, decline to send and confirm sending. The simulator doesn't send real messages."),
    hint:tr("Cancel the first prompt. Then enter a word and decline to send it. Repeat and confirm."),
    win:tr("Canceling prompt returns null. Submitting an empty field returns \"\". confirm returns true or false.")
  },
  {
    id:"strict", name:tr("Typo"), title:tr("Where's the signal gone?"), mode:"javascript",
    intro:tr("Run the code. Strict mode prevents assignment to an undeclared variable. Fix the typo so the function returns one more than the input."),
    starter:"\"use strict\";\nfunction boost(n) {\n  let signal = n;\n  singal = signal + 1;\n  return signal;\n}",
    fn:"boost", tests:[[0,1],[4,5],[-1,0]],
    hint:tr("Compare the names on either side of = on line 4."),
    win:tr("Strict mode caught the typo at assignment. Without it, an ordinary script could create an unintended global variable.")
  },
  {
    id:"convert", name:tr("Numbers"), title:tr("Pulse counter"), mode:"javascript",
    intro:tr("The sensor sends a number as text. Convert it to a number and add one pulse."),
    starter:"function count(text) {\n  return text + 1;\n}",
    fn:"count", tests:[["2",3],["09",10],["0",1],["-3",-2]],
    hint:tr("Number(\"09\") returns 9. Pass text to Number."),
    win:tr("Number(text) converts the input to a number so + adds instead of joining strings.")
  },
  {
    id:"both", name:tr("Gateway"), title:tr("Two keys"), mode:"logic",
    intro:tr("The gate opens only when both keys are active. Choose an operator. The panel shows all four combinations."),
    expression:"a ? b", choices:["||","&&"], inputs:[[false,false],[true,false],[false,true],[true,true]],
    expected:[false,false,false,true],
    hint:tr("|| means at least one key is active. You need both keys, so look for logical AND."),
    win:tr("For boolean inputs, && returns true only when both are true. One active key makes a useful negative test.")
  },
  {
    id:"alarm", name:tr("Alarm"), title:tr("Smoke or heat"), mode:"logic",
    intro:tr("The siren should sound if there's smoke, high heat or both. Choose the right operator."),
    expression:"smoke ? heat", choices:["&&","||"], inputs:[[false,false],[true,false],[false,true],[true,true]],
    expected:[false,true,true,true],
    hint:tr("One signal is enough. Look at the second and third lines."),
    win:tr("|| accepts either signal. Both signals together also give true.")
  },
  {
    id:"invert", name:tr("Inversion"), title:tr("Invert the signal"), mode:"javascript",
    intro:tr("The lamp should come on at night. Return the opposite boolean value."),
    starter:"function lamp(isDay) {\n  return isDay;\n}",
    fn:"lamp", tests:[[true,false],[false,true]],
    hint:tr("Put ! before isDay. For example, !true returns false."),
    win:tr("! reverses a boolean value.")
  },
  {
    id:"defaultPower", name:tr("Zero"), title:tr("Keep quiet"), mode:"logic",
    intro:tr("Default to volume 5 if the setting is missing. Keep zero because it means silence."),
    expression:"volume ? 5", choices:["||","??"], inputs:[[0,5],[null,5],[undefined,5],[3,5]],
    expected:[0,5,5,3],
    hint:tr("|| would replace 0. The ?? operator uses a default only for null and undefined."),
    win:tr("Zero is a valid setting. The ?? operator distinguishes it from a missing value.")
  },
  {
    id:"channels", name:tr("Channels"), title:tr("Mixed-up colors"), mode:"javascript",
    intro:tr("Channel 1 should be red, channel 2 blue and all others off. Run the remote and fix one case label. The sensor sends numbers."),
    starter:"function light(n) {\n  switch (n) {\n    case 1: return 'red';\n    case '2': return 'blue';\n    default: return 'off';\n  }\n}",
    fn:"light", tests:[[1,"red"],[2,"blue"],[3,"off"],[0,"off"]],
    hint:tr("switch uses strict equality. The number 2 doesn't match the string '2'."),
    win:tr("The label case 2 matches the number 2. If nothing matches, default runs.")
  },
  {
    id:"functionValue", name:tr("Remote"), title:tr("Memory button"), mode:"javascript",
    intro:tr("Store the function itself in press, not the result of calling it. Fix the const declaration so the button doubles its input."),
    starter:"function button(n) {\n  const press = function(x) {\n    return x * 2;\n  }(3);\n  return press(n);\n}",
    fn:"button", tests:[[3,6],[0,0],[7,14]],
    hint:tr("Remove (3) after the closing brace. The code already calls press(n) below."),
    win:tr("You can store a function as a value and call it later. Parentheses after the function call it immediately.")
  },
  {
    id:"beacon", name:tr("Final challenge"), title:tr("Lighthouse on autopilot"), mode:"javascript",
    intro:tr("The sensor sends the charge as a string or null. Use 5 for null. Write the function body to return true for a charge of 3 or more and false otherwise."),
    starter:"function beacon(raw) {\n  // Your code\n}",
    fn:"beacon", tests:[[null,true],["0",false],["2",false],["3",true],["10",true]],
    hint:tr("Choose the value with raw ?? 5, convert it with Number and compare it with 3."),
    win:tr("The beacon handles both the boundary and a missing signal. Explain to your mentor what a test with only \"10\" would miss.")
  }
];

const worlds = [
  {title:tr("Robot"), engine:"robot", description:tr("From the first step to your program"),
    ids:["step","route","loop","repair","limit","repeat","sensor","dive","blank","code","shorten","final"]},
  {title:tr("Sandbox"), engine:"sandbox", description:tr("Experiments with variables, types and operators"),
    ids:["color","charge","rows","quotes","power","pair","threshold","formula"]},
  {title:tr("Black box"), engine:"machine", description:tr("Finding bugs and writing your first automated test"), requires:["color"], ids:["probe","test"]},
  {title:tr("Code Studio"), engine:"studio", description:tr("Write JavaScript and test it with different inputs"),
    requires:["formula"], ids:["double","switchLight","powerUp","echo"]},
  {title:tr("Comms station"), engine:"station", description:tr("JavaScript basics: from your first message to autopilot"),
    ids:["hello","dialogs","strict","convert","both","alarm","invert","defaultPower","channels","functionValue","beacon"]}
];
const skills = [
  [tr("Algorithms"), ["step","route","limit"], "Grammar_and_types",
    tr("In a checkout test, add a product before opening the cart. Changing the order of commands changes the scenario.")],
  [tr("Loops"), ["loop","repeat"], "Loops_and_iteration",
    tr("Use a loop to check each button label in a list. Make sure the list isn't empty first.")],
  [tr("Conditions and functions"), ["sensor","dive","final","double","powerUp","functionValue","channels"], "Functions",
    tr("Put the sign-in steps in a login(user) function so you can test the same scenario with different roles.")],
  [tr("Reading and writing code"), ["blank","code"], "Grammar_and_types",
    tr("Read the test from top to bottom. Set up the expected state before clicking a button.")],
  [tr("Debugging and optimization"), ["repair","shorten"], "Control_flow_and_error_handling",
    tr("Reproduce the failure, change one step and run the same test again. That makes the cause easier to explain.")],
  [tr("Variables and types"), ["color","quotes","power","strict","convert"], "Grammar_and_types",
    tr("The number field in the form can return the string \"2\". Before adding, check its type and convert the value to a number.")],
  [tr("Arithmetic"), ["charge","rows","formula"], "Expressions_and_operators",
    tr("Check the final cost by independent calculation: price per unit × quantity.")],
  [tr("Comparisons"), ["pair","threshold","switchLight"], "Expressions_and_operators",
    tr("If free shipping starts at $50, test $49, $50 and $51.")],
  [tr("Testing"), ["probe","test"], "Functions",
    tr("Check that the test fails on a known bug as well as passing on the fixed version.")],
  [tr("Arrays"), ["echo"], "Indexed_collections",
    tr("Use filter to find records with errors and assert that the result is empty. A failure will show the problem records.")],
  [tr("Dialogs"), ["hello","dialogs"], "Grammar_and_types",
    tr("Register the dialog handler before clicking the button. Test cancellation, empty input and confirmation separately.")],
  [tr("Logic and default values"), ["both","alarm","invert","defaultPower","beacon"], "Expressions_and_operators",
    tr("Test three settings: a missing value, zero and a nonzero number.")]
];
const badges = [
  ["step","★",tr("First step"),tr("Collect your first star")],
  ["repair","⚙",tr("Mechanic"),tr("Fix someone else's route")],
  ["final","⌘",tr("Pilot"),tr("Complete two boards with one program")],
  ["color","◉",tr("Colorist"),tr("Recreate the sample in the sandbox")],
  ["formula","×",tr("Lighting technician"),tr("Double the light with one formula")],
  ["probe","⌕",tr("Detective"),tr("Find the bug in the doubler")],
  ["test","✓",tr("QA engineer"),tr("Catch a bug with an automated test")],
  ["echo","{}",tr("Code writer"),tr("Complete every studio task")],
  ["beacon","✦",tr("Communications officer"),tr("Launch the beacon on autopilot")]
];

