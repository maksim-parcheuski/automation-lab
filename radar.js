"use strict";

const radarCases = [
  {
    topic:"radar-edge",name:"Порог",title:"Один лишний шаг",
    lesson:"Проверка на границе отличает строгую проверку от нестрогой.",
    intro:"Щит включается при заряде от 5. ИИ проверил 4 и 6. Найди один заряд, на котором неверный щит выдаст себя.",
    inputs:[3,4,5,6,7],budget:1,expected:x=>x>=5,
    bugs:[["Исключили порог: x > 5",x=>x>5]],
    hint:"Что происходит ровно на пороге?",win:"Только 5 отличает > от >=. Проверки по обе стороны без самой границы пропустили ошибку.",
    discuss:"Если порог поменяется на 10, какие три значения ты выберешь и почему?"
  },
  {
    topic:"radar-band",name:"Коридор",title:"Два края шлюза",
    lesson:"У диапазона две границы. Проверка середины не ловит ошибки на краях.",
    intro:"Шлюз пропускает числа от 2 до 6 включительно. У двух версий разные поломки. Потрать не больше двух сигналов.",
    inputs:[1,2,3,4,5,6,7],budget:2,expected:x=>x>=2 && x<=6,
    bugs:[["Нижняя граница исключена",x=>x>2 && x<=6],["Верхняя граница исключена",x=>x>=2 && x<6]],
    hint:"Одна поломка на входе, другая — на выходе.",win:"Обе границы важны. В реальном наборе добавь соседние значения за пределами диапазона.",
    discuss:"Какой баг обнаружит 7, но пропустят оба выбранных теста?"
  },
  {
    topic:"radar-type",name:"Двойник",title:"Два одинаковых нуля",
    lesson:"Похожие записи могут представлять значения разных типов.",
    intro:"Открыть замок должно только число 0. Одна версия сравнивает через ==, вторая принимает любое число. Выбери два сигнала.",
    inputs:[0,"0",1,"1",null],budget:2,expected:x=>x===0,
    bugs:[["Нестрогое сравнение: x == 0",x=>x==0],["Проверили только тип",x=>typeof x==="number"]],
    hint:"Нужны строка, похожая на ноль, и число, которое не равно нулю.",win:"Строка «0» разоблачает приведение типов. Число 1 ловит проверку только типа.",
    discuss:"Что произойдёт, если передать false в каждую версию?"
  },
  {
    topic:"radar-pair",name:"Датчики",title:"Слепая зона",
    lesson:"Для двух условий полезно изменять каждый вход независимо.",
    intro:"Запуск разрешён, когда оба датчика равны 1. Один автопилот видит только левый, второй — только правый. Третий использует ИЛИ.",
    inputs:[[0,0],[1,1],[1,0],[0,1]],budget:2,expected:([a,b])=>!!(a && b),
    bugs:[["Смотрит только налево",([a])=>!!a],["Смотрит только направо",([,b])=>!!b],["ИЛИ вместо И",([a,b])=>!!(a || b)]],
    hint:"Когда датчики согласны, все реализации отвечают одинаково.",win:"Две смешанные пары ловят сразу три дефекта. Зелёные проверки [0,0] и [1,1] не отличили бы ни одного.",
    discuss:"Какие версии всё ещё прошли бы, если оставить только [1,0]?"
  },
  {
    topic:"radar-zero",name:"Запас",title:"ИИ потерял ноль",
    lesson:"Ложное значение и отсутствие значения — разные ситуации.",
    intro:"Верни число импульсов как есть. Только null и undefined замени на 3. ИИ предложил x || 3. В других версиях забыли один из случаев отсутствия.",
    inputs:[3,undefined,0,1,null,9],budget:3,expected:x=>x??3,
    bugs:[["x || 3",x=>x||3],["Только для null",x=>x===null ? 3 : x],["Только для undefined",x=>x===undefined ? 3 : x]],
    hint:"Проверь выключенный двигатель и оба варианта отсутствующего сигнала.",win:"Ноль — команда не делать импульсы. Условие ?? сохраняет её.",
    discuss:"Какой тест защитит от замены ?? на || при следующем рефакторинге?"
  },
  {
    topic:"radar-sort",name:"Порядок",title:"Мнимый порядок",
    lesson:"Данные должны отличать правильную сортировку от похожих алгоритмов.",
    intro:"Сортируем числа по возрастанию, сохраняя повторы. Одним массивом поймай три дефекта. Сравниваем весь результат, а не только длину.",
    inputs:[[1,2,3],[10,2],[2,2,10],[10,2,2],[3,2,1]],budget:1,
    expected:a=>[...a].sort((a,b)=>a-b),
    bugs:[["Сравнили строки",a=>[...a].sort()],["Удалили повторы",a=>[...new Set(a)].sort((a,b)=>a-b)],["Не сортировали",a=>a]],
    hint:"Нужны одновременно повтор, неправильный исходный порядок и разная длина записи чисел.",
    win:"Один удачный пример проверил три свойства. Отдельные тесты всё ещё полезны для точной диагностики.",
    discuss:"Почему массив [2,2,10] не поймает отсутствие сортировки?"
  },
  {
    topic:"radar-state",name:"Память",title:"След прошлого запуска",
    lesson:"Последовательность действий находит ошибки, невидимые в одном состоянии.",
    intro:"Счётчик стартует с 0. «+» прибавляет 1, «R» сбрасывает в 0. Проверь итог одной последовательности. Дефекты: игнорируют сброс или останавливаются после него.",
    inputs:["+","R","++R","R+","++R+"],budget:1,expected:s=>s.split("R").at(-1).length,
    bugs:[["Сброс пропущен",s=>s.replaceAll("R","").length],["После сброса завис",s=>s.includes("R") ? 0 : s.length]],
    hint:"Накопи заряд до сброса и попробуй добавить заряд после него.",win:"На ++R+ ожидается 1. Без сброса получится 3, при зависании — 0.",
    discuss:"Как проверить состояние сразу после сброса, не дожидаясь последнего действия?"
  },
  {
    topic:"radar-final",name:"Комбо",title:"Три сигнала на пять поломок",
    lesson:"Минимальный набор ищет различия в поведении, а не просто запускает код.",
    intro:"Доступны только целые числа от 1 до 5 включительно. Подбери до трёх проверок. Внутри диапазона есть особый случай — дробь.",
    inputs:[0,1,2,2.5,3,4,5,6],budget:3,expected:x=>Number.isInteger(x) && x>=1 && x<=5,
    bugs:[["Забыли 1",x=>Number.isInteger(x)&&x>1&&x<=5],["Забыли 5",x=>Number.isInteger(x)&&x>=1&&x<5],
      ["Пропустили дробь",x=>x>=1&&x<=5],["Принимают только чётные",x=>Number.isInteger(x)&&x>=1&&x<=5&&x%2===0],
      ["Всегда разрешают",()=>true]],
    hint:"Два края и один недопустимый сигнал между ними.",win:"Все пять известных поломок пойманы. Это не доказательство отсутствия других ошибок. Придумай шестую для капитана.",
    discuss:"Придумай ошибочную реализацию, которая проходит твой набор. Какой тест её разоблачит?"
  }
];

const radarCode = [
  {
    topic:"radar-counter",name:"Счётчик",title:"Тест, который всегда зелёный",
    lesson:"Преврати требование в проверку перехода между двумя состояниями.",
    intro:"После одного клика счётчик увеличивается ровно на 1. Проверка ИИ пропускает двойной клик. Исправь verify: true только для верного результата.",
    fn:"verify",starter:`function verify({before, after}) {
  return after > before;
}`,
    tests:[[{before:0,after:1},true],[{before:4,after:5},true],[{before:1,after:3},false],
      [{before:2,after:2},false],[{before:0,after:"1"},false]],
    hint:"Сравни after с before + 1. Проверь и тип через ===.",
    win:"Ты поймал лишнее увеличение, отсутствие изменения и строку вместо числа.",
    discuss:"Если проверять только after === 1, при каком начальном состоянии тест будет ошибаться?"
  },
  {
    topic:"radar-text",name:"Статус",title:"«Не готов» — тоже «готов»?",
    lesson:"Частичное совпадение текста иногда скрывает противоположный смысл.",
    intro:"Принимай только статус «готов», не учитывая регистр и пробелы по краям. ИИ ищет подстроку. Прогони код и найди ложный успех.",
    fn:"verify",starter:`function verify(text) {
  return text.toLowerCase().includes("готов");
}`,
    tests:[["готов",true],[" ГОТОВ ",true],["Не готов",false],["готовится",false],["",false]],
    hint:"trim() убирает крайние пробелы, toLowerCase() приводит к нижнему регистру. Сравни весь результат.",
    win:"Проверка не путает успешное завершение с ожиданием. В Playwright различай toHaveText и toContainText.",
    discuss:"Когда проверка подстроки будет полезнее полного совпадения?"
  },
  {
    topic:"radar-list",name:"Финал",title:"Одинаковая длина, разные грузы",
    lesson:"Проверяй состав, порядок и количество элементов, а не одно свойство коллекции.",
    intro:"Два массива числовых ID должны совпасть по порядку, включая повторы. Исправь тест, который сравнивает только длину. Входы менять нельзя.",
    fn:"verify",immutable:true,starter:`function verify({expected, actual}) {
  return actual.length === expected.length;
}`,
    tests:[[{expected:[3,7],actual:[3,7]},true],[{expected:[3,7],actual:[7,3]},false],
      [{expected:[2,2],actual:[2,9]},false],[{expected:[4],actual:[4,1]},false],
      [{expected:[],actual:[]},true],[{expected:[5,6],actual:[5]},false]],
    hint:"Сохрани проверку длины. Добавь через && вызов actual.every((id, i) => id === expected[i]).",
    win:"Теперь тест отклоняет подмену, перестановку, лишние и недостающие элементы. Ты проверил собственную проверку.",
    discuss:"Если порядок больше не важен, как сравнить массивы без потери повторов и изменения входов?"
  }
];

addWorkshop({
  title:"Радар ошибок",track:"radar",icon:"◎",badge:"Охотник за багами",
  description:"Выбери минимум тестов, которые отличат сломанные версии от верной",
  guide:"https://stryker-mutator.io/docs/",example:"Измени одно условие в учебной версии программы. Если тесты всё ещё зелёные, проверь данные и ожидания.",
  items:[...radarCases.map(game=>({...game,interact:bugRadar})),...radarCode].map(game=>({...game,doc:""}))
});

function radarValue(value) {
  return value===undefined ? "undefined" : JSON.stringify(value);
}
function scanVersions(game,indices) {
  return game.bugs.map(([name,run])=>{
    for (const i of indices) {
      const input = game.inputs[i];
      const expected = game.expected(input);
      const actual = run(input);
      if (!matchesExpected(expected,actual)) return {name,input,expected,actual};
    }
    return null;
  });
}
function bugRadar(game) {
  const selected = new Set();
  const scope = node("div");
  scope.className = "sweep";
  scope.setAttribute("aria-hidden","true");
  const dots = game.bugs.map((_,i)=>{
    const dot = node("i");
    const angle = i*2.4+.3;
    dot.style.left = `${50+Math.cos(angle)*(19+i*5)}%`;
    dot.style.top = `${50+Math.sin(angle)*(19+i*5)}%`;
    scope.append(dot);
    return dot;
  });
  const grid = node("div");
  grid.className = "scanner";
  const targets = game.bugs.map((_,i)=>{
    const target = node("div",`◌ Версия ${i+1} · нет данных`);
    grid.append(target);
    return target;
  });
  scene.append(scope,grid);
  const signals = node("div");
  signals.className = "signalsQA";
  const expected = node("pre");
  controls.append(signals,expected);
  function update() {
    [...signals.children].forEach((button,i)=>{
      button.setAttribute("aria-pressed",selected.has(i));
      button.disabled = !selected.has(i) && selected.size===game.budget;
    });
    expected.textContent = selected.size ? [...selected].map(i=>`${radarValue(game.inputs[i])} → ${radarValue(game.expected(game.inputs[i]))}`).join("\n") : "Выбери вход → увидишь ожидание";
    $("trace").textContent = `Сигналы: ${selected.size} / ${game.budget} · Нажми повторно, чтобы убрать`;
    go.disabled = !selected.size;
    $("feedback").textContent = "";
    targets.forEach((target,i)=>{
      dots[i].className = "";
      target.className = "";
      target.textContent = `◌ Версия ${i+1} · ждёт сканирования`;
    });
  }
  game.inputs.forEach((input,i)=>signals.append(action(radarValue(input),()=>{
    if (selected.has(i)) selected.delete(i);
    else selected.add(i);
    update();
  })));
  go.textContent = "◎ Сканировать";
  go.onclick = ()=>{
    const hits = scanVersions(game,selected);
    hits.forEach((hit,i)=>{
      dots[i].className = hit ? "found" : "unknown";
      targets[i].className = hit ? "caught" : "missed";
      targets[i].textContent = hit ?
        `✓ ${hit.name}\n${radarValue(hit.input)} → ${radarValue(hit.actual)} вместо ${radarValue(hit.expected)}` :
        `○ Версия ${i+1} прошла все выбранные тесты`;
    });
    $("trace").textContent = `Обнаружено: ${hits.filter(Boolean).length} / ${hits.length}`;
    if (hits.every(Boolean)) win();
    else $("feedback").textContent = "Есть незамеченные дефекты. Сними лишний сигнал и попробуй другой.";
  };
  update();
}
