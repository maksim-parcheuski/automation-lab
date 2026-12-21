"use strict";

addWorkshop({
  title:"Мастерская функций",icon:"ƒ",badge:"Мастер функций",
  description:"Стек, замыкания и контекст вызова",
  guide:"Functions",example:"Создай отдельный счётчик попыток для каждого теста. Два теста не должны менять состояние друг друга.",
  items:[
    {
      topic:"recursion",name:"Стек",title:"Лестница вызовов",fn:"sum",
      intro:"Сложи числа от 1 до n. В цепочке sum(2) → sum(1) → sum(0) ошибка на последней ступени. Исправь базовый случай.",
      starter:`function sum(n) {
  if (n === 0) return 1;
  return n + sum(n - 1);
}`,
      tests:[[0,0],[1,1],[3,6],[5,15]],
      hint:"При n = 0 слагаемых нет. Что должно прибавиться к результату?",
      win:"Вызовы возвращаются в обратном порядке: sum(0) → 0, sum(1) → 1, sum(2) → 3."
    },
    {
      topic:"rest-parameters-spread",name:"Сборка",title:"Распакуй посылку",fn:"size",
      intro:"Функция count собирает аргументы в массив. Передай каждый элемент отдельно, чтобы получить число деталей.",
      starter:`function size(parts) {
  function count(...items) {
    return items.length;
  }
  return count(parts);
}`,
      tests:[[[1,2,3],3],[[],0],[["x"],1]],
      hint:"Вызови count(...parts). В объявлении ... собирает, в вызове — распаковывает.",
      win:"Массив без распаковки — один аргумент, даже если он пустой."
    },
    {
      topic:"closure",name:"Память",title:"Две независимые кормушки",interact:feedPets,
      intro:"Накорми Пикса три раза, а Люкса один. Каждая кнопка вызывает свою функцию. Наблюдай за двумя счётчиками.",
      hint:"У каждой кормушки своя переменная n. Если выдал лишнюю порцию, начни заново через ↺.",
      win:"Обе функции созданы по одному шаблону, но запомнили разные переменные n. Это замыкания."
    },
    {
      topic:"var",name:"Область",title:"Сколько увидят кнопки?",predict:true,
      intro:"Функции вызовут после завершения цикла. Какое число вернёт самая первая?",
      sample:`const buttons = [];
for (var i = 0; i < 3; i++) {
  buttons.push(() => i);
}
return buttons[0]();`,options:[0,2,3],
      hint:"У var одна общая переменная. При каком i цикл остановится?",
      win:"К моменту вызова i уже равно 3. С let у каждой итерации была бы отдельная привязка."
    },
    {
      topic:"global-object",name:"Глобус",title:"Где живёт метка?",predict:true,
      intro:"Локальная переменная и свойство глобального объекта названы одинаково. Что вернёт код в отдельном учебном потоке?",
      sample:`globalThis.signalLevel = 4;
const signalLevel = 9;
return signalLevel - globalThis.signalLevel;`,options:[0,5,9],
      hint:"Локальная константа не перезаписывает свойство globalThis.",
      win:"globalThis обращается к глобальному объекту текущей среды. В браузерном Worker нет window."
    },
    {
      topic:"function-object",name:"Имя",title:"Функция с паспортом",predict:true,
      intro:"В переменной badge лежит именованное функциональное выражение. Какое имя записано в свойстве name?",
      sample:`const badge = function pulse(n) {
  return n;
};
return badge.name;`,options:["badge","pulse","n"],
      hint:"Смотри на имя сразу после function.",
      win:"У функции есть свои свойства. Явное имя pulse сохраняется, даже когда ссылка лежит в badge."
    },
    {
      topic:"new-function",name:"Видимость",title:"Забытая переменная",predict:true,
      intro:"Предскажи результат. Конструктор Function здесь получает только готовый учебный текст, без пользовательских данных.",
      sample:`const localFactor = 5;
const inspect = new Function(
  "return typeof localFactor"
);
return inspect();`,options:["number","undefined","string"],
      hint:"Функция из конструктора видит глобальную область, но не локальное окружение создателя.",
      win:"В отличие от замыкания, Function не захватывает localFactor. В обычном коде предпочитай явно объявленные функции."
    },
    {
      topic:"call-apply-decorators",name:"Обёртка",title:"Сохрани получателя",fn:"meter",
      intro:"Обёртка потеряла контекст метода и второй аргумент. Исправь только вызов read через apply.",
      starter:`function meter(n) {
  function read(a,b) {
    return this.base + a + b;
  }
  const sensor = {base:n};
  const args = [1,2];
  return read(args);
}`,
      tests:[[0,3],[5,8],[-1,2]],
      hint:"read.apply(sensor, args) передаёт и this, и список аргументов.",
      win:"apply принимает аргументы массивом. С call тот же вызов выглядел бы как read.call(sensor, ...args)."
    },
    {
      topic:"bind",name:"Привязка",title:"Оторванная кнопка",fn:"click",
      intro:"Метод передали отдельно от объекта. Закрепи за ним исходную панель, чтобы нажатие возвращало её номер.",
      starter:`function click(id) {
  const panel = {
    id, read() { return this.id; }
  };
  const press = panel.read;
  return press();
}`,
      tests:[[3,3],[0,0],[17,17]],
      hint:"Замени panel.read на panel.read.bind(panel) там, где создаётся press.",
      win:"bind возвращает новую функцию с закреплённым this. Её можно вызвать позже."
    },
    {
      topic:"arrow-functions",name:"Стрелка",title:"Чей это номер?",predict:true,
      intro:"Вложенная стрелка создана при вызове a.make(). Затем её передали другому объекту. Какой номер она помнит?",
      sample:`const a = {
  id: 2, make() { return () => this.id; }
};
const b = {id: 7, read: a.make()};
return b.read();`,options:[7,2,0],
      hint:"Стрелка берёт this у окружения, в котором создана.",
      win:"Внутри make значением this был a. Вызов через b не меняет контекст стрелки."
    }
  ]
});

function feedPets() {
  function feeder() {
    let n = 0;
    return () => ++n;
  }
  const table = document.createElement("div");
  table.className = "pets";
  scene.append(table);
  const code = document.createElement("pre");
  highlight(feeder.toString()+"\nconst a = feeder();\nconst b = feeder();",code);
  const row = document.createElement("div");
  row.className = "row";
  controls.append(code,row);
  const counts = [0,0];
  ["Пикс","Люкс"].forEach((name,i)=>{
    const next = feeder();
    const card = petImage({name,fur:i?"gold":"mint",collar:{color:"violet"}});
    const counter = document.createElement("div");
    counter.textContent = "0";
    card.append(counter);
    table.append(card);
    const button = document.createElement("button");
    button.textContent = i ? "b() · Люкс" : "a() · Пикс";
    button.onclick = () => {
      counts[i] = next();
      counter.textContent = `${counts[i]} · ${"●".repeat(Math.min(6,counts[i]))}`;
      $("feedback").textContent = "";
      tone(440+i*100);
    };
    row.append(button);
  });
  go.textContent = "Проверить";
  go.onclick = () => {
    if (counts[0]===3 && counts[1]===1) win();
    else $("feedback").textContent = "Нужно 3 порции для Пикса и 1 для Люкса. ↺ сбросит счётчики.";
  };
}
