"use strict";

const planetStyles = [
  ["#6bfbd1",76,"ocean"],["#ffc271",62,"belts"],["#ba90ff",70,"eclipse"],
  ["#78baff",66,"ice"],["#ff957b",77,"rings"],["#a9f986",62,"ocean"],
  ["#fbb668",77,"craters"],["#a9d6ff",60,"ice"],["#e4a2ff",80,"rings"],
  ["#63e9ff",60,"craters"],["#ff84c2",72,"belts"],["#ae9dff",65,"craters"],
  ["#82eaff",70,"eclipse"],["#ff8664",65,"ocean"],["#69efb1",75,"rings"],["#ffe48a",72,"ice"]
];
const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let flight, selectedMission, dock, pinned;
const modeKey = profileKey("qa-evolution:map");
const paintKey = profileKey("qa-evolution:paint");
const hullKey = profileKey("qa-evolution:hull");
const hulls = [
  ["rocket",tr("Rocket")],["saucer",tr("Flying saucer")],
  ["shuttle",tr("Shuttle")],["freighter",tr("Freighter")]
];
const paints = [
  [tr("Comet"),0,"#ff856a","#9995ff"],[tr("Mint"),0,"#6be9ab","#259d9b"],
  [tr("pulsar"),3,"#ef93ff","#b260fc"],[tr("Sunshine"),10,"#ffda77","#ff9135"],
  [tr("Polaris"),21,"#9cecff","#4d97ff"]
];

function renderHangar() {
  const rack = $("paints");
  const models = $("hulls");
  rack.replaceChildren();
  models.replaceChildren();
  let saved, savedHull;
  try {
    saved = pilotStorage.getItem(paintKey);
    savedHull = pilotStorage.getItem(hullKey);
  }
  catch (error) { storageError(error); }
  let hull = hulls.find(([id])=>id===savedHull) ?? hulls[0];
  const stars = releasedIds.filter(done).length;
  let paint = Math.max(0,paints.findIndex(([name,cost],i)=>(saved===name || saved===String(i)) && stars>=cost));
  function equip() {
    const [name,,nose,fins] = paints[paint];
    for (const element of [$("ship"),$("shipPreview"),models]) {
      element.style.setProperty("--nose",nose);
      element.style.setProperty("--fins",fins);
    }
    $("ship").dataset.paint = paint;
    $("ship").dataset.hull = hull[0];
    const art = shipArt(hull[0]);
    $("ship").innerHTML = $("shipPreview").innerHTML = art;
    [...models.children].forEach((button,i)=>button.setAttribute("aria-pressed",hull===hulls[i]));
    [...rack.children].forEach((button,i)=>button.setAttribute("aria-pressed",paint===i));
    $("dockTitle").textContent = `${tr("Hangar")} · ${hull[1]} «${name}»`;
  }
  function save(key,value) {
    equip();
    tone(586);
    try { pilotStorage.setItem(key,value); }
    catch (error) { storageError(error); }
    if (orbitSession) orbitRequest("ping");
  }
  for (const model of hulls) {
    const button = action("",()=>{
      hull = model;
      save(hullKey,model[0]);
    });
    button.innerHTML = shipArt(model[0]);
    button.append(node("span",model[1]));
    models.append(button);
  }
  paints.forEach(([name,cost,nose,fins],i)=>{
    const button = document.createElement("button");
    button.disabled = stars<cost;
    button.style.setProperty("--nose",nose);
    button.style.setProperty("--fins",fins);
    button.append(node("i"),node("span",`${name}${button.disabled ? ` · ★ ${cost}` : ""}`));
    button.onclick = () => {
      paint = i;
      save(paintKey,i);
    };
    rack.append(button);
  });
  equip();
}

function changeView(mode) {
  stopFlight();
  try { pilotStorage.setItem(modeKey,mode); }
  catch (error) { storageError(error); }
  setMapMode(mode);
  targetMission(selectedMission);
}

function availableSignals() {
  return worlds.map(world=>world.ids.find(id=>!done(id))).filter(id=>id && !prerequisite(id));
}

function reachableMission(id) {
  let required = prerequisite(id);
  while (required) {
    id = required;
    required = prerequisite(id);
  }
  return id;
}

function sendSignal() {
  if (flight) return;
  if ($("galaxy").hidden) changeView("space");
  const available = availableSignals().filter(released);
  const pool = available.length ? available : worlds.map(w=>w.ids[0]).filter(released);
  const choices = pool.length>1 ? pool.filter(id=>id!==selectedMission) : pool;
  targetMission(choices[Math.floor(Math.random()*choices.length)],true);
  tone(784);
  $("launch").focus({preventScroll:true});
}

const practiceRoutes = [
  [tr("First flight"),tr("Guide a robot, find a bug and build your first test."),["step","route","loop","color","probe","test","radar-edge"]],
  [tr("Review AI code"),tr("Find inputs that expose bugs in code that looks correct."),worlds.find(w=>w.track==="radar").ids],
  [tr("Write in JavaScript"),tr("Start with variables, then write functions and test them."),["color","charge","rows","quotes","power","pair","threshold","formula","double","switchLight","powerUp","echo"]],
  ...worlds.filter(w=>["git","browser"].includes(w.track)).map(w=>[w.title,w.description,w.ids])
];

// Personal courses are not necessarily team expeditions with server-side payouts.
const coreRoute = schoolRoutes[0];
// Freeze the paid route at five planets (routes.sql); the school route can grow.
const routesQA = [...practiceRoutes,[coreRoute[0],coreRoute[1],corePlanets.slice(0,5).flatMap(planet=>planet.ids)]];
const learningRoutes = [...practiceRoutes,...schoolRoutes];
let activeRoute;
const routeKey = profileKey("qa-evolution:route");

function suggestedRoute(saved,last,plan) {
  const assigned = assignedMissions(plan);
  if (saved==="assigned" && nextRouteMission(assigned)) return [tr("Captain’s assignments"),"",assigned];
  const route = learningRoutes.find(([, ,ids])=>ids[0]===saved);
  if (route && nextRouteMission(route[2])) return route;
  if (schoolRoutes.includes(route)) return schoolRoutes.find(([, ,ids])=>nextRouteMission(ids));
  if (!last && !releasedIds.some(done)) {
    return assigned.length ? [tr("Captain’s assignments"),"",assigned] : coreRoute;
  }
}

function resumeTarget() {
  const last = resumeLesson();
  let saved;
  try { saved = pilotStorage.getItem(routeKey); }
  catch (error) { storageError(error); }
  const route = suggestedRoute(saved,last,reply);
  if (route && released(nextRouteMission(route[2]))) return {last,route};
  if (released(last)) return {last};
  return {route:released(nextRouteMission(coreIds)) ? coreRoute : undefined};
}

function renderResume() {
  const button = $("resume");
  const {last,route} = resumeTarget();
  button.hidden = !route && !last;
  if (route) {
    const [title,,ids] = route;
    const next = nextRouteMission(ids);
    button.textContent = ids.some(id=>released(id) && done(id)) || last
      ? `${tr("Continue")} · ${title} (${progressLabel(ids)}) · ${byId.get(next).name} →`
      : `${tr("Start")} · ${title} →`;
    button.onclick = ()=>launchRoute(title,ids,next);
  } else if (last) {
    button.textContent = `${tr("Continue")} · ${worldAt(last).title} / ${byId.get(last).name} →`;
    button.onclick = ()=>flyTo(last);
  }
}

function launchRoute(title,ids,id,project) {
  if (!released(id)) return showCourse();
  if (!project && schoolRoutes.some(route=>route[2]===ids) && !ids.includes(id)) {
    const stage = schoolRoutes.find(route=>route[2].includes(id));
    if (stage) [title,,ids] = stage;
  }
  activeRoute = {title,ids,replay:ids.every(done),project};
  openGame(id);
}
function nextRouteMission(ids) {
  const next = ids.find(item=>!done(item));
  return next && reachableMission(next);
}
function showItinerary() {
  const el = $("itinerary");
  el.replaceChildren();
  const assigned = assignedMissions(reply);
  const routes = [...schoolRoutes,...practiceRoutes];
  if (assigned.length) routes.unshift([tr("Captain’s assignments"),tr("For a closed mission, we'll get training first."),assigned]);
  for (const [title,description,ids] of routes) {
    const row = node("section");
    const available = ids.filter(released);
    const next = available.find(id=>!done(id));
    const first = next ?? available[0];
    const start = first && reachableMission(first);
    const bar = node("progress");
    bar.max = available.length;
    bar.value = available.filter(done).length;
    bar.setAttribute("aria-label",title);
    const list = node("details");
    list.append(node("summary",`${tr("All missions")} · ${progressLabel(ids)}`));
    for (const id of ids) {
      const button = lessonLink(id);
      button.onclick = () => launchRoute(title,ids,id);
      list.append(button);
    }
    const label = !next ? tr("✓ Replay") : start!==next ? tr("Preparation") : bar.value ? tr("Continue") : tr("Start");
    row.append(node("h2",title),node("span",description));
    if (available.length) row.append(bar);
    row.append(
      start ? action(`${label} · ${byId.get(start).title} →`,()=>launchRoute(title,ids,start)) : node("b",comingSoon),list);
    el.append(row);
  }
}
function setMapMode(mode) {
  for (const [view,id] of [["space","galaxy"],["list","worlds"],["route","itinerary"]]) {
    $(id).hidden = mode!==view;
    $(view+"View").setAttribute("aria-pressed",mode===view);
  }
  if (mode==="space") drawSpace();
  if (mode==="route") showItinerary();
}

function planetButton(i,title,progress,caption) {
  const [color,size,terrain] = planetStyles[i%planetStyles.length];
  const planet = document.createElement("button");
  planet.className = `planet ${terrain}`;
  planet.style.setProperty("--tint",color);
  planet.style.setProperty("--diameter",`${size}px`);
  planet.style.setProperty("--delay",`${-i*.73}s`);
  planet.style.setProperty("--progress",`${progress*360}deg`);
  planet.innerHTML = `<span class="globe" aria-hidden="true"><i></i></span>
    <span class="planetName">${title}</span><small>${caption}</small>`;
  return planet;
}

function shipArt(hull) {
  let body;
  switch (hull) {
    case "saucer":
      body = `<path d="M40 25V10" stroke="#bcb8fc" stroke-width="3"/>
        <circle cx="40" cy="8" r="5" fill="var(--nose)"/>
        <circle cx="40" cy="42" r="23" fill="#99eafa" stroke="#f8f5ff" stroke-width="3"/>
        <ellipse cx="40" cy="62" rx="35" ry="15" fill="var(--fins)"/>
        <ellipse cx="40" cy="57" rx="39" ry="12" fill="#f8f5ff"/>
        <path d="M4 58Q40 77 76 58" stroke="var(--nose)" stroke-width="6" fill="none"/>
        <path d="M13 61L27 65H53L67 61" stroke="#fff6a9" stroke-linecap="round" stroke-width="4" stroke-dasharray="1 10" fill="none"/>`;
      break;
    case "shuttle":
      body = `<path d="M40 10L77 68V81L40 65L3 81V68Z" fill="#f8f5ff" stroke="#bcb8fc" stroke-width="2"/>
        <path d="M6 69L33 37L26 64L6 74ZM74 69L47 37L54 64L74 74Z" fill="var(--fins)"/>
        <path d="M40 1Q19 20 25 71H55Q61 20 40 1" fill="#f8f5ff"/>
        <path d="M40 1Q32 9 30 18H50Q48 9 40 1M33 60H47L40 80Z" fill="var(--nose)"/>`;
      break;
    case "freighter":
      body = `<rect x="18" y="14" width="44" height="60" rx="10" fill="#f8f5ff"/>
        <rect x="25" y="8" width="30" height="11" rx="5" fill="var(--nose)"/>
        <path d="M7 70L12 92L18 70M62 70L68 92L73 70" fill="#ffad56"/>
        <rect x="3" y="26" width="18" height="50" rx="8" fill="var(--fins)" stroke="#e2dbff" stroke-width="2"/>
        <rect x="59" y="26" width="18" height="50" rx="8" fill="var(--fins)" stroke="#e2dbff" stroke-width="2"/>
        <path d="M4 41H20M60 41H76M4 62H20M60 62H76" stroke="#f8f5ff" stroke-width="5"/>
        <path d="M25 65H55" stroke="var(--nose)" stroke-width="5" stroke-dasharray="7 4"/>`;
      break;
    default:
      body = `<path fill="var(--fins)" stroke="#d4ceff" stroke-width="2" d="M23 46Q5 51 6 80L26 68M57 46Q75 51 74 80L54 68"/>
        <path fill="#f8f5ff" d="M40 1Q7 27 24 72H56Q73 27 40 1"/>
        <path fill="var(--nose)" d="M40 1Q31 8 26 19Q40 16 54 19Q49 8 40 1"/>`;
  }
  return `<svg viewBox="0 0 80 104" aria-hidden="true">
      <path class="module nova" fill="#ffd979" stroke="#fff6c9" d="M66 4L69 13L78 16L69 19L66 28L63 19L54 16L63 13Z"/>
      <ellipse class="module aegis" cx="40" cy="51" rx="39" ry="51" fill="#65eaff22" stroke="#78eaff" stroke-width="2"/>
      <path class="module delta" d="M40 15L1 82L40 66L79 82Z" fill="var(--fins)" stroke="#e2dbff" stroke-width="2"/>
      <path class="exhaust" fill="#ffad56" d="M27 71Q23 84 40 104Q57 84 53 71Z"/>
      <path fill="#fff6a9" d="M33 76L40 94L47 76Z"/>
      ${body}
      <rect x="22" y="69" width="36" height="9" rx="4" fill="#8885d7"/>
      <circle cx="40" cy="42" r="18" fill="#112144" stroke="#bcb8fc" stroke-width="3"/>
      ${bot.replace('class="bot"','x="24" y="26" width="32" height="32"')}
      <g class="module orbit" fill="#ffda77" stroke="#141832" stroke-width="2">
        <path d="M5 18H27M16 7V29" stroke="#ffda77" stroke-width="5"/>
        <circle cx="16" cy="18" r="9"/><circle cx="16" cy="18" r="4" fill="#65eaff"/>
      </g>
    </svg>`;
}

function chartGalaxy() {
  const planets = $("planets");
  planets.replaceChildren();
  let mode = "space";
  let last = current;
  try {
    const saved = pilotStorage.getItem(modeKey);
    if (saved==="list" || saved==="route") mode = saved;
    last ??= pilotStorage.getItem(lastKey);
  } catch (error) { storageError(error); }
  dock = released(last) ? worldAt(last) : worlds[0];
  if (!$("ship").hasChildNodes()) {
    initHangar();
    new ResizeObserver(drawSpace).observe(planets);
  }
  renderHangar();
  worlds.forEach((world,i)=>{
    const {title,ids} = world;
    const count = ids.filter(id=>released(id) && done(id)).length;
    const next = ids.find(id=>!done(id)) ?? ids[0];
    const required = prerequisite(next);
    const planet = planetButton(i,title,count/ids.length,
      !released(next) ? comingSoon : required ? tr("Locked") : count===ids.length ? tr("✓ Completed") : `★ ${count}/${ids.length}`);
    planet.classList.toggle("locked",!!required || !released(next));
    planet.classList.toggle("explored",count===ids.length);
    const inspect = () => targetMission(next);
    planet.onpointerenter = event => {
      if (!pinned && event.pointerType==="mouse" && !flight) {
        inspect();
        pinned = false;
      }
    };
    planet.onfocus = inspect;
    planet.onclick = () => {
      inspect();
      if (!required && released(next)) flyTo(next);
      else $("launch").focus({preventScroll:true});
    };
    planets.append(planet);
  });
  const resume = resumeLesson();
  targetMission(released(resume) ? resume : dock.ids[0]);
  setMapMode(mode);
}

function targetMission(id,signal=false) {
  if (flight) return;
  const world = worldAt(id);
  selectedMission = id;
  const required = prerequisite(id);
  pinned = signal || !!required;
  const index = worlds.indexOf(world);
  [...$("planets").children].forEach((button,i)=>button.classList.toggle("target",i===index));
  $("destination").textContent = `${signal ? tr("✦ Signal · ") : ""}${world.title} / ${byId.get(id).name}`;
  $("brief").textContent = required ? `${tr("First complete")} «${byId.get(required).title}» ${tr("in the world")} «${worldAt(required).title}».`
    : signal ? byId.get(id).title : world.description;
  if (released(id) && !required && !signal) {
    const story = robotStories[world.robotZone];
    $("brief").textContent = `${story.name} · ${story.story}`;
  }
  $("launch").disabled = !released(id);
  if (!released(id)) $("brief").textContent = world.description;
  $("launch").textContent = !released(id) ? comingSoon : required ? tr("Preparation →") : tr("Launch →");
  $("launch").onclick = () => flyTo(reachableMission(id));
}

function pointOf(world) {
  const globe = $("planets").children[worlds.indexOf(world)].firstElementChild;
  const rect = globe.getBoundingClientRect();
  const bounds = $("planets").getBoundingClientRect();
  return {x:rect.left-bounds.left+rect.width/2,y:rect.top-bounds.top+rect.height/2};
}

function drawSpace() {
  const canvas = $("stardust");
  const width = $("planets").clientWidth;
  const height = $("planets").clientHeight;
  if (!width || !height) return;
  const scale = Math.min(devicePixelRatio,2);
  canvas.width = width*scale;
  canvas.height = height*scale;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale,scale);
  let seed = 729;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  for (let i=0;i<width*height/600;i++) {
    const x = random()*width, y = random()*height;
    const radius = .32+random()**5*1.15;
    ctx.fillStyle = i%5 ? "#ecebff" : "#8bdfff";
    ctx.globalAlpha = .18+random()*.67;
    ctx.beginPath();
    ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.fill();
    if (i%43===0) {
      ctx.fillRect(x-4,y-.5,8,1);
      ctx.fillRect(x-.5,y-4,1,8);
    }
  }
  const points = worlds.map(pointOf);
  const cols = getComputedStyle($("planets")).gridTemplateColumns.split(" ").length;
  const route = [];
  for (let i=0;i<points.length;i+=cols) {
    const row = points.slice(i,i+cols);
    route.push(...(i/cols%2 ? row.reverse() : row));
  }
  $("routes").innerHTML = route.slice(1).map(({x,y},i)=>{
    const from = route[i];
    const mid = (from.x+x)/2;
    return `<path d="M${from.x},${from.y} C${mid},${from.y+42} ${mid},${y-42} ${x},${y}"/>`;
  }).join("");
  const origin = pointOf(dock);
  $("ship").style.left = `${Math.max(28,origin.x-33)}px`;
  $("ship").style.top = `${Math.max(36,origin.y-32)}px`;
}

function flyTo(id) {
  if (flight) return;
  if ($("galaxy").hidden || prefersStill() || !$("ship").animate) return openGame(id);
  targetMission(id);
  const ship = $("ship");
  const target = pointOf(worldAt(id));
  const dx = target.x-ship.offsetLeft, dy = target.y-ship.offsetTop;
  const arc = Math.max(0,Math.min(95,Math.min(ship.offsetTop,target.y)-20,Math.abs(dx)*.65));
  const duration = Math.min(1150,680+Math.hypot(dx,dy)*.55);
  $("galaxy").classList.add("flying");
  $("brief").textContent = tr("Let's land…");
  $("launch").textContent = tr("Skip →");
  $("launch").onclick = () => flight?.finish();
  tone(392);
  const trail = document.createElementNS("http://www.w3.org/2000/svg","path");
  trail.id = "trail";
  trail.setAttribute("d",`M${ship.offsetLeft} ${ship.offsetTop} q${dx/2} ${dy/2-2*arc} ${dx} ${dy}`);
  $("routes").append(trail);
  const length = trail.getTotalLength();
  trail.style.strokeDasharray = length;
  const timing = {duration,easing:"cubic-bezier(.45,0,.3,1)"};
  trail.animate([{strokeDashoffset:length},{strokeDashoffset:0}],timing);
  const frames = Array.from({length:31},(_,i)=>{
    const t = i/30;
    const point = trail.getPointAtLength(t*length);
    const angle = Math.atan2(dy-4*arc*(1-2*t),Math.abs(dx))*180/Math.PI;
    const size = 1+.34*Math.sin(Math.PI*t)-.85*t**8;
    return {transform:`translate(${point.x-ship.offsetLeft}px,${point.y-ship.offsetTop}px) rotate(${Math.sign(dx)*(90+angle)}deg) scale(${size})`};
  });
  flight = ship.animate(frames,timing);
  flight.onfinish = () => {
    stopFlight();
    tone(660);
    openGame(id);
  };
}

function stopFlight() {
  if (!flight) return;
  flight.onfinish = null;
  flight.cancel();
  flight = undefined;
  $("trail")?.remove();
  $("galaxy").classList.remove("flying");
}

function starBurst() {
  if (prefersStill() || !go.animate) return;
  const rect = go.getBoundingClientRect();
  for (let i=0;i<12;i++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.setAttribute("aria-hidden","true");
    spark.textContent = i%2 ? "✦" : "★";
    spark.style.left = `${rect.left+rect.width/2}px`;
    spark.style.top = `${rect.top}px`;
    document.body.append(spark);
    const angle = (i+.5)*Math.PI/12;
    const r = i%2 ? 130 : 85;
    const burst = spark.animate([{transform:"scale(.3)"},{transform:`translate(${r*Math.cos(angle)}px,${-r*Math.sin(angle)}px) rotate(90deg)`,opacity:0}],700);
    burst.onfinish = burst.oncancel = () => spark.remove();
  }
}
