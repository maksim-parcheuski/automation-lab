"use strict";

const archiveLessons = [
  {
    id:"cleanLabel",name:"Этикетка",title:"Сними лишнее",
    intro:"На пропуске должно остаться только NOVA. Выбери две операции. Точки на табло обозначают пробелы.",
    hint:"Сначала убери пробелы по краям через trim(), затем переведи буквы в верхний регистр.",
    win:"Методы возвращают новые строки. У исходной этикетки регистр и пробелы не изменились."
  },
  {
    id:"prefix",name:"Штамп",title:"Проверь начало строки",mode:"javascript",
    intro:"Пропускай записи, которые начинаются с QA-. Одного совпадения в середине недостаточно. Регистр важен.",
    fn:"valid",starter:"function valid(code) {\n  return code.includes('QA-');\n}",
    tests:[["QA-42",true],["XQA-42",false],["qa-42",false],["",false],["QA-",true]],
    hint:"includes ищет где угодно. Попробуй метод startsWith с тем же аргументом.",
    win:"Строка XQA-42 отличила проверку префикса от поиска подстроки."
  },
  {
    id:"roundLabel",name:"Точность",title:"Найди лишние цифры",
    intro:"Выбери формат для экрана: ровно два знака после точки, даже у целых значений. В памяти исходные числа останутся прежними.",
    hint:"toFixed(n) возвращает строку с n знаками после точки.",
    win:"0.1 + 0.2 хранится не точно как 0.3. toFixed(2) подходит для отображения, но не меняет точность самой арифметики."
  },
  {
    id:"validReading",name:"Показания",title:"Никаких пустых нулей",mode:"javascript",
    intro:"Прими только строки, из которых получается конечное число. Пустую строку и одни пробелы отвергни. Строка «0» подходит.",
    fn:"reading",starter:`function reading(text) {
  return Number.isFinite(Number(text));
}`,
    tests:[["0",true],[" -2.5 ",true],["",false],["   ",false],["12px",false],["Infinity",false]],
    hint:"До проверки числа добавь text.trim() !== '' &&. Number('') даёт 0.",
    win:"Пустое значение и настоящий ноль могут выглядеть одинаково после преобразования. Поэтому сначала проверяют исходный ввод."
  },
  {
    id:"zone",name:"Часы",title:"Вчера или сегодня?",
    intro:"Запись сделана 1 января в 00:30 по UTC+03:00. Переведи часы на UTC. Добейся правильной даты и времени.",
    hint:"Часы в UTC+03:00 опережают UTC на три часа. Переведи стрелки назад.",
    win:"Один момент может попасть в разные дни. В ISO-строке Z означает UTC, а +03:00 — смещение на три часа."
  },
  {
    id:"elapsed",name:"Интервал",title:"Сколько прошло секунд?",mode:"javascript",
    intro:"В паре две отметки времени в формате ISO. Вычти начало из конца и верни длительность в секундах.",
    fn:"seconds",starter:`function seconds(pair) {
  const [start, end] = pair;
  return Date.parse(end) - Date.parse(start);
}`,
    tests:[
      [["2026-01-01T00:00:00Z","2026-01-01T00:00:05Z"],5],
      [["2026-01-01T00:30:00+03:00","2025-12-31T21:30:00Z"],0],
      [["2025-12-31T23:59:58Z","2026-01-01T00:00:01Z"],3]
    ],
    hint:"Date.parse возвращает миллисекунды. Заключи разность в скобки и раздели на 1000.",
    win:"Вычитание временных меток учитывает и смену даты, и разные смещения часовых поясов."
  },
  {
    id:"packet",name:"Упаковка",title:"Что попадёт в JSON?",
    intro:"Выбери поля, которые останутся после JSON.stringify. В объекте есть строка, ноль, undefined и null.",
    hint:"Свойство со значением undefined пропадает при сериализации объекта. Ноль и null остаются.",
    win:"JSON не хранит undefined. В объекте такое поле исчезает, а в массиве на его месте будет null."
  },
  {
    id:"weakKeys",name:"Кэш",title:"Не задерживай архив",
    intro:"Нужно связать карточку с заметкой, не удерживая её в памяти одним только ключом. Выбери коллекцию и ключ, чтобы получить «готово».",
    hint:"Map хранит сильную ссылку на ключ. WeakMap подходит для объекта, но не для его строкового имени.",
    win:"Ключ WeakMap сравнивается по идентичности. Когда ключ больше нигде не нужен, сама коллекция не мешает его сборке."
  },
  {
    id:"weakSeen",name:"Повтор",title:"Видели именно эту карточку?",mode:"javascript",
    intro:"WeakSet хранит обработанные карточки. Проверь сам объект, а не копию. Две карточки могут иметь одинаковые имена.",
    fn:"seen",starter:`function seen(repeat) {
  const a = { name: 'nova' };
  const b = repeat ? a : { ...a };
  const processed = new WeakSet([a]);
  return processed.has({ ...b });
}`,
    tests:[[true,true],[false,false]],
    hint:"Каждый литерал { ...b } создаёт новый объект. Передай в has саму переменную b.",
    win:"WeakSet узнаёт ссылку, а не совпадающие свойства. Копия с тем же именем — другой объект."
  },
  {
    id:"decodePacket",name:"Финал",title:"Расшифруй пакет",mode:"javascript",
    intro:"Пришла корректная JSON-строка. Верни поле id. Если поля нет или значение null, верни строку «нет». Не потеряй ноль.",
    fn:"decode",starter:`function decode(text) {
  // Преврати строку в объект
}`,
    tests:[['{"id":0}',0],['{"id":12}',12],['{"id":null}',"нет"],['{}',"нет"]],
    hint:"Используй JSON.parse(text), прочитай .id и добавь ?? 'нет'.",
    win:"Ты отделил чтение формата от проверки данных. В тестах API важно отличать строку ответа от разобранного объекта."
  }
];
lessons.push(...archiveLessons);
worlds.push({title:"Архив",engine:"archive",icon:"▤",description:"Метки, показания, часы и пакеты JSON",ids:archiveLessons.map(g=>g.id)});
skills.push(
  ["Строки и числа",["cleanLabel","prefix","roundLabel","validReading"],"Text_formatting",
    "Проверь поле ввода с пробелами, пустой строкой и нулём. Сравни сырое значение и текст, который увидит пользователь."],
  ["Время и обмен данными",["zone","elapsed","packet","decodePacket"],"Numbers_and_strings",
    "Проверь ISO-метки с разными смещениями. При сравнении ответов API различай null и отсутствие поля."],
  ["Слабые коллекции",["weakKeys","weakSeen"],"Keyed_collections",
    "Привяжи служебные сведения к объекту страницы через WeakMap. Не строй проверки на том, когда сработает сборщик мусора."]
);
badges.push(["decodePacket","▤","Архивариус","Разобрать пакет без потери нуля"]);

function archive(game) {
  if (game.mode === "javascript") return studio(game);
  const code = document.createElement("pre");
  controls.append(code);
  const display = document.createElement("div");
  display.className = "output";
  scene.append(display);
  go.textContent = "Проверить";
  function check(message) {
    $("feedback").textContent = "";
    go.onclick = () => {
      if (message) $("feedback").textContent = message;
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
      check(result === "NOVA" && selected.length === 2 ? "" : "Нужны две операции и ни одной точки на выходе.");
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
      check(i===2 ? "" : "Нужно ровно две цифры после точки у каждого показания.");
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
      $("trace").textContent = `Сдвиг: ${shift} ч`;
      check(time.getTime()===target.getTime() ? "" : "Смещение +03:00 означает, что местные часы впереди UTC.");
    };
    const row = buttons(["−1 ч","+1 ч"],i=>{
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
      display.textContent = `Твой прогноз:\n{ ${chosen.map(k=>`"${k}": ${JSON.stringify(packet[k])}`).join(", ")} }`;
      $("feedback").textContent = "";
      go.onclick = () => {
        if (chosen.join() === Object.keys(JSON.parse(actual)).join()) {
          display.textContent = actual;
          win();
        } else $("feedback").textContent = "Проверь, чем undefined отличается от null и 0.";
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
      code.textContent = `const card = {name: "Nova"};\nconst cache = new ${weak ? "WeakMap" : "Map"}();\ncache.set(${objectKey ? "card" : "card.name"}, "готово");\ncache.get(card);`;
      if (weak && !objectKey) {
        display.textContent = "TypeError · строка не подходит для ключа WeakMap";
        check("Используй саму карточку, а не имя.");
        return;
      }
      cache.set(objectKey ? card : card.name,"готово");
      display.textContent = `cache.get(card) → ${cache.get(card)}\n${weak ? "Слабый ключ" : "Обычная коллекция"}`;
      check(!objectKey ? "Ключ записи отличается от ключа чтения." : weak ? "" : "Заметка найдена, но Map удерживает ключ.");
    }
    buttons(["Map","WeakMap"],i=>{ weak=!!i;draw();return [i]; }).children[0].click();
    buttons(["card.name","card"],i=>{ objectKey=!!i;draw();return [i]; }).children[0].click();
  }
}
