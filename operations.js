"use strict";

const specialties = {analyst:tr("Analyst"),engineer:tr("Engineer"),reviewer:tr("Reviewer")};
const signalNames = {
  wave:tr("Wave"),help:tr("Offer help"),thanks:tr("Say thanks"),
  launch:tr("Raid launched"),hit:tr("Shield broken"),victory:tr("Raid won"),contract:tr("Contract completed"),
  expedition:tr("Expedition confirmed")
};
let orbitSession;

const pilotRanks = [
  [0,tr("Cadet")],[1,tr("Explorer")],[5,tr("Engineer")],[15,tr("Specialist")],[40,tr("Commander")]
];
function pilotRank(count) {
  return pilotRanks.findLast(([minimum])=>count>=minimum)[1];
}

function launchProject(team,ids) {
  launchRoute(team.name,ids,nextRouteMission(ids) ?? ids[0],{id:team.id,name:team.name,learner:cloudUser.id});
}

function orbitButton(team) {
  const button = action(`${tr("Team orbit")} · ${team.name}`,()=>{
    if (!confirm(tr("Share your call sign, ship, rank, role and project world with this team until you leave orbit?"))) return;
    $("orbitPicker").close();
    joinOrbit(team);
  });
  button.className = "primaryCrew";
  return button;
}

async function chooseOrbit() {
  const uid = cloudUser?.id;
  if (!uid) return;
  const choices = $("orbitChoices");
  choices.textContent = tr("Connecting…");
  $("orbitPicker").showModal();
  try {
    const [led,joined] = await Promise.all([
      readPages(options=>cloudClient.from("qa_teams").select("id,name,captain,route",options).eq("captain",uid),["id"]),
      teamDirectory(uid,false)
    ]);
    if (uid!==cloudUser?.id || !$("orbitPicker").open) return;
    choices.replaceChildren();
    const teams = led.concat(joined.filter(t=>t.captain!==uid && t.pilot===journal.pilot));
    for (const team of teams.sort((a,b)=>a.name.localeCompare(b.name))) choices.append(orbitButton(team));
    if (!choices.childElementCount) choices.append(node("p",tr("Accept a team invitation in your flight log first.")));
  } catch (error) { choices.textContent = error.message; }
}

function initOperations() {
  $("orbitLink").hidden = !cloudUser;
  $("orbitLink").onclick = chooseOrbit;
  $("leaveOrbit").onclick = ()=>disconnectOrbit(true);
  $("missionOrbit").onclick = ()=>{
    showMap();
    $("orbitName").focus();
  };
  document.addEventListener("visibilitychange",()=>{
    if (!document.hidden && orbitSession) orbitRequest("ping");
  });
  window.addEventListener("online",()=>{
    if (!document.hidden && orbitSession) orbitRequest("ping");
  });
  window.addEventListener("offline",()=>{
    if (orbitSession) $("orbitStatus").textContent = tr("Offline. Showing the last team update.");
  });
}

function disconnectOrbit(notify=false) {
  const session = orbitSession;
  orbitSession = undefined;
  $("orbitLink").hidden = !cloudUser;
  $("operations").hidden = $("missionOrbit").hidden = true;
  $("orbitPicker").close();
  $("orbitChoices").replaceChildren();
  for (const id of ["squad","teamFeed","raid","orbitStation","orbitStatus","expedition"]) $(id).replaceChildren();
  $("expedition").hidden = true;
  lockOrbitActions(false);
  drawOrbitShips();
  if (!session) return;
  clearInterval(session.timer);
  clearInterval(session.countdown);
  clearTimeout(session.feedTimer);
  if (session.channel) cloudClient.removeChannel(session.channel);
  if (notify && session.uid===cloudUser?.id) {
    checked(cloudClient.rpc("qa_orbit",{t:session.team.id,cmd:"leave"}))
      .catch(error=>syncStatus(`${tr("Team orbit")}: ${error.message}`));
  }
}

function joinOrbit(team) {
  if (orbitSession?.team.id!==team.id) disconnectOrbit(true);
  if (!orbitSession) {
    const session = orbitSession = {team,uid:cloudUser.id};
    session.timer = setInterval(()=>{
      if (!document.hidden && navigator.onLine) orbitRequest("ping");
    },20000);
    session.channel = cloudClient.channel(`orbit:${team.id}`)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"qa_events",filter:`team=eq.${team.id}`},()=>{
        if (orbitSession!==session || document.hidden || session.feedTimer) return;
        session.feedTimer = setTimeout(()=>{
          session.feedTimer = undefined;
          if (orbitSession===session && !document.hidden) orbitRequest("read");
        },350);
      }).subscribe(state=>{
        if (orbitSession!==session) return;
        session.polling = state!=="SUBSCRIBED";
        renderOrbitStatus(session);
      });
  }
  showMap();
  changeView("space");
  $("operations").hidden = false;
  $("orbitName").textContent = `◎ ${team.name}`;
  $("orbitName").focus();
}

function reportOrbitLocation() {
  $("missionOrbit").hidden = !orbitSession;
  if (orbitSession) orbitRequest("ping");
}

function renderOrbitStatus(session) {
  const el = $("orbitStatus");
  if (!navigator.onLine) {
    el.textContent = tr("Offline. Showing the last team update.");
    return;
  }
  const data = session.data;
  el.textContent = data ? `${tr("Online")}: ${data.pilots.length} · ${tr("Season")}: ${data.season} · ${session.updated}` : tr("Connecting…");
  if (session.polling) el.append(` · ${tr("Live updates unavailable. Checking every 20 seconds.")}`);
  if (session.notice) el.append(node("p",session.notice));
}

function lockOrbitActions(locked) {
  for (const id of ["raid","expedition","squad"]) $(id).inert = locked;
}

async function orbitRequest(cmd,payload={}) {
  const session = orbitSession;
  if (!session || session.uid!==cloudUser?.id) return;
  const passive = cmd==="ping" || cmd==="read";
  if (session.busy) {
    if (passive) {
      if (session.pending!=="ping") session.pending = cmd;
    } else if (session.busy==="ping" || session.busy==="read") {
      session.action ??= {cmd,payload};
      lockOrbitActions(true);
    }
    return;
  }
  session.busy = cmd;
  if (!passive) {
    session.notice = "";
    lockOrbitActions(true);
  }
  if (cmd==="ping") {
    const shared = !$("play").hidden && activeRoute?.project?.id===session.team.id;
    const {paint,hull} = $("ship").dataset;
    payload = {location:shared ? worldAt(current).ids[0] : "",paint:Number(paint),hull};
  }
  const valid = ()=>session===orbitSession && session.uid===cloudUser?.id;
  try {
    const data = await checked(cloudClient.rpc("qa_orbit",{t:session.team.id,cmd,payload}));
    if (!valid()) return;
    const previous = session.data;
    session.data = data;
    session.updated = new Date().toLocaleTimeString(language);
    renderOrbitStatus(session);
    renderSquad(session);
    if (!previous || previous.events[0]?.id!==data.events[0]?.id) renderTeamFeed(data);
    renderExpedition(session);
    renderRaid(session);
    if (session.energy!==data.energy) {
      session.energy = data.energy;
      $("orbitStation").replaceChildren(crewStation(data.energy));
    }
    if ((data.stage===3 && (previous?.stage!==3 || previous.season!==data.season)) ||
        (data.rewarded && (!previous?.rewarded || previous.route!==data.route)) ||
        (previous?.contract && !data.contract)) {
      updateWallet();
    }
  } catch (error) {
    if (!valid()) return;
    if (error.message==="Team access required") {
      disconnectOrbit();
      syncStatus(`${tr("Team orbit")}: ${error.message}`);
    } else if (!passive && ["Refresh expedition","Expedition incomplete","Expedition already rewarded","Refresh raid","Another pilot must finish","Retry after cooldown"].includes(error.message)) {
      session.notice = tr("The team state changed. Review the latest update before trying again.");
      session.pending ??= "read";
    } else {
      $("orbitStatus").textContent = navigator.onLine ? `${tr("Communication error")}: ${error.message}` : tr("Offline. Showing the last team update.");
      $("orbitStatus").append(action(tr("Retry"),()=>orbitRequest("ping")));
    }
  } finally {
    if (valid()) {
      session.busy = undefined;
      if (!passive) lockOrbitActions(false);
      if (session.action) {
        const next = session.action;
        session.action = undefined;
        orbitRequest(next.cmd,next.payload);
      } else if (session.pending) {
        const next = session.pending;
        session.pending = undefined;
        orbitRequest(next);
      }
    }
  }
}

function orbitShip(pilot) {
  const model = node("span");
  model.className = "orbitShip";
  model.setAttribute("aria-hidden","true");
  const [,,nose,fins] = paints[pilot.paint];
  model.style.setProperty("--nose",nose);
  model.style.setProperty("--fins",fins);
  for (const part of pilot.items) model.classList.add(`has-${part}`);
  model.innerHTML = shipArt(pilot.hull);
  return model;
}

function groupPilots(pilots) {
  const groups = new Map();
  for (const pilot of pilots) {
    const index = worlds.findIndex(w=>w.ids[0]===pilot.location);
    if (index<0) continue;
    if (!groups.has(index)) groups.set(index,[]);
    groups.get(index).push(pilot);
  }
  return groups;
}

function drawOrbitShips() {
  for (const marker of document.querySelectorAll("#planets .orbitMarker")) marker.remove();
  for (const [index,pilots] of groupPilots(orbitSession?.data?.pilots ?? [])) {
    const planet = $("planets").children[index];
    const marker = node("span");
    marker.className = "orbitMarker";
    const extra = pilots.length-1;
    marker.append(orbitShip(pilots[0]),node("small",pilots[0].name+(extra ? ` +${extra}` : "")));
    planet.append(marker);
  }
}

function renderSquad(session) {
  const squad = $("squad");
  const pilots = session.data.pilots;
  const key = JSON.stringify(pilots);
  if (session.pilots===key) return;
  session.pilots = key;
  drawOrbitShips();
  const opened = new Set([...squad.querySelectorAll("details[open]")].map(el=>el.dataset.id));
  squad.replaceChildren();
  for (const pilot of pilots) {
    const card = node("details");
    card.dataset.id = pilot.id;
    card.open = opened.has(pilot.id);
    const summary = node("summary");
    const world = worldAt(pilot.location);
    summary.append(orbitShip(pilot),node("span",`${pilot.name}${pilot.self ? ` · ${tr("You")}` : ""}\n${world?.title ?? tr("Dock")}`));
    const role = specialties[pilot.role];
    card.append(summary,node("p",`${pilotRank(pilot.confirmed)} · ${tr("Confirmed")}: ${pilot.confirmed}${role ? ` · ${role}` : ""}`));
    if (pilot.items.length) card.append(node("small",pilot.items.map(id=>shipParts[id] ?? tr("Nova crest")).join(" · ")));
    if (!pilot.self) {
      const buttons = node("div");
      buttons.className = "crewLinks";
      for (const kind of ["wave","help","thanks"]) buttons.append(action(signalNames[kind],()=>orbitRequest(kind,{target:pilot.id})));
      card.append(buttons);
    }
    squad.append(card);
  }
}

function renderExpedition(session) {
  const {route,participants,finished,lead,canReward,rewarded,contract} = session.data;
  const key = JSON.stringify([route,participants,finished,lead,canReward,rewarded,contract]);
  if (session.expedition===key) return;
  session.expedition = key;
  const panel = $("expedition");
  const mission = teamRoute({route});
  panel.replaceChildren();
  panel.hidden = !mission && (lead || !byId.has(contract));
  if (mission) {
    const [title,,ids] = mission;
    panel.append(node("b",`${tr("Team route")} · ${title}`),
      node("span",`${tr("Finished the route")}: ${finished}/${participants}`));
    if (participants) {
      const bar = node("progress");
      bar.max = participants;
      bar.value = finished;
      bar.setAttribute("aria-label",tr("Finished the route"));
      panel.append(bar);
    }
    panel.append(node("small",tr("Everyone must finish. Captain confirmation awards 200 QC once per pilot and route across all teams.")));
    if (!lead) {
      panel.append(missionAction(ids[0],tr("Continue the expedition"),()=>launchProject(session.team,ids)));
      if (rewarded) panel.append(node("b",`✓ ${tr("Reward received")} · 200 QC`));
    } else if (canReward) {
      panel.append(action(tr("Confirm expedition"),()=>{
        if (confirm(`${session.team.name} · ${title}\n${tr("Confirm expedition")} · 200 QC?`)) orbitRequest("expedition",{route});
      }));
    } else if (participants && participants===finished) panel.append(node("b",`✓ ${tr("All pilots rewarded")}`));
  }
  if (!lead && byId.has(contract)) {
    panel.append(missionAction(contract,`${tr("Start contract")} · ${lessonName(contract)} →`,()=>launchProject(session.team,[contract])));
  }
}

function renderTeamFeed(data) {
  const feed = $("teamFeed");
  feed.replaceChildren();
  if (!data.events.length) feed.append(node("li",tr("Open a pilot profile to send a signal.")));
  for (const event of data.events) {
    const detail = event.kind==="expedition" ? teamRoute({route:event.detail})?.[0] ?? event.detail :
      event.kind==="contract" && byId.has(event.detail) ? byId.get(event.detail).title : event.detail;
    const row = node("li");
    row.append(node("small",new Date(event.sent).toLocaleTimeString(language,{hour:"2-digit",minute:"2-digit"})),
      node("span",`${event.actor} · ${signalNames[event.kind]} → ${detail}`));
    feed.append(row);
  }
}

function raidPuzzle(stage,n) {
  return [
    [tr("Which integer makes the two results differ?"),`x >= ${n}\nx > ${n}`],
    [tr("Which button is selected? Count from 1."),`page.getByRole("button").nth(${n})`],
    [tr("What value of x is in the commit?"),`x = ${n-3}\ngit add file\nx = ${n}\ngit commit -m "fix"`]
  ][stage];
}

function renderRaid(session) {
  const {stage,season,seed,lead,cooldown,handoff} = session.data;
  const key = [stage,season,seed,lead,cooldown,handoff].join(":");
  if (session.raid===key) return;
  session.raid = key;
  clearInterval(session.countdown);
  const panel = $("raid");
  panel.replaceChildren(node("h2",`◈ ${tr("Seasonal raid")} · Null Voyager`),
    node("small",tr("Break three shields together. Contributors earn 100 QC once a month and the Nova crest. The station gains 3 energy.")));
  if (stage===null) {
    panel.append(lead ? action(tr("Launch raid"),()=>orbitRequest("launch")) : node("p",tr("Waiting for the captain to launch the raid.")));
    return;
  }
  const boss = node("div");
  boss.className = "raidCore";
  boss.dataset.stage = stage;
  for (let i=stage;i<3;i++) boss.append(node("i"));
  panel.append(boss,node("b",`${tr("Shields")}: ${3-stage}/3`));
  if (stage===3) {
    panel.append(node("p",`✦ ${tr("Raid won")}`));
    return;
  }
  const [prompt,code] = raidPuzzle(stage,seed);
  panel.append(node("p",prompt),node("pre",code));
  if (lead || handoff) {
    panel.append(node("small",lead ? tr("Captains observe. Learners break the shields.") : tr("Another pilot must break the final shield.")));
    return;
  }
  const form = node("form");
  const answer = node("input");
  answer.inputMode = "numeric";
  answer.required = true;
  answer.pattern = "[0-9]{1,3}";
  answer.setAttribute("aria-label",prompt);
  const submit = node("button",tr("Strike"));
  form.append(answer,submit);
  form.onsubmit = event=>{
    event.preventDefault();
    orbitRequest("strike",{stage,season,seed,answer:Number(answer.value)});
  };
  if (cooldown>0) {
    answer.disabled = submit.disabled = true;
    const notice = node("p");
    const end = Date.now()+cooldown*1000;
    const tick = ()=>{
      const remaining = Math.max(0,Math.ceil((end-Date.now())/1000));
      notice.textContent = `${tr("Miss. Review the example before retrying.")} · ${remaining} s`;
      if (!remaining) {
        clearInterval(session.countdown);
        if (session===orbitSession) orbitRequest("read");
      }
    };
    panel.append(notice);
    session.countdown = setInterval(tick,1000);
    tick();
  }
  panel.append(form);
}
