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
function reportSummary(report) {
  const entries = Object.values(report.entries);
  const passed = entries.filter(e=>e.passed).length;
  const sos = entries.filter(e=>e.sos).length;
  const last = Math.max(0,...entries.map(e=>e.last));
  const checked = entries.filter(e=>e.check?.attempts);
  const results = checked.length ? ` · ${tr("Knowledge check")}: ${checked.filter(e=>e.check.passed).length}/${checked.length}` : "";
  return `★ ${passed}/${lessons.length} · SOS: ${sos}${results} · ${tr("Recent activity")}: ${when(last)}`;
}
function reviewProgress(report,plan) {
  const passed = Object.keys(report.entries).filter(id=>report.entries[id].passed);
  const confirmed = passed.filter(id=>plan?.entries[id]?.status==="approved").length;
  const understood = confirmed+passed.filter(id=>plan?.entries[id]?.status==="understood").length;
  const box = node("div");
  box.className = "reviewProgress";
  for (const [name,value] of [[tr("Completed"),passed.length],[tr("Understood"),understood],[tr("Confirmed"),confirmed]]) {
    const label = node("label",`${name} · ${value}`);
    const bar = node("progress");
    bar.max = lessons.length;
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
    node("small",tr("Starts – pressing the main button before winning, including intermediate steps; Git — simulator. Hints - Discoveries. Old victories can be without statistics.")));
  const groups = node("div");
  groups.className = "crewGrid";
  for (const [title,ids] of skills) {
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
    if (item.check) row.append(node("p",checkSummary(item.check)));
    if (item.code!==undefined) row.append(node("pre",item.code));
    if (captainMode) row.append(action(tr("Review mission"),()=>showReview(report.pilot,id)));
    else row.append(action(tr("To the mission"),()=>openGame(reachableMission(id))));
    el.append(row);
  }
}

function unreadReview() {
  if (!reply) return false;
  try { return Number(localStorage.getItem(`qa-evolution:read:${reply.pilot}`))<reply.updated; }
  catch (error) { storageError(error); return true; }
}

function updateOrders() {
  const count = assignedMissions(reply).filter(id=>!done(id)).length;
  const checks = Object.keys(reply?.entries ?? {}).filter(id=>reply.entries[id].request && needsCheck(id)).length;
  $("orders").hidden = !reply;
  $("orders").onclick = () => {
    openBridge(false);
    $("inbox").scrollIntoView({block:"start"});
  };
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
      $("logNote").open = true;
      $("sos").focus();
    }));
  }
}
function showInbox() {
  const el = $("inbox");
  el.replaceChildren();
  el.hidden = captainMode || !reply;
  if (!reply) return;
  el.append(node("h2",tr("Captain’s feedback")));
  if (unreadReview()) el.append(action(tr("Mark as read"),()=>{
    try {
      localStorage.setItem(`qa-evolution:read:${reply.pilot}`,String(reply.updated));
      updateOrders();
      showInbox();
    } catch (error) { storageError(error); }
  }));
  const assigned = assignedMissions(reply);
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
      if (due && done(id)) card.append(action(tr("Knowledge check"),()=>openCheck(id,()=>{
        updateOrders();
        announce("✓ 3/3");
      })));
    }
    card.append(action(prerequisite(id) ? tr("Start training →") : tr("Open →"),()=>{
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

let fleetWorld;
function showFleet(members) {
  $("fleet").hidden = !members.length;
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
    worlds.forEach((world,i)=>{
      const rows = pilots.map(p=>({...p,...flightStats(p.report,world.ids)}));
      const here = rows.filter(p=>world.ids.includes(p.location));
      const alerts = rows.filter(p=>p.sos).length;
      const count = rows.reduce((sum,p)=>sum+p.passed,0);
      const total = world.ids.length*rows.length;
      const button = planetButton(i,world.title,count/total,`★ ${count}/${total}${alerts ? ` · SOS: ${alerts}` : ""}`);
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
        const label = `${name} · ${report.pilot.slice(0,6)} · ★ ${passed}/${world.ids.length} · ${tr("Confirmed")}: ${approved}`;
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

function showRoster(lesson) {
  reviewDirty = false;
  const roster = $("roster");
  roster.replaceChildren();
  $("review").replaceChildren();
  $("crewSummary").replaceChildren();
  const members = Object.values(crew);
  const sos = members.filter(({report})=>Object.values(report.entries).some(item=>item.sos));
  $("sosFilter").hidden = members.length===0;
  const visible = $("onlySOS").checked ? sos : members;
  showFleet(visible);
  if (!visible.some(m=>m.report.pilot===reviewing)) reviewing = undefined;
  if (members.length) {
    $("crewSummary").append(node("b",`${tr("Participants")}: ${members.length} · ${tr("Need help")}: ${sos.length}`));
    for (const {report,reply:plan} of sos) {
      for (const [id,entry] of Object.entries(report.entries)) {
        if (!entry.sos) continue;
        const label = answeredSOS(entry,plan.entries[id]) ? tr("SOS · Reply saved") : "SOS";
        $("crewSummary").append(action(`${label} · ${report.name || report.github || report.pilot.slice(0,6)} / ${lessonName(id)} →`,()=>{
          showReview(report.pilot,id);
          $("review").querySelector("textarea").focus({preventScroll:true});
        }));
      }
    }
  }
  for (const {report,reply:plan} of visible) {
    const drafts = lessons.filter(game=>reviewDrafts.has(draftId(report.pilot,game.id))).length;
    const button = action(`${report.name || report.github || tr("Astronaut")} · ${report.pilot.slice(0,6)}${drafts ? ` · ${tr("Drafts")}: ${drafts}` : ""}\n${reportSummary(report)}`,()=>{
      showReview(report.pilot);
      $("review").scrollIntoView({block:"start"});
    });
    button.dataset.pilot = report.pilot;
    const avatar = githubAvatar(report.github);
    if (avatar) button.prepend(avatar);
    const bar = node("span");
    bar.className = "fleetLine";
    for (const w of worlds) {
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
  if (crew[reviewing]) showReview(reviewing,lesson,false);
  else roster.append(node("small",!members.length ? tr("No reports yet. Invite a learner or import a JSON report.") :
    visible.length ? tr("Choose a participant. Stripes - worlds, purple - passed, mint - confirmed.") : tr("No open ones SOS.")));
}
function updateSendButton() {
  const send = $("sendReview");
  if (!send) return;
  send.hidden = !cloudUser || !cloudCrew.has(reviewing);
  const revision = crew[reviewing]?.reply.updated;
  const sent = !reviewDirty && revision && revision===cloudCrew.get(reviewing);
  const sending = sendingReviews.has(reviewing);
  send.disabled = !!(sending || sent || (!reviewDirty && !revision));
  send.textContent = sending ? tr("Sending…") : sent ? `✓ ${tr("Review sent")}` :
    reviewDirty || !revision ? tr("Save and send to learner") : tr("Send saved reply");
}

function showReview(pilot,lesson,scroll=true) {
  reviewDirty = false;
  reviewing = pilot;
  const {report,reply:plan} = crew[pilot];
  const panel = $("review");
  const ids = Object.keys(report.entries);
  const select = node("select");
  select.setAttribute("aria-label",tr("Mission Mission Mission"));
  for (const world of worlds) {
    const group = node("optgroup");
    group.label = world.title;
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
    ids.find(id=>report.entries[id].sos) ?? ids[0] ?? lessons[0].id;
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
    }
    notes.append(node("p",item?.note || tr("No explanation")));
    if (item?.check) notes.append(node("p",checkSummary(item.check)));
    const requested = plan.entries[id]?.request && checkDue(id,item,plan.entries[id]);
    requestCheck.checked = draft ? draft.requestCheck : !!requested;
    if (requested) notes.append(node("b",tr("Captain requested a knowledge check")));
    const game = byId.get(id);
    const prompt = node("details");
    prompt.append(node("summary",tr("Task and question for analysis")),node("p",game.intro),
      node("b",game.discuss ?? tr("Which example will break the wrong decision and why?")),
      node("p",game.win));
    notes.append(prompt);
    if (item) notes.append(node("small",`${item.sos ? "SOS · " : ""}${item.passed ? tr("★ Completed") : tr("Not passed")} · ${tr("Runs")}: ${item.runs} · ${tr("Hints")}: ${item.hints}`));
    if (item?.code!==undefined) notes.append(node("pre",item.code));
    status.value = item?.passed ? review?.status ?? "pending" : "pending";
    status.disabled = !item?.passed;
    assigned.checked = !!review?.assigned;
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
  for (const [title,description,ids] of routesQA) {
    const pending = ids.filter(id=>!report.entries[id]?.passed && !plan.entries[id]?.assigned);
    const button = action(`${title} · +${pending.length}`,()=>{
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
  tools.append(save,discard,action(tr("Save and download reply"),()=>{
    try {
      const packet = saveChanges();
      if (!packet.updated) {
        saved.textContent = tr("Add an assignment or a comment first.");
        return;
      }
      downloadPacket(packet);
    } catch (error) { $("reviewMessage").textContent = error.message; }
  }));
  const sendGroup = node("div");
  sendGroup.className = "sendGroup";
  sendGroup.append(node("small",tr("Sending shares all saved assignments and comments for this learner.")),send);
  editor.append(node("b",tr("Personal expedition")),presets,select,notes,label,checkLabel,status,comment,sendGroup,saved,tools,nextRequest,assignments);
  const details = node("div");
  stats(details,report);
  panel.replaceChildren(node("h2",report.name || report.github || tr("Astronaut")),editor,details,
    action(tr("Delete the local copy"),()=>{
      if (!confirm(tr("Delete this report and saved parsing from the browser?"))) return;
      const next = {...crew};
      delete next[pilot];
      try {
        persistCrew(next);
        for (const game of lessons) reviewDrafts.delete(draftId(pilot,game.id));
        reviewing = undefined;
        showRoster();
      }
      catch (error) { announce(error.message); }
    }));
  for (const button of $("roster").querySelectorAll("button"))
    button.setAttribute("aria-pressed",button.dataset.pilot===pilot);
  updateSendButton();
  if (scroll && lesson) editor.scrollIntoView({block:"start"});
}

function persistCrew(value) {
  localStorage.setItem(crewKey,JSON.stringify(value));
  crew = value;
}
function addReports(packets,plans=new Map(),automatic=false) {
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
  if (!automatic) {
    $("onlySOS").checked = false;
    reviewing = packets[0]?.pilot;
  }
  showRoster(automatic ? $("review").querySelector("select")?.value : undefined);
}
function acceptReply(packet) {
  checkPacket(packet,"reply");
  if (packet.pilot!==journal.pilot) throw new Error(tr("The answer for another astronaut."));
  requireNewer(packet,reply);
  localStorage.setItem(replyKey,JSON.stringify(packet));
  reply = packet;
  if (!$("play").hidden) {
    showMissionReview();
    showCheckNotice();
  }
  showInbox();
  updateOrders();
  if (!$("map").hidden && !$("itinerary").hidden) showItinerary();
  if (!captainMode) stats($("myStats"),journal);
}
function restoreReport(packet) {
  checkPacket(packet,"report");
  if (packet.pilot!==journal.pilot && (cleared.size || Object.keys(journal.entries).length || journal.name))
    throw new Error(tr("The browser already has another profile. To restore, open a clean browser profile."));
  requireNewer(packet,journal);
  const ids = Object.keys(packet.entries).filter(id=>packet.entries[id].passed);
  if ([...cleared].some(id=>!ids.includes(id))) throw new Error(tr("The report does not include missions already completed."));
  if (!confirm(`${tr("Restore the flight log for")} «${packet.name || tr("Astronaut")}» (${ids.length} ${tr("missions completed)? Current log entries will be replaced")}.`)) return false;
  const previous = localStorage.getItem(journalKey);
  localStorage.setItem(journalKey,JSON.stringify(packet));
  try { localStorage.setItem(key,JSON.stringify(ids)); }
  catch (error) { localStorage.setItem(journalKey,previous); throw error; }
  journal = packet;
  ids.forEach(id=>cleared.add(id));
  updateScore();
  openBridge(false);
  return true;
}
function downloadPacket(packet) {
  const link = node("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:"application/json"}));
  link.download = `qa-${packet.type}-${packet.pilot.slice(0,8)}.json`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function pickPackets(mode) {
  const input = $("crewFiles");
  input.multiple = mode==="crew";
  input.value = "";
  input.onchange = async () => {
    try {
      const files = [...input.files];
      if (!files.length) return;
      if (files.reduce((sum,f)=>sum+f.size,0)>5000000) throw new Error(tr("Download no more 5 MB at once."));
      const packets = await Promise.all(files.map(async f=>JSON.parse(await f.text())));
      if (mode==="crew") addReports(packets);
      else if (mode==="reply") acceptReply(packets[0]);
      else if (!restoreReport(packets[0])) return;
      announce(`${tr("Downloaded files")}: ${packets.length}`);
    } catch (error) { announce(`${tr("Import error")}: ${error.message}`); }
  };
  input.click();
}
function openBridge(captain) {
  stopFlight();
  captainMode = captain;
  $("map").hidden = true;
  $("bridge").hidden = false;
  $("pilot").hidden = captain;
  $("inbox").hidden = captain || !reply;
  $("fileExchange").open = location.protocol==="file:";
  $("captain").hidden = !captain;
  $("switchRole").textContent = captain ? tr("Flight log") : tr("Captain’s dashboard");
  $("bridgeTitle").textContent = captain ? tr("Captain’s dashboard") : tr("Flight log");
  $("bridgeTitle").focus();
  announce("");
  if (captain) showRoster();
  else {
    $("alias").value = journal.name;
    showInbox();
    stats($("myStats"),journal);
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
  $("captainLink").onclick = () => openBridge(true);
  $("switchRole").onclick = () => openBridge(!captainMode);
  $("bridgeBack").onclick = showMap;
  $("alias").oninput = () => { journal.name = $("alias").value.trim();saveJournal(); };
  $("downloadLog").onclick = () => downloadPacket(reportFor(journal,$("includeCode").checked));
  $("loadCrew").onclick = () => pickPackets("crew");
  $("onlySOS").onchange = () => showRoster();
  $("readReply").onclick = () => pickPackets("reply");
  $("restoreLog").onclick = () => pickPackets("restore");
  go.addEventListener("click",()=>{
    if (!wonThisVisit && !$("play").hidden && !byId.get(current).commands)
      recordActivity(item=>item.runs++);
  },true);
  $("lessonHint").addEventListener("toggle",()=>{
    if ($("lessonHint").open && !$("play").hidden) recordActivity(item=>item.hints++);
  });
  if (location.protocol!=="file:" && supabaseUrl && publishableKey) {
    initSync();
  }
}
