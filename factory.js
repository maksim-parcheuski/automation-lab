"use strict";

const factoryLessons = [
  {
    id:"beltIndex", name:"Индекс", title:"Достань третью деталь",
    intro:"Нажми на номер ячейки под конвейером. Нужна третья деталь слева — золотая семёрка.",
    input:[1,3,7,2], options:[0,1,2,3], target:[7],
    formula:i=>`parts[${i}]`, transform:(parts,i)=>[parts[i]],
    hint:"У первой детали индекс 0. У второй — 1. Какой индекс у третьей?",
    win:"В массиве из четырёх деталей доступны индексы от 0 до 3."
  },
  {
    id:"beltQueue", name:"Очередь", title:"Первый пришёл — первый ушёл",
    intro:"Отправь первую деталь на проверку. На выходной ленте должен остаться хвост очереди: 3, 7, 2.",
    input:[1,3,7,2], options:["pop","shift"],target:[3,7,2],
    formula:m=>`parts.${m}();\n// Остаток на ленте`,
    transform:(parts,m)=>{ parts[m](); return parts; },
    hint:"pop() удаляет последнюю деталь, shift() — первую.",
    win:"Обе команды изменяют массив. Для эксперимента каждый раз берём свежую копию ленты."
  },
  {
    id:"beltFilter", name:"Сито", title:"Пропусти крупные",
    intro:"На склад нужны детали размером от 5 включительно. Сохрани порядок и обе пятёрки.",
    input:[2,5,7,1,5],options:[">","<",">="],target:[5,7,5],
    formula:op=>`parts.filter(n => n ${op} 5)`,
    transform:(parts,op)=>parts.filter(n=>op===">" ? n>5 : op==="<" ? n<5 : n>=5),
    hint:"Сравни результат для детали с размером ровно 5.",
    win:"filter отбирает элементы, не меняя их значения. Повторы сохраняются."
  },
  {
    id:"beltMap", name:"Пресс", title:"Удвой каждую деталь",
    intro:"Деталей должно остаться столько же. Удвой значение на каждой.",
    input:[2,1,3,4],options:["+ 2","* 2","- 1"],target:[4,2,6,8],
    formula:op=>`parts.map(n => n ${op})`,
    transform:(parts,op)=>parts.map(n=>op==="+ 2" ? n+2 : op==="* 2" ? n*2 : n-1),
    hint:"Двойку и + 2, и * 2 превращают в четвёрку. Проверь на единице.",
    win:"map возвращает новый массив той же длины. Каждое значение проходит через функцию."
  },
  {
    id:"beltSum", name:"Весы", title:"Взвесь всю партию",
    intro:"Начни с нуля и собери общий вес деталей в одно число. Под лентой видно, как меняется сумма.",
    input:[2,1,4,3], options:["−","+","×"], target:[10],
    formula:op=>`parts.reduce(\n  (sum, n) => sum ${{"−":"-","×":"*","+":"+"}[op]} n, 0\n)`,
    transform:(parts,op,trace)=>[parts.reduce((sum,n)=>{
      const next = op==="+" ? sum+n : op==="−" ? sum-n : sum*n;
      trace.push(next);
      return next;
    },0)],
    hint:"Второй аргумент reduce — начальный вес. К нему нужно прибавлять вес каждой детали.",
    win:"reduce передаёт накопленное значение на следующий шаг. Пустая партия вернула бы начальный ноль."
  },
  {
    id:"beltSort", name:"Ревью ИИ", title:"Почему 10 меньше 2?", mode:"javascript",
    intro:"ИИ отсортировал номера как текст. Исправь сравнение: нужны числа по возрастанию. Сохрани исходный массив.",
    fn:"sortParts",immutable:true,starter:"function sortParts(parts) {\n  return [...parts].sort();\n}",
    tests:[[[3,1,2],[1,2,3]],[[10,2,1],[1,2,10]],[[0,-2,-10,0],[-10,-2,0,0]],[[],[]]],
    hint:"sort() сравнивает строковые представления. Передай в sort функцию (a, b) => a - b.",
    win:"Без функции сравнения строка «10» идёт перед «2». Копия через spread защитила исходный массив от сортировки."
  },
  {
    id:"beltSet", name:"Дубли", title:"По одному экземпляру", mode:"javascript",
    intro:"Оставь первое появление каждого номера. Порядок поступления важен. Замени одну строку.",
    fn:"unique",starter:"function unique(parts) {\n  return [...parts];\n}",
    tests:[[[3,1,3,2,1],[3,1,2]],[[0,0],[0]],[[7],[7]],[[],[]]],
    hint:"new Set(parts) хранит уникальные значения в порядке добавления. Оберни его в [...], чтобы получить массив.",
    win:"Set удаляет повторные значения, но не сортирует. Так можно проверить повторяющиеся ID в ответе API."
  },
  {
    id:"beltWalk", name:"Обход", title:"Прочитай штамп", mode:"javascript",
    intro:"Код выгравирован на деталях по одной букве. Цикл сейчас берёт индексы. Замени in на конструкцию, которая берёт значения.",
    fn:"stamp",starter:"function stamp(letters) {\n  let text = '';\n  for (const ch in letters) {\n    text += ch;\n  }\n  return text;\n}",
    tests:[[["O","K"],"OK"],[["A","1","A"],"A1A"],[[],""]],
    hint:"for…of использует итератор массива. for…in перечисляет ключи свойств.",
    win:"for…of получает значения. Так же можно обходить строки, Set и другие итерируемые объекты."
  },
  {
    id:"beltMapKeys", name:"Склад", title:"Сосчитай коробки", mode:"javascript",
    intro:"На складе есть красные и синие коробки. Исправь подсчёт повторов в Map. Верни пару: сколько red, сколько blue.",
    fn:"boxes",starter:`function boxes(colors) {
  const totals = new Map();
  for (const c of colors) {
    totals.set(c, 1);
  }
  return [totals.get("red") ?? 0,
    totals.get("blue") ?? 0];
}`,
    tests:[[["red","blue"],[1,1]],[["blue","blue"],[0,2]],[["red","blue","red"],[2,1]],[[],[0,0]]],
    hint:"Вместо постоянной единицы запиши (totals.get(c) ?? 0) + 1.",
    win:"Каждый ключ Map хранит своё значение. Обновление счётчика сохраняет число прошлых появлений."
  },
  {
    id:"beltStock", name:"Остатки", title:"Названия или количества?", mode:"javascript",
    intro:"Табло ждёт массив количеств, а получает названия ячеек. Выбери подходящий метод Object.",
    fn:"amounts",starter:"function amounts(stock) {\n  return Object.keys(stock);\n}",
    tests:[[{A:4,B:0},[4,0]],[{X:3,Y:5,Z:8},[3,5,8]],[{},[]]],
    hint:"keys возвращает ключи, values — значения, entries — пары. Нужны только значения.",
    win:"Object.values не отбрасывает нули. Пустая ячейка тоже попала на табло."
  },
  {
    id:"beltSwap", name:"Обмен", title:"Переверни пару", mode:"javascript",
    intro:"Датчик прислал [ширина, высота]. Распакуй пару и верни [высота, ширина].",
    fn:"rotate",starter:"function rotate(pair) {\n  const [width, height] = pair;\n  return [width, height];\n}",
    tests:[[[2,4],[4,2]],[[8,1],[1,8]],[[0,3],[3,0]]],
    hint:"В строке с return поставь height перед width. Первая строка уже дала имена обоим значениям.",
    win:"Деструктуризация связывает переменные с позициями массива. Для результата ты выбрал другой порядок."
  },
  {
    id:"beltBatch", name:"Финал", title:"Запусти свою линию", mode:"javascript",
    intro:"Оставь детали от 5 включительно, затем удвой размер каждой. Верни новый массив, не меняя исходный. Сохрани повторы.",
    fn:"batch",immutable:true,starter:"function batch(parts) {\n  // Сначала сито, потом пресс\n}",
    tests:[[[2,5,7,1,5],[10,14,10]],[[3,4],[]],[[9,5],[18,10]],[[],[]]],
    hint:"Соедини методы точкой: parts.filter(...).map(...). Условие n >= 5 проверяет размер до удвоения.",
    win:"Линия готова! Объясни ментору, на каком входе перестановка фильтра и пресса изменит результат."
  }
];
lessons.push(...factoryLessons);
worlds.push({title:"Фабрика",engine:"factory",icon:"⚙",description:"От конвейера деталей к цепочкам filter и map",
  ids:factoryLessons.map(game=>game.id)});
skills.push(
  ["Обработка массивов",["beltIndex","beltQueue","beltFilter","beltMap","beltSum","beltSort","beltBatch"],"Indexed_collections",
    "Отбери товары в наличии, получи их цены и сравни итог с суммой в корзине. Отдельно проверь пустой список."],
  ["Коллекции и перебор",["beltSet","beltWalk","beltMapKeys","beltStock","beltSwap"],"Keyed_collections",
    "Сравни длину списка ID с размером Set. Если они различаются, в ответе есть повторные ID."]
);
badges.push(["beltBatch","⚙","Инженер линии","Запустить цепочку обработки массива"]);

function factory(game) {
  if (game.mode === "javascript") return studio(game);
  function belt(label,parts) {
    const line = document.createElement("div");
    line.className = "belt";
    line.setAttribute("aria-label",label);
    for (const part of parts) {
      const piece = document.createElement("b");
      piece.textContent = part;
      if (part === 7) piece.className = "goldPiece";
      line.append(piece);
    }
    scene.append(label,line);
  }
  const row = document.createElement("div");
  row.className = "row";
  const code = document.createElement("pre");
  controls.append(row,code);
  function select(option) {
    for (const button of row.children) button.setAttribute("aria-pressed",button.textContent===String(option));
    const trace = [];
    const output = game.transform([...game.input],option,trace);
    scene.replaceChildren();
    belt("Вход",game.input);
    belt("Выход",output);
    $("trace").textContent = trace.length ? `0 → ${trace.join(" → ")}` : `Цель: [${game.target.join(", ")}]`;
    code.textContent = `const parts = [${game.input.join(", ")}];\n${game.formula(option)}`;
    $("feedback").textContent = "";
    go.onclick = () => {
      if (matchesExpected(output,game.target)) win();
      else $("feedback").textContent = `Получилось [${output.join(", ")}]. Нужно [${game.target.join(", ")}].`;
    };
  }
  for (const option of game.options) {
    const button = document.createElement("button");
    button.textContent = option;
    button.onclick = () => select(option);
    row.append(button);
  }
  go.textContent = "Проверить";
  select(game.options[0]);
}
