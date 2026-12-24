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
    $("sound").setAttribute("aria-label",$("sound").title = tr("No sound available"));
    $("sound").disabled = true;
    return;
  }
  audio ??= new AudioContext();
  const enabled = $("sound").getAttribute("aria-pressed") !== "true";
  $("sound").setAttribute("aria-pressed", enabled);
  $("sound").title = enabled ? tr("Sound: on") : tr("Sound: off");
  $("sound").setAttribute("aria-label",$("sound").title);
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
  $("score").textContent = `★ ${progressLabel(releasedIds)}`;
}

let restoringHistory = true;
function rememberView(link,mission) {
  if (restoringHistory || history.state?.link===link && history.state?.mission===mission) return;
  const url = new URL(location.href);
  if (mission) url.hash = `mission=${encodeURIComponent(mission)}`;
  else if (url.hash.startsWith("#mission=")) url.hash = "";
  history.pushState({link,mission},"",url);
}

function restoreNavigation() {
  restoringHistory = true;
  try {
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    const id = new URLSearchParams(location.hash.slice(1)).get("mission");
    if (id!==null) {
      if (!released(id)) return showCourse();
      const target = reachableMission(id);
      activeRoute = undefined;
      openGame(target);
      if (target!==id) $("feedback").textContent = `${tr("First")} → ${byId.get(target).title}`;
    } else {
      const link = history.state?.link;
      const button = [...$("flightDeck").children].find(button=>button.id===link);
      if (button) button.click();
      else showMap();
    }
  } finally { restoringHistory = false; }
}

function showPanel(panel,link) {
  if (panel!=="play") rememberView(link);
  stopFlight();
  cancelRun();
  practiceRun?.abort();
  const leavingMission = !$("play").hidden && panel!=="play";
  if (panel!=="play") {
    activeRoute = undefined;
    scene.replaceChildren();
  }
  for (const id of ["map","course","profile","hangar","bridge","play"]) $(id).hidden = id!==panel;
  for (const button of $("flightDeck").children) {
    if (button.id===link) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  }
  if (leavingMission && panel!=="map") reportOrbitLocation();
  if (panel!=="play") $(panel).querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
}

function showMap() {
  showPanel("map","home");
  showRevisionReminder();
  updateOrders();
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
    card.disabled = !released(next) || !!required;
    const action = !released(next) ? comingSoon : required ? `${tr("First")} «${byId.get(required).name}» · ${worldAt(required).title}` :
      full ? tr("✓ Completed · Replay") : count ? `${tr("Continue")} · ${byId.get(next).name}` : tr("Start");
    const track = worldAt(next).track ?? engine;
    card.innerHTML = `<span class="sky ${track}-sky" aria-hidden="true">${art[engine] ?? `<span class="worldIcon">${icon}</span>`}</span>
      <span class="worldTitle">${title}${released(next) ? `<small>★ ${count}/${ids.length}</small>` : ""}</span>
      <span class="desc">${description}</span>
      <span class="dots" aria-hidden="true">${ids.filter(released).map(id =>
        `<i class="${done(id) ? "filled" : ""}"></i>`).join("")}</span>
      <span class="enter">${action}${card.disabled ? "" : " →"}</span>`;
    card.onclick = () => flyTo(next);
    $("worlds").append(card);
  });
  chartGalaxy();
  drawOrbitShips();
  reportOrbitLocation();
}

function showProgress() {
  showPanel("profile","progressLink");
  renderRevisionPlan();
  $("skills").replaceChildren();
  const orderedSkills = [...skills].sort((a,b)=>Number(b[1].some(released))-Number(a[1].some(released)));
  for (const [title,indices] of orderedSkills) {
    const row = document.createElement("details");
    const available = indices.filter(released);
    row.innerHTML = `<summary>${title}<span>${progressLabel(indices)}</span>
      ${available.length ? `<progress aria-label="${title}" value="${available.filter(done).length}" max="${available.length}"></progress>` : ""}</summary>`;
    for (const i of indices) {
      row.append(lessonLink(i));
    }
    $("skills").append(row);
  }
  $("earned").textContent = progressLabel(releasedBadges.map(([id])=>id));
  const orderedBadges = [...releasedBadges,...badges.filter(([id])=>!released(id))];
  $("badges").innerHTML = orderedBadges.map(([i,icon,title,task]) =>
    `<div class="badge ${released(i) && done(i) ? "won" : ""}"><b aria-hidden="true">${icon}</b>
    <div>${title}${!released(i) ? ` · ${comingSoon}` : done(i) ? tr(" · Got it") : ""}<small>${task}</small></div></div>`).join("");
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

async function win() {
  if (cacheFailure) return;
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
    if (worldAt(current).robotZone!==undefined) {
      const story = robotStories[worldAt(current).robotZone];
      $("feedback").textContent = tr("Break all three shields with code. A failed trial resets the battle.");
      go.textContent = `${story.enemy} ${story.boss} →`;
    }
    go.onclick = () => openCheck(current,win);
    return;
  }
  const editor = controls.firstElementChild;
  go.disabled = true;
  recordWin();
  const firstPass = !done(current);
  const reward = firstPass && badges.find(([i]) => i === current);
  complete(current);
  await cacheWrites;
  if (cacheFailure || $("play").hidden || controls.firstElementChild!==editor) return;
  go.disabled = false;
  tone(880);
  if (firstPass) starBurst();
  showCheckNotice();
  navigation();
  lock(true);
  $("feedback").className = "success";
  $("feedback").textContent = `★ ${byId.get(current).win}`;
  const planet = worldAt(current);
  if (released(current) && current===planet.ids.at(-1)) {
    const story = robotStories[planet.robotZone];
    $("feedback").append(node("p",story.ending));
    if (!reward) $("feedback").append(action(`${tr("✓ Replay")} · ${story.boss}`,()=>{
      robotBoss($("checkpoint"),planet.robotZone,false,(score,form,submit,close)=>{
        if (score<3) return true;
        submit.replaceWith(node("p",`★ 3/3 · ${story.ending}`));
        close.focus();
        return false;
      });
    }));
  }
  if (reward) $("feedback").append(`\n\n🏆 ${tr("A new achievement")}: ${reward[2]}`);
  if (journal && byId.get(current).discuss) {
    $("feedback").append(node("p",byId.get(current).discuss),action(tr("Explain to the captain"),openNote));
  }
  $("lessonHint").hidden = true;
  $("hint").hidden = true;
  const {ids} = worldAt(current);
  let next = ids[ids.indexOf(current)+1];
  if (activeRoute) {
    const route = activeRoute.ids;
    next = activeRoute.replay ? route[route.indexOf(current)+1] : nextRouteMission(route);
  }
  const stage = schoolRoutes.findIndex(([, ,ids])=>ids===activeRoute?.ids);
  if (!next && stage>=0 && !activeRoute.replay && schoolRoutes[stage+1]?.[2].some(released)) {
    const [title,,ids] = schoolRoutes[stage+1];
    go.textContent = `${tr("Next")} · ${title} →`;
    go.onclick = ()=>launchRoute(title,ids,nextRouteMission(ids));
    return;
  }
  if (next && !released(next)) {
    go.textContent = `${worldAt(next).title} · ${comingSoon}`;
    go.onclick = ()=>showCourse();
    return;
  }
  go.textContent = activeRoute ? next ? `${tr("Next")} · ${byId.get(next).name} →` : tr("✓ Route complete →") :
    next ? tr("Next →") : tr("World map →");
  go.onclick = next ? () => openGame(next) : showMap;
}

function openGame(index) {
  if (cacheFailure) return;
  if (!released(index)) return showCourse();
  rememberView("courseLink",index);
  const fromMap = $("play").hidden;
  showPanel("play","courseLink");
  if (!activeRoute && !worldAt(index).track) {
    const route = schoolRoutes.find(([, ,ids])=>ids.includes(index));
    if (route) activeRoute = {title:route[0],ids:route[2],replay:route[2].every(done)};
  }
  try {
    pilotStorage.setItem(lastKey,index);
    if (activeRoute && !activeRoute.project) {
      const route = learningRoutes.find(([, ,ids])=>ids===activeRoute.ids);
      pilotStorage.setItem(routeKey,route ? route[2][0] : "assigned");
    } else pilotStorage.removeItem(routeKey);
  }
  catch (error) { storageError(error); }
  current = index;
  const game = byId.get(index);
  navigation();
  for (const id of ["title","intro","hint"]) $(id).textContent = game[id];
  const world = worldAt(index);
  $("routeLabel").hidden = !activeRoute || schoolRoutes.some(route=>route[2]===activeRoute.ids);
  if (activeRoute) {
    $("routeLabel").textContent = `↗ ${activeRoute.title} · ${progressLabel(activeRoute.ids)}${activeRoute.ids.includes(index) ? "" : tr(" · Preparation")}`;
  }
  $("world").textContent = world.title;
  $("level").textContent = `${world.ids.indexOf(index)+1} / ${world.ids.length}`;
  renderResources(index);
  if (fromMap) $("title").focus({preventScroll:true});
  $("trace").textContent = $("feedback").textContent = $("feedback").className = "";
  scene.replaceChildren();
  scene.removeAttribute("aria-live");
  controls.replaceChildren();
  renderWalkthrough(world);
  const hint = $("lessonHint");
  hint.hidden = false;
  hint.setAttribute("aria-expanded","false");
  $("hint").hidden = true;
  $("reset").onclick = () => openGame(index);
  go.disabled = false;
  go.textContent = tr("▶  Run");
  engines[world.engine](game);
  startLog(game);
  showCheckNotice();
  reportOrbitLocation();
}

for (const button of $("flightDeck").children) {
  button.setAttribute("aria-label",button.textContent);
  button.title = button.textContent;
}
$("showGuide").onclick = ()=>openGuide("examplePanel");
$("showCases").onclick = ()=>openGuide("casePanel");
$("signal").onclick = sendSignal;
for (const view of ["space","list","route"]) $(view+"View").onclick = () => changeView(view);
$("home").onclick = showMap;
$("progressLink").onclick = showProgress;
$("courseLink").onclick = () => showCourse($("play").hidden ?
  $("tracks").querySelector('[aria-pressed="true"]')?.dataset.track : worldAt(current).track);
for (const button of $("tracks").children) button.onclick = () => showCourse(button.dataset.track);
for (const filter of ["search","depth","status","format"]) $(filter).oninput = renderCourse;
initCrew();
initOperations();
window.addEventListener("popstate",restoreNavigation);
restoreNavigation();
