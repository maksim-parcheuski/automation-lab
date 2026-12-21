"use strict";

const petLessons = [
  {
    id:"paintPet", name:tr("Color"), title:tr("Paint Peaks"),
    intro:tr("Peaks has two properties: fur and collar. Make the fur mint and the collar gold."),
    hint:tr("fur — fur-colour, collar — collar. Choose a property, then paint."),
    win:tr("Recording pet.fur alters one property of an object. The remaining properties remain as they were.")
  },
  {
    id:"petKey", name:tr("Key key"), title:tr("What's his name?"), mode:"javascript",
    intro:tr("The scanner reads the wrong field. Return the name of the pet from the property name. Try running the source code."),
    fn:"readName",starter:"function readName(pet) {\n  return pet.fur;\n}",
    tests:[[{name:"Pix",fur:"mint"},"Pix"],[{name:"Lux",fur:"gold"},"Lux"],[{name:"Kit"},"Kit"]],
    hint:tr("After the point, write the name of the desired property: pet.name."),
    win:tr("The dot gives access to the property. If he's not, reading will come back undefined.")
  },
  {
    id:"twins", name:tr("Twins"), title:tr("One paint for two"),
    intro:tr("Try repainting B into gold. If A also changes color, change the way you copy. Leave A in mint and B in gold."),
    hint:tr("b = a gives a second name to the same object. Choose { ...a }, Then repaint B."),
    win:tr("Two variables can refer to a single object. Copy through spread receives a separate set of properties.")
  },
  {
    id:"nested", name:tr("Collar"), title:tr("Together?"),
    intro:tr("Now everyone has their own fur, but there's an object inside collar. Make the collar B gold without touching the purple collar A."),
    hint:tr("A copy of the external object does not copy the nested object. Choose an option with a separate copy collar."),
    win:tr("Copy through spread superficial. If you need to change the collar independently, copy it.")
  },
  {
    id:"release", name:tr("Memory"), title:tr("Break the ties"),
    intro:tr("In this model, there are two references to Peaks. Pull them in turn and see when the object becomes unattainable."),
    hint:tr("Run both commands. Pix remains reachable while a variable still points to it."),
    win:tr("An unattainable object can be assembled. The real garbage collector decides when to do it.")
  },
  {
    id:"callPet", name:tr("Voice"), title:tr("Who said meow»?"),
    intro:tr("Both pets use the same method speak. Get Lux first, then Peaks. Watch the meaning this."),
    hint:tr("The method reads the name of the person standing in front of the point. Choose b.speak(), later a.speak()."),
    win:tr("On call b.speak() significance this becomes b. One function serves two objects.")
  },
  {
    id:"petMaker", name:tr("Builder"), title:tr("Gather a kitten"), mode:"javascript",
    intro:tr("Builder Pet spell out this. Fix the call inside make, So he created and brought back the pet."),
    fn:"make",starter:"function Pet(name) {\n  this.name = name;\n}\nfunction make(name) {\n  return Pet(name);\n}",
    tests:[["Nox",{name:"Nox"}],["Mia",{name:"Mia"}]],
    hint:tr("Add it new beforehand Pet(name). On a call without new strictly this here undefined."),
    win:tr("new creates an object, calls a designer with this object in the role this And in this case, it's back.")
  },
  {
    id:"collar", name:tr("Search"), title:tr("And if there's no collar?"), mode:"javascript",
    intro:tr("Return the tag number. If your pet or collar is missing, return it null. Number 0 genuine."),
    fn:"tag",starter:"function tag(pet) {\n  return pet.collar.id;\n}",
    tests:[[{collar:{id:7}},7],[{collar:{id:0}},0],[{},null],[null,null]],
    hint:tr("Use it. afterward pet and collar, and ?? null."),
    win:tr("The optional chain stops at null or undefined. Operator? zeroed.")
  },
  {
    id:"tags", name:tr("birks"), title:tr("Two tags with the same name"), mode:"javascript",
    intro:tr("Two readers write into one object. Replace string keys with two independent keys Symbol description id. Keep both records."),
    fn:"scan",starter:`function scan(n) {
  const a = "id";
  const b = "id";
  const pet = {};
  pet[a] = n;
  pet[b] = n + 1;
  return [pet[a], pet[b],
    Object.getOwnPropertySymbols(pet).length];
}`,
    tests:[[1,[1,2,2]],[7,[7,8,2]]],
    hint:tr("In both lines with keys instead \"id\" write Symbol(\"id\"). Each call creates a separate key."),
    win:tr("Even with the same description, the symbols are different. Two readers no longer overwrite data.")
  },
  {
    id:"petScore", name:tr("Libra"), title:tr("Peaks's Weighdown"), mode:"javascript",
    intro:tr("Libra evokes Number(pet). Fix it valueOf, So it returns the weight in grams by a number, not a line with a unit of measure."),
    fn:"weigh", starter:`function weigh(grams) {
  const pet = {
    grams,
    valueOf() {
      return this.grams + " g";
    }
  };
  return Number(pet);
}`,
    tests:[[210,210],[900,900],[0,0]],
    hint:tr("Return only this.grams. A string containing 'g' cannot be converted directly to a number."),
    win:tr("numerical transformation of an ordinary object JavaScript taste valueOf. Your method returned the number.")
  },
  {
    id:"rescue", name:tr("Final challenge"), title:tr("Save the original"), mode:"javascript",
    intro:tr("Create a replica of a pet with a new purple collar (violet). Save all the other fields. Don't change the original object."),
    fn:"repaint",immutable:true,starter:`function repaint(pet) {
  const copy = { ...pet };
  copy.collar.color = "violet";
  return copy;
}`,
    tests:[[{name:"Pix",collar:{color:"gold",id:0}},{name:"Pix",collar:{color:"violet",id:0}}],
      [{name:"Lux",age:2,collar:{color:"mint"}},{name:"Lux",age:2,collar:{color:"violet"}}]],
    hint:tr("In the first line of the function, create a copy with a field collar: { ...pet.collar }. Then the next line will only change the copy."),
    win:tr("Both the result and the initial data have been checked. In auto tests, it can be seen that the preparation of one scenario spoiled the data of another.")
  }
];
lessons.push(...petLessons);
worlds.push({title:tr("Pet lab"),engine:"objects",icon:"ฅ",description:tr("Objects, links and independent copies"),
  ids:petLessons.map(game=>game.id)});
skills.push(
  [tr("References and copies"),["twins","nested","release","rescue"],"Working_with_objects",
    tr("Create two test profiles from one template. Change the address of the second one and make sure the first one hasn't changed.")],
  [tr("Properties and methods"),["paintPet","petKey","callPet","petMaker","collar","tags","petScore"],"Working_with_objects",
    tr("Check the answer API fieldless. Distinguish the missing meaning from 0 and empty-line.")]
);
badges.push(["rescue","✧",tr("Guardian"),tr("Make an independent copy of your pet")]);

const petColors = {mint:"#88f7ce",gold:"#ffd269",violet:"#b49aff"};
function petImage({name,fur,collar}) {
  const card = document.createElement("div");
  card.className = "pet";
  card.innerHTML = `<svg viewBox="0 0 140 130" aria-hidden="true">
    <ellipse cx="70" cy="118" rx="52" ry="7" fill="#17152d" opacity=".5"/>
    <path d="M23 54L17 10Q18 4 52 29Q70 24 88 29Q122 4 123 10L117 54C149 136-9 136 23 54" fill="${petColors[fur]}"/>
    <path d="M29 27L32 44L44 35M111 27L108 44L96 35" fill="#633766" opacity=".52"/>
    <path d="M49 57v8m42-8v8" stroke="#272139" stroke-width="8" stroke-linecap="round"/>
    <path d="M64 69l6 6 6-6M70 75q-4 9-11 2m11-2q4 9 11 2" stroke="#272139" stroke-width="3" fill="none"/>
    <path d="M35 96Q70 114 105 96" stroke="${petColors[collar.color]}" stroke-width="10" stroke-linecap="round" fill="none"/>
    <circle cx="70" cy="107" r="8" fill="#ffeb95" stroke="#30243b" stroke-width="2"/>
  </svg>`;
  card.append(name);
  return card;
}

function objects(game) {
  if (game.mode === "javascript") return studio(game);
  const id = game.id;
  const a = {name:tr("Peaks"),fur:"mint",collar:{color:"violet"}};
  const b = {name:tr("Suite"),fur:"gold",collar:{color:"mint"}};
  const table = document.createElement("div");
  table.className = "pets";
  scene.append(table);
  const display = (...pets) => table.replaceChildren(...pets.map(petImage));
  const code = document.createElement("pre");
  controls.append(code);
  function options(labels,action,selected) {
    const row = document.createElement("div");
    row.className = "row petActions";
    controls.append(row);
    labels.forEach((label,i) => {
      const button = document.createElement("button");
      button.textContent = label;
      if (selected !== undefined) button.setAttribute("aria-pressed",i===selected);
      button.onclick = () => {
        $("feedback").textContent = "";
        if (selected !== undefined) {
          for (const child of row.children) child.setAttribute("aria-pressed",child === button);
        }
        action(i,button);
      };
      row.append(button);
    });
  }
  go.textContent = tr("Check it out");
  function check(ok,error) {
    if (ok) win();
    else {
      wrongChoice();
      $("feedback").textContent = error;
    }
  }
  if (id === "paintPet") {
    a.fur = "violet";
    let key = "fur";
    function draw() {
      display(a);
      code.textContent = `const pet = {\n  fur: "${a.fur}",\n  collar: "${a.collar.color}"\n};`;
      $("trace").textContent = `${tr("Brush")} → pet.${key}`;
    }
    options([tr("Fur"),tr("Collar")],i => { key = i ? "collar" : "fur"; draw(); },0);
    options([tr("Mint"),tr("Gold"),tr("Purple")],i => {
      const color = Object.keys(petColors)[i];
      if (key === "fur") a.fur = color;
      else a.collar.color = color;
      draw();
    });
    draw();
    go.onclick = () => check(a.fur==="mint" && a.collar.color==="gold",tr("We do fur: mint and collar: gold."));
  } else if (id === "twins" || id === "nested") {
    const nested = id==="nested";
    const methods = nested ? ["{ ...a }","{ ...a, collar: { ...a.collar } }"] : ["a","{ ...a }"];
    let left, right, method;
    function draw(painted) {
      const shared = nested ? left.collar === right.collar : left === right;
      display({...left,name:"A"},{...right,name:tr("B")});
      const field = nested ? "collar.color" : "fur";
      code.textContent = `const b = ${methods[method]};` + (painted ? `\nb.${field} = "gold";` : "");
      $("trace").textContent = `${nested ? tr("Collars") : tr("Facilities")}: a → #1 · b → #${shared ? 1 : 2}`;
    }
    function copy(i) {
      method = i;
      left = structuredClone(a);
      right = nested ? {...left,collar:i ? {...left.collar} : left.collar} : i ? {...left} : left;
      draw(false);
    }
    options(nested ? [tr("Only fur"),tr("And a collar")] : [tr("Reference"),tr("Copy")],copy,0);
    copy(0);
    go.textContent = tr("Repaint B");
    go.onclick = () => {
      if (nested) right.collar.color = "gold";
      else right.fur = "gold";
      draw(true);
      check(left.fur==="mint" && left.collar.color==="violet",tr("Both have changed! Change the copying method to restore the original colors."));
    };
  } else if (id === "release") {
    const refs = [a,a];
    function draw() {
      const count = refs.filter(Boolean).length;
      display(a);
      table.classList.toggle("ghost",!count);
      code.textContent = refs.map((ref,i)=>`${i ? "b" : "a"} → ${ref ? tr("Peaks #1") : "null"}`).join("\n");
      $("trace").textContent = count ? `${tr("References")}: ${count}` : tr("There's no way to the object");
    }
    draw();
    options(["a = null","b = null"],(i,button) => {
      refs[i] = null;
      button.disabled = true;
      draw();
    });
    go.onclick = () => check(!refs.some(Boolean),tr("Peak can still be reached. Delete the remaining links."));
  } else if (id === "callPet") {
    function speak() { return this.name; }
    a.speak = b.speak = speak;
    display(a,b);
    code.textContent = "function speak() {\n  return this.name;\n}\na.speak = b.speak = speak;";
    let calls = [];
    options(["a.speak()","b.speak()"],i => {
      const pet = i ? b : a;
      calls = [...calls,pet.speak()].slice(-2);
      $("trace").textContent = `this → ${i ? "b" : "a"} · ${calls.join(" → ")}`;
      [...table.children].forEach((el,j)=>el.classList.toggle("speaking",i===j));
    });
    go.onclick = () => check(calls[0]===b.name && calls[1]===a.name,tr("Need two last voices: Lux → Peaks."));
  }
}
