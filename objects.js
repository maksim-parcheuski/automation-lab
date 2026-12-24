"use strict";

const petLessons = [
  {
    id:"paintPet", name:tr("Color"), title:tr("Paint Pix"),
    intro:tr("Pix has two properties: fur and collar. Make the fur mint and the collar gold."),
    hint:tr("Choose fur or collar, then select a color."),
    win:tr("Assigning to pet.fur changes only that property. The others stay the same.")
  },
  {
    id:"petKey", name:tr("Property key"), title:tr("What's his name?"), mode:"javascript",
    intro:tr("The scanner reads the wrong field. Run the code, then return the pet's name from the name property."),
    fn:"readName",starter:"function readName(pet) {\n  return pet.fur;\n}",
    tests:[[{name:"Pix",fur:"mint"},"Pix"],[{name:"Lux",fur:"gold"},"Lux"],[{name:"Kit"},"Kit"]],
    hint:tr("Write the property name after the dot: pet.name."),
    win:tr("Dot notation reads a property. If the property doesn't exist, you get undefined.")
  },
  {
    id:"twins", name:tr("Twins"), title:tr("One brush, two pets"),
    intro:tr("Paint B gold. If A changes too, try another way to copy the pet. Leave A mint and B gold."),
    hint:tr("b = a gives the same object a second name. Choose { ...a }, then repaint B."),
    win:tr("Two variables can reference the same object. Using spread creates a new object with its own properties.")
  },
  {
    id:"nested", name:tr("Collar"), title:tr("A shared collar?"),
    intro:tr("The pets have separate fur colors but share a nested collar object. Make B's collar gold and keep A's collar purple."),
    hint:tr("Copying the outer object doesn't copy the nested object. Choose the option that also copies collar."),
    win:tr("Spread makes a shallow copy. Copy the nested collar separately to change it independently.")
  },
  {
    id:"release", name:tr("Memory"), title:tr("Break the ties"),
    intro:tr("Two variables reference Pix. Clear them one at a time and watch when the object becomes unreachable."),
    hint:tr("Run both commands. Pix remains reachable while a variable still points to it."),
    win:tr("An unreachable object can be garbage collected. The engine decides when that happens.")
  },
  {
    id:"callPet", name:tr("Voice"), title:tr("Who said meow?"),
    intro:tr("Both pets share the speak method. Call it for Lux first, then Pix. Watch the value of this."),
    hint:tr("The method reads the name of the object before the dot. Choose b.speak(), then a.speak()."),
    win:tr("In b.speak(), this refers to b. The same function works for both pets.")
  },
  {
    id:"petMaker", name:tr("Constructor"), title:tr("Create a kitten"), mode:"javascript",
    intro:tr("The Pet constructor writes to this. Fix the call inside make so it creates and returns a pet."),
    fn:"make",starter:"function Pet(name) {\n  this.name = name;\n}\nfunction make(name) {\n  return Pet(name);\n}",
    tests:[["Nox",{name:"Nox"}],["Mia",{name:"Mia"}]],
    hint:tr("Add new before Pet(name). In strict mode, calling Pet directly leaves this undefined."),
    win:tr("new creates an object and calls the constructor with that object as this. Here it returns the new object.")
  },
  {
    id:"collar", name:tr("Search"), title:tr("What if there's no collar?"), mode:"javascript",
    intro:tr("Return the tag ID. If the pet or collar is missing, return null. Zero is a valid ID."),
    fn:"tag",starter:"function tag(pet) {\n  return pet.collar.id;\n}",
    tests:[[{collar:{id:7}},7],[{collar:{id:0}},0],[{},null],[null,null]],
    hint:tr("Use ?. after pet and collar, then add ?? null."),
    win:tr("Optional chaining stops at null or undefined. The ?? operator preserves zero.")
  },
  {
    id:"tags", name:tr("Symbols"), title:tr("Two tags with the same name"), mode:"javascript",
    intro:tr("Two scanners write to one object. Give each a separate symbol key with the description id so both records survive."),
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
    hint:tr("Replace \"id\" with Symbol(\"id\") in both key declarations. Each call creates a unique key."),
    win:tr("Symbols with the same description are still distinct. The scanners no longer overwrite each other's records.")
  },
  {
    id:"petScore", name:tr("Scales"), title:tr("Weigh Pix"), mode:"javascript",
    intro:tr("The scale calls Number(pet). Fix valueOf so it returns the weight in grams as a number, not text with a unit."),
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
    win:tr("When converting an ordinary object to a number, JavaScript tries valueOf first. Your method returned a number.")
  },
  {
    id:"rescue", name:tr("Final challenge"), title:tr("Save the original"), mode:"javascript",
    intro:tr("Copy the pet and change the collar color to violet. Keep the other fields and leave the original object unchanged."),
    fn:"repaint",immutable:true,starter:`function repaint(pet) {
  const copy = { ...pet };
  copy.collar.color = "violet";
  return copy;
}`,
    tests:[[{name:"Pix",collar:{color:"gold",id:0}},{name:"Pix",collar:{color:"violet",id:0}}],
      [{name:"Lux",age:2,collar:{color:"mint"}},{name:"Lux",age:2,collar:{color:"violet"}}]],
    hint:tr("Copy the pet with collar: { ...pet.collar } on the first line. The next line will change only the copy."),
    win:tr("The tests checked both the result and the original input. This catches setup code that accidentally changes another test's data.")
  }
];
lessons.push(...petLessons);
worlds.push({title:tr("Pet lab"),engine:"objects",icon:"ฅ",description:tr("Objects, references and independent copies"),
  ids:petLessons.map(game=>game.id)});
skills.push(
  [tr("References and copies"),["twins","nested","release","rescue"],"Working_with_objects",
    tr("Create two test profiles from one template. Change the address of the second one and make sure the first one hasn't changed.")],
  [tr("Properties and methods"),["paintPet","petKey","callPet","petMaker","collar","tags","petScore"],"Working_with_objects",
    tr("Test an API response with a missing field. Distinguish a missing value from zero and an empty string.")]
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
  const a = {name:tr("Pix"),fur:"mint",collar:{color:"violet"}};
  const b = {name:tr("Lux"),fur:"gold",collar:{color:"mint"}};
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
  go.textContent = tr("Check");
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
    go.onclick = () => check(a.fur==="mint" && a.collar.color==="gold",tr("Make the fur mint and the collar gold."));
  } else if (id === "twins" || id === "nested") {
    const nested = id==="nested";
    const methods = nested ? ["{ ...a }","{ ...a, collar: { ...a.collar } }"] : ["a","{ ...a }"];
    let left, right, method;
    function draw(painted) {
      const shared = nested ? left.collar === right.collar : left === right;
      display({...left,name:"A"},{...right,name:tr("B")});
      const field = nested ? "collar.color" : "fur";
      code.textContent = `const b = ${methods[method]};` + (painted ? `\nb.${field} = "gold";` : "");
      $("trace").textContent = `${nested ? tr("Collars") : tr("Objects")}: a → #1 · b → #${shared ? 1 : 2}`;
    }
    function copy(i) {
      method = i;
      left = structuredClone(a);
      right = nested ? {...left,collar:i ? {...left.collar} : left.collar} : i ? {...left} : left;
      draw(false);
    }
    options(nested ? [tr("Only fur"),tr("Fur and collar")] : [tr("Reference"),tr("Copy")],copy,0);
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
      code.textContent = refs.map((ref,i)=>`${i ? "b" : "a"} → ${ref ? tr("Pix #1") : "null"}`).join("\n");
      $("trace").textContent = count ? `${tr("References")}: ${count}` : tr("Object unreachable");
    }
    draw();
    options(["a = null","b = null"],(i,button) => {
      refs[i] = null;
      button.disabled = true;
      draw();
    });
    go.onclick = () => check(!refs.some(Boolean),tr("Pix is still reachable. Clear the remaining references."));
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
    go.onclick = () => check(calls[0]===b.name && calls[1]===a.name,tr("The last two calls should be Lux → Pix."));
  }
}
