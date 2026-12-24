"use strict";

// Only these learner fields can enter a private cloud snapshot. In particular, never
// copy a captain's roster, sharing preferences, session or project conversations.
const privateField = /^(?:journal:1|lab:v4|last|route|map|paint|hull|language|code:[\w-]+)$/;
let profileDB, profileState, profileTimer, profileUpload, profileConflict, cacheFailure;
let cacheWrites = Promise.resolve();
const deviceFields = new Map();
let profileNeedsRefresh = false;
const profileScope = ()=>profileAccount ?? "guest";
const profilePrefix = ()=>profileKey("qa-evolution:");

function openProfileDB() {
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open("qa-evolution",1);
    request.onupgradeneeded = ()=>request.result.createObjectStore("profiles");
    request.onerror = ()=>reject(request.error);
    request.onsuccess = ()=>resolve(request.result);
  });
}

function profileSyncError(error) {
  profileStatus(`${tr("Out of sync")}: ${error.message}`);
  const retry = document.getElementById("retryProfile");
  retry.hidden = false;
  retry.onclick = ()=>syncProfile();
}

function cachedProfile(scope) {
  return new Promise((resolve,reject)=>{
    const request = profileDB.transaction("profiles").objectStore("profiles").get(scope);
    request.onsuccess = ()=>resolve(request.result);
    request.onerror = ()=>reject(request.error);
  });
}

function previousProfile(prefix) {
  const values = {};
  for (let i=0;i<localStorage.length;i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const field = key.slice(prefix.length);
    if (privateField.test(field)) values[field] = localStorage.getItem(key);
  }
  return {values,revision:0,pending:hasPilotWork(values)};
}

function profileStatus(message) {
  for (const id of ["storage","profileStatus"]) {
    const el = document.getElementById(id);
    if (el) el.textContent = message;
  }
}

let profileChannel;
function blockStaleTab(error) {
  cacheFailure = error;
  const banner = document.getElementById("staleTab");
  if (!banner) return;
  banner.querySelector("span").textContent = error.message;
  banner.querySelector("button").onclick = ()=>location.reload();
  banner.hidden = false;
  cancelRun();
  practiceRun?.abort();
  for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
  for (const el of document.querySelectorAll("main button,main input,main select")) el.disabled = true;
  for (const el of document.querySelectorAll("main textarea")) el.readOnly = true;
  document.getElementById("go").disabled = true;
}

async function checkTabVersion() {
  if (cacheFailure) return;
  await cacheWrites;
  const stamp = profileState.stamp;
  try {
    const stored = await cachedProfile(profileScope());
    if (stamp===profileState.stamp && stored?.stamp!==stamp) {
      blockStaleTab(new Error(tr("Profile changed in another tab. Reload before continuing.")));
    }
  } catch (error) { blockStaleTab(error); }
}

function persistProfile() {
  const scope = profileScope();
  const previous = profileState.stamp;
  profileState.stamp = crypto.randomUUID();
  const record = structuredClone(profileState);
  cacheWrites = cacheWrites.then(()=>new Promise((resolve,reject)=>{
    if (cacheFailure) return reject(cacheFailure);
    const tx = profileDB.transaction("profiles","readwrite");
    const store = tx.objectStore("profiles");
    const read = store.get(scope);
    tx.oncomplete = ()=>{
      resolve();
      profileChannel?.postMessage(scope);
    };
    tx.onabort = ()=>reject(tx.error ?? new Error(tr("Profile changed in another tab. Reload before continuing.")));
    read.onsuccess = ()=>{
      if (read.result?.stamp!==previous) tx.abort();
      else store.put(record,scope);
    };
  })).catch(error=>{
    blockStaleTab(error);
    profileStatus(`${tr("Progress storage error")}: ${error.message}`);
  });
  return cacheWrites;
}

function changeProfile(key,value) {
  if (deviceFields.has(key)) {
    if (cacheFailure) throw cacheFailure;
    deviceFields.set(key,value);
    const tx = profileDB.transaction("profiles","readwrite");
    tx.onabort = ()=>profileStatus(`${tr("Progress storage error")}: ${tx.error.message}`);
    tx.objectStore("profiles").put(value,key);
    return;
  }
  const field = key.slice(profilePrefix().length);
  if (!profileState || !key.startsWith(profilePrefix()) || !privateField.test(field)) {
    if (value===null) localStorage.removeItem(key);
    else localStorage.setItem(key,value);
    return;
  }
  if (cacheFailure) throw cacheFailure;
  if ((profileState.values[field] ?? null)===value) return;
  if (value===null) delete profileState.values[field];
  else profileState.values[field] = value;
  profileState.pending = !!profileAccount;
  persistProfile();
  if (profileAccount && !profileConflict) {
    profileStatus(tr("Saving private profile…"));
    clearTimeout(profileTimer);
    profileTimer = setTimeout(syncProfile,1200);
  }
}

const pilotStorage = {
  getItem(key) {
    if (deviceFields.has(key)) return deviceFields.get(key);
    const field = key.slice(profilePrefix().length);
    if (profileState && key.startsWith(profilePrefix()) && privateField.test(field)) {
      return profileState.values[field] ?? null;
    }
    return localStorage.getItem(key);
  },
  setItem(key,value) { changeProfile(key,String(value)); },
  removeItem(key) { changeProfile(key,null); }
};

function profileLog(values) {
  return JSON.parse(values["journal:1"] ?? "null");
}

function hasPilotWork(values) {
  const log = profileLog(values);
  return !!(log?.name || Object.keys(log?.entries ?? {}).length ||
    JSON.parse(values["lab:v4"] ?? "[]").length || Object.keys(values).some(key=>key.startsWith("code:")));
}

function readCloudProfile() {
  return checked(cloudClient.from("qa_profiles").select("revision,snapshot,saved_at")
    .eq("account",profileAccount).maybeSingle());
}

function useCloudProfile(row) {
  if (!row?.snapshot || !profileLog(row.snapshot) ||
      Object.entries(row.snapshot).some(([key,value])=>!privateField.test(key) || typeof value!=="string")) {
    throw new Error(tr("Unknown file format or version."));
  }
  profileState = {values:row.snapshot,revision:row.revision,pending:false,stamp:profileState.stamp};
  profileNeedsRefresh = false;
}

function sameSnapshot(a,b) {
  return Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(k=>a[k]===b[k]);
}

async function legacyAccountLog() {
  const report = await checked(cloudClient.from("qa_reports").select("packet").eq("owner",profileAccount).maybeSingle());
  if (report) return report.packet;
  const member = await checked(cloudClient.from("qa_members").select("pilot,callsign,revision,progress")
    .eq("learner",profileAccount).not("pilot","is",null).order("revision",{ascending:false}).limit(1).maybeSingle());
  if (!member) return null;
  const entries = {};
  for (const [id,{passed,runs,hints,check}] of Object.entries(member.progress)) {
    entries[id] = {passed,runs,hints,last:0,note:"",sos:false};
    if (check) entries[id].check = {...check,passed:check.last===3,request:0};
  }
  return {type:"report",version:1,pilot:member.pilot,name:member.callsign,updated:member.revision,entries};
}

async function prepareProfile() {
  profileDB = await openProfileDB();
  profileState = await cachedProfile(profileScope()) ?? previousProfile(profilePrefix());
  for (const suffix of ["crew:1","reply:1"]) {
    const key = profilePrefix()+suffix;
    deviceFields.set(key,await cachedProfile(key) ?? localStorage.getItem(key));
  }
  if (!profileAccount) return;
  profileNeedsRefresh = true;
  const remote = await readCloudProfile();
  if (remote) {
    if (profileState.revision!==remote.revision &&
        (!profileState.pending || sameSnapshot(remote.snapshot,profileState.values))) {
      useCloudProfile(remote);
      // Commit only after the course has validated the journal in loadJournal().
      return true;
    }
    else if (remote.revision!==profileState.revision) profileConflict = remote;
    profileNeedsRefresh = false;
    return;
  }
  if (profileState.revision) throw new Error(tr("Cloud profile unavailable."));
  // Preserve the original pilot ID when upgrading an existing mentoring account.
  const report = await legacyAccountLog();
  const local = profileLog(profileState.values);
  if (report && !hasPilotWork(profileState.values)) {
    profileState.values["journal:1"] = JSON.stringify(report);
  } else if (report && (report.pilot!==local?.pilot || report.updated>local.updated)) {
    profileConflict = {revision:0,snapshot:{"journal:1":JSON.stringify(report)}};
  }
  if (!report && !hasPilotWork(profileState.values)) {
    const guest = await cachedProfile("guest") ?? previousProfile("qa-evolution:");
    if (hasPilotWork(guest.values) && confirm(tr("Copy this browser’s guest progress, notes and code to your private account?"))) {
      profileState.values = {...guest.values};
      const log = profileLog(guest.values);
      if (log) {
        log.pilot = crypto.randomUUID();
        profileState.values["journal:1"] = JSON.stringify(log);
      }
    }
  }
  profileState.pending = true;
  profileNeedsRefresh = false;
}

function showProfileConflict() {
  const panel = document.getElementById("profileConflict");
  panel.hidden = false;
  profileStatus(tr("Two devices have different changes."));
  const current = profileConflict;
  for (const [id,values] of [["cloudSummary",current.snapshot],["localSummary",profileState.values]]) {
    const log = profileLog(values);
    const count = Object.values(log.entries).filter(item=>item.passed).length;
    document.getElementById(id).textContent = `★ ${count} · ${when(log.updated)}`;
  }
  document.getElementById("keepCloud").onclick = async()=>{
    if (!confirm(tr("Replace this device’s changes with the cloud version?"))) return;
    try {
      checkPacket(profileLog(current.snapshot),"report");
      useCloudProfile(current);
      profileState.pending = !current.revision;
      await persistProfile();
      if (!cacheFailure) location.reload();
    } catch (error) { profileStatus(`${tr("Out of sync")}: ${error.message}`); }
  };
  document.getElementById("keepLocal").onclick = ()=>{
    if (!confirm(tr("Replace the cloud version with this device’s changes?"))) return;
    profileState.revision = current.revision;
    profileState.pending = true;
    profileNeedsRefresh = false;
    profileConflict = undefined;
    panel.hidden = true;
    persistProfile();
    syncProfile();
  };
}

async function flushProfile() {
  await cacheWrites;
  if (cacheFailure || cloudUser?.id!==profileAccount) return;
  if (profileNeedsRefresh) {
    const latest = await readCloudProfile();
    if (latest && latest.revision!==profileState.revision) {
      if (!profileState.pending) {
        checkPacket(profileLog(latest.snapshot),"report");
        useCloudProfile(latest);
        await persistProfile();
        if (!cacheFailure) location.reload();
        return;
      }
      profileConflict = latest;
      showProfileConflict();
      return;
    }
    if (!latest && profileState.revision) throw new Error(tr("Cloud profile unavailable."));
    profileNeedsRefresh = false;
    if (!profileState.pending) profileStatus(tr("Private profile synced"));
  }
  if (!profileState.pending) return;
  const {revision,stamp,values} = profileState;
  const content = {...values};
  checkPacket(profileLog(content),"report");
  // The server also counts JSONB formatting overhead. Never trim the local outbox.
  if (new Blob([JSON.stringify(content)]).size>1048576) {
    throw new Error(tr("Private profile exceeds 1 MiB. Shorten drafts or notes to sync."));
  }
  const saved = await checked(cloudClient.rpc("qa_save_profile",{owner_id:profileAccount,expected:revision,content}));
  if (cloudUser?.id!==profileAccount) return;
  if (saved===null) {
    const latest = await readCloudProfile();
    if (!latest) throw new Error(tr("Cloud profile unavailable."));
    // A lost response can leave an already committed snapshot in the local outbox.
    if (!sameSnapshot(latest.snapshot,content)) {
      profileConflict = latest;
      showProfileConflict();
      return;
    }
    profileState.revision = latest.revision;
  } else profileState.revision = saved;
  profileState.pending = stamp!==profileState.stamp;
  await persistProfile();
  if (cacheFailure) return;
  if (profileState.pending) profileTimer = setTimeout(syncProfile,1200);
  else profileStatus(tr("Private profile synced"));
}

function syncProfile() {
  if (!profileAccount || !profileState || profileConflict || cacheFailure) return;
  if (profileUpload) return profileUpload;
  document.getElementById("retryProfile").hidden = true;
  profileUpload = flushProfile().catch(profileSyncError).finally(()=>{ profileUpload = undefined; });
  return profileUpload;
}

async function refreshPrivateProfile() {
  if (!profileAccount || !profileState || profileConflict || profileUpload || cacheFailure ||
      document.hidden || !navigator.onLine || cloudUser?.id!==profileAccount) return;
  if (profileState.pending || profileNeedsRefresh) return syncProfile();
  const idle = ()=>!$("map").hidden && !document.querySelector("dialog[open]") &&
    !profileState.pending && !profileUpload && !profileConflict && !cacheFailure && cloudUser?.id===profileAccount;
  if (!idle()) return;
  try {
    const row = await checked(cloudClient.from("qa_profiles").select("revision").eq("account",profileAccount).single());
    if (!idle()) return;
    if (row.revision===profileState.revision) {
      if (!document.getElementById("retryProfile").hidden) {
        document.getElementById("retryProfile").hidden = true;
        profileStatus(tr("Private profile synced"));
      }
      return;
    }
    const latest = await readCloudProfile();
    if (!idle()) return;
    checkPacket(profileLog(latest.snapshot),"report");
    useCloudProfile(latest);
    await persistProfile();
    if (!cacheFailure) location.reload();
  } catch (error) {
    profileNeedsRefresh = true;
    profileSyncError(error);
  }
}

function startProfileSync(restored) {
  if (!profileState || !journal) return;
  if (typeof BroadcastChannel!=="undefined") {
    profileChannel = new BroadcastChannel("automation-lab:profile");
    profileChannel.onmessage = ({data})=>{ if (data===profileScope()) checkTabVersion(); };
  }
  window.addEventListener("focus",checkTabVersion);
  window.addEventListener("pageshow",checkTabVersion);
  if (restored || !profileState.stamp || (profileState.pending && !profileState.revision)) persistProfile();
  if (!profileAccount) return;
  if (profileConflict) showProfileConflict();
  else if (profileState.pending || profileNeedsRefresh) syncProfile();
  else profileStatus(tr("Private profile synced"));
  window.addEventListener("online",refreshPrivateProfile);
  document.addEventListener("visibilitychange",()=>document.hidden ? syncProfile() : refreshPrivateProfile());
  setInterval(refreshPrivateProfile,30000);
}
