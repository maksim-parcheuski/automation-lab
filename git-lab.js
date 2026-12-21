"use strict";

addWorkshop({
  track:"git",title:"Git",icon:"⑂",badge:"Автор PR",
  description:"От первой ветки до публикации теста",
  guide:"https://git-scm.com/docs/",
  example:"Перед публикацией проверь ветку, список файлов и содержимое индекса. Логи запуска и локальные настройки не должны попасть в PR.",
  items:[
    {
      topic:"git-start",name:"Копия",title:"Забери проект",doc:"git-clone",
      lesson:"Клонирование: локальная копия, история и origin.",
      intro:"Команда уже ведёт проект на сервере. На ноутбуке ещё нет его копии. Как получить файлы и историю?",
      sample:"Сервер: tests.git\nИстория: ●──●──●\nНоутбук: пусто",
      options:["git init","git clone <URL>","git status"],answer:1,
      misses:["init создаст локальный репозиторий, но не скачает проект.","","status показывает состояние уже существующей рабочей копии."],
      hint:"Нужна копия существующего проекта, а не новый репозиторий.",
      win:"clone копирует репозиторий и обычно называет источник origin. В следующих уровнях команды выполняются только в модели."
    },
    {
      topic:"git-status",name:"Осмотр",title:"Что изменилось?",doc:"git-status",interact:gitBoard,
      lesson:"Рабочая папка — текущие файлы. git status показывает, какие изменены и какие подготовлены.",
      intro:"Симулятор Git. Посмотри список изменений, а затем сами изменённые строки. Файлы трогать не нужно.",
      commands:["status","diff","diff --staged"],
      hint:"Сначала git status, затем git diff без флагов. Индекс пока пуст.",
      win:"status даёт обзор. Обычный diff сравнивает рабочие файлы с индексом, а не с сервером."
    },
    {
      topic:"git-stage",name:"Индекс",title:"Только тест",doc:"git-add",interact:gitBoard,
      lesson:"Индекс хранит снимок изменений для следующего коммита.",
      intro:"Подготовь только test.js. В notes.txt личные заметки. Проверь состав будущего коммита через diff --staged.",
      commands:["add .","add test.js","restore --staged notes.txt","diff --staged"],
      hint:"Если добавил всё, убери notes.txt из индекса через restore --staged. Затем ещё раз посмотри изменения в индексе.",
      win:"Точечный add оставил заметки в рабочей папке. restore --staged не удаляет сами правки."
    },
    {
      topic:"git-snapshot",name:"Снимок",title:"Тест изменился дважды",doc:"git-commit",interact:gitBoard,
      lesson:"Если изменить файл после add, прежний снимок останется в индексе.",
      intro:"В индексе тест ещё ждёт 2, а в редакторе уже 3. Закоммить версию с 3 без заметок. Если коммит вышел старым, исправь следующим.",
      commands:["diff","diff --staged","add test.js",'commit -m "Fix count"'],
      hint:"Обнови снимок через add test.js, а затем выполни commit.",
      win:"Коммит взял содержимое индекса, а не всё из рабочей папки. На сервер ничего не отправилось."
    },
    {
      topic:"git-ignore",name:"Отчёты",title:"Почему отчёт снова в diff?",doc:"gitignore",
      lesson:"Правила .gitignore действуют на неотслеживаемые файлы.",
      intro:"Команда решила убрать сгенерированный отчёт из Git, но сохранить файл на ноутбуке. Путь уже добавлен в .gitignore.",
      sample:".gitignore: report.html\ngit status:\n  modified: report.html",
      options:["Ещё раз записать путь в .gitignore","Удалить отчёт с диска","git rm --cached report.html, затем проверить и закоммитить"],answer:2,
      misses:["Отчёт уже отслеживается. Повторное правило ничего не изменит.","Задача требует оставить локальный файл."],
      hint:"Убери отчёт из индекса, а не из рабочей папки.",
      win:"После коммита файл перестанет отслеживаться в этой ветке. Предупреди коллег: при обновлении их старые отслеживаемые копии могут удалиться."
    },
    {
      topic:"git-branch",name:"Ветка",title:"Отдели эксперимент",doc:"git-switch",interact:gitBoard,
      lesson:"Ветка указывает на коммит. switch -c создаёт ветку и переключает на неё.",
      intro:"Создай ветку qa/cart от main, добавь test.js и создай коммит там. В учебном репозитории коммиты в main запрещены.",
      commands:["switch -c qa/cart","add test.js",'commit -m "Fix count"',"status"],
      hint:"Начни с switch -c qa/cart. Проверь, куда указывает HEAD, затем add и commit.",
      win:"main осталась на исходном коммите. HEAD указывает на твою ветку qa/cart."
    },
    {
      topic:"git-fetch",name:"Обновление",title:"Что появилось у коллег?",doc:"git-fetch",
      lesson:"fetch обновляет сведения о ветках на сервере, не сливая их в текущую ветку.",
      intro:"Ты в qa/cart. Хочешь увидеть новые коммиты origin/main, но не менять текущую ветку. Что выбрать?",
      sample:"main локально: A──B\nmain на сервере: A──B──C\nqa/cart: A──B──D",
      options:["git fetch origin","git pull origin main","git push origin qa/cart"],answer:0,
      misses:["","pull сначала получает данные, затем пытается интегрировать их в текущую ветку.","push отправляет локальные коммиты."],
      hint:"Нужна только загрузка сведений без merge или rebase.",
      win:"Теперь можно посмотреть git log HEAD..origin/main. Локальная main сама не сдвинулась."
    },
    {
      topic:"git-conflict",name:"Конфликт",title:"Сохрани обе правки",doc:"git-merge",
      lesson:"При конфликте разберись в намерениях обеих веток, убери маркеры и проверь результат.",
      intro:"Коллега локализовал заголовок. Ты добавил проверку числа товаров. Какой результат оставить при слиянии?",
      sample:`<<<<<<< HEAD
checkTitle("Cart");
checkCount(2);
=======
checkTitle("Корзина");
>>>>>>> origin/main`,
      options:["Оставить только HEAD",'checkTitle("Корзина"); checkCount(2);',"Оставить только origin/main"],answer:1,
      misses:["Так пропадёт локализация.","","Так пропадёт проверка количества."],
      hint:"Нужны новый заголовок и проверка количества одновременно.",
      win:"После удаления маркеров запусти тесты, добавь исправленный файл через git add и заверши начатое слияние командой git merge --continue."
    },
    {
      topic:"git-revert",name:"Отмена",title:"Верни зелёную сборку",doc:"git-revert",
      lesson:"revert создаёт новый коммит, отменяющий изменения выбранного коммита.",
      intro:"Ошибочный коммит уже опубликован в общей ветке. Выбери способ отменить его без переписывания истории.",
      sample:"A──B──C──D   main\n      ↑\n   ошибка в C (c31fb90)",
      options:["git restore test.js","git switch -c fix","git revert c31fb90"],answer:2,
      misses:["restore рабочей копии не отменит опубликованный коммит.","Новая ветка сама по себе не меняет содержимое файлов."],
      hint:"Ищи команду, которая запишет обратное изменение в историю.",
      win:"revert сохраняет историю и правки коллег. Возможные конфликты всё равно нужно разрешить, а результат — проверить."
    },
    {
      topic:"git-publish",name:"Финал",title:"Доставь тест на ревью",doc:"git-push",interact:gitBoard,
      lesson:"push публикует коммиты ветки. Pull request создаётся отдельно на платформе команды.",
      intro:"Создай qa/cart, подготовь только тест, проверь индекс, закоммить и отправь ветку. Команды учебные: файлы и сервер не затрагиваются.",
      commands:["status","switch -c qa/cart","add .","add test.js","restore --staged notes.txt","diff --staged",'commit -m "Fix count"',"push -u origin qa/cart"],
      hint:"switch -c → add test.js → diff --staged → commit → push. Если видишь заметки в индексе, убери их и повтори проверку.",
      win:"Ветка опубликована, а заметки остались локально. Теперь можно создать PR из qa/cart в main и приложить результаты тестов."
    }
  ]
});

function gitState(id) {
  const head = {"test.js":1,"notes.txt":1};
  const index = {...head};
  if (id==="git-snapshot") index["test.js"] = 2;
  return {
    head,index,files:{"test.js":id==="git-snapshot" ? 3 : 2,"notes.txt":2},
    branch:["git-branch","git-publish"].includes(id) ? "main" : "qa/cart",
    commits:0,reviewed:false,inspected:false,published:false,passed:false
  };
}

function gitStep(id,state,command) {
  const {head,index,files} = state;
  const paths = Object.keys(files);
  const changed = (a,b) => paths.filter(path=>a[path]!==b[path]);
  const staged = changed(head,index);
  const unstaged = changed(index,files);
  const text = (path,n) => path==="test.js" ? `checkCount(${n});` : n===1 ? "План" : "Личные заметки";
  const diff = (a,b) => changed(a,b).map(path=>`${path}\n- ${text(path,a[path])}\n+ ${text(path,b[path])}`).join("\n") || "Нет изменений";
  const ready = index["test.js"]===files["test.js"] && !staged.includes("notes.txt");
  if (command==="status") {
    state.inspected = true;
    return `Ветка: ${state.branch}\nВ индексе: ${staged.join(", ") || "—"}\nВне индекса: ${unstaged.join(", ") || "—"}`;
  }
  if (command==="diff") {
    if (id==="git-status" && state.inspected) state.passed = true;
    return diff(index,files);
  }
  if (command==="diff --staged") {
    state.reviewed = ready && staged.includes("test.js");
    if (id==="git-stage" && state.reviewed) state.passed = true;
    return diff(head,index);
  }
  if (command==="switch -c qa/cart") {
    if (state.branch==="qa/cart") return "Ветка qa/cart уже создана.";
    state.branch = "qa/cart";
    return "Переключились на qa/cart. Локальные правки сохранились.";
  }
  if (command==="add ." || command==="add test.js" || command==="restore --staged notes.txt") {
    state.reviewed = false;
    if (command==="add .") Object.assign(index,files);
    else if (command==="add test.js") index["test.js"] = files["test.js"];
    else index["notes.txt"] = head["notes.txt"];
    return `В индексе: ${changed(head,index).join(", ") || "—"}`;
  }
  if (command==='commit -m "Fix count"') {
    if (state.branch==="main") return "Правило тренажёра: сначала перейди в отдельную ветку.";
    if (!staged.length) return "Нет подготовленных изменений. Используй add.";
    if (id==="git-publish" && !state.reviewed) return "Правило тренажёра: проверь через diff --staged, что подготовлен только тест.";
    Object.assign(head,index);
    state.commits++;
    state.reviewed = false;
    state.passed = id!=="git-publish" && ready;
    return `Коммит ${state.commits}: ${text("test.js",head["test.js"])}${ready ? "" : "\nНовая версия осталась вне индекса."}`;
  }
  if (command==="push -u origin qa/cart") {
    if (state.branch!=="qa/cart" || !state.commits) return "Сначала создай коммит в ветке qa/cart.";
    state.published = state.passed = true;
    return "Ветка origin/qa/cart обновлена. PR ещё не создан.";
  }
  throw new Error(`Неизвестная команда тренажёра: ${command}`);
}

function gitBoard(game) {
  const state = gitState(game.id);
  const board = document.createElement("div");
  board.className = "repo";
  const log = document.createElement("pre");
  log.className = "snippet";
  log.setAttribute("aria-live","polite");
  log.textContent = "Выбери команду справа или внизу.";
  scene.append(board,log);
  function draw() {
    board.innerHTML = `<b>HEAD → ${state.branch}</b><span>main ●${state.branch==="main" ? "" : ` ── ${"● ".repeat(state.commits)}qa/cart`}</span>
      <table><thead><tr><th>Файл</th><th>Папка</th><th>Индекс</th><th>HEAD</th></tr></thead>
      <tbody>${Object.keys(state.files).map(path=>`<tr><th>${path}</th>${[state.files,state.index,state.head].map(snapshot=>
        `<td class="${snapshot[path]!==state.head[path] ? "miss":""}">v${snapshot[path]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    $("trace").textContent = state.published ? "origin/qa/cart · опубликовано" : "v — версия файла · локальная симуляция";
  }
  draw();
  const commands = document.createElement("div");
  commands.className = "cli";
  controls.append(commands);
  go.textContent = "Показать следующий шаг";
  go.onclick = () => { $("feedback").textContent = game.hint; };
  for (const command of game.commands) {
    const button = document.createElement("button");
    button.textContent = `git ${command}`;
    button.onclick = () => {
      $("feedback").textContent = "";
      log.textContent = `$ git ${command}\n${gitStep(game.id,state,command)}`;
      draw();
      if (state.passed) win();
    };
    commands.append(button);
  }
}
