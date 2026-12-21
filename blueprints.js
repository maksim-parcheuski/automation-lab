"use strict";

addWorkshop({
  title:"Конструктор",icon:"⬡",badge:"Архитектор",
  description:"Свойства, прототипы и наследование классов",
  guide:"Using_classes",example:"Проверь два экземпляра страницы с разными параметрами. Изменение первого не должно менять состояние второго.",
  items:[
    {
      topic:"property-descriptors",name:"Флаги",title:"Потерянный ключ",fn:"keys",
      intro:"Свойство id существует, но не попадает в Object.keys. Включи флаг перечисления.",
      starter:`function keys(n) {
  const tile = {};
  Object.defineProperty(tile, "id", {
    value: n, enumerable: false
  });
  return Object.keys(tile);
}`,tests:[[0,["id"]],[3,["id"]]],
      hint:"Измени enumerable на true. Флаг writable отвечает за запись, а не перечисление.",
      win:"Object.keys показывает собственные перечисляемые строковые ключи."
    },
    {
      topic:"property-accessors",name:"Геттер",title:"Длина рамки",fn:"perimeter",
      intro:"У квадратной рамки поменяли сторону. Исправь вычисляемое свойство, чтобы оно всегда возвращало периметр.",
      starter:`function perimeter(n) {
  const square = {
    side: 1,
    get border() { return this.side; }
  };
  square.side = n;
  return square.border;
}`,tests:[[1,4],[3,12],[0,0]],
      hint:"В геттере верни this.side * 4. Геттер вызывается при чтении без скобок.",
      win:"Геттер вычисляет результат при каждом обращении, а не сохраняет устаревшее значение."
    },
    {
      topic:"prototype-inheritance",name:"Наследник",title:"Свой или унаследованный?",predict:true,
      intro:"Базовый цвет синий. Копия получает собственный цвет, потом он удаляется. Что найдёт чтение?",
      sample:`const base = {color: "blue"};
const tile = Object.create(base);
tile.color = "gold";
delete tile.color;
return tile.color;`,options:["gold","blue","нет цвета"],
      hint:"delete убрал только свойство самого tile.",
      win:"Если своего свойства нет, поиск продолжается в цепочке прототипов."
    },
    {
      topic:"function-prototype",name:"Шаблон",title:"Старый тираж",predict:true,
      intro:"Шаблон заменили после выпуска первой детали. Какую версию видит первая?",
      sample:`function Part() {}
Part.prototype.version = 1;
const first = new Part();
Part.prototype = {version: 2};
return first.version;`,options:[2,0,1],
      hint:"При new объект получил ссылку на прежний шаблон.",
      win:"Замена Part.prototype влияет на будущие экземпляры. У первой детали прежний прототип."
    },
    {
      topic:"native-prototypes",name:"Методы",title:"Откуда взялся map?",predict:true,
      intro:"Пустой массив уже умеет вызывать map. Это его собственное свойство или метод прототипа?",
      sample:`const list = [];
return list.map === Array.prototype.map
  && !Object.hasOwn(list, "map");`,options:[false,true],
      hint:"Массиву не нужна отдельная копия каждого метода.",
      win:"Метод найден в Array.prototype. Изменять общий прототип ради одного теста не стоит."
    },
    {
      topic:"prototype-methods",name:"Словарь",title:"Чистый словарь",fn:"lookup",
      intro:"Пустой словарь не должен находить унаследованные ключи вроде toString. Создай объект без прототипа.",
      starter:`function lookup(key) {
  const dict = {};
  dict.ok = 1;
  return key in dict;
}`,tests:[["ok",true],["toString",false],["constructor",false],["other",false]],
      hint:"Замени {} на Object.create(null).",
      win:"У словаря без прототипа нет унаследованных свойств Object.prototype."
    },
    {
      topic:"class",name:"Класс",title:"Личный счётчик",fn:"ticks",
      intro:"Счётчик должен начинаться с переданного числа. Исправь конструктор, не меняя tick().",
      starter:`class Counter {
  constructor(start) { this.n = 0; }
  tick() { return ++this.n; }
}
function ticks(n) {
  return new Counter(n).tick();
}`,tests:[[0,1],[7,8],[-1,0]],
      hint:"Запиши аргумент start в this.n.",
      win:"Конструктор инициализирует состояние экземпляра. tick читает и меняет его."
    },
    {
      topic:"class-inheritance",name:"Super",title:"Усиленный счётчик",fn:"next",
      intro:"Дочерний класс должен прибавлять два, используя результат родительского метода. Исправь единственную строку в Fast.",
      starter:`class Base {
  tick(n) { return n + 1; }
}
class Fast extends Base {
  tick(n) { return super.tick(n); }
}
function next(n) { return new Fast().tick(n); }`,
      tests:[[0,2],[4,6]],hint:"К результату super.tick(n) добавь ещё один.",
      win:"super.tick вызывает родительскую реализацию, не вызывая повторно метод Fast."
    },
    {
      topic:"static-properties-methods",name:"Статика",title:"Фабрика экземпляров",fn:"build",
      intro:"Статический метод вызывается через сам класс. Удали лишнее создание экземпляра.",
      starter:`class Tile {
  static make(id) { return {id}; }
}
function build(id) {
  return new Tile().make(id);
}`,tests:[[2,{id:2}],[0,{id:0}]],
      hint:"Обратись к Tile.make(id).",win:"Статический метод принадлежит классу, а не его экземплярам."
    },
    {
      topic:"private-protected-properties-methods",name:"Сейф",title:"Секретный отсек",predict:true,
      intro:"У счётчика есть приватное поле #n. Что прочитает метод после записи обычного свойства n?",
      sample:`class Vault {
  #n = 4;
  read() { return this.#n; }
}
const v = new Vault();
v.n = 9;
return v.read();`,options:[9,4,0],
      hint:"n и #n — разные поля.",win:"Приватное поле доступно коду класса. Запись v.n не меняет #n."
    },
    {
      topic:"extend-natives",name:"Массив",title:"Умная лента",fn:"last",
      intro:"Почини расширение Array. Метод tail должен отдавать последний элемент или null для пустой ленты. Не потеряй ноль.",
      starter:`class Belt extends Array {
  tail() { return this.at(0) ?? null; }
}
function last(parts) {
  return Belt.from(parts).tail();
}`,tests:[[[3,0],0],[[1,2,3],3],[[],null]],
      hint:"Отрицательный индекс -1 для at означает последний элемент.",
      win:"Belt унаследовал Array.from и at, но получил собственный метод tail."
    },
    {
      topic:"instanceof",name:"Тип",title:"Семейное дерево",predict:true,
      intro:"Считается ли электрический двигатель одновременно обычным двигателем?",
      sample:`class Engine {}
class Electric extends Engine {}
const motor = new Electric();
return motor instanceof Engine;`,options:[true,false],
      hint:"Проверь, встречается ли Engine.prototype в цепочке прототипов motor.",
      win:"instanceof учитывает не только ближайший прототип."
    },
    {
      topic:"mixins",name:"Модуль",title:"Добавь голос",fn:"speak",
      intro:"Скопируй методы примеси voice туда, где их увидят все экземпляры Bot. Не меняй сам класс.",
      starter:`function speak(name) {
  class Bot {}
  const voice = {
    say() { return this.name; }
  };
  Object.assign(Bot, voice);
  const bot = new Bot();
  bot.name = name;
  return bot.say();
}`,tests:[["Икс","Икс"],["Ноль","Ноль"]],
      hint:"Передай Bot.prototype первым аргументом Object.assign.",
      win:"Метод добавлен в прототип экземпляров. В этой задаче примесь — обычный объект с перечисляемым методом."
    }
  ]
});
