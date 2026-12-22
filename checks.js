"use strict";

// The request ID is echoed, not compared with the learner's clock.
function emptyCheck() {
  return {mistakes:0,attempts:0,first:0,last:0,passed:false,request:0};
}

function validCheck(c) {
  return isRecord(c) && validCount(c.mistakes) && validCount(c.attempts) &&
    [c.first,c.last].every(n=>Number.isInteger(n) && n>=0 && n<=3) &&
    typeof c.passed==="boolean" && c.passed===(c.last===3) && validTime(c.request) &&
    (c.attempts>0 || (!c.first && !c.last && !c.request)) &&
    (c.attempts!==1 || c.first===c.last);
}

function checkDue(id,item,review) {
  const c = item?.check;
  if (review?.request && !(c?.passed && c.request===review.request)) return true;
  if (item?.passed || c?.passed) return false;
  return id==="loop" || id==="radar-edge" || worldAt(id).ids.at(-1)===id;
}

function needsCheck(id) {
  return checkDue(id,journal?.entries[id],reply?.entries[id]);
}

function checkSummary(c) {
  const mistakes = `${tr("Wrong choices")}: ${c.mistakes}`;
  if (!c.attempts) return mistakes;
  return `${mistakes} · ${tr("Checks")}: ${c.attempts} · ${tr("First score")}: ${c.first}/3 · ${tr("Latest score")}: ${c.last}/3`;
}

function shuffled(items) {
  const result = [...items];
  for (let i=result.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [result[i],result[j]] = [result[j],result[i]];
  }
  return result;
}

function showCheckNotice() {
  const el = $("checkNotice");
  const c = journal?.entries[current]?.check;
  el.hidden = released(current) ? !c?.attempts : !needsCheck(current) && !c;
  el.replaceChildren();
  if (needsCheck(current)) el.append(node("b",worldAt(current).robotZone!==undefined ?
    tr("Boss · Three trials after this repair") : tr("Knowledge check required · 3/3 before completion")));
  else if (c?.mistakes && !done(current)) el.append(node("b",tr("Try again here. No extra quiz.")),node("div",byId.get(current).hint));
  if (c) el.append(node("div",checkSummary(c)));
}

function wrongChoice() {
  recordActivity(item=>{
    item.check ??= emptyCheck();
    item.check.mistakes++;
  });
  showCheckNotice();
}

function checkQuestions(id,a,b) {
  const output = tr("What number is returned?");
  const exam = worldAt(id).exam;
  if (exam) return exam(a,b).map(([code,value,why])=>[output,code,value,why]);
  const js = (code,value)=>[output,code,value];
  const flag = (expression,value,why)=>[tr("Enter 1 for true or 0 for false."),`return Number(${expression});`,Number(value),why];
  const moves = tr("Which cell does the robot reach?");
  const boundary = tr("Which integer makes the two results differ?");
  const snapshot = tr("What value of x is in the commit?");
  const count = tr("How many buttons match?");
  if (id==="radar-edge") return [
    [tr("What is the lowest charge that activates the shield?"),`charge >= ${a}`,a,tr("The threshold itself counts because the rule includes equality.")],
    [tr("What is the highest whole charge that leaves the shield off?"),`charge >= ${a+b}`,a+b-1,tr("Go one step below the activation threshold.")],
    [boundary,`x > ${b}\nx >= ${b}`,b,tr("Only at the threshold does one rule say yes and the other no.")]
  ];
  switch (worldAt(id).ids[0]) {
    case "memory-trace": return [
      [output,`let x = ${a};\nconst saved = x;\nx = ${b};\nreturn saved;`,a,tr("The backup keeps the first number.")],
      [output,`let x = ${b};\nx = ${a};\nconst saved = x;\nreturn saved;`,a,tr("The backup was made after reassignment.")],
      [output,`let x = ${a};\nlet y = ${b};\nx = y;\ny = x;\nreturn y;`,b,tr("The first assignment already replaced x.")]
    ];
    case "types-trace": return [
      [output,`return Number("${a}") + ${b};`,a+b,tr("Convert the text before adding the fee.")],
      [output,`return Number("${a}" + ${b});`,Number(`${a}${b}`),tr("The text is joined before conversion.")],
      [output,`const raw = "0${b}";\nreturn Number(raw);`,b,tr("Leading zeros do not change the number.")]
    ];
    case "math-trace": return [
      [output,`return ${a} + ${b} * 2;`,a+b*2,tr("Multiply before adding.")],
      [output,`return (${a} + ${b}) * 2;`,(a+b)*2,tr("Add inside the parentheses first.")],
      [output,`return ${a} % ${b};`,a%b,tr("Count what remains after making full groups.")]
    ];
    case "compare-equal": return [
      flag(`"${a}" === ${b%2 ? a : `"${a}"`}`,b%2===0,tr("The quotation marks matter to ===.")),
      flag(`"${a}" < "${b}"`,String(a)<String(b),tr("Compare the strings one character at a time.")),
      flag(`Number("${a}") >= ${a+b%3}`,b%3===0,tr("The threshold itself counts because the rule includes equality."))
    ];
    case "logic-both": return [
      flag(`${a} >= 20 && !(${b} === 5)`,a>=20 && b!==5,tr("Both conditions must hold.")),
      flag(`(${a} < 25 || ${b} === 4) && ${b} < 6`,(a<25 || b===4) && b<6,tr("Evaluate the parentheses first.")),
      flag(`${a} < 30 || true && false`,a<30,tr("Evaluate && before ||."))
    ];
    case "branch-order": return [
      [output,`if (${a} >= 30) return ${b};\nif (${a} >= 15) return 5;\nreturn 0;`,a>=30 ? b : a>=15 ? 5 : 0,tr("Stop at the first matching branch.")],
      [output,`return ${a} > ${a} ? ${a} : ${b};`,b,tr("A strict comparison excludes equality.")],
      [output,`let x = 0;\nswitch (1) {\n  case 1: x = ${b};\n  case 2: x = ${a}; break;\n}\nreturn x;`,a,tr("Follow the assignments until break.")]
    ];
    case "loop-retry": return [
      [output,`let n = 1;\nfor (let i = 0; i < ${b}; i++) n++;\nreturn n;`,1+b,tr("Count the initial call too.")],
      [output,`let n = ${a};\nwhile (n > ${b}) n = n - 1;\nreturn n;`,b,tr("Stop when the condition becomes false.")],
      [output,`let n = 0;\nfor (let i = 1; i <= ${b}; i++) {\n  if (i === 2) continue;\n  n++;\n}\nreturn n;`,b-1,tr("One iteration skips the increment.")]
    ];
    case "fn-call": return [
      [output,`function f(x) {\n  if (x > 0) return x;\n  return 0;\n}\nreturn f(${a});`,a,tr("return ends the call.")],
      [output,`const f = function(x = ${a}) { return x; };\nreturn f(0) + f();`,a,tr("Only one call omits the argument.")],
      [output,`const f = x => x + 1;\nreturn f(f(${b}));`,b+2,tr("The inner call runs first.")]
    ];
    case "checkout-round": return [
      [output,`return Math.round(${a} * 85 / 100);`,Math.round(a*85/100),tr("Round the subtotal in cents.")],
      [output,`const cents = 10000 - ${b};\nreturn cents < 10000 ? cents + 1000 : cents;`,11000-b,tr("Shipping applies below 10000 cents.")],
      [output,`const cents = ${a} * 100;\nreturn cents * 85 / 100;`,a*85,tr("The VIP pays 85 cents per dollar.")]
    ];
    case "step": return [
      [moves,`${a} → → ← →`,a+2,`${a} + 1 + 1 − 1 + 1 = ${a+2}`],
      [moves,`${a}  (${b} × →)  ←`,a+b-1,`${a} + ${b} − 1 = ${a+b-1}`],
      [tr("How many moves are needed?"),`${b} → … → ${a+b}`,a,`${a+b} − ${b} = ${a}`]
    ];
    case "color": return [
      js(`let x = ${a};\nx += ${b};\nreturn x;`,a+b),
      js(`return ${a} + ${b} * 2;`,a+2*b),
      js(`return ${b} > ${a} ? ${a} : ${b};`,b)
    ];
    case "probe": return [
      [tr("What should the working machine return?"),`double(${a})`,a*2,`${a} × 2 = ${a*2}`],
      [tr("Which expected value catches the lost minus sign?"),`expect(double(-${b})).toBe(?)`,-2*b,`-${b} × 2 = -${b*2}`],
      [tr("Which input exposes the bug if the broken machine always returns a positive result or zero?"),`${a+b}, 0, -${a}`,-a,tr("Only a negative input should produce a negative result.")]
    ];
    case "radar-edge": return [
      [boundary,`x > ${a}\nx >= ${a}`,a],
      [boundary,`x < ${a+b}\nx <= ${a+b}`,a+b],
      [boundary,`x * 2\nx === ${b} ? 0 : x * 2`,b]
    ];
    case "double": return [
      js(`const f = n => n * 2;\nreturn f(${a});`,2*a),
      js(`const add = x => x + ${b};\nreturn add(add(${a}));`,a+2*b),
      js(`const f = x => x < ${a} ? 0 : x;\nreturn f(${a});`,a)
    ];
    case "hello": return [
      js(`return Number("${a}") + ${b};`,a+b),
      js(`return null ?? ${a};`,a),
      js(`return ${a} === "${a}" ? ${a} : ${b};`,b)
    ];
    case "paintPet": return [
      js(`const p = {x:${a}};\nconst q = p;\nq.x += ${b};\nreturn p.x;`,a+b),
      js(`const p = {x:${a}};\nconst q = {...p};\nq.x = ${b};\nreturn p.x;`,a),
      js(`const p = {x:${a}, y:${b}};\nreturn p["y"];`,b)
    ];
    case "beltIndex": return [
      js(`return [${a}, ${b}, 0][1];`,b),
      js(`return [${a}, ${b}].map(x => x * 2)[0];`,a*2),
      js(`return [${a}, ${b}, 1].reduce((x,y) => x+y);`,a+b+1)
    ];
    case "cleanLabel": return [
      js(`return Math.round(${a}.7);`,a+1),
      js(`return Number("  ${b} ".trim());`,b),
      js(`return JSON.parse('{"x":${a}}').x;`,a)
    ];
    case "callback": return [
      js(`return await Promise.resolve(${a}).then(x => x + ${b});`,a+b),
      js(`const p = new Promise(r => { r(${b}); r(${a}); });\nreturn await p;`,b),
      js(`let x = ${a};\nPromise.resolve().then(() => x++);\nreturn x;`,a)
    ];
    case "intro": return [
      [tr("Which line needs a browser document?"),`${a}: const x = ${b};\n${a+1}: document.title = String(x);\n${a+2}: console.log(x);`,a+1],
      [boundary,`x >= ${a}\nx > ${a}`,a],
      js(`let x = ${a};\n// x = 0;\nreturn x + ${b};`,a+b)
    ];
    case "recursion": return [
      js(`function f(n) { return n ? 1 + f(n-1) : 0; }\nreturn f(${a});`,a),
      js(`const f = x => y => x + y;\nreturn f(${a})(${b});`,a+b),
      js(`const f = (...xs) => xs[1];\nreturn f(${a}, ${b});`,b)
    ];
    case "property-descriptors": return [
      js(`const p = Object.create({x:${a}});\nreturn p.x;`,a),
      js(`const p = Object.create({x:${a}});\np.x = ${b};\nreturn p.x;`,b),
      js(`class A { get x() { return ${a} + ${b}; } }\nreturn new A().x;`,a+b)
    ];
    case "generators": return [
      js(`function* f(){ yield ${a}; yield ${b}; }\nreturn f().next().value;`,a),
      js(`const add = x => y => x + y;\nreturn add(${a})(${b});`,a+b),
      js(`return Number(${a}n - ${b}n);`,a-b)
    ];
    case "git-start": return [
      [snapshot,`x = ${a}\ngit add file\nx = ${b}\ngit commit -m A`,a],
      [snapshot,`x = ${a}\ngit add file\nx = ${b}\ngit add file\ngit commit -m B`,b],
      [tr("What value of x remains in the working file?"),`x = ${a}\ngit add file\nx = ${a+b}\ngit restore --staged file`,a+b]
    ];
    case "pw-scope": return [
      [count,`${a} × <button>Go</button>\n${b} × <button>Stop</button>\npage.getByRole("button")`,a+b],
      [count,`${a} × <button>Go</button>\n${b} × <button>Stop</button>\npage.getByRole("button", {name:"Go"})`,a],
      [tr("Which button is selected? Count from 1."),`page.getByRole("button").nth(${b})`,b+1]
    ];
    default: throw new Error(tr("No knowledge check for this world."));
  }
}

function gradeCheck(previous,request,score) {
  const c = previous ?? emptyCheck();
  return {...c,attempts:c.attempts+1,first:c.attempts ? c.first : score,last:score,passed:score===3,request};
}

function openCheck(id,onPass,revision=false) {
  if (!released(id)) return announce(comingSoon);
  const dialog = $("checkpoint");
  const request = reply?.entries[id]?.request ?? 0;
  function submitScore(score,form,submit,close) {
    if (!revision && (reply?.entries[id]?.request ?? 0)!==request) {
      form.replaceChildren(node("p",tr("The captain changed this check. Close it and reopen the mission.")));
      close.focus();
      return false;
    }
    const item = journal.entries[id] ??= newEntry();
    const previous = {...item};
    if (revision) {
      const grade = gradeRevision(item,score,Date.now());
      if (!grade) {
        form.replaceChildren(node("p",tr("This review is not due.")));
        close.focus();
        return false;
      }
      item.revision = grade;
    } else {
      item.check = gradeCheck(item.check,request,score);
      item.last = Date.now();
    }
    if (!saveJournal()) {
      journal.entries[id] = previous;
      submit.disabled = false;
      form.append(node("p",$("notice").textContent));
      return false;
    }
    if (revision) onPass();
    else if (!$("play").hidden) showCheckNotice();
    else {
      showInbox();
      stats($("myStats"),journal);
    }
    if (!revision && score===3) {
      dialog.close();
      onPass();
      return false;
    }
    return true;
  }
  const zone = worldAt(id).robotZone;
  if (zone!==undefined) return robotBoss(dialog,zone,revision,submitScore);
  let a = 10+Math.floor(Math.random()*40);
  let b = 2+Math.floor(Math.random()*8);
  function draw() {
    const questions = shuffled(checkQuestions(id,a,b));
    const form = node("form");
    const title = node("h2",`${revision ? tr("Spaced review") : tr("Knowledge check")} · ${worldAt(id).title}`);
    title.id = "checkTitle";
    form.append(title,node("p",revision ? tr("Enter three numbers. Score 3/3 to advance the review cycle.") : tr("Enter three numbers. Submit once. A mistake means a new set of questions.")));
    const inputs = questions.map(([prompt,code],i)=>{
      const label = node("label",`${i+1}. ${prompt}`);
      const input = node("input");
      const signed = worldAt(id).ids[0]==="probe";
      input.inputMode = signed ? "text" : "numeric";
      input.pattern = signed ? "-?[0-9]+" : "[0-9]+";
      input.required = true;
      input.autocomplete = "off";
      label.append(node("pre",code),input);
      form.append(label);
      return input;
    });
    const submit = node("button",tr("Submit answers"));
    form.append(submit);
    const close = action(tr("Close"),()=>dialog.close());
    dialog.replaceChildren(form,close);
    if (!dialog.open) dialog.showModal();
    inputs[0].focus();
    form.onsubmit = event=>{
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      const score = questions.filter((q,i)=>Number(inputs[i].value)===q[2]).length;
      if (!submitScore(score,form,submit,close)) return;
      for (const [i,input] of inputs.entries()) {
        input.disabled = true;
        const [,,expected,explanation] = questions[i];
        const correct = Number(input.value)===expected;
        input.after(node("b",correct ? "✓" : `✗ ${tr("Expected")}: ${expected}`));
        if (!correct && explanation) input.parentElement.append(node("small",explanation));
      }
      if (revision) {
        const due = reviewDate(journal.entries[id]);
        submit.replaceWith(node("p",`${score}/3 · ${due===null ? tr("Review cycle complete") : `${tr("Next review")}: ${reviewTime(due)}`}`));
        close.focus();
        return;
      }
      const retry = action(`${score}/3 · ${tr("Retry with new questions")}`,()=>{
        a = 10+(a-10+1+Math.floor(Math.random()*39))%40;
        b = 2+(b-2+1+Math.floor(Math.random()*7))%8;
        draw();
      });
      retry.type = "button";
      submit.replaceWith(retry);
      retry.focus();
    };
  }
  draw();
}
