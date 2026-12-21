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
const modeKey = "qa-evolution:map";
const paintKey = "qa-evolution:paint";
const paints = [
  [tr("Comet"),0,"#ff856a","#9995ff"],[tr("Mint"),0,"#6be9ab","#259d9b"],
  [tr("pulsar"),3,"#ef93ff","#b260fc"],[tr("Sunshine"),10,"#ffda77","#ff9135"],
  [tr("Polaris"),30,"#9cecff","#4d97ff"]
];

function renderHangar() {
  const rack = $("paints");
  rack.replaceChildren();
  let saved;
  try { saved = localStorage.getItem(paintKey); }
  catch (error) { storageError(error); }
  function equip(index) {
    const [name,,nose,fins] = paints[index];
    $("ship").style.setProperty("--nose",nose);
    $("ship").style.setProperty("--fins",fins);
    [...rack.children].forEach((button,i)=>button.setAttribute("aria-pressed",index===i));
    $("hangar").querySelector("summary").textContent = `${tr("Hangar")} · ${tr("Rocket")} «${name}»`;
  }
  paints.forEach(([name,cost,nose,fins],i)=>{
    const button = document.createElement("button");
    button.disabled = cleared.size<cost;
    button.style.setProperty("--nose",nose);
    button.style.setProperty("--fins",fins);
    button.innerHTML = `${$("ship").innerHTML}<span>${name}${button.disabled ? ` · ★ ${cost}` : ""}</span>`;
    button.onclick = () => {
      equip(i);
      tone(586);
      try { localStorage.setItem(paintKey,name); }
      catch (error) { storageError(error); }
    };
    rack.append(button);
  });
  equip(Math.max(0,paints.findIndex(([name,cost])=>saved===name && cleared.size>=cost)));
}

function changeView(mode) {
  stopFlight();
  try { localStorage.setItem(modeKey,mode); }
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
  const available = availableSignals();
  const pool = available.length ? available : worlds.map(w=>w.ids[0]);
  const choices = pool.length>1 ? pool.filter(id=>id!==selectedMission) : pool;
  targetMission(choices[Math.floor(Math.random()*choices.length)],true);
  tone(784);
  $("launch").focus();
}

const routesQA = [
  [tr("First flight"),tr("Master the commands, find the error and collect the first check."),["step","route","loop","color","probe","test","radar-edge"]],
  [tr("Review AI code"),tr("Catch the errors on the radar and write three checks on the JavaScript."),worlds.find(w=>w.track==="radar").ids],
  [tr("Write in JavaScript"),tr("From Variables to Own Functions and Automatic Verifications."),["color","charge","rows","quotes","power","pair","threshold","formula","double","switchLight","powerUp","echo"]],
  ...worlds.filter(w=>["git","browser"].includes(w.track)).map(w=>[w.title,w.description,w.ids])
];

let activeRoute;
function launchRoute(title,ids,id) {
  activeRoute = {title,ids,replay:ids.every(done)};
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
  const routes = [...routesQA];
  if (assigned.length) routes.unshift([tr("Captain’s assignments"),tr("For a closed mission, we'll get training first."),assigned]);
  for (const [title,description,ids] of routes) {
    const row = node("section");
    const next = ids.find(id=>!done(id));
    const start = reachableMission(next ?? ids[0]);
    const bar = node("progress");
    bar.max = ids.length;
    bar.value = ids.filter(done).length;
    bar.setAttribute("aria-label",title);
    const list = node("details");
    list.append(node("summary",`${tr("All missions")} · ${bar.value}/${bar.max}`));
    for (const id of ids) {
      const button = lessonLink(id);
      button.onclick = () => launchRoute(title,ids,id);
      list.append(button);
    }
    const label = !next ? tr("✓ Replay") : start!==next ? tr("Preparation") : bar.value ? tr("Continue") : tr("Start");
    row.append(node("h2",title),node("span",description),bar,
      action(`${label} · ${byId.get(start).title} →`,()=>launchRoute(title,ids,start)),list);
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

function chartGalaxy() {
  const planets = $("planets");
  planets.replaceChildren();
  let mode = "space";
  let last = current;
  try {
    const saved = localStorage.getItem(modeKey);
    if (saved==="list" || saved==="route") mode = saved;
    last ??= localStorage.getItem(lastKey);
  } catch (error) { storageError(error); }
  dock = worldAt(last) ?? worlds[0];
  if (!$("ship").hasChildNodes()) {
    $("ship").innerHTML = `<svg viewBox="0 0 80 104">
      <path class="exhaust" fill="#ffad56" d="M27 71Q23 84 40 104Q57 84 53 71Z"/>
      <path fill="#fff6a9" d="M33 76L40 94L47 76Z"/>
      <path fill="var(--fins)" stroke="#d4ceff" stroke-width="2" d="M23 46Q5 51 6 80L26 68M57 46Q75 51 74 80L54 68"/>
      <path fill="#f8f5ff" d="M40 1Q7 27 24 72H56Q73 27 40 1"/>
      <path fill="var(--nose)" d="M40 1Q31 8 26 19Q40 16 54 19Q49 8 40 1"/>
      <rect x="22" y="69" width="36" height="9" rx="4" fill="#8885d7"/>
      <circle cx="40" cy="42" r="18" fill="#112144" stroke="#bcb8fc" stroke-width="3"/>
      ${bot.replace('class="bot"','x="24" y="26" width="32" height="32"')}
    </svg>`;
    new ResizeObserver(drawSpace).observe(planets);
  }
  renderHangar();
  worlds.forEach((world,i)=>{
    const {title,ids} = world;
    const count = ids.filter(done).length;
    const next = ids.find(id=>!done(id)) ?? ids[0];
    const required = prerequisite(next);
    const planet = planetButton(i,title,count/ids.length,
      required ? tr("Locked") : count===ids.length ? tr("✓ Completed") : `★ ${count}/${ids.length}`);
    planet.classList.toggle("locked",!!required);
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
      if (!required) flyTo(next);
      else {
        $("launch").focus();
        $("telemetry").scrollIntoView({block:"nearest"});
      }
    };
    planets.append(planet);
  });
  targetMission(resumeLesson() ?? dock.ids[0]);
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
  $("launch").textContent = required ? tr("Preparation →") : tr("Launch →");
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
  $("ship").style.left = `${origin.x-33}px`;
  $("ship").style.top = `${origin.y-32}px`;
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
  $("planets").children[worlds.indexOf(worldAt(id))].scrollIntoView({block:"nearest"});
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
