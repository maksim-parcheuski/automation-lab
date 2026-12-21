"use strict";

const archiveLessons = [
  {
    id:"cleanLabel",name:tr("Labeling"),title:tr("Take it off"),
    intro:tr("The only thing that should stay on the pass is NOVA. Choose two operations. Points on the scoreboard indicate gaps."),
    hint:tr("First, remove the gaps on the edges through trim(), Then translate the letters into the upper case."),
    win:tr("Methods bring back new lines. In the original label, the register and spaces have not changed.")
  },
  {
    id:"prefix",name:tr("Stamp"),title:tr("Check the beginning of the line"),mode:"javascript",
    intro:tr("Skip records that begin with QA-. One coincidence in the middle is not enough. Register is important."),
    fn:"valid",starter:"function valid(code) {\n  return code.includes('QA-');\n}",
    tests:[["QA-42",true],["XQA-42",false],["qa-42",false],["",false],["QA-",true]],
    hint:tr("includes seek out. Try it out startsWith same-argued."),
    win:tr("Line XQA-42 Distinguished prefix check from substring search.")
  },
  {
    id:"roundLabel",name:tr("precision"),title:tr("Find the extra numbers"),
    intro:tr("Choose the format for the screen: exactly two characters after the dot, even at integer values. In memory, the original numbers will remain the same."),
    hint:tr("toFixed(n) returns n post-dot."),
    win:tr("0.1 + 0.2 not stored exactly as 0.3. toFixed(2) suitable for display, but does not change the accuracy of the arithmetic.")
  },
  {
    id:"validReading",name:tr("Testimonies"),title:tr("No empty zeros"),mode:"javascript",
    intro:tr("Accept only strings that convert to finite numbers. Reject empty and whitespace-only strings. Accept '0'."),
    fn:"reading",starter:`function reading(text) {
  return Number.isFinite(Number(text));
}`,
    tests:[["0",true],[" -2.5 ",true],["",false],["   ",false],["12px",false],["Infinity",false]],
    hint:tr("Before checking the number add text.trim() !== '' &&. Number('') giver 0."),
    win:tr("Empty value and real zero may look the same after conversion. Therefore, first check the initial input.")
  },
  {
    id:"zone",name:tr("The clock"),title:tr("Yesterday or today?"),
    intro:tr("Recorded 1 January 00:30 posture UTC+03:00. Transfer the clock to UTC. Get the right date and time."),
    hint:tr("The clock in UTC+03:00 ahead UTC three-hour. Turn the arrows back."),
    win:tr("One moment can happen on different days. V ISO-line Z signify UTC, and +03:00 — three-hour displacement.")
  },
  {
    id:"elapsed",name:tr("Interval"),title:tr("How many seconds has it been?"),mode:"javascript",
    intro:tr("Two timestamps in the format ISO. Subtract the beginning from the end and return the duration in seconds."),
    fn:"seconds",starter:`function seconds(pair) {
  const [start, end] = pair;
  return Date.parse(end) - Date.parse(start);
}`,
    tests:[
      [["2026-01-01T00:00:00Z","2026-01-01T00:00:05Z"],5],
      [["2026-01-01T00:30:00+03:00","2025-12-31T21:30:00Z"],0],
      [["2025-12-31T23:59:58Z","2026-01-01T00:00:01Z"],3]
    ],
    hint:tr("Date.parse milliseconds. Enclose the difference in brackets and divide into 1000."),
    win:tr("Subtracting time stamps takes into account the change of date and different time zone displacements.")
  },
  {
    id:"packet",name:tr("Packaging"),title:tr("What's in it JSON?"),
    intro:tr("Choose the fields that will remain after JSON.stringify. There's a line in the object, zero, undefined and null."),
    hint:tr("Properties with meaning undefined disappears when the object is serialized. Zero and null remain."),
    win:tr("JSON storeless undefined. In the object, such a field disappears, and in the array in its place will be null.")
  },
  {
    id:"weakKeys",name:tr("Cash"),title:tr("Don't hold up the archives"),
    intro:tr("Associate the card with a note without keeping the card alive solely as a key. Choose a collection and key to retrieve the note."),
    hint:tr("Map keeps a strong reference to the key. WeakMap It is suitable for an object, but not for its string name."),
    win:tr("Key key WeakMap matching. When the key is not needed anywhere else, the collection itself does not interfere with its assembly.")
  },
  {
    id:"weakSeen",name:tr("Repeat"),title:tr("You saw that card?"),mode:"javascript",
    intro:tr("WeakSet deposits. Check the object itself, not the copy. Two cards may have the same name."),
    fn:"seen",starter:`function seen(repeat) {
  const a = { name: 'nova' };
  const b = repeat ? a : { ...a };
  const processed = new WeakSet([a]);
  return processed.has({ ...b });
}`,
    tests:[[true,true],[false,false]],
    hint:tr("Every literal { ...b } create a new object. Pass it in has variable b."),
    win:tr("WeakSet It recognizes the link, not matching properties. A copy of the same name is another object.")
  },
  {
    id:"decodePacket",name:tr("Final challenge"),title:tr("Decrypt the package"),mode:"javascript",
    intro:tr("Parse the JSON string and return id. If id is missing or null, return 'missing'. Keep zero."),
    fn:"decode",starter:`function decode(text) {
  // Parse the string into an object
}`,
    tests:[['{"id":0}',0],['{"id":12}',12],['{"id":null}',"missing"],['{}',"missing"]],
    hint:tr("Use it JSON.parse(text), read .id and add ?? 'no'."),
    win:tr("You separated format reading from data validation. In tests API It is important to distinguish the answer line from the disassembled object.")
  }
];
lessons.push(...archiveLessons);
worlds.push({title:tr("Archive"),engine:"archive",icon:"▤",description:tr("Tags, readings, clocks and packages JSON"),ids:archiveLessons.map(g=>g.id)});
skills.push(
  [tr("Lines and numbers"),["cleanLabel","prefix","roundLabel","validReading"],"Text_formatting",
    tr("Check the input field with spaces, empty string and zero. Compare the raw value and the text that the user will see.")],
  [tr("Time and data exchange"),["zone","elapsed","packet","decodePacket"],"Numbers_and_strings",
    tr("Check ISO-misalignment. Comparison of answers API distinguish null lack of field.")],
  [tr("Weak collections"),["weakKeys","weakSeen"],"Keyed_collections",
    tr("Link service information to the object of the page through WeakMap. Don’t check when the garbage collector will work.")]
);
badges.push(["decodePacket","▤",tr("Archivarius"),tr("Disassemble a packet without losing zero")]);

function archive(game) {
  if (game.mode === "javascript") return studio(game);
  const code = document.createElement("pre");
  controls.append(code);
  const display = document.createElement("div");
  display.className = "output";
  scene.append(display);
  go.textContent = tr("Check it out");
  function check(message) {
    $("feedback").textContent = "";
    go.onclick = () => {
      if (message) {
        wrongChoice();
        $("feedback").textContent = message;
      }
      else win();
    };
  }
  function buttons(labels,choose) {
    const row = document.createElement("div");
    row.className = "row petActions";
    labels.forEach((text,i) => {
      const button = document.createElement("button");
      button.textContent = text;
      button.setAttribute("aria-pressed","false");
      button.onclick = () => {
        const selected = choose(i);
        for (const [index,item] of [...row.children].entries()) {
          if (selected) item.setAttribute("aria-pressed",selected.includes(index));
          else item.removeAttribute("aria-pressed");
        }
      };
      row.append(button);
    });
    controls.append(row);
    return row;
  }
  if (game.id === "cleanLabel") {
    const methods = ["trim","toLowerCase","toUpperCase"];
    const selected = [];
    function draw() {
      const input = "  Nova  ";
      const result = selected.reduce((text,i)=>text[methods[i]](),input);
      display.textContent = `${input.replaceAll(" ","·")}\n↓\n${result.replaceAll(" ","·")}`;
      code.textContent = JSON.stringify(input)+selected.map(i=>`.${methods[i]}()`).join("");
      check(result === "NOVA" && selected.length === 2 ? "" : tr("You need two operations and no exit points."));
    }
    buttons(methods,i => {
      if (selected.includes(i)) selected.splice(selected.indexOf(i),1);
      else {
        if (selected.length === 2) selected.shift();
        selected.push(i);
      }
      draw();
      return selected;
    });
    draw();
  } else if (game.id === "roundLabel") {
    const inputs = [0.1+0.2,7,1.456];
    const row = buttons(["0","1","2","3"],i=>{
      code.textContent = `value.toFixed(${i})`;
      display.textContent = inputs.map(n=>`${n} → "${n.toFixed(i)}"`).join("\n");
      check(i===2 ? "" : tr("You need exactly two digits after the dot of each reading."));
      return [i];
    });
    row.children[1].click();
  } else if (game.id === "zone") {
    const iso = "2026-01-01T00:30:00+03:00";
    const target = new Date(iso);
    let shift = 0;
    const dial = document.createElement("div");
    dial.className = "dial";
    scene.prepend(dial);
    const draw = () => {
      const time = new Date(Date.UTC(2026,0,1,0,30)+shift*3600000);
      display.textContent = time.toISOString().slice(0,16).replace("T"," ");
      dial.style.setProperty("--hour",`${(time.getUTCHours()+0.5)*30}deg`);
      code.textContent = `const date = new Date(\n  "${iso}"\n);\ndate.toISOString();`;
      $("trace").textContent = `${tr("Shift")}: ${shift} ${tr("h")}`;
      check(time.getTime()===target.getTime() ? "" : tr("Displacement +03:00 This means that the local clock is ahead UTC."));
    };
    const row = buttons([tr("−1 h"),tr("+1 h")],i=>{
      shift+=i ? 1 : -1;
      draw();
    });
    for (const button of row.children) button.removeAttribute("aria-pressed");
    draw();
  } else if (game.id === "packet") {
    const packet = {name:"Nova",id:0,note:undefined,owner:null};
    const keys = Object.keys(packet);
    const selected = new Set();
    code.textContent = `const data = {\n  name: "Nova", id: 0,\n  note: undefined, owner: null\n};\nJSON.stringify(data);`;
    const actual = JSON.stringify(packet);
    function draw() {
      const chosen = keys.filter((_,i)=>selected.has(i));
      display.textContent = `${tr("Your forecast")}:\n{ ${chosen.map(k=>`"${k}": ${JSON.stringify(packet[k])}`).join(", ")} }`;
      $("feedback").textContent = "";
      go.onclick = () => {
        if (chosen.join() === Object.keys(JSON.parse(actual)).join()) {
          display.textContent = actual;
          win();
        } else {
          wrongChoice();
          $("feedback").textContent = tr("Check than that undefined different null and 0.");
        }
      };
    }
    buttons(keys,i=>{
      if (selected.has(i)) selected.delete(i);
      else selected.add(i);
      draw();
      return [...selected];
    });
    draw();
  } else if (game.id === "weakKeys") {
    const card = {name:"Nova"};
    let weak = false, objectKey = false;
    function draw() {
      const cache = weak ? new WeakMap() : new Map();
      code.textContent = `const card = {name: "Nova"};\nconst cache = new ${weak ? "WeakMap" : "Map"}();\ncache.set(${objectKey ? "card" : "card.name"}, "${tr("ready")}");\ncache.get(card);`;
      if (weak && !objectKey) {
        display.textContent = tr("TypeError · line is not suitable for the key WeakMap");
        check(tr("Use the card itself, not the name."));
        return;
      }
      cache.set(objectKey ? card : card.name,tr("ready"));
      display.textContent = `cache.get(card) → ${cache.get(card)}\n${weak ? tr("Weak key") : tr("Ordinary collection")}`;
      check(!objectKey ? tr("The key is different from the reading key.") : weak ? "" : tr("Note found, but Map keyhold."));
    }
    buttons(["Map","WeakMap"],i=>{ weak=!!i;draw();return [i]; }).children[0].click();
    buttons(["card.name","card"],i=>{ objectKey=!!i;draw();return [i]; }).children[0].click();
  }
}
