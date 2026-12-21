"use strict";

addWorkshop({
  title:"За горизонтом",icon:"∞",badge:"Исследователь",
  description:"Генераторы, модули и особые случаи языка",
  guide:"Meta_programming",example:"Проверь, как код работает с пустым потоком, символами вне базовой таблицы и ID, которые нельзя точно записать обычным числом.",
  items:[
    {
      topic:"generators",name:"Пауза",title:"Два шага генератора",predict:true,
      intro:"Генератор не выдаёт сразу весь ряд. Что вернёт второй вызов next в поле value?",
      sample:`function* pulses() {
  yield 3;
  yield 7;
  return 9;
}
const it = pulses();
it.next();
return it.next().value;`,options:[3,7,9],
      hint:"Первый next остановился на yield 3. Второй продолжит с этого места.",
      win:"На втором шаге получаем 7 и done: false. Третий вернёт 9 и done: true."
    },
    {
      topic:"async-iterators-generators",name:"Поток",title:"Слушай асинхронный поток",fn:"collect",
      intro:"Генератор выдаёт сигналы асинхронно. Исправь цикл, чтобы дождаться каждого значения.",
      starter:`async function* stream(items) {
  for (const x of items) yield x;
}
async function collect(items) {
  const result = [];
  for (const x of stream(items)) {
    result.push(x);
  }
  return result;
}`,
      tests:[[[1,0,3],[1,0,3]],[[7],[7]],[[],[]]],
      hint:"Вместо for (...) напиши for await (...).",
      win:"for await…of ждёт результат каждого шага асинхронного итератора."
    },
    {
      topic:"modules-intro",name:"Границы",title:"Переменная за стеной",
      intro:"Ревью двух модулей. Какой результат во втором модуле при отсутствии других объявлений secret?",
      sample:`// a.js
const secret = 4;

// b.js
import "./a.js";
console.log(typeof secret);`,
      options:["number","undefined","4"],answer:1,
      misses:["Загрузка модуля не переносит в текущую область все его локальные имена.","","typeof не возвращает само значение."],
      hint:"secret не экспортируется. typeof для необъявленного имени возвращает строку.",
      win:"Область видимости модуля изолирована. Импорт ради побочного эффекта не создаёт привязки secret."
    },
    {
      topic:"import-export",name:"Импорт",title:"Соедини два файла",
      intro:"Подбери импорт для именованного экспорта. Во втором файле функция должна называться twice.",
      sample:`// math.js
export const double = n => n * 2;
// main.js
// ... импорт ...
twice(3);`,
      options:["import twice from './math.js'","import { twice } from './math.js'","import { double as twice } from './math.js'"],answer:2,
      misses:["В math.js отсутствует экспорт по умолчанию.","Файл экспортирует double, не twice."],
      hint:"Используй исходное имя внутри фигурных скобок и псевдоним через as.",
      win:"Локальное имя можно выбрать независимо от имени экспорта."
    },
    {
      topic:"modules-dynamic-imports",name:"Загрузка",title:"Импорт по требованию",
      intro:"Кнопка должна дождаться загрузки модуля и вызвать его именованный экспорт draw. Выбери строку для пропуска.",
      sample:`async function click() {
  // ... загрузка ...
  draw();
}`,
      options:["const {draw} = await import('./chart.js');","const {draw} = import('./chart.js');","import {draw} from './chart.js';"],answer:0,
      misses:["","import() возвращает Promise. У него нет поля draw.","Статический import нельзя поместить внутрь функции."],
      hint:"Динамический import() возвращает Promise с объектом модуля.",
      win:"После await можно распаковать экспорт. В тесте полезно проверить и отказ загрузки."
    },
    {
      topic:"proxy",name:"Наблюдение",title:"Что увидел датчик?",predict:true,
      intro:"Ловушка get считает каждое чтение свойства. Сколько раз она сработает?",
      sample:`let reads = 0;
const sensor = new Proxy({n: 3}, {
  get(target, key, receiver) {
    reads++;
    return Reflect.get(target, key, receiver);
  }
});
const total = sensor.n + sensor.n;
return reads;`,options:[1,2,6],
      hint:"Считаются обращения к n, а не сумма.",win:"Два чтения — два вызова get. Reflect.get выполняет обычное чтение у исходного объекта."
    },
    {
      topic:"eval",name:"Данные",title:"Текст — не программа",
      intro:"Ревью: вместо исполнения текста нужно принять только корректный JSON. Чем заменить eval для этого контракта?",
      sample:`const text = '{"count":2}';
// Ожидается объект с полем count`,
      options:["JSON.stringify(text)","Number(text)","JSON.parse(text)"],answer:2,
      misses:["Получится ещё одна строка.","Такой текст не является числом."],
      hint:"Нужен специализированный разбор формата, а не запуск кода.",
      win:"JSON.parse читает данные без выполнения кода. После разбора проверь, что count действительно число."
    },
    {
      topic:"currying-partials",name:"Настройка",title:"Функция в два этапа",fn:"applyRate",
      intro:"Функция scale сначала получает коэффициент, потом число. Исправь вызов: нужно умножать n на 3.",
      starter:`const scale = k => value => k * value;
function applyRate(n) {
  return scale(3, n);
}`,tests:[[2,6],[0,0],[-1,-3]],
      hint:"Вызови результат scale(3) как функцию от n.",
      win:"scale(3)(n) — два последовательных вызова. Первый возвращает настроенную функцию."
    },
    {
      topic:"reference-type",name:"Связь",title:"Запятая и контекст",predict:true,
      intro:"Скрипт выполняется в строгом режиме. Какое значение вернёт вызов через оператор запятая?",
      sample:`const lamp = {
  n: 5,
  get() { return this?.n ?? 0; }
};
return (0, lamp.get)();`,options:[5,0,1],
      hint:"Запятая возвращает значение функции без связи с объектом lamp.",
      win:"У прямого вызова lamp.get() есть получатель. У вызова отдельной функции здесь this равен undefined."
    },
    {
      topic:"bigint",name:"Большой ID",title:"Не потеряй единицу",fn:"nextId",
      intro:"Приходит строка с большим целым ID. Увеличь его на единицу и верни строку. Не преобразуй ID в Number.",
      starter:`function nextId(text) {
  return String(Number(text) + 1);
}`,tests:[["7","8"],["9007199254740992","9007199254740993"],["99999999999999999999","100000000000000000000"]],
      hint:"Замени Number на BigInt, а 1 на 1n.",
      win:"BigInt сохраняет целое значение. Складывать его с обычной числовой единицей нельзя."
    },
    {
      topic:"unicode",name:"Символы",title:"Сосчитай кодовые точки",fn:"points",
      intro:"Символ ракеты занимает две единицы UTF-16. Верни число кодовых точек, а не длину в единицах UTF-16.",
      starter:`function points(text) {
  return text.length;
}`,tests:[["A",1],["🚀",1],["A🚀B",3],["e\u0301",2],["",0]],
      hint:"Разверни строку в массив через [...text] и возьми его length.",
      win:"Итератор строки идёт по кодовым точкам. Буква и отдельный знак ударения могут выглядеть как один символ, но это две точки."
    },
    {
      topic:"weakref-finalizationregistry",name:"Финал",title:"Ненадёжный таймер",
      intro:"Ревью автотеста. Коллега ожидает, что через секунду слабая ссылка обязательно исчезнет. Как проверить поведение без случайных падений?",
      sample:`// getLabel(ref) читает ref.deref()
// Если объект исчез — показывает «нет»`,
      options:["Подождать ровно секунду","Передать две тестовые ссылки: одна возвращает объект, вторая — undefined","Ждать callback FinalizationRegistry перед каждой проверкой"],answer:1,
      misses:["Время сборки мусора не гарантируется.","","Вызов финализатора к нужному моменту тоже не гарантируется."],
      hint:"Проверь оба возможных результата deref() независимо от работы сборщика мусора.",
      win:"Логику реакции можно проверить детерминированно. На время сборки и вызов финализатора полагаться нельзя."
    }
  ]
});
