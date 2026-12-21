"use strict";

function addWorkshop({title,description,icon,guide,example,badge,items,track}) {
  const ids = items.map(item=>item.topic);
  lessons.push(...items.map(item=>({...item,id:item.topic})));
  worlds.push({title,description,icon,engine:"workshop",ids,track});
  skills.push([title,ids,guide,example]);
  badges.push([ids.at(-1),icon,badge,`Пройти мир «${title}»`]);
}

function workshop(game) {
  if (game.fn) return studio(game);
  if (game.interact) return game.interact(game);
  const sample = document.createElement("pre");
  sample.className = "snippet";
  highlight(game.sample,sample);
  scene.append(sample);
  const result = document.createElement("div");
  result.className = "output";
  scene.append(result);
  result.textContent = game.predict ? "Сначала предскажи результат" : "Выбери решение";
  const choices = document.createElement("div");
  choices.className = "answers";
  controls.append(choices);
  go.textContent = game.predict ? "▶ Проверить прогноз" : "Проверить решение";
  go.disabled = true;
  let selected;
  for (const [index,text] of game.options.entries()) {
    const button = document.createElement("button");
    button.textContent = text;
    button.setAttribute("aria-pressed",false);
    button.onclick = () => {
      selected = index;
      for (const other of choices.children) other.setAttribute("aria-pressed",other===button);
      go.disabled = false;
      $("feedback").textContent = "";
    };
    choices.append(button);
  }
  go.onclick = async () => {
    if (game.predict) {
      const run = new AbortController();
      activeRun = run;
      lock(true);
      go.disabled = true;
      try {
        const [outcome] = await execute(`async function predict() {\n${game.sample}\n}`,
          {fn:"predict",tests:[[null]]},run.signal);
        if (run.signal.aborted) return;
        if (outcome.error) throw new Error(outcome.error);
        result.textContent = `Результат: ${describeValue(outcome.value)}`;
        if (!matchesExpected(outcome.value,game.options[selected])) {
          $("feedback").textContent = game.hint;
          return;
        }
      } catch (error) {
        if (!run.signal.aborted) $("feedback").textContent = error.message;
        return;
      } finally {
        if (activeRun===run) {
          activeRun = undefined;
          go.disabled = false;
          lock(false);
        }
      }
    } else if (selected !== game.answer) {
      result.textContent = game.misses[selected];
      $("feedback").textContent = "Попробуй другой вариант.";
      return;
    } else result.textContent = game.options[selected];
    win();
  };
}
