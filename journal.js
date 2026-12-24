"use strict";

const journalKey = profileKey("qa-evolution:journal:1");
const crewKey = profileKey("qa-evolution:crew:1");
const replyKey = profileKey("qa-evolution:reply:1");
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validCount = n => Number.isSafeInteger(n) && n>=0 && n<=100000000;
const validTime = n => Number.isSafeInteger(n) && n>=0 && n<=8640000000000000;
const validText = (s,max) => typeof s==="string" && s.length<=max;
const isRecord = value => !!value && typeof value==="object" && !Array.isArray(value);

function validSOSAttachment(value) {
  return isRecord(value) && Object.keys(value).length===2 &&
    validText(value.code,20000) && validText(value.error,1000);
}

function sosSnapshot(id) {
  if (!byId.has(id)) return;
  if (id===current) {
    const editor = controls.querySelector(".js-editor textarea");
    if (editor) return {code:editor.value,error:editor.sosError ?? ""};
  }
  try {
    const code = pilotStorage.getItem(profileKey(`qa-evolution:code:${id}`));
    if (code!==null) return {code,error:""};
  } catch (error) { storageError(error); }
}

function displaySOSAttachment(host,snapshot) {
  if (!validSOSAttachment(snapshot)) return;
  const details = node("details");
  details.append(node("summary",tr("SOS snapshot · code and last error")),node("pre",snapshot.code));
  if (snapshot.error) details.append(node("pre",snapshot.error));
  host.append(details);
}

function sosConsent(host,snapshot) {
  host.replaceChildren();
  if (!snapshot) return;
  if (!validSOSAttachment(snapshot)) {
    host.append(node("small",tr("Code exceeds 20,000 characters. Shorten it to attach a snapshot.")));
    return;
  }
  const label = node("label");
  const input = node("input");
  input.type = "checkbox";
  label.append(input,tr("Attach this code and last error to this SOS. Remove secrets first."));
  host.append(label);
  displaySOSAttachment(host,snapshot);
  return ()=>input.checked ? snapshot : undefined;
}

function toggleSOS(entry,snapshot,captain) {
  entry.sos = !entry.sos;
  delete entry.sosAttachment;
  delete entry.sosCaptain;
  if (!entry.sos) delete entry.sosAt;
  else if (snapshot) {
    entry.sosAttachment = snapshot;
    if (captain) entry.sosCaptain = captain;
  }
}

function confirmReport(captain,question) {
  const snapshots = Object.entries(journal.entries).filter(([,item])=>
    item.sos && item.sosAttachment && (!item.sosCaptain || item.sosCaptain===captain));
  const message = [question,`${tr("Captain")}: ${captain}`];
  if (snapshots.length) message.push(tr("SOS snapshot · code and last error"),...snapshots.map(([id])=>lessonName(id)));
  if (!confirm(message.join("\n"))) return false;
  const pending = snapshots.filter(([,item])=>!item.sosCaptain);
  if (pending.length) {
    for (const [,item] of pending) item.sosCaptain = captain;
    if (!saveJournal()) {
      for (const [,item] of pending) delete item.sosCaptain;
      throw new Error($("notice").textContent);
    }
  }
  return true;
}

function checkPacket(data,type) {
  if (!isRecord(data) || data.version!==1 || data.type!==type || typeof data.pilot!=="string" || !uuidPattern.test(data.pilot) ||
      !validTime(data.updated) || !isRecord(data.entries) ||
      (type==="report" && (!validText(data.name,40) ||
        (data.github!==undefined && !validText(data.github,39))))) throw new Error(tr("Unknown file format or version."));
  if (type==="reply" && data.order!==undefined && (!Array.isArray(data.order) ||
    data.order.length>lessons.length || data.order.some(id=>!byId.has(id)) ||
    new Set(data.order).size!==data.order.length)) throw new Error(tr("Incorrect order of the expedition."));
  for (const [id,item] of Object.entries(data.entries)) {
    if (!byId.has(id) || !isRecord(item)) throw new Error(tr("Unknown mission in file."));
    const ok = type==="report"
      ? validCount(item.runs) && validCount(item.hints) && validTime(item.last) && validTime(item.passed) &&
        (item.firstHinted===undefined || (item.passed && typeof item.firstHinted==="boolean")) &&
        (item.revision===undefined || (item.passed && validRevision(item.revision))) &&
        typeof item.sos==="boolean" && (item.sosAt===undefined || validTime(item.sosAt)) && validText(item.note,1200) &&
        (item.sosAttachment===undefined || (item.sos && item.sosAt && validSOSAttachment(item.sosAttachment))) &&
        (item.sosCaptain===undefined || (item.sosAttachment && typeof item.sosCaptain==="string" && uuidPattern.test(item.sosCaptain))) &&
        (item.check===undefined || validCheck(item.check)) &&
        (item.code===undefined || validText(item.code,20000))
      : typeof item.assigned==="boolean" && validText(item.comment,1200) &&
        (item.request===undefined || (validTime(item.request) && item.request>0)) &&
        (item.answeredSOS===undefined || validTime(item.answeredSOS)) &&
        ["pending","understood","approved"].includes(item.status);
    if (!ok) throw new Error(`${tr("Incorrect recording")}: ${id}`);
    if (type==="report" && item.passed) {
      const world = worldAt(id);
      const required = [...(world.requires ?? []),...world.ids.slice(0,world.ids.indexOf(id))];
      if (required.some(dep=>!data.entries[dep]?.passed)) throw new Error(tr("Required missions are missing from the report."));
    }
  }
  return data;
}

function newPacket(type,pilot) {
  return {type,version:1,pilot,updated:0,entries:{}};
}

function newEntry() {
  return {runs:0,hints:0,last:0,passed:0,note:"",sos:false};
}

function reportFor(log,includeCode,captain) {
  const entries = {};
  for (const [id,{runs,hints,last,passed,note,sos,sosAt,code}] of Object.entries(log.entries)) {
    entries[id] = {runs,hints,last,passed,note,sos};
    if (log.entries[id].firstHinted!==undefined) entries[id].firstHinted = log.entries[id].firstHinted;
    if (log.entries[id].check) entries[id].check = {...log.entries[id].check};
    if (sos && sosAt) entries[id].sosAt = sosAt;
    const {sosAttachment,sosCaptain} = log.entries[id];
    if (sos && sosAt && captain && captain===sosCaptain && validSOSAttachment(sosAttachment)) {
      entries[id].sosAttachment = {...sosAttachment};
    }
    if (includeCode && code!==undefined) entries[id].code = code;
  }
  return {...newPacket("report",log.pilot),name:log.name,updated:log.updated,entries};
}

function requireNewer(packet,previous) {
  if (previous && packet.updated<previous.updated) throw new Error(tr("There is already a more recent version. Data unchanged."));
}

function readPacket(key,type) {
  const raw = pilotStorage.getItem(key);
  return raw===null ? null : checkPacket(JSON.parse(raw),type);
}

let journal, reply, crew = {}, wonThisVisit;
function loadJournal() {
  journal = readPacket(journalKey,"report") ?? {...newPacket("report",crypto.randomUUID()),name:""};
  for (const id of cleared) {
    const entry = journal.entries[id] ??= newEntry();
    // 1 marks a completion from before the journal, with no known date.
    if (!entry.passed) entry.passed = 1;
  }
  pilotStorage.setItem(journalKey,JSON.stringify(journal));
  // A tab can close between saving the flight log and saving the star list.
  for (const [id,item] of Object.entries(journal.entries)) {
    if (item.passed) cleared.add(id);
  }
  reply = readPacket(replyKey,"reply");
  if (reply && reply.pilot!==journal.pilot) reply = null;
  const saved = JSON.parse(pilotStorage.getItem(crewKey) ?? "{}");
  if (!isRecord(saved)) throw new Error(tr("I couldn't read the crew list."));
  for (const [id,member] of Object.entries(saved)) {
    if (checkPacket(member.report,"report").pilot!==id || checkPacket(member.reply,"reply").pilot!==id)
      throw new Error(tr("Incorrect participant ID."));
  }
  crew = saved;
}

function saveJournal() {
  journal.updated = Math.max(Date.now(),journal.updated+1);
  scheduleUpload();
  try { pilotStorage.setItem(journalKey,JSON.stringify(journal)); }
  catch (error) { storageError(error); $("notice").textContent = error.message; return false; }
  return true;
}

function recordActivity(edit) {
  if (!journal) return;
  const entry = journal.entries[current] ??= newEntry();
  const {sos,note} = entry;
  entry.last = Date.now();
  edit(entry);
  if (entry.sos && (!sos || note!==entry.note)) entry.sosAt = Math.max(entry.last,journal.updated+1);
  return saveJournal();
}

function recordWin() {
  wonThisVisit = true;
  recordActivity(entry=>{
    if (!entry.passed) {
      entry.firstHinted = entry.hints>0 || !$("hint").hidden;
      entry.passed = Date.now();
    }
    const code = controls.querySelector("textarea")?.value;
    if (code!==undefined) {
      delete entry.code;
      if (code.length<=20000) entry.code = code;
      else $("storage").textContent = tr("The solution is longer 20 000 symbols not included in the report.");
    }
  });
  if (cloudUser && journal) queueTeamProgress();
}

function renderSOS(error="") {
  if (!journal || $("play").hidden) return;
  const active = !!journal.entries[current]?.sos;
  const ask = $("askCaptain");
  ask.classList.toggle("active",active);
  ask.textContent = active ? "● SOS" : "SOS";
  ask.title = activeRoute?.project ? `SOS · ${activeRoute.title}` : active ? tr("SOS · Request active") : tr("SOS · Ask for help");
  ask.setAttribute("aria-label",ask.title);
  let link;
  try { link = subscription(); }
  catch (e) { error = e.message; }
  $("sos").textContent = active ? tr("Close SOS") : link ? tr("Send SOS") : tr("Add SOS to report");
  $("sosHelp").textContent = link
    ? tr("Your captain receives notes and SOS automatically. Only attached snapshots include code.")
    : tr("Describe the problem above. Automatic reports are off. Add SOS, then share the report from your flight log.");
  $("shareSOS").hidden = !!link && !error;
  $("sosStatus").textContent = error || (!active ? "" : !link ? tr("SOS is in your local report. Share it with the captain.")
    : link.sent>=journal.updated ? tr("SOS sent to the captain’s dashboard.") : tr("SOS pending. Waiting for cloud confirmation."));
}

function openNote() {
  renderSOS();
  renderPersonalAttachment();
  $("logNote").showModal();
  $("askCaptain").setAttribute("aria-expanded","true");
  $("reflection").focus();
}

let personalConsent;
function renderPersonalAttachment() {
  const host = $("sosAttachment");
  const item = journal.entries[current];
  personalConsent = undefined;
  host.replaceChildren();
  if (!item?.sos) personalConsent = sosConsent(host,sosSnapshot(current));
  else if (item.sosAttachment) {
    displaySOSAttachment(host,item.sosAttachment);
    host.append(node("small",tr("Close SOS to remove this snapshot. Reopen to attach a new one.")));
  }
}

function startLog(game) {
  wonThisVisit = false;
  $("askCaptain").hidden = !journal;
  $("logNote").hidden = !journal;
  if (!journal) return;
  const entry = journal.entries[game.id];
  $("reflection").value = entry?.note ?? "";
  const log = $("logNote");
  $("askCaptain").onclick = () => {
    if (activeRoute?.project) {
      openProjectChannel(activeRoute);
      return;
    }
    openNote();
  };
  $("askCaptain").setAttribute("aria-controls",activeRoute?.project ? "projectChannel" : "logNote");
  $("noteTitle").textContent = activeRoute?.project ? tr("Personal flight log · Not the project channel") : tr("Flight log · Ask for help (SOS)");
  log.onclose = ()=>{
    personalConsent = undefined;
    $("sosAttachment").replaceChildren();
    $("askCaptain").setAttribute("aria-expanded","false");
  };
  $("shareSOS").onclick = () => {
    log.close();
    openBridge(false,"logAccount");
    announce(location.protocol==="file:" ? tr("Local mode. Progress stays on this device.")
      : tr("Sign in and send the report using your captain’s ID."));
  };
  $("sos").onclick = () => {
    const snapshot = personalConsent?.();
    let captain;
    try { if (snapshot) captain = subscription()?.captain; }
    catch (error) { renderSOS(error.message); return; }
    const saved = recordActivity(item=>toggleSOS(item,snapshot,captain));
    if (log.open) renderPersonalAttachment();
    showMissionReview();
    renderSOS(saved ? "" : $("notice").textContent);
    if (!journal.entries[current].sos && saved && !$("shareSOS").hidden) {
      $("sosStatus").textContent = tr("SOS closed locally. Share the updated report to notify your captain.");
    }
    uploadProgress();
  };
  $("reflection").oninput = () => {
    const saved = recordActivity(item=>item.note=$("reflection").value);
    if (journal.entries[current].sos) showMissionReview();
    renderSOS(saved ? "" : $("notice").textContent);
  };
  renderSOS();
  showMissionReview();
  if (game.commands) controls.querySelector(".cli").addEventListener("click",event=>{
    if (event.target.closest("button") && !wonThisVisit) recordActivity(item=>item.runs++);
  },true);
}
