"use strict";

const orbitLessons = [
  {
    id:"callback",name:"Вызов",title:"По команде, не раньше",mode:"javascript",
    intro:"Пульт сам вызывает переданную функцию с числом n. Сейчас ему передали результат вызова. Исправь последнюю строку.",
    fn:"launch",starter:`function launch(n) {
  function onReady(callback) {
    return callback(n);
  }
  function ignite(x) { return x + 1; }
  return onReady(ignite(n));
}`,
    tests:[[0,1],[3,4],[9,10]],
    hint:"Передай в onReady саму функцию ignite, без скобок.",
    win:"Callback — функция, которую вызывают из другой функции. Здесь вызов синхронный: callback сам по себе не означает задержку."
  },
  {
    id:"countdown",name:"Таймер",title:"Обратный отсчёт",
    intro:"Модель часов делает по одному шагу в секунду. Выбери повторяющийся таймер и запусти отсчёт с трёх до нуля.",
    hint:"setTimeout вызовет tick один раз. setInterval будет повторять вызов, пока его не остановят.",
    win:"Интервал нужно остановить через clearInterval. В реальном браузере задержка — не гарантия точного времени."
  },
  {
    id:"settle",name:"Обещание",title:"Кто успел первым?",
    intro:"Отправь сигнал готовности через resolve, затем попробуй отменить его через reject. Посмотри, что будет с состоянием Promise.",
    hint:"Если первый сигнал был reject, начни заново через ↺. Изменить уже принятое решение нельзя.",
    win:"Первый вызов с обычным значением завершил Promise. Последующий reject уже ничего не изменил."
  },
  {
    id:"chain",name:"Цепь",title:"Потерянный заряд",mode:"javascript",
    intro:"Первый обработчик удваивает заряд, второй прибавляет один. Почему в конце NaN? Верни потерянное значение.",
    fn:"supply", starter:`function supply(n) {
  return Promise.resolve(n)
    .then(x => { x * 2; })
    .then(x => x + 1);
}`,
    tests:[[0,1],[4,9],[10,21]],
    hint:"В фигурных скобках нужен явный return. Без него следующий then получает undefined.",
    win:"Внутри then важен результат обработчика. Следующее звено получает именно его."
  },
  {
    id:"recover",name:"Резерв",title:"Резервный канал",mode:"javascript",
    intro:"При потере сигнала верни строку «резерв». При успехе сохрани «связь». Сейчас обработчик ошибки сам ничего не возвращает.",
    fn:"channel",starter:`function channel(online) {
  const link = online
    ? Promise.resolve("связь")
    : Promise.reject(new Error("нет сети"));
  return link.catch(() => {});
}`,
    tests:[[true,"связь"],[false,"резерв"]],
    hint:"Напиши внутри catch: () => 'резерв'. В этой модели есть только одна ожидаемая ошибка.",
    win:"Значение из catch восстанавливает цепочку. В автотесте обрабатывай только ожидаемый сбой, не скрывай остальные ошибки."
  },
  {
    id:"queue",name:"Очередь",title:"Собери порядок событий",
    intro:"Нажми на буквы в порядке появления в консоли. Сначала выполняется обычный код. Кто дальше: Promise или таймер?",
    hint:"Синхронные A и D идут первыми. Затем микрозадача C, затем таймер B.",
    win:"Обработчик then попадает в очередь микрозадач. Когда текущий код закончен, она обрабатывается до задачи таймера."
  },
  {
    id:"parallel",name:"Запуск",title:"Уложись в три секунды",
    intro:"Проверки антенны и двигателя независимы. Выбери схему, в которой обе завершаются не позже третьей секунды. На шкале — модель времени.",
    hint:"Сначала запусти обе операции. Promise.all ждёт их результаты вместе.",
    win:"При параллельном старте длительность задаёт более долгая операция. Если одна завершится ошибкой, Promise.all отклонится, но не отменит другую."
  },
  {
    id:"bridge",name:"Мост",title:"Переведи сигнал в Promise",mode:"javascript",
    intro:"Старый радар отдаёт ответ в callback. Внутри Promise передай ошибку в reject, а значение — в resolve. При ошибке ожидаем «сбой».",
    fn:"radar",starter:`function radar(n) {
  function read(cb) {
    if (n < 0) cb(new Error("сбой"));
    else cb(null, n);
  }
  return new Promise((resolve, reject) => {
    read((err, value) => {
      resolve(value);
    });
  }).catch(err => err.message);
}`,
    tests:[[7,7],[0,0],[-1,"сбой"]],
    hint:"Перед resolve(value) добавь строку if (err) return reject(err);",
    win:"Теперь обе ветки callback преобразованы: данные завершают Promise успешно, ошибка отклоняет его."
  },
  {
    id:"awaitSignal",name:"Ожидание",title:"Забытый await",mode:"javascript",
    intro:"ИИ сравнил Promise со строкой. Исправь одну строку, чтобы результат был true только при ответе «OK».",
    fn:"ready",starter:`async function ready(text) {
  const reply = Promise.resolve(text);
  return reply === "OK";
}`,
    tests:[["OK",true],["WAIT",false],["",false]],
    hint:"Поставь await перед Promise.resolve(text). Тогда reply будет строкой.",
    win:"Отрицательные проверки были зелёными даже без await. Положительный тест выявил ошибку."
  },
  {
    id:"fault",name:"Сбой",title:"Узнай свою ошибку",mode:"javascript",
    intro:"Ошибка радара должна быть и экземпляром RadarError, и обычной Error. Добавь наследование к объявлению класса.",
    fn:"classify",starter:`class RadarError {}
function classify(failed) {
  const err = failed
    ? new RadarError()
    : new Error();
  return [err instanceof RadarError,
          err instanceof Error];
}`,
    tests:[[true,[true,true]],[false,[false,true]]],
    hint:"Измени первую строку на class RadarError extends Error {}.",
    win:"Наследование позволяет отдельно обработать знакомый сбой, сохраняя общий тип Error."
  },
  {
    id:"landing",name:"Посадка",title:"Успей поймать отказ",mode:"javascript",
    intro:"Отклонённый Promise уходит из try раньше, чем срабатывает catch. Дождись ответа внутри try. Сохрани отметку из finally.",
    fn:"land",starter:`async function land(ok) {
  const events = [];
  try {
    const task = ok ? Promise.resolve()
      : Promise.reject(new Error("ветер"));
    return task.then(() => events);
  } catch (err) {
    events.push(err.message);
  } finally {
    events.push("стоп");
  }
  return events;
}`,
    tests:[[true,["стоп"]],[false,["ветер","стоп"]]],
    hint:"Замени строку return task.then(...) на await task; Оставь return events в конце функции.",
    win:"await превратил отклонение в исключение внутри try. Блок finally выполнился и при успехе, и при ошибке."
  },
  {
    id:"allSignals",name:"Финал",title:"Собери телеметрию",mode:"javascript",
    intro:"Каждый сигнал приходит как Promise. Дождись всех и верни массив удвоенных чисел в исходном порядке. Пустая партия тоже допустима.",
    fn:"telemetry",starter:`async function telemetry(values) {
  const tasks = values.map(async n => n * 2);
  // Собери ответы
}`,
    tests:[[[4,1,0],[8,2,0]],[[3,-1,3],[6,-2,6]],[[],[]]],
    hint:"Применяй Promise.all к массиву tasks и верни его результат. Один await перед массивом не ждёт его элементы.",
    win:"Promise.all сохранил порядок входных задач. Объясни ментору, почему await values.map(async …) сам по себе не даёт массив ответов."
  }
];
lessons.push(...orbitLessons);
worlds.push({title:"Орбита",engine:"orbit",icon:"☄",description:"Асинхронные сигналы, очереди и обработка ошибок",ids:orbitLessons.map(g=>g.id)});
skills.push(
  ["Асинхронность",["callback","countdown","settle","chain","queue","parallel","bridge","awaitSignal","allSignals"],"Using_promises",
    "Перед проверкой результата дождись действия. Независимые запросы можно запустить вместе, но не запускай второй до первого, если ему нужен ответ первого."],
  ["Обработка ошибок",["recover","fault","landing"],"Control_flow_and_error_handling",
    "Проверь, что при отказе сервис вернул именно ожидаемую ошибку. Очистку данных помести в finally."]
);
badges.push(["allSignals","☄","Диспетчер","Собрать телеметрию со всех каналов"]);

function orbit(game) {
  if (game.mode === "javascript") return studio(game);
  const code = document.createElement("pre");
  const row = document.createElement("div");
  row.className = "row";
  controls.append(code,row);
  const screen = document.createElement("div");
  screen.className = "output";
  scene.append(screen);
  function buttons(labels,click) {
    for (const label of labels) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = () => {
        $("feedback").textContent = "";
        click(label,button);
      };
      row.append(button);
    }
  }
  if (game.id === "queue") {
    code.textContent = `console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(
  () => console.log("C")
);
console.log("D");`;
    const order = [];
    go.disabled = true;
    screen.textContent = "·   ·   ·   ·";
    buttons(["A","B","C","D"],(letter,key)=>{
      key.disabled = true;
      order.push(letter);
      screen.textContent = order.join(" → ");
      go.disabled = order.length < 4;
    });
    go.textContent = "Проверить";
    go.onclick = () => {
      if (order.join("")==="ADCB") win();
      else {
        $("feedback").textContent = "Сравни синхронные вызовы с отложенными. Набери новый порядок.";
        lock(false);
        go.disabled = true;
        order.length = 0;
      }
    };
  } else if (game.id === "settle") {
    code.textContent = "new Promise((resolve, reject) => {\n  // Выбери сигналы\n});";
    screen.textContent = "pending · ждём сигнал";
    const calls = [];
    go.disabled = true;
    buttons(["resolve","reject"],(label,button)=>{
      calls.push(label);
      button.disabled = true;
      screen.textContent = calls[0]==="resolve" ? "fulfilled · готово" : "rejected · отказ";
      code.textContent = `new Promise((resolve, reject) => {\n${calls.map(x=>`  ${x}("${x==="resolve"?"готово":"отказ"}");`).join("\n")}\n});`;
      go.disabled = calls.length < 2;
    });
    go.textContent = "Проверить";
    go.onclick = () => {
      if (calls[0]==="resolve") win();
      else $("feedback").textContent = "Первым был отказ. Нажми ↺ и поменяй порядок.";
    };
  } else if (game.id === "parallel") {
    function choose(parallel) {
      code.textContent = parallel ? "await Promise.all([\n  antenna(), engine()\n]);" : "await antenna();\nawait engine();";
      screen.innerHTML = `<div class="timeline"><span>Антенна</span><b>2 с</b><span>Двигатель</span><b>3 с</b></div>`;
      screen.querySelector(".timeline").classList.toggle("parallel",parallel);
      $("trace").textContent = `Обе проверки готовы через ${parallel ? 3 : 5} с`;
      for (const [index,button] of [...row.children].entries()) button.setAttribute("aria-pressed",!!index===parallel);
      go.onclick = () => {
        if (parallel) win();
        else $("feedback").textContent = "Двигатель ждёт завершения проверки антенны. Убери ожидание между запусками.";
      };
    }
    buttons(["По очереди","Вместе"],label=>choose(label==="Вместе"));
    choose(false);
    go.textContent = "Проверить";
  } else if (game.id === "countdown") {
    let repeating;
    function choose(name) {
      repeating = name==="setInterval";
      screen.textContent = "3";
      code.textContent = repeating ?
        "let n = 3;\nconst id = setInterval(() => {\n  if (--n === 0) clearInterval(id);\n}, 1000);" :
        "let n = 3;\nsetTimeout(() => { --n; }, 1000);";
      for (const button of row.children) button.setAttribute("aria-pressed",button.textContent===name);
    }
    buttons(["setTimeout","setInterval"],choose);
    choose("setTimeout");
    go.onclick = async () => {
      lock(true);
      go.disabled = true;
      $("feedback").textContent = "";
      for (let n=2;n>=0;n--) {
        await new Promise(resolve=>setTimeout(resolve,1000));
        if (!screen.isConnected) return;
        screen.textContent = String(n);
        tone(420+n*100);
        if (!repeating) break;
      }
      go.disabled = false;
      if (repeating) win();
      else {
        lock(false);
        $("feedback").textContent = "Один вызов — и отсчёт остановился на 2.";
      }
    };
  }
}
