"use strict";

// Before the functions module, the learner writes statements, not a test harness.
function statementTask(names,result,starter) {
  return {
    starter,fn:"solve",
    wrap:code=>`function solve([${names.join(", ")}]) {\n${code}\nreturn ${result};\n}`,
    caseLabel:(inputs,value)=>`${names.map((key,i)=>`${key} = ${JSON.stringify(inputs[i])}`).join(", ")}\n→ ${result} = ${JSON.stringify(value)}`
  };
}

// The project contract rounds the discounted subtotal before comparing it with $100.
function subtotalCents(amount,vip) {
  const cents = Math.round(amount*100);
  return vip ? Math.floor((cents*85+50)/100) : cents;
}

function checkoutExpected(amount,vip) {
  if (amount<0) return null;
  const discounted = subtotalCents(amount,vip);
  return (discounted+(discounted<10000 ? 1000 : 0))/100;
}

const foundationPlanets = [
  {
    title:tr("Arithmetic"),icon:"%",guide:"Expressions_and_operators",
    description:tr("Reconstruct a receipt and tell a percentage from a fixed discount."),
    example:tr("A 10% discount and a $10 coupon look identical on a $100 cart. Change the price."),
    items:[
      {
        id:"math-trace",topic:"operators",name:tr("Experiment"),title:tr("One fee per shipment"),
        intro:tr("Use * for multiplication and / for division. They run before + and -. Parentheses override that order. Trace the bill: three tickets, one booking fee, two travelers splitting the cost."),
        lines:[["const price = 12;","price",12],["const tickets = 3;","tickets",3],["const bill = price * tickets + 4;","bill",40],["const share = bill / 2;","share",20]],
        hint:tr("Multiply first. Add $4 only once, then divide by two."),
        win:tr("Each traveler pays $20. Moving the fee inside the multiplication would charge it three times.")
      },
      {
        id:"math-predict",topic:"operators",name:tr("Prediction"),title:tr("The last crate"),
        intro:tr("The % operator returns the remainder, not a percentage. Each full crate holds six sensors. How many sensors are left over?"),
        predict:true,sample:"const sensors = 29;\nreturn sensors % 6;",options:[4,5,6],
        hint:tr("Four full crates hold 24 sensors."),
        win:tr("29 = 4 × 6 + 5. An exact multiple leaves zero.")
      },
      {
        id:"math-probe",topic:"operators",name:tr("Test design"),title:tr("A misleading $100 test"),
        intro:tr("Take 10% off the price, then add $5 shipping. Pick one price that exposes both mistakes: subtracting $10 and discounting shipping."),
        interact:bugRadar,inputs:[50,100,150],budget:1,expected:p=>p-p*10/100+5,
        bugs:[["price - 10 + 5",p=>p-10+5],["(price + 5) * 0.9",p=>(p+5)*0.9]],
        hint:tr("Choose a price where 10% is not $10."),
        win:tr("A test can pass because of the data rather than the code.")
      },
      {
        id:"math-bill",topic:"operators",name:tr("Practice"),title:tr("Incident 03 · Coupon scope"),
        intro:tr("Declare total. Apply the percentage off to all units of price, then add fee once. All inputs are numbers. For 20% off, subtract subtotal * 20 / 100."),
        ...statementTask(["price","units","off","fee"],"total","const total = (price + fee) * units - off;"),
        tests:[[[25,4,20,5],85],[[40,2,10,0],72],[[50,1,100,8],8],[[7,3,0,2],23]],
        extraCase:()=>{
          const units = 2+Math.floor(Math.random()*12);
          return [[20,units,25,3],15*units+3];
        },
        hint:tr("Compute subtotal first. Shipping is never discounted."),
        win:tr("Even a 100% coupon leaves the delivery fee."),
        discuss:tr("Which input catches charging shipping once per unit?")
      }
    ]
  },
  {
    title:tr("Comparisons"),icon:"≠",guide:"Expressions_and_operators",
    description:tr("Test equality, data types and inclusive boundaries."),
    example:tr("Test a $50 minimum at $49.99, $50 and $50.01."),
    items:[
      {
        id:"compare-equal",topic:"comparison",name:tr("Prediction"),title:tr("A status code in disguise"),
        intro:tr("A comparison produces true or false. === requires the same type and value. == can convert types. A response must contain the number 200. Will this check pass?"),
        sample:'const status = "200";\nreturn status === 200;',predict:true,options:[true,false],
        hint:tr("The quotation marks matter to ===."),
        win:tr("The text \"200\" is not the number 200. A loose comparison would mask the contract violation.")
      },
      {
        id:"compare-order",topic:"comparison",name:tr("Prediction"),title:tr("Page 10 before page 2"),
        intro:tr("When both sides are strings, < and > compare character by character. For numbers they compare magnitude. Predict the result before converting the page numbers."),
        sample:'return "10" < "2";',predict:true,options:[true,false],
        hint:tr("The first different characters are 1 and 2."),
        win:tr("The text comparison is true. Number(\"10\") < Number(\"2\") is false.")
      },
      {
        id:"compare-edge",topic:"comparison",name:tr("Test design"),title:tr("Exactly at the limit"),
        intro:tr("A parcel may weigh at most 20 kg. <= includes the limit. Pick two inputs that catch a strict cutoff and a scale that accepts 21 kg."),
        interact:bugRadar,inputs:[0,19,20,21,22],budget:2,expected:x=>x<=20,
        bugs:[["kg < 20",x=>x<20],["kg <= 21",x=>x<=21]],
        hint:tr("Try the last valid integer and the first invalid one."),
        win:tr("20 catches a rejected valid parcel. 21 catches an accepted overweight parcel.")
      },
      {
        id:"compare-stock",topic:"comparison",name:tr("Practice"),title:tr("Incident 04 · Last seat"),
        intro:tr("Declare available as a boolean. A reservation succeeds when the seats left are at least the requested quantity. Both fields contain numeric text. >= includes equality."),
        ...statementTask(["left","requested"],"available","const available = left > requested;"),
        tests:[[["2","2"],true],[["10","3"],true],[["4","12"],false],[["0","1"],false]],
        extraCase:()=>{
          const n = String(11+Math.floor(Math.random()*80));
          return [[n,n],true];
        },
        hint:tr("Convert both fields, then include the exact match."),
        win:tr("The last seat can be booked, but four seats cannot cover twelve requests.")
      }
    ]
  },
  {
    title:tr("Boolean logic"),icon:"∧",guide:"Expressions_and_operators",
    description:tr("Combine eligibility rules and find missing test combinations."),
    example:tr("Change one flag at a time while keeping the other flags fixed."),
    items:[
      {
        id:"logic-both",topic:"logical-operators",name:tr("Prediction"),title:tr("Paid but cancelled"),
        intro:tr("For booleans, && requires both sides to be true. ! reverses a boolean. Can this parcel ship?"),
        sample:"const paid = true;\nconst cancelled = true;\nreturn paid && !cancelled;",predict:true,options:[true,false],
        hint:tr("Evaluate !cancelled first."),
        win:tr("Payment is not enough. The cancellation blocks dispatch.")
      },
      {
        id:"logic-either",topic:"logical-operators",name:tr("Prediction"),title:tr("The priority lane"),
        intro:tr("|| needs at least one true side. && runs before ||. Does this expression accidentally give a suspended VIP access?"),
        sample:"const vip = true;\nconst crew = false;\nconst suspended = true;\nreturn vip || crew && !suspended;",predict:true,options:[true,false],
        hint:tr("Only the crew branch checks suspension."),
        win:tr("Group the alternatives: (vip || crew) && !suspended.")
      },
      {
        id:"logic-probe",topic:"logical-operators",name:tr("Test design"),title:tr("Two flags, two blind spots"),
        intro:tr("Each pair shows paid, then verified. Both must be true. Find two cases that expose implementations checking only one flag."),
        interact:bugRadar,inputs:[[true,true],[false,false],[true,false],[false,true]],budget:2,
        expected:([paid,verified])=>paid&&verified,bugs:[["paid",([p])=>p],["verified",([,v])=>v]],
        hint:tr("Make the flags disagree in both directions."),
        win:tr("Testing only matching flags would miss both defects.")
      },
      {
        id:"logic-default",topic:"nullish-coalescing-operator",name:tr("Review AI code"),title:tr("The vanishing zero"),
        intro:tr("A courier quotes $0 for pickup. The AI used ||, which replaces zero as well as missing values. Use ?? to apply the $7 fallback only for null or undefined. Which line preserves free pickup?"),
        sample:"const quote = 0;\nconst fee = quote || 7;",
        options:["const fee = quote || 7;","const fee = quote ?? 7;","const fee = 7 ?? quote;"],
        answer:1,misses:[tr("Zero is falsy, so || selects 7."),"",tr("The left side already has a value: 7.")],
        hint:tr("Put the value being checked to the left of ??."),
        win:tr("Test zero separately from a missing price. They represent different business decisions.")
      },
      {
        id:"logic-access",topic:"logical-operators",name:tr("Practice"),title:tr("Incident 05 · Boarding pass"),
        intro:tr("Declare board. A passenger needs a ticket or a crew badge. A blocked passenger must never board, even if both credentials are present."),
        ...statementTask(["ticket","badge","blocked"],"board","const board = ticket || badge && !blocked;"),
        tests:[[[true,false,true],false],[[false,true,false],true],[[false,false,false],false],[[true,true,true],false],[[true,false,false],true],[[false,true,true],false],[[true,true,false],true],[[false,false,true],false]],
        hint:tr("Put the alternatives in parentheses. Apply the block to the entire group."),
        win:tr("All eight combinations of three boolean flags agree with the rule."),
        discuss:tr("Which single test would disprove the original expression?")
      }
    ]
  },
  {
    title:tr("Decisions"),icon:"⑂",guide:"Control_flow_and_error_handling",
    description:tr("Choose a branch and test overlapping rules."),
    example:tr("Check which message wins when an order is both late and cancelled."),
    items:[
      {
        id:"branch-order",topic:"ifelse",name:tr("Prediction"),title:tr("A shadowed refund"),
        intro:tr("if runs its block when the condition is true. else if tries the next rule only if the first failed. else is the fallback. What refund does a 12-hour delay get?"),
        sample:"const hours = 12;\nlet refund;\nif (hours >= 2) refund = 10;\nelse if (hours >= 8) refund = 40;\nelse refund = 0;\nreturn refund;",predict:true,options:[40,10,0],
        hint:tr("Stop at the first matching branch."),
        win:tr("Every delay of eight hours also exceeds two hours. Check the higher threshold first.")
      },
      {
        id:"branch-short",topic:"ifelse",name:tr("Prediction"),title:tr("A one-line fee"),
        intro:tr("condition ? yes : no selects one value. A passenger gets free delivery with a pass or a cart of at least $50. Predict the fee."),
        sample:"const pass = false;\nconst cart = 50;\nreturn pass || cart >= 50 ? 0 : 7;",predict:true,options:[7,0,50],
        hint:tr("Evaluate the full condition to the left of ?."),
        win:tr("The cart qualifies even without a pass.")
      },
      {
        id:"branch-switch",topic:"switch",name:tr("Prediction"),title:tr("Two labels on one box"),
        intro:tr("switch finds a matching case using strict equality. Without break, execution continues into the next case. default handles unknown codes. What fee does this code actually charge?"),
        sample:'const zone = "A";\nlet fee = 0;\nswitch (zone) {\n  case "A": fee = 4;\n  case "B": fee = 9; break;\n  default: fee = 20;\n}\nreturn fee;',predict:true,options:[4,9,20],
        hint:tr("Follow the lines after case A until the first break."),
        win:tr("The second assignment overwrites 4. A break after the first assignment fixes the leak.")
      },
      {
        id:"branch-refund",topic:"ifelse",name:tr("Practice"),title:tr("Incident 06 · Refund policy"),
        intro:tr("Set refund in dollars. A cancelled flight always pays $80. Otherwise a delay of at least eight hours pays $40, at least two pays $10, and a shorter delay pays nothing."),
        ...statementTask(["hours","cancelled"],"refund","let refund = 0;\nif (hours >= 2) refund = 10;\nif (cancelled) refund = 80;\nif (hours >= 8) refund = 40;"),
        tests:[[[0,false],0],[[2,false],10],[[7,false],10],[[8,false],40],[[0,true],80],[[12,true],80]],
        extraCase:()=>[[8+Math.floor(Math.random()*60),true],80],
        hint:tr("Start with cancellation. Use else if so later rules cannot overwrite it."),
        win:tr("The result now follows the priority of the rules, even when several match.")
      }
    ]
  },
  {
    title:tr("Loops"),icon:"↻",guide:"Loops_and_iteration",
    description:tr("Trace repeated actions, retries and stopping conditions."),
    example:tr("A retry limit counts extra attempts, not the original request."),
    items:[
      {
        id:"loop-retry",topic:"while-for",name:tr("Prediction"),title:tr("Three retries, how many calls?"),
        intro:tr("while checks its condition before each pass. The braces group the repeated lines. Each retry adds one call and spends one retry. Count the initial call too."),
        sample:"let calls = 1;\nlet retries = 3;\nwhile (retries > 0) {\n  calls = calls + 1;\n  retries = retries - 1;\n}\nreturn calls;",predict:true,options:[3,4,5],
        hint:tr("Write down calls and retries after each pass."),
        win:tr("One original call plus three retries makes four calls. Without the decrement the loop would not stop.")
      },
      {
        id:"loop-skip",topic:"while-for",name:tr("Prediction"),title:tr("A missing scan"),
        intro:tr("for runs setup once, checks the condition before each pass and updates i afterward. i++ adds one. continue skips the rest of this pass; break exits the loop. Count the scans."),
        sample:"let scans = 0;\nfor (let i = 1; i <= 6; i++) {\n  if (i === 2) continue;\n  if (i === 5) break;\n  scans++;\n}\nreturn scans;",predict:true,options:[3,4,5],
        hint:tr("Cross out 2. Stop before scanning 5."),
        win:tr("Only items 1, 3 and 4 reached scans++.")
      },
      {
        id:"loop-probe",topic:"while-for",name:tr("Test design"),title:tr("The phantom request"),
        intro:tr("A queue with n jobs must send exactly n requests. One worker always sends at least one request. Another skips the final job on nonempty queues. Catch both with two tests."),
        interact:bugRadar,inputs:[0,1,2,5],budget:2,expected:n=>n,
        bugs:[["n === 0 ? 1 : n",n=>n===0?1:n],["n > 0 ? n - 1 : 0",n=>n>0?n-1:0]],
        hint:tr("Include the empty queue and one nonempty queue."),
        win:tr("Zero iterations is a separate behavior worth testing.")
      },
      {
        id:"loop-count",topic:"while-for",name:tr("Practice"),title:tr("Incident 07 · Quarantined parcels"),
        intro:tr("Parcels are numbered 1 through n. Every third parcel is quarantined. Count shipped parcels, including the last eligible one. The queue can be empty."),
        ...statementTask(["n"],"shipped","let shipped = 0;\nfor (let i = 1; i < n; i++) {\n  shipped++;\n}"),
        tests:[[[0],0],[[1],1],[[2],2],[[3],2],[[4],3],[[9],6],[[10],7]],
        extraCase:()=>{
          const groups = 4+Math.floor(Math.random()*20);
          return [[groups*3+2],groups*2+2];
        },
        hint:tr("Include n with <=. When i % 3 === 0, use continue before incrementing shipped."),
        win:tr("A complete group of three ships two parcels. The remainder ships too."),
        discuss:tr("Why can the broken loop pass for n = 3?")
      }
    ]
  },
  {
    title:tr("Functions"),icon:"ƒ",guide:"Functions",
    description:tr("Turn repeated checks into small reusable functions."),
    example:tr("Call the same helper twice with different inputs to expose shared state."),
    items:[
      {
        id:"fn-call",topic:"function-basics",name:tr("Prediction"),title:tr("One rule, two orders"),
        intro:tr("A function names a reusable block. Each call gives its parameters new values. return ends that call and sends a value back. What is the combined fee?"),
        sample:"function fee(total) {\n  if (total >= 50) return 0;\n  return 7;\n}\nreturn fee(20) + fee(50);",predict:true,options:[0,7,14],
        hint:tr("Evaluate the two calls separately before adding."),
        win:tr("The first order pays $7. The second returns zero immediately.")
      },
      {
        id:"fn-scope",topic:"function-basics",name:tr("Prediction"),title:tr("A counter that forgets"),
        intro:tr("Each call creates fresh local variables. A local let hides an outer variable with the same name. After two calls, what does the outer counter show?"),
        sample:"let calls = 0;\nfunction record() {\n  let calls = 0;\n  calls++;\n  return calls;\n}\nrecord();\nrecord();\nreturn calls;",
        predict:true,options:[0,1,2],
        hint:tr("Which declaration is closest to calls++?"),
        win:tr("Both calls return 1, but neither changes the outer counter. Local state keeps independent tests isolated.")
      },
      {
        id:"fn-default",topic:"function-expressions",name:tr("Prediction"),title:tr("A free ticket is still a ticket"),
        intro:tr("A function can be stored in a const. A default parameter applies when an argument is missing or undefined, not when it is zero. Predict the sum."),
        sample:"const ticket = function(price = 12) {\n  return price;\n};\nreturn ticket(0) + ticket();",predict:true,options:[0,12,24],
        hint:tr("Only one call omits the argument."),
        win:tr("A free ticket stays free. The missing price uses $12.")
      },
      {
        id:"fn-arrow",topic:"arrow-functions-basics",name:tr("Review AI code"),title:tr("The missing return"),
        intro:tr("An arrow function can return an expression directly: x => x + 1. With braces it needs return. Without it, the call yields undefined. Which replacement doubles the amount?"),
        sample:"const double = x => { x * 2; };\ndouble(7);",
        options:["const double = x => x * 2;","const double = x => { 2 * x; };","const double = x => x + 2;"],
        answer:0,misses:["",tr("Braces still need an explicit return."),tr("Adding two only doubles the input when it is two.")],
        hint:tr("Either remove the braces or write return inside them."),
        win:tr("A calculation and a returned value are different things.")
      },
      {
        id:"fn-credit",topic:"function-basics",name:tr("Practice"),title:tr("Incident 08 · Store credit"),
        intro:tr("Write the full credit function. Return 0 for negative points. Otherwise each group of ten points is worth $1. Ignore leftover points. Inputs are integers."),
        fn:"credit",starter:"function credit(points) {\n  return points / 10;\n}",
        tests:[[-10,0],[0,0],[9,0],[10,1],[19,1],[42,4]],
        extraCase:()=>{
          const dollars = 5+Math.floor(Math.random()*90);
          return [dollars*10+7,dollars];
        },
        hint:tr("Return early for negative points. Subtract points % 10 before dividing."),
        win:tr("The helper handles invalid input, full groups and remainders independently.")
      }
    ]
  },
  {
    title:tr("Checkout"),icon:"$",guide:"Numbers_and_strings",
    description:tr("Ship a checkout function and design tests that expose pricing bugs."),
    example:tr("Separate the subtotal, discount and shipping in a defect report so another QA can reproduce it."),
    items:[
      {
        id:"checkout-round",topic:"number",name:tr("Experiment"),title:tr("Half a cent"),
        intro:tr("For this store, round a discounted subtotal to the nearest cent, with halves up. Math.round rounds a nonnegative number to the nearest integer. Work in cents: a VIP pays 85% of $1.10. Predict the cents due before shipping."),
        lines:[["const cents = 110;","cents",110],["const raw = cents * 85 / 100;","raw",93.5],["const due = Math.round(raw);","due",94]],
        hint:tr("93.5 cents rounds up, not down."),
        win:tr("The customer owes $0.94 before shipping. Rounding the discount instead would give a different result.")
      },
      {
        id:"checkout-probe",topic:"comparison",name:tr("Test design"),title:tr("Free shipping regression"),
        intro:tr("VIP orders get 15% off. Shipping costs $10 unless the rounded discounted subtotal is at least $100. Pick two VIP amounts to expose a strict threshold and a threshold checked before the discount."),
        interact:bugRadar,inputs:[50,100,110,117.64,117.65,120,200],budget:2,
        expected:x=>checkoutExpected(x,true),
        bugs:[
          [tr("Excluded exactly $100"),x=>checkoutExpected(x,true)+(subtotalCents(x,true)===10000?10:0)],
          [tr("Checked the original amount"),x=>(subtotalCents(x,true)+(x<100?1000:0))/100]
        ],
        hint:tr("Find a cart that rounds to exactly $100 and another that drops below $100 after the discount."),
        win:tr("$117.65 becomes $100.00; $117.64 becomes $99.99 and still pays shipping.")
      },
      {
        id:"checkout-review",topic:"ifelse",name:tr("Prediction"),title:tr("A refund becomes a charge"),
        intro:tr("Negative orders should return null, a marker for an invalid price. A developer added validation after shipping. What does the code return for −$4?"),
        sample:"function quote(amount) {\n  if (amount < 100) amount = amount + 10;\n  if (amount < 0) return null;\n  return amount;\n}\nreturn quote(-4);",
        predict:true,options:[6,-4,null],
        hint:tr("Track the value of amount before the second condition."),
        win:tr("Shipping masked a negative input. Validate the original value first.")
      },
      {
        id:"checkout-project",topic:"javascript-specials",name:tr("Project"),title:tr("Release gate · Checkout"),
        intro:tr("Implement checkout(amount, vip). Amount is in dollars with at most two decimal places. Return null for negatives. Convert to whole cents with Math.round(amount * 100). VIPs pay 85%; round that subtotal to cents, halves up. Add $10 only below $100 after rounding. Return a number in dollars."),
        fn:"quote",starter:"function checkout(amount, vip) {\n  return amount;\n}",
        wrap:code=>`${code}\nfunction quote([amount, vip]) { return checkout(amount, vip); }`,
        caseLabel:([amount,vip],total)=>`checkout(${amount}, ${vip}) → ${total}`,
        tests:[[[-4,false],null],[[-0.01,true],null],[[0,false],10],[[50,false],60],[[99.99,false],109.99],[[100,false],100],[[100,true],95],[[1.10,true],10.94],[[117.64,true],109.99],[[117.65,true],100],[[200,true],170]],
        extraCase:()=>{
          const vip = Math.random()<0.5;
          const amount = ((vip ? 11765 : 10000)+Math.floor(Math.random()*21)-10)/100;
          return [[amount,vip],checkoutExpected(amount,vip)];
        },
        hint:tr("Check for negatives first. After discounting, compare cents with 10000. Add 1000 if needed, then divide by 100."),
        win:tr("Checkout passed the release checks. Explain why a one-cent increase can lower the final bill."),
        discuss:tr("Write a regression report: input, expected total, actual total and the rule that was broken.")
      }
    ]
  }
];
