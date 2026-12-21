"use strict";

addWorkshop({
  track:"browser",title:"Браузер и Playwright",icon:"▣",badge:"Пилот браузера",
  description:"Что автоматизировать через UI, а что проверять иначе",
  guide:"https://playwright.dev/docs/",
  example:"Определи, что должен увидеть пользователь, как воспроизвести состояние и на каком дефекте тест обязан упасть. Примеры Playwright в этом мире — тренажёр, не запуск тестового раннера.",
  items:[
    {
      topic:"pw-scope",name:"Границы",title:"Браузер или не браузер?",doc:"best-practices",interact:scopeGame,
      lesson:"Прямое действие на странице, специальный API браузера и проверка за его пределами.",
      intro:"Распредели шесть задач. «Страница» — работа с HTML. «API» — специальный механизм Playwright. «Иначе» — браузера недостаточно.",
      hint:"Вкладка, скачивание и диалог — не элементы HTML. Системные настройки и субъективные ощущения требуют других инструментов.",
      win:"Playwright управляет страницами и событиями браузера. Он не заменяет управление рабочим столом или оценку удобства человеком."
    },
    {
      topic:"pw-priority",name:"Выбор",title:"Один тест до релиза",doc:"best-practices",
      lesson:"Для UI выбирай важный повторяемый путь с наблюдаемым результатом.",
      intro:"На каждый релиз есть время для одного браузерного теста. Что даст наиболее полезный сигнал?",
      sample:"1. Добавление товара в корзину\n2. Все 500 комбинаций скидок\n3. Насколько приятен дизайн",
      options:["Проверить все скидки через UI","Добавить товар и проверить название и количество в корзине","Попросить скриншот оценить красоту"],answer:1,
      misses:["Матрицу расчётов быстрее проверить на уровне функции или API. Через UI оставь несколько ключевых примеров.","","Сравнение скриншотов находит изменения, но не решает, удобен ли интерфейс."],
      hint:"Нужен реальный пользовательский путь, который можно однозначно проверить.",
      win:"Проверка через UI дополняет быстрые тесты логики, а не повторяет все их комбинации."
    },
    {
      topic:"pw-locator",name:"Локатор",title:"Переживи редизайн",doc:"locators",interact:locatorGame,
      lesson:"Роль и доступное имя часто устойчивее CSS-класса и номера кнопки.",
      intro:"Выбери локатор кнопки «Сохранить». Тренажёр проверит его на двух версиях формы. Можно менять выбор до запуска.",
      hint:"Во второй версии изменились порядок кнопок и CSS-класс. Какое свойство осталось тем же?",
      win:"В обеих версиях нашлась ровно одна нужная кнопка. Если имена повторяются, сначала сузь область поиска."
    },
    {
      topic:"pw-action",name:"Клик",title:"Кнопка есть, клик не проходит",doc:"actionability",
      lesson:"Перед обычным click Playwright ждёт, что элемент доступен для взаимодействия.",
      intro:"На время загрузки кнопку закрывает индикатор. ИИ предлагает force: true. Что сделать для проверки пользовательского сценария?",
      sample:`// Кнопка видна, но перекрыта
await save.click({ force: true });`,
      options:["Оставить force во всех тестах","Вызывать click через JavaScript вместо пользователя","Обычный click, затем проверить результат; при таймауте изучить перекрытие"],answer:2,
      misses:["Принудительное действие отключает часть проверок и может скрыть проблему с доступностью клика.","Программная отправка события не доказывает, что пользователь способен нажать кнопку."],
      hint:"Обычный клик проверяет в том числе возможность получить событие.",
      win:"Клик по доступному элементу ещё не доказывает сохранение. Нужна отдельная проверка результата."
    },
    {
      topic:"pw-wait",name:"Ожидание",title:"Поймай медленный ответ",doc:"test-assertions",interact:waitGame,
      lesson:"Повторяемая проверка ждёт нужного состояния в пределах таймаута, а не фиксированное число секунд.",
      intro:"Два ответа: через 200 и 1200 мс. Сравни стратегии на ускоренной модели. Нужна та, что успевает в обоих случаях и не ждёт лишнего.",
      hint:"Проверяй текст до его появления. В модели предел ожидания — 2000 мс.",
      win:"toHaveText повторяет проверку до успеха или таймаута. Шкала показывает модель, а не точные интервалы опроса Playwright."
    },
    {
      topic:"pw-dialog",name:"Диалог",title:"Куда исчезло подтверждение?",doc:"dialogs",
      lesson:"Встроенный confirm — событие dialog, а модальное окно из HTML — часть страницы.",
      intro:"Удаление в тестовом списке вызывает window.confirm. Нужно подтвердить действие. Как подготовиться до клика?",
      sample:`// установи обработчик здесь
await remove.click();`,
      options:["page.once('dialog', d => d.accept());","await page.getByText('OK').click();","page.once('dialog', d => console.log(d.message()));"],answer:0,
      misses:["","Кнопка браузерного confirm не находится в DOM страницы.","Если подписаться, но не принять или отклонить диалог, действие зависнет."],
      hint:"Обработчик должен завершить диалог. Без обработчика Playwright по умолчанию его отклоняет.",
      win:"Подписка ставится до действия. Для HTML-модалки, наоборот, подойдут локаторы страницы."
    },
    {
      topic:"pw-files",name:"Файлы",title:"Выбери картинку без окна ОС",doc:"input#upload-files",
      lesson:"Загружай тестовые файлы через setInputFiles, а не через системное окно выбора файла.",
      intro:"На странице есть input type=file. Требуется загрузить тестовый аватар и проверить, что появился предпросмотр.",
      sample:`<label>Аватар
  <input type="file">
</label>`,
      options:["Найти кнопку «Открыть» в окне ОС через page","Записать путь методом fill()","await page.getByLabel('Аватар').setInputFiles('avatar.png');"],answer:2,
      misses:["У системного окна нет локаторов страницы.","Файловое поле не является обычным полем ввода текста."],
      hint:"Для input type=file у Playwright есть отдельный метод.",
      win:"setInputFiles задаёт файл. Предпросмотр проверяй отдельно. Для динамического выбора существует событие filechooser."
    },
    {
      topic:"pw-frame",name:"Вложение",title:"Кнопка за рамкой",doc:"frames",
      lesson:"У iframe отдельный документ. Для работы внутри него используй frameLocator.",
      intro:"В учебном виджете внутри iframe есть кнопка Play. Такой же текст встречается во внешнем документе. Как нажать внутри виджета?",
      sample:`<button>Play</button>
<iframe title="Player">…</iframe>`,
      options:["page.getByText('Play').first()","page.frameLocator('iframe').getByRole('button', {name:'Play'})","page.locator('iframe button')"],answer:1,
      misses:["Так ты выберешь внешнюю кнопку.","","CSS-селектор потомка не переходит в документ iframe."],
      hint:"Сначала укажи документ, потом элемент.",
      win:"У полученного локатора можно вызвать click(). Сам iframe и содержимое iframe — разные области поиска."
    },
    {
      topic:"pw-tabs",name:"Вкладки",title:"Не упусти новую вкладку",doc:"pages#handling-popups",
      lesson:"Событие popup нужно начать ждать до действия, которое откроет вкладку.",
      intro:"Ссылка открывает новую вкладку. Собери три строки так, чтобы не пропустить событие и не заблокировать клик.",
      sample:`A  await link.click();
B  const tab = await pending;
C  const pending = page.waitForEvent('popup');`,
      options:["A → C → B","C → B → A","C → A → B"],answer:2,
      misses:["Быстрая вкладка может появиться до подписки.","Ты ждёшь вкладку до клика, который должен её открыть."],
      hint:"Создай Promise, кликни, затем дождись результата.",
      win:"Отдельный объект Page позволяет проверять содержимое вкладки. Для скачивания применяется похожий порядок с событием download."
    },
    {
      topic:"pw-network",name:"Подмена",title:"Что доказал зелёный тест?",doc:"mock",
      lesson:"Подмена ответа помогает проверить реакцию UI, но не доказывает исправность реального сервиса.",
      intro:"Тест подставил ответ каталога и увидел товар на экране. Какой вывод обоснован?",
      sample:`await page.route('**/catalog', route =>
  route.fulfill({json: [{name: 'Куб'}]})
);
// На странице появился «Куб»`,
      options:["UI показал товар из подготовленного ответа","Настоящий каталог отвечает корректно","Товар точно есть в базе"],answer:0,
      misses:["","Реальный ответ в этой проверке заменён.","База здесь не участвовала."],
      hint:"Отдели то, что действительно выполнилось, от того, что тест подставил.",
      win:"Для проверки интеграции нужен отдельный сценарий без этой подмены, на контролируемом окружении."
    },
    {
      topic:"pw-privacy",name:"Границы",title:"Проверка без реальной оплаты",doc:"best-practices#avoid-testing-third-party-dependencies",
      lesson:"Реальные списания, чужие сервисы и проверки присутствия человека не стоит включать в обычный UI-прогон.",
      intro:"В checkout есть сторонняя оплата и CAPTCHA. Как стабильно проверить обработку успешной и отклонённой оплаты?",
      sample:"Цель: реакция нашего магазина\nУсловия: без реальных покупок\nДанные: только тестовые",
      options:["Совершать покупку реальной картой при каждом запуске","Использовать тестовую среду провайдера и официальный тестовый режим CAPTCHA","Пропустить оформление и всегда считать заказ успешным"],answer:1,
      misses:["Так возникают реальные списания и зависимость от чужой системы.","","Так мы ничего не узнаем об обработке отказа."],
      hint:"Для UI отдельно можно моделировать ответы. Интеграцию проверяют с разрешённым тестовым сервисом.",
      win:"Проверяем собственный продукт в разрешённой среде. Не пытаемся обходить защиту или выполнять настоящие платежи."
    },
    {
      topic:"pw-device",name:"Устройство",title:"Эмулятор не телефон",doc:"emulation",
      lesson:"Эмуляция меняет параметры браузера, но не превращает компьютер в физическое устройство.",
      intro:"В Playwright выбран профиль мобильного устройства. Меню открывается. Какую гарантию можно дать?",
      sample:"Узкий viewport · touch · mobile UA\nКнопка «Меню» открыла список",
      options:["Меню работает в проверенной конфигурации браузера","Меню удобно всем пользователям","На любом настоящем телефоне всё работает"],answer:0,
      misses:["","Удобство требует оценки людьми.","Эмуляция не воспроизводит всё аппаратное и системное окружение."],
      hint:"Сформулируй вывод только для того окружения, которое действительно проверено.",
      win:"Эмуляция полезна для адаптивной вёрстки. Физическую клавиатуру, системные сценарии и производительность устройства проверяй отдельно."
    },
    {
      topic:"pw-final",name:"Финал",title:"Зелёный тест, сломанная корзина",doc:"test-assertions",interact:assertionGame,
      lesson:"Хорошая проверка проходит на верной версии и обнаруживает конкретную регрессию.",
      intro:"Одно нажатие должно добавить ровно один товар. Подбери проверку, которая пропустит исправную версию и заметит оба бага.",
      hint:"Кнопка и счётчик видны всегда. Нужно проверить точное количество после клика.",
      win:"Ты проверил саму проверку на трёх версиях. На встрече объясни, почему одного зелёного прогона недостаточно."
    }
  ]
});

function scopeGame() {
  const cases = [
    ["Заполнить поле «Имя» в HTML-форме",0,"getByLabel('Имя').fill('Мия') работает с полем на странице."],
    ["Принять window.confirm",1,"Это событие dialog, а не кнопка HTML."],
    ["Нажать кнопку в настройках ОС",2,"Нужны средства автоматизации самой ОС."],
    ["Проверить текст корзины",0,"Текст доступен локатору и проверке toHaveText."],
    ["Получить скачанный файл",1,"Подпишись на событие download до клика."],
    ["Узнать, понятен ли текст новому пользователю",2,"Нужно наблюдение за людьми, а не только сравнение текста."]
  ];
  const question = document.createElement("div");
  question.className = "output";
  scene.append(question);
  const choices = document.createElement("div");
  choices.className = "answers";
  controls.append(choices);
  let index = 0;
  function draw() {
    question.textContent = cases[index][0];
    $("trace").textContent = `${index+1} / ${cases.length}`;
    $("feedback").textContent = "";
    lock(false);
    go.disabled = true;
  }
  ["Страница · HTML","API · событие браузера","Иначе · за пределами браузера"].forEach((label,i)=>{
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => {
      const [,answer,reason] = cases[index];
      $("feedback").textContent = reason;
      if (i!==answer) return;
      lock(true);
      go.disabled = false;
      if (index===cases.length-1) win();
    };
    choices.append(button);
  });
  go.textContent = "Следующая ситуация →";
  go.onclick = () => { index++;draw(); };
  draw();
}

function runModel(options,run) {
  $("trace").textContent = "Учебная модель · без запуска Playwright";
  const choices = document.createElement("div");
  choices.className = "answers";
  controls.append(choices);
  go.disabled = true;
  go.textContent = "▶ Проверить на всех версиях";
  options.forEach((label,i)=>{
    const button = document.createElement("button");
    button.textContent = label;
    button.setAttribute("aria-pressed",false);
    button.onclick = () => {
      for (const item of choices.children) item.setAttribute("aria-pressed",item===button);
      $("feedback").textContent = "";
      go.disabled = false;
      go.onclick = () => {
        const error = run(i);
        if (error) $("feedback").textContent = error;
        else {
          for (const action of scene.querySelectorAll("button")) action.disabled = true;
          win();
        }
      };
    };
    choices.append(button);
  });
}

function locatorGame() {
  const forms = [["Сохранить","Отмена"],["Отмена","Сохранить"]].map((labels,i)=>{
    const form = document.createElement("div");
    form.className = "miniPage";
    form.append(`Версия ${i+1}`);
    for (const label of labels) {
      const button = document.createElement("button");
      button.textContent = label;
      if (label==="Сохранить") button.className = i ? "primary" : "save";
      button.onclick = () => { form.querySelector("small").textContent = `Нажата: ${label}`; };
      form.append(button);
    }
    const message = document.createElement("small");
    message.textContent = i ? "Класс: .primary" : "Класс: .save";
    form.append(message);
    scene.append(form);
    return form;
  });
  runModel(["page.locator('.save')","page.getByRole('button').first()","page.getByRole('button', {name: 'Сохранить'})"],i=>{
    const checks = forms.map(form=>{
      const buttons = [...form.querySelectorAll("button")];
      const match = i===0 ? form.querySelector(".save") : i===1 ? buttons[0] : buttons.find(b=>b.textContent==="Сохранить");
      for (const button of buttons) button.classList.toggle("picked",button===match);
      form.querySelector("small").textContent = match ? `Выбрано: ${match.textContent}` : "Нет совпадений";
      return match?.textContent==="Сохранить";
    });
    return checks.every(Boolean) ? "" : "После редизайна локатор не выбрал «Сохранить». Сравни две версии.";
  });
}

function waitGame() {
  const rows = [200,1200].map(delay=>{
    const row = document.createElement("div");
    row.className = "case";
    row.append(`Ответ через ${delay} мс`);
    const result = document.createElement("div");
    row.append(result);
    scene.append(row);
    return {delay,result};
  });
  runModel(["Пауза 500 мс → прочитать текст","Пауза 2000 мс → прочитать текст","await expect(status).toHaveText('Готово', {timeout: 2000})"],i=>{
    const times = rows.map(({delay,result})=>{
      const time = [500,2000,delay][i];
      result.textContent = `${time>=delay ? "✓ Готово" : "✗ Ещё грузится"} · проверка через ${time} мс`;
      return time-delay;
    });
    if (times.some(t=>t<0)) return "На медленной версии проверка пришла слишком рано.";
    if (times.some(t=>t>0)) return "Обе проверки проходят, но ждут даже после появления текста.";
    return "";
  });
}

function assertionGame() {
  const versions = [1,0,2].map((amount,i)=>{
    const card = document.createElement("div");
    card.className = "miniPage";
    const add = document.createElement("button");
    const counter = document.createElement("b");
    const result = document.createElement("small");
    add.textContent = "Добавить";
    counter.textContent = "0";
    add.onclick = ()=> { counter.textContent = String(Number(counter.textContent)+amount);result.textContent = "Ручная проба"; };
    card.append(["Норма","Баг A","Баг Б"][i],add,counter,result);
    scene.append(card);
    return {add,counter,result};
  });
  runModel(["await expect(add).toBeVisible()","await expect(count).not.toHaveText('0')","await expect(count).toHaveText('1')"],i=>{
    const verdicts = versions.map(({add,counter,result})=>{
      counter.textContent = "0";
      add.click();
      const pass = i===0 ? !add.hidden : i===1 ? counter.textContent!=="0" : counter.textContent==="1";
      result.textContent = pass ? "Тест прошёл" : "Тест упал";
      return pass;
    });
    return verdicts[0] && !verdicts[1] && !verdicts[2] ? "" : "Тест пропустил дефект. Сравни счётчики после одного клика.";
  });
}
