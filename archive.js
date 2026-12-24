"use strict";

const archiveLessons = [
  {
    id:"cleanLabel",name:tr("Labeling"),title:tr("Clean the label"),
    intro:tr("Keep only NOVA on the pass. Choose two operations. Dots on the display represent spaces."),
    hint:tr("Remove surrounding spaces with trim(), then convert the letters to uppercase."),
    win:tr("Both methods return new strings. The original label keeps its spaces and letter case.")
  },
  {
    id:"prefix",name:tr("Stamp"),title:tr("Check the start of the string"),mode:"javascript",
    intro:tr("Accept only records that start with QA-. A match in the middle doesn't count. Case matters."),
    fn:"valid",starter:"function valid(code) {\n  return code.includes('QA-');\n}",
    tests:[["QA-42",true],["XQA-42",false],["qa-42",false],["",false],["QA-",true]],
    hint:tr("includes searches anywhere in the string. Try startsWith with the same argument."),
    win:tr("XQA-42 distinguishes a prefix check from a substring search.")
  },
  {
    id:"roundLabel",name:tr("Precision"),title:tr("Format the readings"),
    intro:tr("Show exactly two decimal places, even for whole numbers. Leave the original numbers unchanged."),
    hint:tr("toFixed(n) returns a string with n decimal places."),
    win:tr("In JavaScript, 0.1 + 0.2 isn't exactly 0.3. toFixed(2) formats the displayed result without changing arithmetic precision.")
  },
  {
    id:"validReading",name:tr("Readings"),title:tr("Blank or zero?"),mode:"javascript",
    intro:tr("Accept only strings that convert to finite numbers. Reject empty and whitespace-only strings. Accept '0'."),
    fn:"reading",starter:`function reading(text) {
  return Number.isFinite(Number(text));
}`,
    tests:[["0",true],[" -2.5 ",true],["",false],["   ",false],["12px",false],["Infinity",false]],
    hint:tr("Check text.trim() !== '' before converting the input. Number('') returns 0."),
    win:tr("Empty input and zero can look identical after conversion. Check the original input first.")
  },
  {
    id:"zone",name:tr("The clock"),title:tr("Yesterday or today?"),
    intro:tr("The reading was recorded on January 1 at 00:30 in UTC+03:00. Convert it to UTC and check both the date and the time."),
    hint:tr("UTC+03:00 is three hours ahead of UTC. Move the clock back three hours."),
    win:tr("The same instant can fall on different dates. In an ISO timestamp, Z means UTC and +03:00 means three hours ahead of UTC.")
  },
  {
    id:"elapsed",name:tr("Interval"),title:tr("How many seconds has it been?"),mode:"javascript",
    intro:tr("Subtract the start timestamp from the end timestamp and return the duration in seconds. Both timestamps use ISO format."),
    fn:"seconds",starter:`function seconds(pair) {
  const [start, end] = pair;
  return Date.parse(end) - Date.parse(start);
}`,
    tests:[
      [["2026-01-01T00:00:00Z","2026-01-01T00:00:05Z"],5],
      [["2026-01-01T00:30:00+03:00","2025-12-31T21:30:00Z"],0],
      [["2025-12-31T23:59:58Z","2026-01-01T00:00:01Z"],3]
    ],
    hint:tr("Date.parse returns milliseconds. Put the difference in parentheses and divide by 1000."),
    win:tr("Subtracting timestamps accounts for date changes and different time zone offsets.")
  },
  {
    id:"packet",name:tr("Packaging"),title:tr("What survives JSON serialization?"),
    intro:tr("Choose the fields that remain after JSON.stringify. The object contains a string, zero, undefined and null."),
    hint:tr("Object properties set to undefined disappear during serialization. Zero and null remain."),
    win:tr("JSON has no undefined value. JSON.stringify omits it in objects and replaces it with null in arrays.")
  },
  {
    id:"weakKeys",name:tr("Cache"),title:tr("Let unused cards go"),
    intro:tr("Associate the card with a note without keeping the card alive solely as a key. Choose a collection and key to retrieve the note."),
    hint:tr("Map holds a strong reference to the key. WeakMap accepts the card object as a key, but not its string name."),
    win:tr("A WeakMap looks up the exact key object. It doesn't prevent garbage collection when nothing else needs the key.")
  },
  {
    id:"weakSeen",name:tr("Repeat"),title:tr("Have you seen this card?"),mode:"javascript",
    intro:tr("Check the object itself in the WeakSet, not a copy. Two cards can have the same name."),
    fn:"seen",starter:`function seen(repeat) {
  const a = { name: 'nova' };
  const b = repeat ? a : { ...a };
  const processed = new WeakSet([a]);
  return processed.has({ ...b });
}`,
    tests:[[true,true],[false,false]],
    hint:tr("Each { ...b } creates a new object. Pass b directly to has."),
    win:tr("A WeakSet checks object identity, not matching properties. A copy with the same name is a different object.")
  },
  {
    id:"decodePacket",name:tr("Final challenge"),title:tr("Unpack the message"),mode:"javascript",
    intro:tr("Parse the JSON string and return id. If id is missing or null, return 'missing'. Keep zero."),
    fn:"decode",starter:`function decode(text) {
  // Parse the string into an object
}`,
    tests:[['{"id":0}',0],['{"id":12}',12],['{"id":null}',"missing"],['{}',"missing"]],
    hint:tr("Use JSON.parse(text), read .id and add ?? 'missing'."),
    win:tr("Parsing and validation are separate steps. In API tests, distinguish the raw response text from the parsed object.")
  }
];
lessons.push(...archiveLessons);
worlds.push({title:tr("Archive"),engine:"archive",icon:"▤",description:tr("Labels, readings, clocks and JSON messages"),ids:archiveLessons.map(g=>g.id)});
skills.push(
  [tr("Strings and numbers"),["cleanLabel","prefix","roundLabel","validReading"],"Text_formatting",
    tr("Try spaces, an empty string and zero. Compare the raw input with what the user sees.")],
  [tr("Time and data exchange"),["zone","elapsed","packet","decodePacket"],"Numbers_and_strings",
    tr("Check the time zone offset in ISO timestamps. In API responses, distinguish null from a missing field.")],
  [tr("Weak collections"),["weakKeys","weakSeen"],"Keyed_collections",
    tr("Use a WeakMap to associate metadata with a page object. Don't test when garbage collection happens.")]
);
badges.push(["decodePacket","▤",tr("Archivist"),tr("Parse a message without losing zero")]);

function archive(game) {
  if (game.mode === "javascript") return studio(game);
  const code = document.createElement("pre");
  controls.append(code);
  const display = document.createElement("div");
  display.className = "output";
  scene.append(display);
  go.textContent = tr("Check");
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
      check(result === "NOVA" && selected.length === 2 ? "" : tr("Choose two operations and leave no spaces in the result."));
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
      check(i===2 ? "" : tr("Each reading needs exactly two decimal places."));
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
      check(time.getTime()===target.getTime() ? "" : tr("The +03:00 offset means the local clock is ahead of UTC."));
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
      display.textContent = `${tr("Your prediction")}:\n{ ${chosen.map(k=>`"${k}": ${JSON.stringify(packet[k])}`).join(", ")} }`;
      $("feedback").textContent = "";
      go.onclick = () => {
        if (chosen.join() === Object.keys(JSON.parse(actual)).join()) {
          display.textContent = actual;
          win();
        } else {
          wrongChoice();
          $("feedback").textContent = tr("Compare how JSON.stringify handles undefined, null and 0.");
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
        display.textContent = tr("TypeError · a string can't be a WeakMap key");
        check(tr("Use the card itself, not the name."));
        return;
      }
      cache.set(objectKey ? card : card.name,tr("ready"));
      display.textContent = `cache.get(card) → ${cache.get(card)}\n${weak ? tr("Weak key") : tr("Strong reference")}`;
      check(!objectKey ? tr("Use the same key to store and retrieve the note.") : weak ? "" : tr("You found the note, but Map keeps the key alive."));
    }
    buttons(["Map","WeakMap"],i=>{ weak=!!i;draw();return [i]; }).children[0].click();
    buttons(["card.name","card"],i=>{ objectKey=!!i;draw();return [i]; }).children[0].click();
  }
}
