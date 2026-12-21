"use strict";

// Article slug, original lesson label, suggested depth, available practice IDs.
const curriculum = [
  ["Введение", [
    ["intro","Где работает JavaScript"],
    ["manuals-specifications","Как читать спецификации и справочники"],
    ["code-editors","Настройка редактора"],
    ["devtools","Консоль разработчика"]
  ]],
  ["Основы языка", [
    ["hello-world","Первый запуск скрипта",0,["hello"]],
    ["structure","Последовательность инструкций",0,["route","limit","blank","code"]],
    ["strict-mode","Строгий режим · use strict",1,["strict"]],
    ["variables","Переменные · let и const",0,["color","charge","rows"]],
    ["types","Типы значений · string, number, boolean",0,["quotes","power","pair"]],
    ["alert-prompt-confirm","Диалоги · alert, prompt, confirm",1,["hello","dialogs"]],
    ["type-conversions","Приведение типов",0,["quotes","convert"]],
    ["operators","Арифметика и операторы",0,["charge","rows","formula","double"]],
    ["comparison","Сравнения и строгое равенство",0,["pair","threshold","switchLight"]],
    ["ifelse","Выбор ветки · if, else и ?:",0,["sensor","final","powerUp"]],
    ["logical-operators","Логика · &&, || и !",0,["both","alarm","invert"]],
    ["nullish-coalescing-operator","Значение по умолчанию · ??",0,["defaultPower","beacon"]],
    ["while-for","Циклы · for и while",0,["loop","repeat","final"]],
    ["switch","Выбор варианта · switch",0,["channels"]],
    ["function-basics","Вызовы, параметры и return",0,["step","dive","double"]],
    ["function-expressions","Функции как значения",0,["functionValue"]],
    ["arrow-functions-basics","Стрелочные функции",0,["powerUp","echo"]],
    ["javascript-specials","Повторение основ языка",0,["beacon"]]
  ]],
  ["Качество кода", [
    ["debugging-chrome","Отладчик браузера и точки останова"],
    ["coding-style","Единый стиль кода"],
    ["comments","Полезные комментарии"],
    ["ninja-code","Читаемость и антипаттерны"],
    ["testing-mocha","Автотесты с Mocha"],
    ["polyfills","Совместимость, полифилы и транспиляция",1]
  ]],
  ["Объекты", [
    ["object","Ключи и свойства объектов",0,["paintPet","petKey"]],
    ["object-copy","Ссылки и копирование",0,["twins","nested","rescue"]],
    ["garbage-collection","Достижимость и сборка мусора",1,["release"]],
    ["object-methods","Методы и this",0,["callPet","petMaker"]],
    ["constructor-new","Конструкторы и new",0,["petMaker"]],
    ["optional-chaining","Безопасный доступ · ?.",0,["collar"]],
    ["symbol","Уникальные ключи · Symbol",1,["tags"]],
    ["object-toprimitive","Преобразование объекта в примитив",2,["petScore"]]
  ]],
  ["Встроенные типы и коллекции", [
    ["primitives-methods","Методы примитивов",0,["cleanLabel","roundLabel"]],
    ["number","Числа и точность вычислений",0,["roundLabel","validReading"]],
    ["string","Обработка строк",0,["cleanLabel","prefix"]],
    ["array","Массивы и порядок элементов",0,["beltIndex","beltQueue","echo"]],
    ["array-methods","Обработка массивов · filter, map, reduce",0,["echo","beltFilter","beltMap","beltSum","beltSort","beltBatch"]],
    ["iterable","Перебираемые объекты",1,["beltWalk"]],
    ["map-set","Коллекции Map и Set",0,["beltSet","beltMapKeys"]],
    ["weakmap-weakset","Слабые коллекции WeakMap и WeakSet",2,["weakKeys","weakSeen"]],
    ["keys-values-entries","Object.keys, values и entries",0,["beltStock"]],
    ["destructuring-assignment","Деструктуризация",0,["beltSwap"]],
    ["date","Дата, время и часовые пояса",0,["zone","elapsed"]],
    ["json","Сериализация · JSON и toJSON",0,["packet","decodePacket"]]
  ]],
  ["Функции: углубление", [
    ["recursion","Рекурсия и стек вызовов",1],
    ["rest-parameters-spread","Остаточные параметры и spread"],
    ["closure","Область видимости и замыкания"],
    ["var","Область действия var",1],
    ["global-object","Глобальный объект",1],
    ["function-object","Свойства функций и именованные выражения",1],
    ["new-function","Конструктор Function",2],
    ["settimeout-setinterval","Таймеры · setTimeout и setInterval",0,["countdown"]],
    ["call-apply-decorators","Декораторы, call и apply",1],
    ["bind","Привязка контекста · bind",1],
    ["arrow-functions","Контекст стрелочных функций",1]
  ]],
  ["Настройка свойств", [
    ["property-descriptors","Флаги и дескрипторы",1],
    ["property-accessors","Геттеры и сеттеры",1]
  ]],
  ["Прототипы", [
    ["prototype-inheritance","Цепочка прототипов",1],
    ["function-prototype","Свойство F.prototype",1],
    ["native-prototypes","Прототипы встроенных типов",1],
    ["prototype-methods","Управление прототипами и словари",2]
  ]],
  ["Классы", [
    ["class","Создание экземпляров класса"],
    ["class-inheritance","Наследование и super"],
    ["static-properties-methods","Статические члены",1],
    ["private-protected-properties-methods","Инкапсуляция и приватные поля",1],
    ["extend-natives","Расширение встроенных классов",2],
    ["instanceof","Проверка instanceof",1],
    ["mixins","Примеси · mixins",2]
  ]],
  ["Ошибки", [
    ["try-catch","Исключения · try, catch, finally",0,["landing"]],
    ["custom-errors","Собственные классы ошибок",1,["fault"]]
  ]],
  ["Асинхронность", [
    ["callbacks","Обратные вызовы · callbacks",0,["callback"]],
    ["promise-basics","Состояния Promise",0,["settle"]],
    ["promise-chaining","Цепочки then",0,["chain"]],
    ["promise-error-handling","Обработка отклонённых промисов",0,["recover","landing"]],
    ["promise-api","Параллельные операции · Promise API",0,["parallel","allSignals"]],
    ["promisify","Переход от callback к Promise",1,["bridge"]],
    ["microtask-queue","Очередь микрозадач",1,["queue"]],
    ["async-await","Асинхронные функции · async/await",0,["awaitSignal","landing","allSignals"]]
  ]],
  ["Генераторы и итерация", [
    ["generators","Приостановка выполнения · yield",1],
    ["async-iterators-generators","Асинхронные итераторы и генераторы",2]
  ]],
  ["Модули", [
    ["modules-intro","Границы модулей"],
    ["import-export","Импорт и экспорт значений"],
    ["modules-dynamic-imports","Динамическая загрузка · import()",1]
  ]],
  ["Специальные темы", [
    ["proxy","Перехват операций · Proxy и Reflect",2],
    ["eval","Особенности eval",2],
    ["currying-partials","Каррирование и частичное применение",2],
    ["reference-type","Ссылочный тип спецификации",2],
    ["bigint","Целые числа BigInt",1],
    ["unicode","Unicode и внутреннее устройство строк",1],
    ["weakref-finalizationregistry","WeakRef и FinalizationRegistry",2]
  ]]
];

const topics = curriculum.flatMap(([section,items]) => items.map(([slug,title,depth=0,ids=[]]) =>
  ({section,slug,title,level:["Core","Advanced","Expert"][depth],
    ids:[...ids,...lessons.filter(game=>game.topic===slug).map(game=>game.id)]})));

function lessonLink(id) {
  const link = document.createElement("button");
  const required = prerequisite(id);
  link.disabled = !!required;
  link.textContent = `${done(id) ? "✓" : required ? "Закрыто ·" : "→"} ${byId.get(id).title}`;
  if (required) link.title = `Сначала: ${byId.get(required).title}`;
  link.onclick = () => openGame(id);
  return link;
}

function article({slug,title}) {
  const link = document.createElement("a");
  link.href = `https://javascript.info/${slug}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = `${title} ↗`;
  return link;
}

function renderResources(id) {
  const related = {repair:"debugging-chrome",shorten:"coding-style",probe:"testing-mocha",test:"testing-mocha"};
  const links = topics.filter(t => t.ids.includes(id) || t.slug === related[id]);
  $("learn").open = false;
  $("resources").replaceChildren();
  const explanation = document.createElement("p");
  const [,,guide,example] = skills.find(([,ids]) => ids.includes(id));
  explanation.textContent = `В работе QA: ${example}`;
  $("resources").append(explanation,...links.map(article));
  const game = byId.get(id);
  if (worldAt(id).track) {
    const link = document.createElement("a");
    link.href = guide + game.doc;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = worldAt(id).track==="radar" ? "Мутационное тестирование ↗" :
      `Документация ${worldAt(id).track==="git" ? "Git" : "Playwright"} ↗`;
    $("resources").append(link);
    return;
  }
  const mdn = document.createElement("a");
  mdn.href = `https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/${guide}`;
  mdn.target = "_blank";
  mdn.rel = "noopener noreferrer";
  mdn.textContent = "Руководство MDN ↗";
  $("resources").append(mdn);
  if (byId.get(id).reading) {
    const extra = document.createElement("a");
    [extra.href,extra.textContent] = byId.get(id).reading;
    extra.target = "_blank";
    extra.rel = "noopener noreferrer";
    $("resources").append(extra);
  }
}

function showCourse(track = "js") {
  activeRoute = undefined;
  stopFlight();
  cancelRun();
  scene.replaceChildren();
  $("play").hidden = true;
  $("map").hidden = true;
  $("course").hidden = false;
  for (const button of $("tracks").children) button.setAttribute("aria-pressed",button.dataset.track===track);
  $("trackLessons").replaceChildren();
  document.querySelector(".filters").hidden = $("sections").hidden = track !== "js";
  $("courseTitle").focus();
  if (track === "js") return renderCourse();
  const world = worlds.find(w=>w.track===track);
  $("coverage").textContent = `${world.description} · ${world.ids.filter(done).length}/${world.ids.length}`;
  for (const id of world.ids) {
    const game = byId.get(id);
    const row = document.createElement("div");
    row.className = "topic";
    const description = document.createElement("span");
    description.textContent = game.lesson;
    row.append(lessonLink(id),description);
    $("trackLessons").append(row);
  }
}

function lessonFormat(id) {
  const game = byId.get(id);
  if (game.fn || game.mode === "code" || game.mode === "final") return "Код";
  if (game.predict) return "Прогноз";
  if (game.sample) return "Разбор";
  return "Эксперимент";
}

function renderCourse() {
  const search = $("search").value.trim().toLowerCase();
  const depth = $("depth").value;
  const status = $("status").value;
  const format = $("format").value;
  const inFormat = id => !format || lessonFormat(id) === format;
  const covered = topics.filter(t => t.ids.length);
  const finished = covered.filter(t => t.ids.every(done));
  $("coverage").textContent = `Разделов: ${curriculum.length} · Тем на javascript.info: ${topics.length} · С практикой: ${covered.length} · Все доступные задания выполнены: ${finished.length}. Уровни сложности — рекомендации для QA.`;
  $("sections").replaceChildren();
  for (const [section] of curriculum) {
    const matches = topics.filter(t => t.section === section &&
      `${section} ${t.title} ${t.slug} ${t.ids.map(id=>byId.get(id).title).join(" ")}`.toLowerCase().includes(search) &&
      (!depth || depth === t.level) &&
      (!format || t.ids.some(inFormat)) &&
      (!status || (status === "Пройдено" ? finished.includes(t) : !finished.includes(t))));
    if (!matches.length) continue;
    const group = document.createElement("details");
    group.open = !!(search || status || depth || format);
    const heading = document.createElement("summary");
    heading.textContent = `${section} · ${matches.filter(t=>finished.includes(t)).length}/${matches.length}`;
    group.append(heading);
    for (const topic of matches) {
      const row = document.createElement("div");
      row.className = "topic";
      const tag = document.createElement("small");
      const count = topic.ids.filter(done).length;
      tag.textContent = `${topic.level} · ${topic.ids.length ? `Практика ${count}/${topic.ids.length}` : "В плане"}`;
      if (finished.includes(topic)) tag.className = "success";
      row.append(article(topic),tag);
      for (const id of topic.ids.filter(inFormat)) {
        const button = lessonLink(id);
        button.textContent = `${lessonFormat(id)} · ${button.textContent}`;
        row.append(button);
      }
      group.append(row);
    }
    $("sections").append(group);
  }
  if (!$("sections").childElementCount) $("sections").textContent = "Нет совпадений. Измени запрос или фильтры.";
}
