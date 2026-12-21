"use strict";

const $ = id => document.getElementById(id);
const scene = $("scene");
const controls = $("controls");
const go = $("go");
let current, audio;
const engines = {
  robot, studio, station, objects, factory, archive, orbit, workshop,
  machine: game => machine(game.mode),
  sandbox: game => game.mode === "orbs" ? orbs() : experiment(game.mode)
};
$("sound").onclick = () => {
  if (!window.AudioContext) {
    $("sound").textContent = tr("No sound available");
    return;
  }
  audio ??= new AudioContext();
  const enabled = $("sound").getAttribute("aria-pressed") !== "true";
  $("sound").setAttribute("aria-pressed", enabled);
  $("sound").textContent = enabled ? tr("Sound: on") : tr("Sound: off");
  tone(520);
};
function tone(frequency) {
  if (!audio || $("sound").getAttribute("aria-pressed") !== "true") return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.06, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .18);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + .2);
}

function updateScore() {
  $("score").textContent = `★ ${cleared.size}/${lessons.length}`;
}

function showMap() {
  activeRoute = undefined;
  cancelRun();
  $("bridge").hidden = true;
  updateOrders();
  $("course").hidden = true;
  scene.replaceChildren();
  $("play").hidden = true;
  $("map").hidden = false;
  updateScore();
  const art = {robot:bot, sandbox:'<span class="paint"></span>', machine:'<span class="mystery">?</span>',
    studio:'<span class="studio">{ }</span>', station:'<span class="antenna">◉</span>'};
  $("worlds").replaceChildren();
  worlds.forEach(({title,ids,description,engine,icon}) => {
    const card = document.createElement("button");
    const count = ids.filter(done).length;
    const full = count === ids.length;
    const next = ids.find(id => !done(id)) ?? ids[0];
    const required = prerequisite(next);
    card.disabled = !!required;
    const action = required ? `${tr("First")} «${byId.get(required).name}» · ${worldAt(required).title}` :
      full ? tr("✓ Completed · Replay") : count ? `${tr("Continue")} · ${byId.get(next).name}` : tr("Start");
    const track = worldAt(next).track ?? engine;
    card.innerHTML = `<span class="sky ${track}-sky" aria-hidden="true">${art[engine] ?? `<span class="worldIcon">${icon}</span>`}</span>
      <span class="worldTitle">${title}<small>★ ${count}/${ids.length}</small></span>
      <span class="desc">${description}</span>
      <span class="dots" aria-hidden="true">${ids.map(id =>
        `<i class="${done(id) ? "filled" : ""}"></i>`).join("")}</span>
      <span class="enter">${action}${card.disabled ? "" : " →"}</span>`;
    card.onclick = () => flyTo(next);
    $("worlds").append(card);
  });
  chartGalaxy();
  drawOrbitShips();
  reportOrbitLocation();
  $("skills").replaceChildren();
  for (const [title,indices] of skills) {
    const row = document.createElement("details");
    const count = indices.filter(done).length;
    row.innerHTML = `<summary>${title}<span>${count}/${indices.length}</span>
      <progress aria-label="${title}" value="${count}" max="${indices.length}"></progress></summary>`;
    for (const i of indices) {
      row.append(lessonLink(i));
    }
    $("skills").append(row);
  }
  $("earned").textContent = `${badges.filter(([i]) => done(i)).length}/${badges.length}`;
  $("badges").innerHTML = badges.map(([i,icon,title,task]) =>
    `<div class="badge ${done(i) ? "won" : ""}"><b aria-hidden="true">${icon}</b>
    <div>${title}${done(i) ? tr(" · Got it") : ""}<small>${task}</small></div></div>`).join("");
  if (current !== undefined || document.activeElement === $("home")) {
    $("mapTitle").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}

function navigation() {
  updateScore();
  const nav = document.querySelector("nav");
  const {ids} = worldAt(current);
  nav.hidden = ids.length === 1;
  nav.replaceChildren();
  ids.forEach((i,index) => {
    const {name} = byId.get(i);
    const button = document.createElement("button");
    const number = index+1;
    button.innerHTML = `<b>${done(i) ? "✓" : ""}${number}</b>${name}`;
    button.setAttribute("aria-label", `${number}. ${name}`);
    if (done(i)) button.className = "done";
    if (i === current) button.setAttribute("aria-current","step");
    button.disabled = !!prerequisite(i);
    button.onclick = () => openGame(i);
    nav.append(button);
  });
}

function lock(locked) {
  for (const input of controls.querySelectorAll("button,input,select,textarea")) input.disabled = locked;
}

function win() {
  if (needsCheck(current)) {
    lock(true);
    if (!journal) {
      $("feedback").textContent = $("storage").textContent;
      go.disabled = true;
      return;
    }
    $("feedback").textContent = tr("Solution accepted. Pass the knowledge check to earn the star.");
    go.disabled = false;
    go.textContent = tr("Knowledge check");
    go.onclick = () => openCheck(current,win);
    return;
  }
  tone(880);
  recordWin();
  if (!done(current)) starBurst();
  const reward = !done(current) && badges.find(([i]) => i === current);
  complete(current);
  showCheckNotice();
  navigation();
  lock(true);
  $("feedback").className = "success";
  $("feedback").textContent = `★ ${byId.get(current).win}`;
  if (reward) $("feedback").append(`\n\n🏆 ${tr("A new achievement")}: ${reward[2]}`);
  if (journal && byId.get(current).discuss) {
    $("feedback").append(node("p",byId.get(current).discuss),action(tr("Explain to the captain"),()=>{
      $("logNote").open = true;
      $("reflection").focus();
    }));
  }
  document.querySelector(".task details").hidden = true;
  const {ids} = worldAt(current);
  let next = ids[ids.indexOf(current)+1];
  if (activeRoute) {
    const route = activeRoute.ids;
    next = activeRoute.replay ? route[route.indexOf(current)+1] : nextRouteMission(route);
  }
  go.textContent = activeRoute ? next ? `${tr("Next")} · ${byId.get(next).name} →` : tr("✓ Route complete →") :
    next ? tr("Next →") : tr("World map →");
  go.onclick = next ? () => openGame(next) : showMap;
}

function openGame(index) {
  stopFlight();
  $("bridge").hidden = true;
  cancelRun();
  try {
    pilotStorage.setItem(lastKey,index);
    if (activeRoute && !activeRoute.project) {
      const route = routesQA.find(([, ,ids])=>ids===activeRoute.ids);
      pilotStorage.setItem(routeKey,route ? route[2][0] : "assigned");
    } else pilotStorage.removeItem(routeKey);
  }
  catch (error) { storageError(error); }
  const fromMap = $("play").hidden;
  $("course").hidden = true;
  $("map").hidden = true;
  $("play").hidden = false;
  current = index;
  const game = byId.get(index);
  navigation();
  for (const id of ["title","intro","hint"]) $(id).textContent = game[id];
  const world = worldAt(index);
  $("routeLabel").hidden = !activeRoute;
  if (activeRoute) {
    const count = activeRoute.ids.filter(done).length;
    $("routeLabel").textContent = `↗ ${activeRoute.title} · ${count}/${activeRoute.ids.length}${activeRoute.ids.includes(index) ? "" : tr(" · Preparation")}`;
  }
  $("world").textContent = world.title;
  $("level").textContent = `${world.ids.indexOf(index)+1} / ${world.ids.length}`;
  renderResources(index);
  if (fromMap) $("back").focus({preventScroll:true});
  window.scrollTo(0,0);
  $("trace").textContent = $("feedback").textContent = $("feedback").className = "";
  scene.replaceChildren();
  scene.removeAttribute("aria-live");
  controls.replaceChildren();
  const hint = document.querySelector(".task details");
  hint.open = hint.hidden = false;
  $("reset").onclick = () => openGame(index);
  go.disabled = false;
  go.textContent = tr("▶  Run");
  engines[world.engine](game);
  startLog(game);
  showCheckNotice();
  reportOrbitLocation();
}

$("back").onclick = showMap;
$("signal").onclick = sendSignal;
for (const view of ["space","list","route"]) $(view+"View").onclick = () => changeView(view);
$("home").onclick = showMap;
$("courseLink").onclick = () => showCourse();
$("toCourse").onclick = () => showCourse(worldAt(current).track);
for (const button of $("tracks").children) button.onclick = () => showCourse(button.dataset.track);
for (const track of ["git","browser"]) {
  $(track+"Link").onclick = () => {
    const {ids} = worlds.find(w=>w.track===track);
    flyTo(ids.find(id=>!done(id)) ?? ids[0]);
  };
}
for (const filter of ["search","depth","status","format"]) $(filter).oninput = renderCourse;
initCrew();
initOperations();
showMap();
