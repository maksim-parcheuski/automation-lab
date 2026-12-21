"use strict";

const missions = [
  {
    label: "Касса", title: "«У меня тоже A3»", time: "19:42", arena: true,
    message: "У входа двое с билетами на A3. Оба заплатили по $80. Я купила билет на тестовом сайте, потом попробовала купить второй — касса отказала. Что я упустила?",
    rule: "Одно место — один оплаченный билет. Открытие корзины не резервирует место. Попробуй менять порядок действий двух покупателей.",
    question: "Добейся двух оплат за одно кресло",
    hints: ["Обычная покупка состоит из двух шагов: открыть корзину и оплатить. Между ними другой покупатель тоже может действовать.", "Открой обе корзины до первой оплаты. Затем оплати обе, не обновляя страницы."],
    success: "Ты воспроизвёл гонку: обе корзины запомнили свободное место. При оплате касса не проверила его повторно. Сравни с покупками строго по очереди."
  },
  {
    label: "Ревью ИИ", title: "Ложная тревога", time: "19:46",
    message: "ИИ предлагает заблокировать все пары билетов, для которых duplicate вернёт true. Охрана уже готова развернуть людей у входа. Найди два законных билета, которые попадут под блокировку.",
    rule: "На одном концерте места A3 и B3 разные. row — ряд, number — номер кресла в ряду. Цена на уникальность не влияет.",
    question: "Какую пару ИИ заблокирует зря?", file: "gate.js",
    snippet: `function duplicate(a, b) {
  return a.number === b.number;
}`,
    choices: ["A3 · $80 и A3 · $80", "B2 · $50 и B3 · $50", "A3 · $80 и B3 · $50"], answer: 2,
    hints: ["a.number — число после буквы. Оператор === сравнивает значения. Какие данные функция вообще не читает?", "Нужны одинаковые номера, но разные ряды."],
    misses: ["Это настоящий дубль. Ищи случай, когда блокировать нельзя.", "2 === 3 даёт false. Этих зрителей пропустят.", ""],
    success: "3 === 3 → true. Код игнорирует ряд. Такой тест называют проверкой на ложное срабатывание."
  },
  {
    label: "Детектор", title: "Пропусти невиновных", time: "19:49",
    message: "Поправь детектор ИИ. Каждый билет — объект, например { row: 'A', number: 3 }. Запусти исходный код и посмотри, кого он остановит по ошибке.",
    rule: "Оба билета действуют на один концерт. Верни true только при совпадении и ряда, и номера.",
    question: "Исправь проверку двух билетов", file: "gate.js",
    fn: "duplicate", starter: `function duplicate(a, b) {
  return a.number === b.number;
}`,
    cases: [["A",3,"B",3],["A",3,"A",3],["B",2,"B",3],["B",5,"B",5],["A",1,"B",4]].map(
      ([r,n,s,k]) => [{row:r, number:n}, {row:s, number:k}, r === s && n === k]),
    hints: ["a.row и b.row — буквы рядов. Сравни их так же, как номера.", "Свяжи сравнения оператором &&. Выражение x && y истинно, только если истинны обе части."],
    success: "Теперь A3 и B3 пройдут, а две продажи A3 попадут на проверку. Но проверять тысячи пар руками не получится."
  },
  {
    label: "Поиск дублей", title: "Кто без кресла?", time: "19:54",
    message: "Выгрузили продажи по порядку. Поддержке нужно первое место, проданное повторно. Например, для A3, B2, B2, A3 сначала звоним владельцам B2.",
    rule: "seats — массив строк, например ['A3', 'B2']. Верни код места при первом повторе, иначе null. Все билеты действительны.",
    question: "Найди первый повтор в потоке продаж", file: "audit.js",
    fn: "findRepeat", starter: `function findRepeat(seats) {
  const seen = [];
  for (const seat of seats) {
    // Встречали ли мы seat раньше?
    seen.push(seat);
  }
  return null;
}`,
    cases: [[["A3","B2","B2","A3"],"B2"],[[],null],[["B3"],null],[["A3","B3"],null],[["B1","A2","B1"],"B1"],[["A1","A1"],"A1"]],
    hints: ["Цикл for…of достаёт места по одному. push добавляет место в конец списка. Перед добавлением проверь, есть ли оно там.", "seen.includes(seat) возвращает true, если место уже было. Используй if и сразу верни seat через return."],
    success: "Первый повтор найден. Но бухгалтерия прислала ещё одну выгрузку — в ней есть отменённые заказы."
  },
  {
    label: "Финал", title: "Сколько вернуть?", time: "19:59",
    message: "Кассу исправили. Теперь нужно вернуть деньги всем лишним покупателям. Первый действующий билет остаётся у владельца. За остальные возвращаем именно ту сумму, которую заплатил каждый.",
    rule: "Заказы идут по времени. Пример: { seat: 'A3', price: 80, paid: true }. Пропускай paid: false. За A3 по $80, $60 и $45 верни 105 — без знака доллара.",
    question: "Посчитай сумму возвратов в долларах", file: "refunds.js", fn: "refund",
    starter: `function refund(orders) {
  const seen = [];
  let total = 0;
  for (const order of orders) {
    // Проверь статус, место и цену
  }
  return total;
}`,
    cases: [
      [[["A3",80],["A3",60],["A3",45]],105],
      [[["B1",50,false],["B1",40]],0],
      [[["A1",80],["A1",80,false],["A1",55]],55],
      [[["A3",80],["B3",50],["B3",35],["A3",70]],105],
      [[["A1",80],["B1",50]],0], [[],0]
    ].map(([orders,total]) => [orders.map(([seat,price,paid=true]) => ({seat,price,paid})),total]),
    hints: ["Если заказ отменён, он не занимает место и не требует возврата. if (!order.paid) continue; пропустит эту итерацию.", "Если seen.includes(order.seat), прибавь цену: total += order.price. Иначе запомни место через seen.push(order.seat). Не выходи из цикла после первого дубля."],
    success: "20:00 · Двери открыты. Поддержка получила расчёт возвратов.\n\nДля разбора с ментором: как воспроизвести гонку в двух вкладках и какие два результата проверить после исправления кассы?"
  }
];

const $ = id => document.getElementById(id);
const key = "qa-evolution:neon:v1";
const state = { done: 0, current: 0, drafts: {} };
function storageError(error) {
  $("warning").hidden = false;
  $("warning").textContent = `Не удалось сохранить или прочитать прогресс. ${error.message}`;
}
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && Number.isInteger(saved.done) && saved.done >= 0 && saved.done <= missions.length &&
      Number.isInteger(saved.current) && saved.current >= 0 && saved.current <= saved.done &&
      saved.current < missions.length && saved.drafts && typeof saved.drafts === "object") {
    Object.assign(state, saved);
  }
} catch (error) { storageError(error); }

function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch (error) { storageError(error); }
}

let selected, passed, running;
const code = $("code");
const submit = $("submit");
const result = $("result");

function navigation() {
  $("count").textContent = `${state.done} / ${missions.length}`;
  document.querySelector("progress").value = state.done;
  const nav = document.querySelector("nav");
  nav.replaceChildren();
  missions.forEach((m, i) => {
    const item = document.createElement("button");
    const badge = document.createElement("span");
    badge.textContent = i < state.done ? "✓" : i + 1;
    item.append(badge, m.label);
    item.disabled = i > state.done || running;
    if (i < state.done) item.className = "done";
    if (i === state.current) item.setAttribute("aria-current", "step");
    item.onclick = () => openMission(i);
    if (i) nav.append(document.createElement("i"));
    nav.append(item);
  });
}

function updateAction() {
  const arena = missions[state.current].arena;
  submit.hidden = arena && !passed;
  $("reset").textContent = arena ? "↺ Новая попытка" : "Вернуть пример";
  const quiz = !!missions[state.current].choices;
  submit.disabled = running || (quiz && selected === undefined);
  submit.textContent = running ? "Проверяем…" : passed ?
    (state.current === missions.length - 1 ? "К началу главы ↺" : "Дальше →") :
    (quiz ? "Проверить ответ →" : "▷  Запустить тесты");
  code.readOnly = running;
  $("reset").disabled = running;
}

function clearResult() {
  passed = false;
  result.replaceChildren();
  result.className = "";
  updateAction();
}

function startSale() {
  let seat, price;
  const buyers = [$("mia"), $("max")];
  const carts = new Set();
  const paid = new Set();
  $("journal").textContent = "Выбери одно место для обоих покупателей.";
  $("seats").replaceChildren();
  for (const row of ["A", "B"]) {
    for (let n = 1; n <= 5; n++) {
      const button = document.createElement("button");
      const cost = row === "A" ? 80 : 50;
      button.textContent = `${row}${n}\n$${cost}`;
      button.setAttribute("aria-pressed", "false");
      button.onclick = () => {
        seat = row + n;
        price = cost;
        for (const item of $("seats").children) item.setAttribute("aria-pressed", item === button);
        $("journal").textContent = `${seat} · свободно · действуй за любого покупателя`;
        for (const buyer of buyers) buyer.disabled = false;
      };
      $("seats").append(button);
    }
  }
  buyers.forEach((buyer, i) => {
    buyer.textContent = "Открыть корзину";
    buyer.disabled = true;
    buyer.onclick = () => {
      for (const item of $("seats").children) item.disabled = true;
      const log = text => $("journal").append(`\n${i ? "Макс" : "Мия"} → ${seat} · ${text}`);
      if (carts.has(buyer)) {
        // The simulated bug: checkout trusts the stale availability from the cart.
        paid.add(buyer);
        log(`оплата $${price} · билет #${101 + i}`);
        buyer.textContent = "✓ Оплачено";
        buyer.disabled = true;
        if (paid.size === 2) {
          logSaleSuccess();
        }
      } else if (paid.size) {
        log("отказ · уже продано");
        buyer.disabled = true;
        result.textContent = "Касса успела обновить схему. Начни новую попытку и измени порядок действий.";
      } else {
        carts.add(buyer);
        log("корзина открыта · место свободно");
        buyer.textContent = `Оплатить $${price}`;
      }
    };
  });
  function logSaleSuccess() {
    $("journal").append(`\n⚠ ${seat} · 2 билета · списано $${price * 2}`);
    passed = true;
    finishAttempt();
  }
  clearResult();
}

function openMission(index, focus = true) {
  state.current = index;
  selected = undefined;
  const m = missions[index];
  navigation();
  $("number").textContent = `Миссия 0${index + 1}`;
  $("title").textContent = m.title;
  document.querySelector("time").textContent = m.time;
  for (const field of ["message","rule","question"]) $(field).textContent = m[field];
  $("arena").hidden = !m.arena;
  document.querySelector(".editor").hidden = !!m.arena;
  $("filename").textContent = m.file ?? "";
  $("mode").textContent = m.snippet ? "Чтение" : "Редактор";
  $("hints").replaceChildren();
  m.hints.forEach((text, i) => {
    const hint = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = i ? "Ещё подсказка" : "Нужна подсказка";
    const p = document.createElement("p");
    p.textContent = text;
    hint.append(summary, p);
    hint.hidden = i > 0;
    hint.ontoggle = () => {
      if (hint.open && hint.nextElementSibling) hint.nextElementSibling.hidden = false;
    };
    $("hints").append(hint);
  });
  $("choices").replaceChildren();
  $("snippet").hidden = !m.snippet;
  code.hidden = $("reset").hidden = !!m.snippet;
  if (m.arena) {
    startSale();
  } else if (m.snippet) {
    $("snippet").replaceChildren();
    for (const line of m.snippet.split("\n")) {
      const row = document.createElement("span");
      row.innerHTML = line.replace(/\b(const|function|if|return)\b/g, "<b>$1</b>")
        .replace(/\d+/g, "<em>$&</em>");
      $("snippet").append(row);
    }
    m.choices.forEach((text, i) => {
      const choice = document.createElement("button");
      const letter = document.createElement("span");
      letter.textContent = "ABC"[i];
      choice.append(letter, text);
      choice.setAttribute("aria-pressed", "false");
      choice.onclick = () => {
        selected = i;
        for (const button of $("choices").children) button.setAttribute("aria-pressed", button === choice);
        clearResult();
      };
      $("choices").append(choice);
    });
  } else {
    code.value = state.drafts[index] ?? m.starter;
    code.rows = Math.max(7, code.value.split("\n").length);
  }
  clearResult();
  if (focus) {
    save();
    $("title").focus();
    document.querySelector("nav").scrollIntoView({block:"start"});
  }
}

code.oninput = () => {
  state.drafts[state.current] = code.value;
  save();
  clearResult();
};
$("reset").onclick = () => {
  if (missions[state.current].arena) return startSale();
  code.value = missions[state.current].starter;
  code.oninput();
  code.focus();
};

// Run local exercises off the UI thread, including accidental infinite loops.
function exerciseWorker() {
  self.onmessage = ({data: {source, name, inputs}}) => {
    try {
      const fn = new Function(`"use strict";\n${source}\nreturn ${name};`)();
      const values = inputs.map(args => {
        const value = fn(...args);
        if (typeof value === "number" || typeof value === "boolean") return value;
        if (typeof value === "string") return value.slice(0, 60);
        return value === null ? null : typeof value;
      });
      self.postMessage({values});
    } catch (error) {
      self.postMessage({error: String(error)});
    }
  };
}

async function run(m) {
  const url = URL.createObjectURL(new Blob([`(${exerciseWorker})();`], {type:"text/javascript"}));
  let worker, timer;
  try {
    worker = new Worker(url);
    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("Время вышло. Проверь, завершаются ли циклы.")), 2000);
      worker.onerror = event => reject(new Error(event.message || "Не удалось запустить код"));
      worker.onmessage = ({data}) => {
        if (!Array.isArray(data?.values) || data.values.length !== m.cases.length) {
          reject(new Error(data?.error || "Некорректный результат"));
        } else resolve(data.values);
      };
      worker.postMessage({source:code.value, name:m.fn, inputs:m.cases.map(row => row.slice(0,-1))});
    });
  } finally {
    clearTimeout(timer);
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}

function report(m, values) {
  const rows = m.cases.map((row,i) => {
    const expected = row.at(-1);
    const ok = values[i] === expected;
    const call = `${m.fn}(${row.slice(0,-1).map(arg => JSON.stringify(arg)).join(", ")})`;
    return {ok, text: `${ok ? "✓" : "✗"} ${call} → ${JSON.stringify(values[i])}${ok ? "" : ` (ожидалось ${JSON.stringify(expected)})`}`};
  });
  const failures = rows.filter(row => !row.ok);
  result.textContent = `Проверок пройдено: ${rows.length - failures.length} из ${rows.length}`;
  if (failures.length) result.append(`\n${failures[0].text}`);
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Все вызовы и результаты";
  details.append(summary, rows.map(row => row.text).join("\n"));
  result.append(details);
  return failures.length === 0;
}

submit.onclick = async () => {
  if (passed) return openMission((state.current + 1) % missions.length);
  const m = missions[state.current];
  if (m.choices) {
    passed = selected === m.answer;
    if (!passed) result.textContent = m.misses[selected];
  } else {
    running = true;
    updateAction();
    navigation();
    try {
      passed = report(m, await run(m));
    } catch (error) {
      result.textContent = `Код не выполнился: ${error.message}`;
    } finally {
      running = false;
    }
  }
  finishAttempt();
};

function finishAttempt() {
  const m = missions[state.current];
  if (passed) {
    state.done = Math.max(state.done, state.current + 1);
    save();
    result.className = "success";
    result.append(`${m.choices ? "Верно!\n" : m.arena ? "" : "\n\n"}${m.success}`);
  }
  navigation();
  updateAction();
  submit.scrollIntoView({block:"nearest"});
}

openMission(state.current, false);
