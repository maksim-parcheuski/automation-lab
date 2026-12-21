"use strict";

const petLessons = [
  {
    id:"paintPet", name:"Окрас", title:"Перекрась Пикса",
    intro:"У Пикса два свойства: мех и ошейник. Сделай мех мятным, а ошейник — золотым.",
    hint:"fur — цвет меха, collar — цвет ошейника. Выбери свойство, затем краску.",
    win:"Запись pet.fur меняет одно свойство объекта. Остальные свойства остаются как были."
  },
  {
    id:"petKey", name:"Ключ", title:"Как его зовут?", mode:"javascript",
    intro:"Сканер читает не то поле. Верни имя питомца из свойства name. Попробуй запустить исходный код.",
    fn:"readName",starter:"function readName(pet) {\n  return pet.fur;\n}",
    tests:[[{name:"Пикс",fur:"mint"},"Пикс"],[{name:"Люкс",fur:"gold"},"Люкс"],[{name:"Кит"},"Кит"]],
    hint:"После точки напиши имя нужного свойства: pet.name.",
    win:"Точка даёт доступ к свойству. Если его нет, чтение вернёт undefined."
  },
  {
    id:"twins", name:"Близнецы", title:"Одна краска на двоих",
    intro:"Попробуй перекрасить Б в золотой. Если А тоже меняет цвет, смени способ копирования. Оставь А мятным, а Б золотым.",
    hint:"b = a даёт второе имя тому же объекту. Выбери { ...a }, затем снова перекрась Б.",
    win:"Две переменные могут ссылаться на один объект. Копия через spread получает отдельный набор свойств."
  },
  {
    id:"nested", name:"Ошейник", title:"Опять вместе?",
    intro:"Теперь у каждого свой мех, но внутри есть объект collar. Сделай ошейник Б золотым, не трогая фиолетовый ошейник А.",
    hint:"Копия внешнего объекта не копирует вложенный. Выбери вариант с отдельной копией collar.",
    win:"Копия через spread поверхностная. Если нужно независимо менять ошейник, скопируй и его."
  },
  {
    id:"release", name:"Память", title:"Разорви связи",
    intro:"В этой модели к Пиксу ведут две ссылки. Обнули их по очереди и посмотри, когда объект станет недостижимым.",
    hint:"Нажми обе команды. Пока хотя бы одна переменная указывает на Пикса, до него можно добраться.",
    win:"Недостижимый объект можно собрать. Настоящий сборщик мусора сам решает, когда это сделать."
  },
  {
    id:"callPet", name:"Голос", title:"Кто сказал «мяу»?",
    intro:"Оба питомца используют один метод speak. Позови сначала Люкса, затем Пикса. Наблюдай за значением this.",
    hint:"Метод читает имя у того, кто стоит перед точкой. Выбери b.speak(), потом a.speak().",
    win:"При вызове b.speak() значением this становится b. Одна функция обслуживает два объекта."
  },
  {
    id:"petMaker", name:"Конструктор", title:"Собери котёнка", mode:"javascript",
    intro:"Конструктор Pet записывает имя в this. Исправь вызов внутри make, чтобы он создал и вернул питомца.",
    fn:"make",starter:"function Pet(name) {\n  this.name = name;\n}\nfunction make(name) {\n  return Pet(name);\n}",
    tests:[["Нокс",{name:"Нокс"}],["Мия",{name:"Мия"}]],
    hint:"Добавь new перед Pet(name). При вызове без new в строгом режиме this здесь равно undefined.",
    win:"new создаёт объект, вызывает конструктор с этим объектом в роли this и в данном случае возвращает его."
  },
  {
    id:"collar", name:"Поиск", title:"А если ошейника нет?", mode:"javascript",
    intro:"Верни номер бирки. Если питомец или ошейник отсутствует, верни null. Номер 0 настоящий.",
    fn:"tag",starter:"function tag(pet) {\n  return pet.collar.id;\n}",
    tests:[[{collar:{id:7}},7],[{collar:{id:0}},0],[{},null],[null,null]],
    hint:"Используй ?. после pet и collar, а в конце ?? null.",
    win:"Опциональная цепочка останавливается на null или undefined. Оператор ?? сохранил ноль."
  },
  {
    id:"tags", name:"Бирки", title:"Две бирки с одним именем", mode:"javascript",
    intro:"Два считывателя пишут в один объект. Замени строковые ключи на два независимых Symbol с описанием id. Сохрани обе записи.",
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
    hint:"В обеих строках с ключами вместо \"id\" напиши Symbol(\"id\"). Каждый вызов создаёт отдельный ключ.",
    win:"Даже с одинаковым описанием символы различны. Два считывателя больше не перезаписывают данные."
  },
  {
    id:"petScore", name:"Весы", title:"Взвесь Пикса", mode:"javascript",
    intro:"Весы вызывают Number(pet). Исправь valueOf, чтобы он возвращал вес в граммах числом, а не строку с единицей измерения.",
    fn:"weigh", starter:`function weigh(grams) {
  const pet = {
    grams,
    valueOf() {
      return this.grams + " г";
    }
  };
  return Number(pet);
}`,
    tests:[[210,210],[900,900],[0,0]],
    hint:"Верни только this.grams. Строку с буквой «г» нельзя преобразовать в число напрямую.",
    win:"При числовом преобразовании обычного объекта JavaScript пробует valueOf. Твой метод вернул число."
  },
  {
    id:"rescue", name:"Финал", title:"Сохрани оригинал", mode:"javascript",
    intro:"Создай копию питомца с новым фиолетовым ошейником (violet). Сохрани все остальные поля. Не меняй исходный объект.",
    fn:"repaint",immutable:true,starter:`function repaint(pet) {
  const copy = { ...pet };
  copy.collar.color = "violet";
  return copy;
}`,
    tests:[[{name:"Пикс",collar:{color:"gold",id:0}},{name:"Пикс",collar:{color:"violet",id:0}}],
      [{name:"Люкс",age:2,collar:{color:"mint"}},{name:"Люкс",age:2,collar:{color:"violet"}}]],
    hint:"В первой строке функции создай копию с полем collar: { ...pet.collar }. Тогда следующая строка изменит только копию.",
    win:"Проверены и результат, и исходные данные. В автотестах так можно заметить, что подготовка одного сценария испортила данные другого."
  }
];
lessons.push(...petLessons);
worlds.push({title:"Питомник",engine:"objects",icon:"ฅ",description:"Объекты, ссылки и независимые копии",
  ids:petLessons.map(game=>game.id)});
skills.push(
  ["Ссылки и копии",["twins","nested","release","rescue"],"Working_with_objects",
    "Создай два тестовых профиля из одного шаблона. Измени адрес у второго и проверь, что первый не изменился."],
  ["Свойства и методы",["paintPet","petKey","callPet","petMaker","collar","tags","petScore"],"Working_with_objects",
    "Проверь ответ API без необязательного поля. Отличай отсутствующее значение от 0 и пустой строки."]
);
badges.push(["rescue","✧","Хранитель","Сделать независимую копию питомца"]);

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
  const a = {name:"Пикс",fur:"mint",collar:{color:"violet"}};
  const b = {name:"Люкс",fur:"gold",collar:{color:"mint"}};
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
  go.textContent = "Проверить";
  function check(ok,error) {
    if (ok) win();
    else $("feedback").textContent = error;
  }
  if (id === "paintPet") {
    a.fur = "violet";
    let key = "fur";
    function draw() {
      display(a);
      code.textContent = `const pet = {\n  fur: "${a.fur}",\n  collar: "${a.collar.color}"\n};`;
      $("trace").textContent = `Кисть → pet.${key}`;
    }
    options(["Мех","Ошейник"],i => { key = i ? "collar" : "fur"; draw(); },0);
    options(["Мята","Золото","Фиолетовый"],i => {
      const color = Object.keys(petColors)[i];
      if (key === "fur") a.fur = color;
      else a.collar.color = color;
      draw();
    });
    draw();
    go.onclick = () => check(a.fur==="mint" && a.collar.color==="gold","Нужны fur: mint и collar: gold.");
  } else if (id === "twins" || id === "nested") {
    const nested = id==="nested";
    const methods = nested ? ["{ ...a }","{ ...a, collar: { ...a.collar } }"] : ["a","{ ...a }"];
    let left, right, method;
    function draw(painted) {
      const shared = nested ? left.collar === right.collar : left === right;
      display({...left,name:"A"},{...right,name:"Б"});
      const field = nested ? "collar.color" : "fur";
      code.textContent = `const b = ${methods[method]};` + (painted ? `\nb.${field} = "gold";` : "");
      $("trace").textContent = `${nested ? "Ошейники" : "Объекты"}: a → #1 · b → #${shared ? 1 : 2}`;
    }
    function copy(i) {
      method = i;
      left = structuredClone(a);
      right = nested ? {...left,collar:i ? {...left.collar} : left.collar} : i ? {...left} : left;
      draw(false);
    }
    options(nested ? ["Только мех","И ошейник"] : ["Ссылка","Копия"],copy,0);
    copy(0);
    go.textContent = "Перекрасить Б";
    go.onclick = () => {
      if (nested) right.collar.color = "gold";
      else right.fur = "gold";
      draw(true);
      check(left.fur==="mint" && left.collar.color==="violet","Изменились оба! Смени способ копирования, чтобы восстановить исходные цвета.");
    };
  } else if (id === "release") {
    const refs = [a,a];
    function draw() {
      const count = refs.filter(Boolean).length;
      display(a);
      table.classList.toggle("ghost",!count);
      code.textContent = refs.map((ref,i)=>`${i ? "b" : "a"} → ${ref ? "Пикс #1" : "null"}`).join("\n");
      $("trace").textContent = count ? `Ссылок: ${count}` : "Нет пути к объекту";
    }
    draw();
    options(["a = null","b = null"],(i,button) => {
      refs[i] = null;
      button.disabled = true;
      draw();
    });
    go.onclick = () => check(!refs.some(Boolean),"До Пикса ещё можно добраться. Удали оставшиеся ссылки.");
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
    go.onclick = () => check(calls[0]===b.name && calls[1]===a.name,"Нужны два последних голоса: Люкс → Пикс.");
  }
}
