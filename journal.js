"use strict";

const journalKey = "qa-evolution:journal:1";
const crewKey = "qa-evolution:crew:1";
const replyKey = "qa-evolution:reply:1";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validCount = n => Number.isSafeInteger(n) && n>=0 && n<=100000000;
const validTime = n => Number.isSafeInteger(n) && n>=0 && n<=8640000000000000;
const validText = (s,max) => typeof s==="string" && s.length<=max;
const isRecord = value => !!value && typeof value==="object" && !Array.isArray(value);

function checkPacket(data,type) {
  if (!isRecord(data) || data.version!==1 || data.type!==type || typeof data.pilot!=="string" || !uuidPattern.test(data.pilot) ||
      !validTime(data.updated) || !isRecord(data.entries) ||
      (type==="report" && (!validText(data.name,40) ||
        (data.github!==undefined && !validText(data.github,39))))) throw new Error("Неизвестный формат или версия файла.");
  if (type==="reply" && data.order!==undefined && (!Array.isArray(data.order) ||
    data.order.length>lessons.length || data.order.some(id=>!byId.has(id)) ||
    new Set(data.order).size!==data.order.length)) throw new Error("Некорректный порядок экспедиции.");
  for (const [id,item] of Object.entries(data.entries)) {
    if (!byId.has(id) || !isRecord(item)) throw new Error("Неизвестная миссия в файле.");
    const ok = type==="report"
      ? validCount(item.runs) && validCount(item.hints) && validTime(item.last) && validTime(item.passed) &&
        typeof item.sos==="boolean" && validText(item.note,1200) &&
        (item.code===undefined || validText(item.code,20000))
      : typeof item.assigned==="boolean" && validText(item.comment,1200) &&
        ["pending","understood","approved"].includes(item.status);
    if (!ok) throw new Error(`Некорректная запись: ${id}`);
    if (type==="report" && item.passed) {
      const world = worldAt(id);
      const required = [...(world.requires ?? []),...world.ids.slice(0,world.ids.indexOf(id))];
      if (required.some(dep=>!data.entries[dep]?.passed)) throw new Error("В отчёте пропущены обязательные миссии.");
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

function reportFor(log,includeCode) {
  const entries = {};
  for (const [id,{runs,hints,last,passed,note,sos,code}] of Object.entries(log.entries)) {
    entries[id] = {runs,hints,last,passed,note,sos};
    if (includeCode && code!==undefined) entries[id].code = code;
  }
  return {...newPacket("report",log.pilot),name:log.name,updated:log.updated,entries};
}

function requireNewer(packet,previous) {
  if (previous && packet.updated<previous.updated) throw new Error("Уже есть более свежая версия. Данные не изменены.");
}

function readPacket(key,type) {
  const raw = localStorage.getItem(key);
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
  localStorage.setItem(journalKey,JSON.stringify(journal));
  reply = readPacket(replyKey,"reply");
  if (reply && reply.pilot!==journal.pilot) reply = null;
  const saved = JSON.parse(localStorage.getItem(crewKey) ?? "{}");
  if (!isRecord(saved)) throw new Error("Не удалось прочитать список экипажа.");
  for (const [id,member] of Object.entries(saved)) {
    if (checkPacket(member.report,"report").pilot!==id || checkPacket(member.reply,"reply").pilot!==id)
      throw new Error("Неверный идентификатор участника.");
  }
  crew = saved;
}

function saveJournal() {
  journal.updated = Math.max(Date.now(),journal.updated+1);
  scheduleUpload();
  try { localStorage.setItem(journalKey,JSON.stringify(journal)); }
  catch (error) { storageError(error); $("notice").textContent = error.message; }
}

function recordActivity(edit) {
  if (!journal) return;
  const entry = journal.entries[current] ??= newEntry();
  entry.last = Date.now();
  edit(entry);
  saveJournal();
}

function recordWin() {
  wonThisVisit = true;
  recordActivity(entry=>{
    entry.passed ||= Date.now();
    const code = controls.querySelector("textarea")?.value;
    if (code!==undefined) {
      delete entry.code;
      if (code.length<=20000) entry.code = code;
      else $("storage").textContent = "Решение длиннее 20 000 символов не включено в отчёт.";
    }
  });
}

function startLog(game) {
  wonThisVisit = false;
  $("logNote").hidden = !journal;
  if (!journal) return;
  const entry = journal.entries[game.id];
  $("logNote").open = false;
  $("sos").checked = entry?.sos ?? false;
  $("reflection").value = entry?.note ?? "";
  $("sos").onchange = () => recordActivity(item=>item.sos=$("sos").checked);
  $("reflection").oninput = () => recordActivity(item=>item.note=$("reflection").value);
  if (game.commands) controls.querySelector(".cli").addEventListener("click",event=>{
    if (event.target.closest("button") && !wonThisVisit) recordActivity(item=>item.runs++);
  },true);
}
