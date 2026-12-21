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
    intro:tr("Launch someone else's route. Press the wrong arrow to turn it."),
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
    id:"sensor", name:tr("Sensor"), title:tr("And if there's a hole ahead?"), mode:"sensor",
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
    win:tr("The result is the same and there are fewer steps. It's optimization.")
  },
  {
    id:"final", name:tr("Final challenge"), title:tr("One code, two fields"), mode:"final",
    start:10, goal:4, walls:[12,9], second:{goal:9,walls:[13]},
    intro:tr("Write the body of step(). The robot calls it four times on each board. Use move(), up() and if (wall()) { up(); } to check for a pit on the right. Write each command or complete condition on its own line."),
    hint:tr("Check the cell on the right. Move up if there is a pit. Put move(); on the next line so it always runs."),
    win:tr("Robot world complete! Next, experiment with colors and hunt for bugs.")
  },
  {
    id:"color", name:tr("Colour"), world:tr("Sandbox"), title:tr("Make a copy"),
    intro:tr("Change the size and color values. Watch what happens."),
    hint:tr("Diameter of the sample — 70% circle. Compare the color."),
    win:tr("size stores a number. color stores text. These named values are variables."),
    mode:"orbs"
  },
  {
    id:"charge", name:tr("Charge"), mode:"charge", title:tr("Light seven lights"),
    intro:tr("Four lamps are burning. Choose a sign and a number to light up exactly seven."),
    hint:tr("Use + to add lights or − to remove them. How many more lights do you need?"),
    win:tr("4 + 3 gives 7. The original value of start stays the same.")
  },
  {
    id:"rows", name:tr("Rows"), mode:"rows", title:tr("Gather a rectangle"),
    intro:tr("Fill all 12 spaces. Each row has three lights. Adjust the number of rows."),
    hint:tr("Three lamps in a row. How many times do you need to take three?"),
    win:tr("JavaScript uses * for multiplication. Four rows of three make 12 lights.")
  },
  {
    id:"quotes", name:tr("Quotations"), mode:"string", title:tr("Why 23, not 5?"),
    intro:tr("One of the numbers became text. Change the values to get five lights."),
    hint:tr("Quotes turn a number into a string. For addition, both buttons must be without quotes."),
    win:tr("If either value is a string, + joins the values as text. With two numbers, it adds them.")
  },
  {
    id:"power", name:tr("Light"), mode:"boolean", title:tr("Turn on the night light"),
    intro:tr("Switch the lamp's power. Color and size do not need to be touched."),
    hint:tr("false means no, true means yes."),
    win:tr("true and false are the two boolean values. Write them without quotes.")
  },
  {
    id:"pair", name:tr("Couple"), mode:"strict", title:tr("Twin of seven"),
    intro:tr("The lamp lights up if both values match. Put a couple on the line «7»."),
    hint:tr("Operator === checks both the value and the type. Find seven in quote marks."),
    win:tr("Number 7 line \"7\" They look similar, but a strict comparison distinguishes them.")
  },
  {
    id:"threshold", name:tr("Thread"), mode:"threshold", title:tr("Light on signal"),
    intro:tr("The signal under each lamp is different. Light all the lights with the signal from 5 inclusively."),
    hint:tr("Comparison > and >= middle-lamp. Signal's flat 5 It should also be included."),
    win:tr("Border checks are different > from >=. One signal 4 and 6 would not be enough.")
  },
  {
    id:"formula", name:tr("Formula"), mode:"formula", title:tr("Double the light"),
    intro:tr("Write one expression for both panels. Let the lights be twice as large as the input number n."),
    hint:tr("Use it n numeral. Try multiplying n on 2 Or add it to yourself."),
    win:tr("One formula works with different data. In the “Black Box” you have to check someone else’s double.")
  },
  {
    id:"probe", name:tr("bug"), world:tr("Black box"), title:tr("Break the double"),
    intro:tr("The machine must multiply any number by 2. Find an example where she's wrong."),
    hint:tr("What happens if you give a number less than zero?"),
    win:tr("You found a counterexample. For a negative number, the machine has lost the sign."),
    mode:"probe"
  },
  {
    id:"test", name:tr("Test"), world:tr("Black box"), title:tr("Catch the bug with the code"),
    intro:tr("Choose an input and its expected output. Your test must pass on the working machine and fail on the broken one."),
    hint:tr("Take a negative number. The expected answer is entry × 2, Even if the machine says otherwise."),
    win:tr("It's a regression test. If the error comes back, the check will notice it again."),
    mode:"test"
  },
  {
    id:"double", name:tr("Enhancer"), title:tr("Strengthen every signal"), mode:"javascript",
    intro:tr("Signal n function. Correct one line so that it always leaves a double number."),
    starter:"function double(n) {\n  return n + 2;\n}",
    fn:"double", tests:[[2,4],[0,0],[-3,-6],[5,10]],
    hint:tr("return giveaway. Instead of adding twos, multiply n on 2."),
    win:tr("Addition passed the first test by accident. Zero and Negative Numbers Helped Check the Rule.")
  },
  {
    id:"switchLight", name:tr("Sensor"), title:tr("Calibrate the sensor"), mode:"javascript",
    intro:tr("When bright, 5 Inclusively, the lamp should return true. With less brightness — false."),
    starter:"function glow(level) {\n  return level > 5;\n}",
    fn:"glow", tests:[[4,false],[5,true],[6,true],[0,false]],
    hint:tr("The comparison itself returns the logical value. Check the difference between > and >=."),
    win:tr("On the border 5 Your check-up is now in progress.")
  },
  {
    id:"powerUp", name:tr("Shooter"), title:tr("Charge the batteries"), mode:"javascript",
    intro:tr("Increase the charge by one, but not higher 10. Replace the expression after the arrow. Entrance is an integer from 0 before 10."),
    starter:"const charge = n => n + 1;",
    fn:"charge", tests:[[0,1],[8,9],[9,10],[10,10]],
    hint:tr("The record is a condition ? a : b the first result is selected when true. Try it n < 10 ? n + 1 : 10."),
    win:tr("The arrow function without brackets returns the expression value.")
  },
  {
    id:"echo", name:tr("Echo"), title:tr("Quiet down"), mode:"javascript",
    intro:tr("Bring back a new array without zeros. Keep negative signals, order, and repetitions."),
    starter:"function echo(signals) {\n  return signals.filter(n => n > 0);\n}",
    fn:"echo", tests:[[[1,0,3],[1,3]],[[0,-2,-2,1],[-2,-2,1]],[[0,0],[]],[[],[]]],
    hint:tr("filter It leaves elements for which the condition is true. Use it !== zero-out."),
    win:tr("One example with negative signals distinguished “not zero” from “greater than zero”».")
  },
  {
    id:"hello", name:tr("Hey"), title:tr("Wake up the satellite"), mode:"hello",
    intro:tr("Give the satellite the word \"hello.\". Dial it between quotation marks and run the script."),
    hint:tr("Enter Hello with a capital letter. The quotation marks are already standing."),
    win:tr("You ran the first manual. alert It displays the line and waits for the user to close the window.")
  },
  {
    id:"dialogs", name:tr("Connection"), title:tr("There's contact?"), mode:"dialogs",
    intro:tr("Explore the three outcomes of the dialogue: cancellation of input, refusal to send, and successful transfer. No real messages are a simulator."),
    hint:tr("Cancel first prompt. Then enter any word and refuse to confirm. Repeat and agree."),
    win:tr("Cancellation prompt return null, line-in \"\". Aah confirm always return true or false.")
  },
  {
    id:"strict", name:tr("Misprint"), title:tr("Where's the signal gone?"), mode:"javascript",
    intro:tr("Run the code. In strict mode, you can not assign the value of an undeclared variable. Find the typo and return the number one more than the input."),
    starter:"\"use strict\";\nfunction boost(n) {\n  let signal = n;\n  singal = signal + 1;\n  return signal;\n}",
    fn:"boost", tests:[[0,1],[4,5],[-1,0]],
    hint:tr("Letter the names to the left and right of the sign = fourth-line."),
    win:tr("Strict regime helped catch a typo at the time of assignment. Without it, a random global variable could appear in a normal script.")
  },
  {
    id:"convert", name:tr("Figures"), title:tr("Pulse counter"), mode:"javascript",
    intro:tr("The sensor transmits the number in text. Convert text to a number and add one impulse."),
    starter:"function count(text) {\n  return text + 1;\n}",
    fn:"count", tests:[["2",3],["09",10],["0",1],["-3",-2]],
    hint:tr("Number(\"09\") return 9. Pass it in Number variable text."),
    win:tr("First Number(text) Turns the input into a number, then + add up.")
  },
  {
    id:"both", name:tr("Gateway"), title:tr("Two keys"), mode:"logic",
    intro:tr("The gateway opens only with two active keys. Choose an operator. All four combinations are immediately visible on the panel."),
    expression:"a ? b", choices:["||","&&"], inputs:[[false,false],[true,false],[false,true],[true,true]],
    expected:[false,false,false,true],
    hint:tr("|| It means \"at least one.\". For the two required keys, \"and\"»."),
    win:tr("For logical values && giver true only two times true. One Active Key – A Useful Negative Check.")
  },
  {
    id:"alarm", name:tr("Anxiety"), title:tr("Smoke or heat"), mode:"logic",
    intro:tr("The siren should go off if there is smoke, high fever, or both. Pick up a cameraman."),
    expression:"smoke ? heat", choices:["&&","||"], inputs:[[false,false],[true,false],[false,true],[true,true]],
    expected:[false,true,true,true],
    hint:tr("One signal is enough. Look at the second and third lines."),
    win:tr("|| combine alternatives. Two signals at the same time, too true.")
  },
  {
    id:"invert", name:tr("Inversion"), title:tr("Turn the signal over"), mode:"javascript",
    intro:tr("The lamp should burn when it is not light. Return the opposite logical meaning."),
    starter:"function lamp(isDay) {\n  return isDay;\n}",
    fn:"lamp", tests:[[true,false],[false,true]],
    hint:tr("Add a sign! beforehand isDay. For example,, !true giver false."),
    win:tr("! It changes the logical meaning to the opposite.")
  },
  {
    id:"defaultPower", name:tr("Zero"), title:tr("Keep quiet"), mode:"logic",
    intro:tr("If the volume is not set, turn on the level 5. But zero is deliberate silence. Save her."),
    expression:"volume ? 5", choices:["||","??"], inputs:[[0,5],[null,5],[undefined,5],[3,5]],
    expected:[0,5,5,3],
    hint:tr("|| replace 0. Operator? Provides a reserve value only for null and undefined."),
    win:tr("Zero is the allowable setting. ? It distinguishes it from the missing meaning.")
  },
  {
    id:"channels", name:tr("Channels"), title:tr("Remote mixed colors"), mode:"javascript",
    intro:tr("Canal 1 — red, channel 2 — blue, others — off. Run the remote and fix one tag case. Sensor transmits numbers."),
    starter:"function light(n) {\n  switch (n) {\n    case 1: return 'red';\n    case '2': return 'blue';\n    default: return 'off';\n  }\n}",
    fn:"light", tests:[[1,"red"],[2,"blue"],[3,"off"],[0,"off"]],
    hint:tr("switch compare. Number 2 lineless '2'."),
    win:tr("case 2 coincidental 2. If there is no match, it works default.")
  },
  {
    id:"functionValue", name:tr("remote"), title:tr("Memory button"), mode:"javascript",
    intro:tr("In the variable press The function should be stored, not the result of its call. Correct the line with const. The button must double the entrance."),
    starter:"function button(n) {\n  const press = function(x) {\n    return x * 2;\n  }(3);\n  return press(n);\n}",
    fn:"button", tests:[[3,6],[0,0],[7,14]],
    hint:tr("Delete (3) post-bracket. A challenge press(n) already eating down."),
    win:tr("The function can be stored as a value and called later. Brackets after the function start it immediately.")
  },
  {
    id:"beacon", name:tr("Final challenge"), title:tr("Lighthouse on autopilot"), mode:"javascript",
    intro:tr("The sensor sends a charge by a string or null. Primary null take it 5. Verney true charge-off 3, otherwise false. Write the body function."),
    starter:"function beacon(raw) {\n  // Your code\n}",
    fn:"beacon", tests:[[null,true],["0",false],["2",false],["3",true],["10",true]],
    hint:tr("First, choose the value through raw ?? 5. Turn it into a number through Number and return the result of the comparison with 3."),
    win:tr("The lighthouse works even at the border and at the missing signal. For the mentor: explain why the test is only charged «10» miss out.")
  }
];

const worlds = [
  {title:tr("Robot"), engine:"robot", description:tr("From the first step to your program"),
    ids:["step","route","loop","repair","limit","repeat","sensor","dive","blank","code","shorten","final"]},
  {title:tr("Sandbox"), engine:"sandbox", description:tr("Experiments with variables, types and operators"),
    ids:["color","charge","rows","quotes","power","pair","threshold","formula"]},
  {title:tr("Black box"), engine:"machine", description:tr("Finding Errors and First Auto Test"), requires:["color"], ids:["probe","test"]},
  {title:tr("Code Studio"), engine:"studio", description:tr("Write JavaScript And check it with different data"),
    requires:["formula"], ids:["double","switchLight","powerUp","echo"]},
  {title:tr("Comms station"), engine:"station", description:tr("Basics JS: from first message to autopilot"),
    ids:["hello","dialogs","strict","convert","both","alarm","invert","defaultPower","channels","functionValue","beacon"]}
];
const skills = [
  [tr("The algorithms"), ["step","route","limit"], "Grammar_and_types",
    tr("In the checkout test, first add the product, then open the basket. Reshuffling teams will change the script.")],
  [tr("Cycles"), ["loop","repeat"], "Loops_and_iteration",
    tr("One cycle can verify the signature of each button in the list. Make sure the list itself is not empty.")],
  [tr("Conditions and functions"), ["sensor","dive","final","double","powerUp","functionValue","channels"], "Functions",
    tr("Sign in to the application as a function login(user). Then one scenario can be tested for different roles.")],
  [tr("Reading and writing code"), ["blank","code"], "Grammar_and_types",
    tr("Read the test from top to bottom. Before pressing the button, prepare her condition.")],
  [tr("Debugging and optimization"), ["repair","shorten"], "Control_flow_and_error_handling",
    tr("Repeat the fall, change one step and run the same test again. It's easier to explain why.")],
  [tr("Variables and types"), ["color","quotes","power","strict","convert"], "Grammar_and_types",
    tr("The number field in the form can return the string \"2\". Before adding, check its type and convert the value to a number.")],
  [tr("Arithmetic"), ["charge","rows","formula"], "Expressions_and_operators",
    tr("Check the final cost by independent calculation: price per unit × quantity.")],
  [tr("Comparisons"), ["pair","threshold","switchLight"], "Expressions_and_operators",
    tr("If free shipping starts with $50, check in $49, $50 and $51.")],
  [tr("Testing"), ["probe","test"], "Functions",
    tr("Check that the test falls on versions with a known error, and not only passes on the corrected version.")],
  [tr("Arrays"), ["echo"], "Indexed_collections",
    tr("Select the records with errors through filter And make sure the list's empty. If it fails, it will show problematic records.")],
  [tr("Dialogues"), ["hello","dialogs"], "Grammar_and_types",
    tr("In the browser test, process the dialogue before pressing the button. Check separately the refusal, empty input and confirmation.")],
  [tr("Logic and default values"), ["both","alarm","invert","defaultPower","beacon"], "Expressions_and_operators",
    tr("When checking the settings, compare three cases: the value is not set, a zero is set, a normal number is set.")]
];
const badges = [
  ["step","★",tr("First step"),tr("To collect the first star")],
  ["repair","⚙",tr("Mechanic"),tr("Fixing someone else's route")],
  ["final","⌘",tr("Pilot"),tr("Go through two fields with one program")],
  ["color","◉",tr("Colorist"),tr("Recreate the sample in the sandbox")],
  ["formula","×",tr("Lighting technician"),tr("Double the light with one formula")],
  ["probe","⌕",tr("Detective"),tr("Find the double-double error")],
  ["test","✓",tr("Engineer QA"),tr("Catch a mistake with an autotest")],
  ["echo","{}",tr("Code writer"),tr("Complete all the tasks of the studio")],
  ["beacon","✦",tr("Communicationsman"),tr("Launch the beacon on autopilot")]
];

