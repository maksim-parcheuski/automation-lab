"use strict";

let reviewing, captainMode, reviewDirty = false;
const reviewDrafts = new Map();

// PostgreSQL jsonb does not preserve object key order.
function assignedMissions(plan) {
  if (!plan) return [];
  return [...new Set([...(plan.order ?? []),...Object.keys(plan.entries)])]
    .filter(id=>plan.entries[id]?.assigned);
}

function assignRoute(plan,ids) {
  const next = structuredClone(plan);
  for (const id of ids) {
    const entry = next.entries[id] ??= {comment:"",status:"pending"};
    entry.assigned = true;
  }
  next.order = [...new Set([...assignedMissions(plan),...ids])];
  next.updated = Math.max(Date.now(),plan.updated+1);
  return next;
}

function draftId(pilot,id) {
  return `${pilot}:${id}`;
}
const verdicts = {pending:tr("Pending review"),understood:tr("Understood"),approved:tr("Confirmed")};
const when = time => time>1 ? new Date(time).toLocaleString(language) : tr("No date");
const lessonName = id => `${worldAt(id).title} · ${byId.get(id).title}`;

function node(tag,text) {
  const el = document.createElement(tag);
  if (text!==undefined) el.textContent = text;
  return el;
}
function action(text,fn) {
  const button = node("button",text);
  button.onclick = fn;
  return button;
}
function announce(text) {
  $("notice").textContent = text;
}
function reportSummary(report,includeSOS=true) {
  const entries = Object.values(report.entries);
  const progress = progressLabel(releasedIds,id=>report.entries[id]?.passed);
  const sos = entries.filter(e=>e.sos).length;
  const last = Math.max(0,...entries.map(e=>e.last));
  const checked = releasedIds.map(id=>report.entries[id]).filter(e=>e?.check?.attempts);
  const results = checked.length ? ` · ${tr("Knowledge check")}: ${checked.filter(e=>e.check.passed).length}/${checked.length}` : "";
  return `★ ${progress}${includeSOS ? ` · SOS: ${sos}` : ""}${results} · ${tr("Recent activity")}: ${when(last)}`;
}
function reviewProgress(report,plan) {
  const passed = releasedIds.filter(id=>report.entries[id]?.passed);
  const confirmed = passed.filter(id=>plan?.entries[id]?.status==="approved").length;
  const understood = confirmed+passed.filter(id=>plan?.entries[id]?.status==="understood").length;
  const box = node("div");
  box.className = "reviewProgress";
  for (const [name,value] of [[tr("Completed"),passed.length],[tr("Understood"),understood],[tr("Confirmed"),confirmed]]) {
    const label = node("label",`${name} · ${value}`);
    const bar = node("progress");
    bar.max = releasedIds.length;
    bar.value = value;
    label.append(bar);
    box.append(label);
  }
  return box;
}
function stats(el,report) {
  const log = report.entries;
  el.replaceChildren(node("h2",tr("Journal of missions")),node("p",reportSummary(report)),
    reviewProgress(report,captainMode ? crew[report.pilot].reply : reply),
    node("small",tr("Runs count attempts and intermediate steps before completion. Git counts simulator commands. Hints count how often a hint was opened. Older missions may lack statistics.")));
  const groups = node("div");
  groups.className = "crewGrid";
  for (const [title,missions] of skills) {
    const ids = missions.filter(released);
    if (!ids.length) continue;
    const count = ids.filter(id=>log[id]?.passed).length;
    const cell = node("div",`${title} · ${count}/${ids.length}`);
    const bar = node("progress");
    bar.max = ids.length;
    bar.value = count;
    cell.append(bar);
    groups.append(cell);
  }
  const detail = node("details");
  detail.append(node("summary",tr("Skills")),groups);
  el.append(detail);
  const records = Object.entries(log).sort(([,a],[,b])=>Number(b.sos)-Number(a.sos) || b.last-a.last);
  if (!records.length) el.append(node("p",tr("After the first attempt, there will be missions here. In the lesson, you can leave a question or call the captain through SOS.")));
  for (const [id,item] of records) {
    const row = node("details");
    const score = item.check?.attempts ? ` · ${item.check.last}/3` : "";
    row.append(node("summary",`${item.sos ? "SOS · " : ""}${item.passed ? "★" : "○"} ${lessonName(id)}${score}`),
      node("p",`${tr("Runs")}: ${item.runs} · ${tr("Hints")}: ${item.hints} · ${when(item.last)}`));
    if (item.note) row.append(node("p",item.note));
    if (item.firstHinted!==undefined) row.append(node("p",firstPassLabel(item)));
    if (item.check) row.append(node("p",checkSummary(item.check)));
    if (item.code!==undefined) row.append(node("pre",item.code));
    if (captainMode) row.append(action(tr("Review mission"),()=>showReview(report.pilot,id)));
    else row.append(missionAction(id,tr("To the mission"),()=>openGame(reachableMission(id))));
    el.append(row);
  }
}

function unreadReview() {
  if (!reply) return false;
  try { return Number(localStorage.getItem(profileKey(`qa-evolution:read:${reply.pilot}`)))<reply.updated; }
  catch (error) { storageError(error); return true; }
}

function updateOrders() {
  renderResume();
  const count = assignedMissions(reply).filter(id=>released(id) && !done(id)).length;
  const checks = Object.keys(reply?.entries ?? {}).filter(id=>released(id) && reply.entries[id].request && needsCheck(id)).length;
  $("orders").hidden = !reply;
  $("orders").onclick = () => openBridge(false,"logFeedback");
  const labels = [];
  if (unreadReview()) labels.push(`✦ ${tr("New reply")}`);
  if (checks) labels.push(`${tr("Knowledge check")}: ${checks}`);
  if (count) labels.push(`${tr("Assigned missions")}: ${count}`);
  $("orders").textContent = labels.join(" · ") || tr("Captain’s feedback");
}
function answeredSOS(item,review) {
  return !!(item?.sos && item.sosAt && review?.comment.trim() && review.answeredSOS===item.sosAt);
}

function pendingRequests(members) {
  const requests = [];
  for (const {report,reply:plan} of members) {
    for (const [id,item] of Object.entries(report.entries)) {
      if (item.sos && !answeredSOS(item,plan.entries[id])) {
        requests.push({pilot:report.pilot,id,time:item.sosAt ?? item.last});
      }
    }
  }
  return requests.sort((a,b)=>a.time-b.time);
}

function showMissionReview() {
  const el = $("missionReview");
  const review = reply?.entries[current];
  el.hidden = !review;
  el.replaceChildren();
  if (!review) return;
  if (review.assigned) el.append(node("b",`✦ ${tr("Captain’s assignments")}`));
  if (review.comment) el.append(node("p",review.comment));
  el.append(node("small",`${tr("Captain’s feedback")} · ${verdicts[review.status]}`));
  if (review.request && needsCheck(current)) el.append(node("b",tr("Captain requested a knowledge check")));
  if (answeredSOS(journal?.entries[current],review)) {
    el.append(node("b",tr("SOS · Answer received")));
    el.append(action(tr("Close SOS"),()=>{
      $("sos").click();
      openNote();
      $("sos").focus();
    }));
  }
}
function pilotNext(plan,target) {
  const assigned = assignedMissions(plan).filter(released);
  const route = nextRouteMission(assigned) ? [tr("Captain’s assignments"),"",assigned] : target.route;
  if (route && released(nextRouteMission(route[2]))) return {id:nextRouteMission(route[2]),route};
  if (released(target.last)) return {id:target.last};
  const school = schoolRoutes.find(([, ,ids])=>released(nextRouteMission(ids)));
  return school && {id:nextRouteMission(school[2]),route:school};
}

function pilotSignals(log,plan) {
  return Object.entries(log.entries).filter(([,item])=>item.sos)
    .map(([id,item])=>({id,item,answered:answeredSOS(item,plan?.entries[id])}))
    .sort((a,b)=>Number(b.answered)-Number(a.answered) || (b.item.sosAt ?? b.item.last)-(a.item.sosAt ?? a.item.last));
}

function recentComments(packet,previous) {
  const comments = Object.keys(packet.entries).filter(id=>packet.entries[id].comment.trim());
  const changed = comments.filter(id=>previous?.entries[id]?.comment!==packet.entries[id].comment);
  const earlier = Array.isArray(previous?.commentOrder) ? previous.commentOrder : [];
  return [...new Set([...changed,...earlier.filter(id=>comments.includes(id)),...comments])];
}

function showLogOverview() {
  const root = $("logOverview");
  const next = pilotNext(reply,resumeTarget());
  const hero = node("section");
  hero.className = "logNext";
  hero.append(node("small",tr("Next mission")));
  if (next) {
    const {id,route} = next;
    const start = action(`${tr("Continue")} →`,()=>route ? launchRoute(route[0],route[2],id) : openGame(id));
    start.className = "primaryCrew";
    hero.append(node("h2",byId.get(id).title),node("span",route ?
      `${route[0]} · ${worldAt(id).title} · ${progressLabel(route[2])}` : worldAt(id).title),start);
  } else hero.append(node("h2",comingSoon),action(tr("Course"),()=>showCourse()));

  const feedback = node("section");
  const unread = unreadReview();
  feedback.append(node("h2",tr("Captain’s feedback")));
  if (unread) feedback.append(node("b",`✦ ${tr("New reply")} · ${when(reply.updated)}`));
  else feedback.append(node("p",tr("No new replies.")));
  const reviews = Object.entries(reply?.entries ?? {});
  const checks = reviews.filter(([id,r])=>released(id) && r.request && needsCheck(id));
  if (checks.length) feedback.append(node("b",`${tr("Knowledge check")}: ${checks.length}`));
  const comments = reply ? recentComments(reply,reply) : [];
  for (const id of comments.slice(0,2)) {
    feedback.append(node("strong",byId.get(id).title),node("p",reply.entries[id].comment));
  }
  feedback.append(action(tr("View feedback"),()=>selectLogSection("logFeedback")));

  const signals = node("section");
  const active = pilotSignals(journal,reply);
  signals.append(node("h2",`${tr("Active SOS")} · ${active.length}`));
  if (!active.length) signals.append(node("p",tr("No open requests. Use SOS in a mission to ask for help.")));
  for (const {id,item,answered} of active) {
    const row = node("div");
    row.append(node("small",answered ? tr("SOS · Answer received") : when(item.sosAt ?? item.last)),
      missionAction(id,byId.get(id).title,()=>{
        openGame(reachableMission(id));
        if (current===id) $("askCaptain").click();
      }));
    if (item.note) row.append(node("p",item.note));
    signals.append(row);
  }
  root.replaceChildren(hero,feedback,signals);
}

function selectLogSection(section) {
  const buttons = [...$("logSections").children];
  if (!buttons.some(button=>button.getAttribute("aria-controls")===section)) section = "logOverview";
  for (const button of buttons) {
    const id = button.getAttribute("aria-controls");
    button.setAttribute("aria-pressed",section===id);
    $(id).hidden = section!==id;
  }
  $("cloud").hidden = section!=="logAccount";
  if (section==="logOverview") showLogOverview();
  if (section==="logFeedback") showInbox();
  if (section==="myStats") stats($("myStats"),journal);
  if (section==="logCrew") showCrewDirectory();
}

function crewCardData() {
  const {hull,paint} = $("ship").dataset;
  const stage = schoolRoutes.findIndex(([, ,ids])=>!ids.every(done));
  return {pilot:journal.pilot,name:journal.name,hull,paint,
    stage:stage<0 ? schoolRoutes.length : stage,
    achievements:releasedBadges.filter(([id])=>done(id)).length};
}

async function showCrewDirectory() {
  const root = $("logCrew");
  const account = action(tr("Account"),()=>selectLogSection("logAccount"));
  if (!cloudUser) {
    root.replaceChildren(node("p",tr("Join your captain’s crew to see other pilots.")),account);
    return;
  }
  const uid = cloudUser.id;
  const loading = node("p",tr("Connecting…"));
  root.replaceChildren(loading);
  const current = ()=>cloudUser?.id===uid && loading.parentNode===root;
  try {
    const data = await checked(cloudClient.rpc("qa_crew_directory"));
    if (!current()) return;
    crewCardVisible = !!data?.sharing;
    if (!data) {
      root.replaceChildren(node("p",tr("Join your captain’s crew to see other pilots.")),account);
      return;
    }
    const grid = node("div");
    grid.className = "crewGrid";
    const tools = node("div");
    tools.className = "crewLinks";
    tools.append(cloudAction(data.sharing ? tr("Hide my card") : tr("Share my card"),async()=>{
      if (!data.sharing && !confirm(tr("Show your call sign, ship, rank, stage, achievement count and online status to everyone sharing reports with this captain?"))) return;
      crewCardVisible = await checked(cloudClient.rpc("qa_crew_card",{cmd:data.sharing ? "hide" : "share",card:crewCardData()}));
      if (uid===cloudUser?.id) await showCrewDirectory();
    }),action(tr("Refresh crew"),showCrewDirectory));
    const pages = node("div");
    pages.className = "crewLinks";
    function page(start) {
      grid.replaceChildren();
      for (const pilot of data.pilots.slice(start,start+crewPageSize)) {
        const card = node("article");
        const info = node("div");
        const state = node("small",pilot.online ? `● ${tr("Online")}` : `○ ${tr("Offline")}`);
        if (pilot.online) state.className = "online";
        info.append(node("b",`${pilot.name || tr("Pilot")}${pilot.self ? ` · ${tr("You")}` : ""}`),state,
          node("span",schoolStages[pilot.stage]?.title ?? tr("Course complete")),
          node("small",`${pilotRank(pilot.confirmed)} · ${tr("Achievements")}: ${pilot.achievements}`));
        card.append(orbitShip({...pilot,items:[]}),info);
        grid.append(card);
      }
      pages.replaceChildren();
      if (start) pages.append(action(tr("Previous"),()=>page(start-crewPageSize)));
      if (start+crewPageSize<data.pilots.length) pages.append(action(tr("Next"),()=>page(start+crewPageSize)));
    }
    page(0);
    root.replaceChildren(node("h2",`${tr("Crew")}: ${data.pilots.length+data.private}`),
      node("b",`♛ ${tr("Captain")} · ${data.captain}`),
      node("p",`${tr("Private cards")}: ${data.private} · ${tr("Only pilots who opt in appear by name.")}`),tools,grid,pages);
  } catch (error) {
    if (current()) root.replaceChildren(node("p",error.message),action(tr("Retry"),showCrewDirectory));
  }
}

function showInbox() {
  const el = $("inbox");
  el.replaceChildren();
  if (!reply) {
    el.append(node("p",tr("No active assignments or comments.")),action(tr("Sharing with your captain"),()=>selectLogSection("logAccount")));
    return;
  }
  el.append(node("h2",tr("Captain’s feedback")));
  if (unreadReview()) el.append(action(tr("Mark as read"),()=>{
    try {
      localStorage.setItem(profileKey(`qa-evolution:read:${reply.pilot}`),String(reply.updated));
      announce("");
      updateOrders();
      showInbox();
    } catch (error) { storageError(error); }
  }));
  const assigned = assignedMissions(reply).filter(released);
  const next = assigned.find(id=>!done(id));
  if (next) {
    const resume = action(`${tr("Continue the expedition")} · ${assigned.filter(done).length}/${assigned.length} →`,()=>
      launchRoute(tr("Captain’s assignments"),assigned,reachableMission(next)));
    resume.className = "primaryCrew";
    el.append(resume);
  }
  const more = node("details");
  let extra = 0;
  const answered = Object.keys(reply.entries).filter(id=>answeredSOS(journal.entries[id],reply.entries[id]));
  const checks = Object.keys(reply.entries).filter(id=>reply.entries[id].request && needsCheck(id));
  for (const id of new Set([...checks,...answered,...assigned,...Object.keys(reply.entries)])) {
    const r = reply.entries[id];
    const card = node("div");
    card.className = "console";
    if (answered.includes(id)) card.append(node("b",tr("SOS · Answer received")));
    card.append(node("b",`${r.assigned ? "✦ " : ""}${lessonName(id)}`),
      node("span",`${done(id) ? tr("★ Completed") : tr("Not passed")} · ${verdicts[r.status]}`));
    if (r.comment) card.append(node("p",r.comment));
    if (r.request) {
      const due = needsCheck(id);
      card.append(node("b",due ? tr("Captain requested a knowledge check") : `✓ ${tr("Knowledge check")}`));
      if (due && done(id)) card.append(missionAction(id,tr("Knowledge check"),()=>openCheck(id,()=>{
        updateOrders();
        announce("✓ 3/3");
      })));
    }
    card.append(missionAction(id,prerequisite(id) ? tr("Start training →") : tr("Open →"),()=>{
      if (r.assigned) launchRoute(tr("Captain’s assignments"),assigned,reachableMission(id));
      else openGame(reachableMission(id));
    }));
    if (r.comment || id===next || (r.request && needsCheck(id))) el.append(card);
    else { more.append(card); extra++; }
  }
  if (extra) {
    more.prepend(node("summary",`${tr("Other missions")} · ${extra}`));
    el.append(more);
  }
  if (!Object.keys(reply.entries).length) el.append(node("p",tr("No active assignments or comments.")));
}
function flightStats(report,ids) {
  const log = report.entries;
  let latest, sos, passed = 0, last = 1;
  for (const id of ids) {
    const entry = log[id];
    if (!entry) continue;
    if (entry.passed) passed++;
    if (entry.sos && (!sos || entry.last>log[sos].last)) sos = id;
    if (entry.last>last) {
      latest = id;
      last = entry.last;
    }
  }
  return {latest,sos,passed};
}

function missionStats(members,id) {
  const entries = members.map(({report})=>report.entries[id]).filter(e=>e && (e.runs || e.hints || e.passed || e.sos || e.note));
  const started = entries.length;
  return {
    started, passed:entries.filter(e=>e.passed).length,
    average:started ? entries.reduce((n,e)=>n+e.runs,0)/started : null,
    hinted:started ? entries.filter(e=>e.hints>0).length/started : null
  };
}

function renderMissionStats(members) {
  const table = node("table");
  const header = table.createTHead().insertRow();
  for (const label of [tr("Mission"),tr("Started"),tr("Passed"),tr("Average attempts"),tr("With hints")]) {
    header.append(node("th",label));
  }
  const body = table.createTBody();
  for (const id of releasedIds) {
    const {started,passed,average,hinted} = missionStats(members,id);
    const row = body.insertRow();
    const link = node("a",byId.get(id).title);
    link.href = `#mission=${id}`;
    row.insertCell().append(link);
    for (const value of [started,passed,started ? average.toFixed(1) : "—",started ? `${Math.round(hinted*100)}%` : "—"]) {
      row.insertCell().textContent = value;
    }
  }
  $("missionStats").replaceChildren(table);
}

let fleetWorld;
function showFleet(members) {
  $("fleet").hidden = !members.length;
  $("emptyFleet").hidden = !!members.length;
  const select = $("fleetPilot");
  const previous = select.value;
  select.replaceChildren(new Option(tr("Entire crew"),""));
  for (const {report} of members) {
    select.add(new Option(`${report.name || report.github || tr("Astronaut")} · ${report.pilot.slice(0,6)}`,report.pilot));
  }
  if (members.some(m=>m.report.pilot===previous)) select.value = previous;
  select.onchange = () => {
    fleetWorld = undefined;
    drawFleet();
  };
  function drawFleet() {
    const grid = $("fleetPlanets"), detail = $("fleetDetail");
    grid.replaceChildren();
    detail.replaceChildren();
    const pilots = members.filter(({report})=>!select.value || report.pilot===select.value)
      .map(({report,reply})=>({report,reply,name:report.name || report.github || report.pilot.slice(0,6),
        location:flightStats(report,Object.keys(report.entries)).latest}));
    if (!pilots.length) return;
    renderMissionStats(pilots);
    worlds.forEach((world,i)=>{
      const rows = pilots.map(p=>({...p,...flightStats(p.report,world.ids)}));
      const here = rows.filter(p=>world.ids.includes(p.location));
      const alerts = rows.filter(p=>p.sos).length;
      const count = rows.reduce((sum,p)=>sum+p.passed,0);
      const total = world.ids.length*rows.length;
      const available = released(world.ids[0]);
      const stars = available ? `★ ${count}/${total}` : comingSoon;
      const button = planetButton(i,world.title,available ? count/total : 0,`${stars}${alerts ? ` · SOS: ${alerts}` : ""}`);
      button.setAttribute("aria-pressed",world===fleetWorld);
      if (here.length) button.append(node("span",`↗ ${here[0].name}${here.length>1 ? ` +${here.length-1}` : ""}`));
      button.onclick = () => {
        fleetWorld = world;
        drawFleet();
        detail.focus();
      };
      grid.append(button);
      if (world!==fleetWorld) return;
      detail.append(node("b",world.title));
      for (const {report,reply,name,sos,latest,passed,location} of rows) {
        const approved = world.ids.filter(id=>report.entries[id]?.passed && reply.entries[id]?.status==="approved").length;
        const id = sos || latest || world.ids.find(id=>!report.entries[id]?.passed) || world.ids[0];
        const label = `${name} · ${report.pilot.slice(0,6)} · ${available ? `★ ${passed}/${world.ids.length} · ${tr("Confirmed")}: ${approved}` : comingSoon}`;
        const activity = latest ? `${latest===location ? "↗ " : ""}${byId.get(latest).title} · ${when(report.entries[latest].last)}` : tr("No date of activity");
        detail.append(action(`${label}\n${activity}\n${sos ? "SOS" : tr("Review mission")} · ${byId.get(id).title} →`,()=>{
          showReview(report.pilot,id);
          $("review").scrollIntoView({block:"start"});
        }));
      }
    });
  }
  drawFleet();
}

function selectStation(id) {
  if (id==="accessDeck" && $("accessStation").hidden) id = "crewDeck";
  if (id==="teamDeck" && $("teamStation").hidden) id = "crewDeck";
  for (const button of $("stations").children) {
    const panel = $(button.getAttribute("aria-controls"));
    panel.hidden = panel.id!==id;
    button.setAttribute("aria-pressed",!panel.hidden);
  }
  $("review").hidden = id==="accessDeck" || id==="teamDeck";
  if (id==="mapDeck") showFleet(Object.values(crew));
  if (id==="sosDeck") showSignals(Object.values(crew));
  if (id==="teamDeck" && !$("teamDeck").childElementCount) renderTeams(true);
  const access = $("accessDeck").querySelector("details");
  if (access) access.open = id==="accessDeck";
}

let crewPage = 0;
const crewPageSize = 12;

function showRoster(lesson) {
  reviewDirty = false;
  $("review").replaceChildren();
  const members = Object.values(crew);
  $("crewSearch").hidden = $("sosFilter").hidden = members.length===0;
  if (!$("mapDeck").hidden) showFleet(members);
  if (!$("sosDeck").hidden) showSignals(members);
  const entries = members.flatMap(({report})=>Object.values(report.entries));
  $("crewCount").textContent = members.length;
  $("victories").textContent = members.reduce((sum,{report})=>sum+releasedIds.filter(id=>report.entries[id]?.passed).length,0);
  $("unanswered").textContent = pendingRequests(members).length;
  $("signalCount").textContent = entries.filter(item=>item.sos).length;
  $("signalCount").classList.toggle("alert",entries.some(item=>item.sos));
  if (!crew[reviewing]) reviewing = undefined;
  showCrewPage();
  if (crew[reviewing]) showReview(reviewing,lesson,false);
}

function showSignals(members) {
  $("crewSummary").replaceChildren();
  for (const {report,reply:plan} of members) {
    for (const [id,entry] of Object.entries(report.entries)) {
      if (!entry.sos) continue;
      const label = answeredSOS(entry,plan.entries[id]) ? tr("SOS · Reply saved") : "SOS";
      $("crewSummary").append(action(`${label} · ${report.name || report.github || report.pilot.slice(0,6)} / ${lessonName(id)} →`,()=>{
        showReview(report.pilot,id);
        $("review").querySelector("textarea").focus({preventScroll:true});
      }));
    }
  }
  if (!$("crewSummary").childElementCount) $("crewSummary").append(node("small",tr("No active SOS signals.")));
}

function crewMatches(members,query,onlySOS) {
  const term = query.trim().toLowerCase().replace(/^@/,"");
  return members.filter(({report})=>
    (!term || [report.name,report.github,report.pilot].some(value=>value?.toLowerCase().includes(term))) &&
    (!onlySOS || Object.values(report.entries).some(item=>item.sos)));
}

function showCrewPage() {
  const roster = $("roster");
  roster.replaceChildren();
  const members = Object.values(crew);
  const visible = crewMatches(members,$("crewSearch").value,$("onlySOS").checked);
  crewPage = Math.max(0,Math.min(crewPage,Math.ceil(visible.length/crewPageSize)-1));
  const start = crewPage*crewPageSize;
  const end = Math.min(start+crewPageSize,visible.length);
  $("crewPages").hidden = visible.length<=crewPageSize;
  $("crewPrev").disabled = !start;
  $("crewNext").disabled = end===visible.length;
  $("crewRange").textContent = visible.length ? `${start+1}–${end} / ${visible.length}` : "";
  for (const {report,reply:plan} of visible.slice(start,end)) {
    const drafts = lessons.filter(game=>reviewDrafts.has(draftId(report.pilot,game.id))).length;
    const button = action("",()=>{
      showReview(report.pilot);
      $("review").scrollIntoView({block:"start"});
    });
    button.dataset.pilot = report.pilot;
    const avatar = githubAvatar(report.github);
    const name = report.name || report.github || tr("Astronaut");
    const badge = avatar ?? node("span",Array.from(name)[0].toUpperCase());
    badge.classList.add("pilotBadge");
    const identity = node("div");
    identity.append(node("b",name),node("small",`${report.github ? `@${report.github} · ` : ""}${report.pilot.slice(0,6)}${drafts ? ` · ${tr("Drafts")}: ${drafts}` : ""}`));
    const signals = Object.values(report.entries).filter(item=>item.sos).length;
    const indicator = node("span",signals ? `SOS · ${signals}` : "→");
    if (signals) indicator.className = "alert";
    button.append(badge,identity,indicator,node("small",reportSummary(report,false)));
    const bar = node("span");
    bar.className = "fleetLine";
    bar.setAttribute("aria-hidden","true");
    for (const w of worlds) {
      if (!released(w.ids[0])) continue;
      const sector = node("i");
      const count = w.ids.filter(id=>report.entries[id]?.passed).length;
      const approved = w.ids.filter(id=>plan.entries[id]?.status==="approved").length;
      sector.title = `${w.title}: ${count}/${w.ids.length} · ${tr("Confirmed")}: ${approved}`;
      sector.style.setProperty("--done",`${count/w.ids.length*100}%`);
      sector.style.setProperty("--approved",`${approved/w.ids.length*100}%`);
      bar.append(sector);
    }
    button.append(bar);
    button.setAttribute("aria-pressed",report.pilot===reviewing);
    roster.append(button);
  }
  if (!visible.length) roster.append(node("small",!members.length ? tr("No reports yet. Invite a learner.") :
    $("crewSearch").value.trim() ? tr("No matching pilots.") : tr("No open SOS requests.")));
  else if (!crew[reviewing]) roster.append(node("small",tr("Choose a pilot. Each bar represents a world: purple for completed missions, mint for confirmed ones.")));
}
function updateSendButton() {
  const send = $("sendReview");
  if (!send) return;
  send.hidden = !cloudUser || !cloudCrew.has(reviewing);
  $("removePilot").hidden = send.hidden;
  const moderation = $("moderateCallsign");
  moderation.hidden = send.hidden;
  if (!send.hidden && !moderation.dataset.loaded) {
    moderation.dataset.loaded = "true";
    updateCallsignControl(moderation,reviewing);
  }
  const revision = crew[reviewing]?.reply.updated;
  const sent = !reviewDirty && revision && revision===cloudCrew.get(reviewing);
  const sending = sendingReviews.has(reviewing);
  send.disabled = !!(sending || sent || (!reviewDirty && !revision));
  send.textContent = sending ? tr("Sending…") : sent ? `✓ ${tr("Review sent")}` :
    reviewDirty || !revision ? tr("Save and send to learner") : tr("Send saved reply");
}

async function updateCallsignControl(button,pilot,hide=null) {
  button.disabled = true;
  try {
    const hidden = await checked(cloudClient.rpc("qa_moderate_callsign",{p:pilot,hide}));
    button.textContent = hidden ? tr("Show call sign to crew") : tr("Hide call sign from crew");
    button.onclick = ()=>updateCallsignControl(button,pilot,!hidden);
  } catch (error) {
    if (!button.isConnected) return;
    announce(`${tr("Communication error")}: ${error.message}`);
    button.textContent = tr("Retry");
    button.onclick = ()=>updateCallsignControl(button,pilot);
  } finally { button.disabled = false; }
}

function showReview(pilot,lesson,scroll=true) {
  reviewDirty = false;
  reviewing = pilot;
  const {report,reply:plan} = crew[pilot];
  const panel = $("review");
  const ids = Object.keys(report.entries);
  const select = node("select");
  select.setAttribute("aria-label",tr("Mission to review"));
  for (const world of worlds) {
    const group = node("optgroup");
    group.label = released(world.ids[0]) ? world.title : `${world.title} · ${comingSoon}`;
    for (const id of world.ids) {
      const item = report.entries[id];
      const pending = plan.entries[id]?.request && checkDue(id,item,plan.entries[id]);
      const score = pending ? ` · ${tr("Knowledge check")}` : item?.check?.attempts ? ` · ${item.check.last}/3` : "";
      const option = node("option",`${item?.sos ? "SOS · " : ""}${item?.passed ? "★ " : ""}${byId.get(id).title}${score}`);
      option.value = id;
      group.append(option);
    }
    select.append(group);
  }
  const unfinished = lessons.find(game=>reviewDrafts.has(draftId(pilot,game.id)));
  const queue = pendingRequests(Object.values(crew));
  select.value = lesson ?? unfinished?.id ?? queue.find(r=>r.pilot===pilot)?.id ??
    ids.find(id=>report.entries[id].sos) ?? ids[0] ?? coreIds[0];
  const editor = node("div");
  editor.className = "console";
  const notes = node("div");
  const assigned = node("input");
  assigned.type = "checkbox";
  const label = node("label");
  label.append(assigned,tr(" Include on the expedition"));
  const requestCheck = node("input");
  requestCheck.type = "checkbox";
  const checkLabel = node("label");
  checkLabel.append(requestCheck,tr("Request a world knowledge check"));
  const comment = node("textarea");
  comment.maxLength = 1200;
  comment.placeholder = tr("Comment or assignment for an astronaut");
  comment.setAttribute("aria-label",tr("Commentary by the captain"));
  const status = node("select");
  status.setAttribute("aria-label",tr("Assessing understanding"));
  for (const [value,text] of Object.entries(verdicts)) {
    const option = node("option",text);
    option.value = value;
    status.append(option);
  }
  const saved = node("span");
  saved.setAttribute("role","status");
  const save = action(tr("Save locally"),()=>{
    try {
      saveChanges();
      $("reviewMessage").textContent = tr("Saved on this device · not sent");
    } catch (error) { saved.textContent = error.message; }
  });
  const nextRequest = action(tr("Next unanswered SOS →"),()=>{
    const next = queue.find(r=>r.pilot!==pilot || r.id!==select.value);
    if (next) showReview(next.pilot,next.id);
  });
  const discard = action(tr("Cancel the changes"),()=>{
    reviewDrafts.delete(draftId(pilot,select.value));
    refresh();
  });
  function markDraft() {
    reviewDirty = true;
    save.disabled = false;
    reviewDrafts.set(draftId(pilot,select.value),{assigned:assigned.checked,comment:comment.value,status:status.value,requestCheck:requestCheck.checked});
    saved.textContent = tr("Draft · not sent");
    discard.hidden = false;
    updateSendButton();
  }
  for (const field of [assigned,comment,status,requestCheck]) field.oninput = markDraft;
  function refresh() {
    const id = select.value;
    const item = report.entries[id];
    const draft = reviewDrafts.get(draftId(pilot,id));
    const review = draft ?? plan.entries[id];
    nextRequest.hidden = !queue.some(r=>r.pilot!==pilot || r.id!==id);
    reviewDirty = !!draft;
    save.disabled = !draft;
    discard.hidden = !draft;
    saved.textContent = draft ? tr("A draft from this tab has been restored.") : "";
    notes.replaceChildren(node("b",lessonName(id)));
    if (item?.sos) {
      const request = node("p",`${answeredSOS(item,review) ? tr("SOS · Reply saved") : tr("SOS · Waiting for help")} · ${when(item.sosAt ?? item.last)}`);
      request.className = "requestLabel";
      notes.append(request);
      displaySOSAttachment(notes,item.sosAttachment);
    }
    notes.append(node("p",item?.note || tr("No explanation")));
    if (item?.check) notes.append(node("p",checkSummary(item.check)));
    const requested = plan.entries[id]?.request && checkDue(id,item,plan.entries[id]);
    requestCheck.checked = draft ? draft.requestCheck : !!requested;
    requestCheck.disabled = !released(id) && !requestCheck.checked;
    if (requested) notes.append(node("b",tr("Captain requested a knowledge check")));
    const game = byId.get(id);
    const prompt = node("details");
    prompt.append(node("summary",tr("Task and question for analysis")),node("p",game.intro),
      node("b",game.discuss ?? tr("Which example will break the wrong decision and why?")),
      node("p",game.win));
    notes.append(prompt);
    if (item) notes.append(node("small",`${item.sos ? "SOS · " : ""}${item.passed ? tr("★ Completed") : tr("Not passed")} · ${tr("Runs")}: ${item.runs} · ${tr("Hints")}: ${item.hints}`));
    if (item?.firstHinted!==undefined) notes.append(node("p",firstPassLabel(item)));
    if (item?.code!==undefined) notes.append(node("pre",item.code));
    status.value = item?.passed ? review?.status ?? "pending" : "pending";
    status.disabled = !item?.passed;
    assigned.checked = !!review?.assigned;
    assigned.disabled = !released(id) && !assigned.checked;
    comment.value = review?.comment ?? "";
    updateSendButton();
  }
  select.onchange = refresh;
  refresh();
  function saveChanges() {
    if (!reviewDirty) return plan;
    const next = structuredClone(plan);
    const entry = {assigned:assigned.checked,comment:comment.value,status:status.value};
    const request = report.entries[select.value];
    const previous = plan.entries[select.value];
    if (request?.sos && request.sosAt && entry.comment.trim()) {
      if (entry.comment!==previous?.comment || answeredSOS(request,previous)) entry.answeredSOS = request.sosAt;
    }
    if (requestCheck.checked) {
      entry.request = previous?.request && checkDue(select.value,request,previous) ? previous.request :
        Math.max(Date.now(),plan.updated+1,(request?.check?.request ?? 0)+1);
    }
    if (!entry.request && !entry.assigned && !entry.comment && entry.status==="pending") delete next.entries[select.value];
    else next.entries[select.value] = entry;
    next.order = assignedMissions(next);
    next.updated = Math.max(Date.now(),plan.updated+1);
    persistCrew({...crew,[pilot]:{report,reply:next}});
    reviewDrafts.delete(draftId(pilot,select.value));
    showRoster(select.value);
    return next;
  }
  const send = action(tr("Save and send to learner"),async()=>{
    if (sendingReviews.has(pilot)) return;
    const recipient = report.name || report.github || pilot.slice(0,6);
    const captain = cloudUser?.id;
    sendingReviews.add(pilot);
    let packet;
    function notify(message) {
      if (captain!==cloudUser?.id) return;
      if (reviewing===pilot && !reviewDirty && $("reviewMessage") && crew[pilot]?.reply===packet)
        $("reviewMessage").textContent = message;
      else announce(message);
    }
    try {
      packet = saveChanges();
      updateSendButton();
      notify(`${tr("Sending…")} ${recipient}`);
      await sendReview(packet);
      notify(`✓ ${tr("Review sent")}: ${recipient}`);
    } catch (error) {
      if (packet) notify(`${recipient} · ${tr("Saved on this device · not sent")}: ${error.message}`);
      else saved.textContent = error.message;
    } finally {
      sendingReviews.delete(pilot);
      updateSendButton();
    }
  });
  send.id = "sendReview";
  saved.id = "reviewMessage";
  const presets = node("details");
  presets.append(node("summary",tr("Assign entire route")));
  for (const [title,description,ids] of [coreRoute,...practiceRoutes]) {
    const pending = ids.filter(id=>released(id) && !report.entries[id]?.passed && !plan.entries[id]?.assigned);
    const button = action(`${title} · ${ids.some(released) ? `+${pending.length}` : comingSoon}`,()=>{
      if (pending.some(id=>reviewDrafts.has(draftId(pilot,id)))) {
        saved.textContent = tr("First save or cancel drafts of missions of this route.");
        return;
      }
      try {
        persistCrew({...crew,[pilot]:{report,reply:assignRoute(plan,pending)}});
        showRoster(select.value);
        $("reviewMessage").textContent = `${tr("Appointed")}: ${pending.length}. ${tr("Pass the saved answer to the student")}.`;
      } catch (error) { saved.textContent = error.message; }
    });
    button.title = description;
    button.disabled = !pending.length;
    presets.append(button);
  }
  const assignments = node("div");
  assignments.className = "crewLinks";
  for (const [id,r] of Object.entries(plan.entries)) {
    assignments.append(action(`${r.assigned ? "✦ " : ""}${byId.get(id).name} · ${verdicts[r.status]}`,()=>{
      select.value = id;
      refresh();
    }));
  }
  const tools = node("div");
  tools.className = "crewLinks";
  tools.append(save,discard);
  const sendGroup = node("div");
  sendGroup.className = "sendGroup";
  sendGroup.append(node("small",tr("Sending shares all saved assignments and comments for this learner.")),send);
  editor.append(node("b",tr("Personal expedition")),presets,select,notes,label,checkLabel,status,comment,sendGroup,saved,tools,nextRequest,assignments);
  const details = node("div");
  stats(details,report);
  function forgetPilot() {
    const next = {...crew};
    delete next[pilot];
    persistCrew(next);
    for (const game of lessons) reviewDrafts.delete(draftId(pilot,game.id));
    if (reviewing===pilot) reviewing = undefined;
    showRoster();
  }
  const remove = cloudAction(tr("Remove from crew"),async()=>{
    const captain = cloudUser.id;
    if (refreshing || sendingReviews.has(pilot)) throw new Error(tr("Wait for the current sharing operation to finish."));
    if (!confirm(`${report.name || report.github || pilot}\n${tr("Delete the shared report and captain’s reply? Private progress and project teams will stay intact.")}`)) return;
    refreshing = true;
    try {
      await checked(cloudClient.from("qa_reports").delete().eq("captain",captain).eq("pilot",pilot)
        .eq("sync_revision",crewRevisions.get(pilot).report).select("pilot").single());
      if (cloudUser?.id!==captain) return;
      cloudCrew.delete(pilot);
      crewRevisions.delete(pilot);
      forgetPilot();
      return tr("Removed from crew.");
    } finally { refreshing = false; }
  });
  remove.id = "removePilot";
  const moderation = node("button",tr("Connecting…"));
  moderation.id = "moderateCallsign";
  panel.replaceChildren(node("h2",report.name || report.github || tr("Astronaut")),moderation,editor,details,remove,
    action(tr("Delete the local copy"),()=>{
      if (!confirm(tr("Delete this report and saved parsing from the browser?"))) return;
      try { forgetPilot(); }
      catch (error) { announce(error.message); }
    }));
  for (const button of $("roster").querySelectorAll("button"))
    button.setAttribute("aria-pressed",button.dataset.pilot===pilot);
  updateSendButton();
  if (scroll && lesson) editor.scrollIntoView({block:"start"});
}

function persistCrew(value) {
  pilotStorage.setItem(crewKey,JSON.stringify(value));
  crew = value;
}
function addReports(packets,plans) {
  const next = {...crew};
  for (const report of packets) {
    checkPacket(report,"report");
    const old = next[report.pilot];
    requireNewer(report,old?.report);
    const remote = plans.get(report.pilot);
    const plan = old?.reply ?? newPacket("reply",report.pilot);
    next[report.pilot] = {report,reply:remote && remote.updated>plan.updated ? remote : plan};
  }
  persistCrew(next);
  showRoster($("review").querySelector("select")?.value);
}
function acceptReply(packet) {
  checkPacket(packet,"reply");
  if (packet.pilot!==journal.pilot) throw new Error(tr("This reply belongs to another pilot."));
  requireNewer(packet,reply);
  const local = {...packet,commentOrder:recentComments(packet,reply)};
  pilotStorage.setItem(replyKey,JSON.stringify(local));
  reply = local;
  if (!$("play").hidden) {
    showMissionReview();
    showCheckNotice();
  }
  updateOrders();
  if (!$("map").hidden && !$("itinerary").hidden) showItinerary();
  if (!captainMode && !$("bridge").hidden) {
    if (!$("logOverview").hidden) showLogOverview();
    if (!$("logFeedback").hidden) showInbox();
    if (!$("myStats").hidden) stats($("myStats"),journal);
  }
}
function openBridge(captain,section="logOverview") {
  captainMode = captain;
  $("bridge").classList.toggle("commandDeck",captain);
  $("instruments").hidden = $("crewTelemetry").hidden = !captain;
  $("pilot").hidden = captain;
  $("cloud").hidden = !captain;
  $("captain").hidden = !captain;
  $("bridgeTitle").textContent = captain ? tr("Captain’s dashboard") : tr("Flight log");
  showPanel("bridge",captain ? "captainLink" : "journalLink");
  announce("");
  if (captain) {
    selectStation("crewDeck");
    showRoster();
  }
  else {
    $("alias").value = journal.name;
    selectLogSection(section);
  }
  renderCloud();
}
function initCrew() {
  try { loadJournal(); }
  catch (error) {
    storageError(error);
    $("journalLink").disabled = $("captainLink").disabled = true;
    journal = null;
    return;
  }
  $("journalLink").onclick = () => openBridge(false);
  $("teamSignIn").onclick = ()=>selectLogSection("logAccount");
  for (const button of $("logSections").children) button.onclick = ()=>selectLogSection(button.getAttribute("aria-controls"));
  $("captainLink").onclick = () => openBridge(true);
  $("alias").oninput = () => { journal.name = $("alias").value.trim();saveJournal(); };
  for (const button of $("stations").children) button.onclick = ()=>selectStation(button.getAttribute("aria-controls"));
  $("crewSearch").oninput = $("onlySOS").onchange = ()=>{
    crewPage = 0;
    showCrewPage();
  };
  $("crewPrev").onclick = ()=>{ crewPage--; showCrewPage(); };
  $("crewNext").onclick = ()=>{ crewPage++; showCrewPage(); };
  go.addEventListener("click",()=>{
    if (!wonThisVisit && !$("play").hidden && !byId.get(current).commands)
      recordActivity(item=>item.runs++);
  },true);
  $("lessonHint").onclick = ()=>{
    const hint = $("hint");
    hint.hidden = !hint.hidden;
    $("lessonHint").setAttribute("aria-expanded",String(!hint.hidden));
    if (!hint.hidden) recordActivity(item=>item.hints++);
  };
  if (location.protocol!=="file:" && supabaseUrl && publishableKey) {
    initSync();
  }
}
