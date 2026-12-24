"use strict";

// Never fall back to production on a file, preview deployment or development server.
function cloudSettings(location) {
  if (location?.origin==="https://maksim-parcheuski.github.io" && location.pathname?.startsWith("/automation-lab/")) {
    return ["https://cnzzikzkwicqobjsrxsz.supabase.co","sb_publishable_x3wvaLGlZ4lbfMgVVvsm-g_l-1ti0HY"];
  }
  if (["http://localhost:8000","http://127.0.0.1:8000"].includes(location?.origin)) {
    try {
      const key = localStorage.getItem("qa-evolution:local-publishable-key");
      if (key?.startsWith("sb_publishable_")) return ["http://127.0.0.1:54321",key];
    } catch { /* Storage blocked: remain offline. */ }
  }
  return ["",""];
}
const [supabaseUrl,publishableKey] = cloudSettings(globalThis.location);
let cloudClient, cloudUser;
let profileAccount, watchingAuth = false;

// The namespace stays fixed until reload, including during sign-out and late writes.
function profileKey(key) {
  return profileAccount ? `qa-evolution:account:${profileAccount}:${key}` : key;
}

function useSession(session) {
  if (session?.user.id!==profileAccount) {
    cloudUser = undefined;
    clearTimeout(uploadTimer);
    document.body.hidden = true;
    location.reload();
    return false;
  }
  cloudUser = session?.user;
  return true;
}
// Pilot ID -> latest reply revision confirmed by the cloud.
const cloudCrew = new Map();
const crewRevisions = new Map();
const sendingReviews = new Set();
const invitationKey = "qa-evolution:invitation";
const returnKey = "qa-evolution:return";
let uploadTimer, uploading, sharingReport, revoking, refreshing, invitation;

function githubName(user) {
  const login = user?.user_metadata?.user_name ?? user?.user_metadata?.preferred_username;
  return typeof login==="string" && /^[a-z0-9-]{1,39}$/i.test(login) ? login : "";
}

function githubAvatar(login) {
  if (!/^[a-z0-9-]{1,39}$/i.test(login ?? "")) return;
  const avatar = node("img");
  avatar.className = "crewAvatar";
  avatar.alt = `@${login}`;
  avatar.referrerPolicy = "no-referrer";
  avatar.src = `https://github.com/${login}.png?size=80`;
  avatar.onerror = () => avatar.remove();
  return avatar;
}

function reportChanges(before,after) {
  const changes = [];
  for (const [id,item] of Object.entries(after.entries)) {
    const old = before?.entries[id];
    if (item.sos && (!old?.sos || item.note!==old.note || item.sosAt!==old.sosAt)) changes.push(`SOS · ${lessonName(id)}`);
    if (before && item.passed && !old?.passed) changes.push(`★ ${tr("Completed")} · ${lessonName(id)}`);
    if (item.check?.attempts>(old?.check?.attempts ?? 0)) changes.push(`${tr("Knowledge check")} · ${lessonName(id)} · ${item.check.last}/3`);
  }
  if (!before) changes.unshift(tr("New member"));
  return changes.map(text=>`${after.name || after.github || after.pilot.slice(0,6)}: ${text}`);
}

function syncKey() {
  return `qa-evolution:sync:${cloudUser.id}:${journal.pilot}`;
}
function subscription() {
  if (!cloudUser) return;
  const value = JSON.parse(localStorage.getItem(syncKey()));
  if (value && (!uuidPattern.test(value.captain) || !validTime(value.sent))) throw new Error(tr("Check your report sharing settings."));
  return value;
}
function syncStatus(text) {
  $("syncState").textContent = text;
  if ($("cloudStatus")) $("cloudStatus").textContent = text;
}
function scheduleUpload() {
  clearTimeout(uploadTimer);
  if (!cloudUser) return;
  uploadTimer = setTimeout(uploadProgress,1600);
}
async function sendProgress(captain,manualPacket) {
  const owner = cloudUser.id;
  const packet = manualPacket ?? reportFor(journal,false,captain);
  packet.github = githubName(cloudUser);
  const reports = cloudClient.from("qa_reports");
  if (!manualPacket) {
    const row = await checked(reports.update({packet}).eq("owner",owner).eq("pilot",packet.pilot)
      .eq("captain",captain).select("pilot").maybeSingle());
    if (!row) {
      if (cloudUser?.id===owner && subscription()?.captain===captain) {
        localStorage.removeItem(syncKey());
        if (!$("bridge").hidden && !captainMode) renderCloud();
      }
      throw new Error(tr("Access withdrawn. Check the log connection."));
    }
  } else await checked(reports.upsert({pilot:packet.pilot,owner,captain,packet}));
  return packet.updated;
}
async function shareReport(captain,includeCode,enable=false) {
  if (sharingReport || revoking) throw new Error(tr("Wait for the current sharing operation to finish."));
  const key = syncKey();
  const packet = reportFor(journal,includeCode,captain);
  const send = async()=>{
    if (uploading) await Promise.allSettled([uploading]);
    if (!cloudUser || syncKey()!==key) throw new Error(tr("Update postponed."));
    const sent = await sendProgress(captain,packet);
    if (!cloudUser || syncKey()!==key) throw new Error(tr("Update postponed."));
    if (enable || subscription()?.captain===captain) {
      localStorage.setItem(key,JSON.stringify({captain,sent}));
      if (journal.updated>sent) scheduleUpload();
    }
  };
  sharingReport = send();
  try { await sharingReport; }
  finally { sharingReport = undefined; }
}

async function uploadProgress() {
  if (!cloudUser || uploading || sharingReport) return;
  const key = syncKey();
  try {
    const link = subscription();
    if (!link || journal.updated<=link.sent) return;
    syncStatus(tr("Saving progress…"));
    uploading = sendProgress(link.captain);
    const sent = await uploading;
    if (!cloudUser || syncKey()!==key || subscription()?.captain!==link.captain) return;
    localStorage.setItem(key,JSON.stringify({...link,sent}));
    syncStatus(`☁ ${tr("Saved")} · ${new Date().toLocaleTimeString(language)}`);
    renderSOS();
    if (journal.updated>sent) scheduleUpload();
  } catch (error) {
    if (!cloudUser || syncKey()!==key) return;
    const message = `${tr("Out of sync")}: ${error.message}`;
    syncStatus(message);
    renderSOS(message);
  }
  finally { uploading = undefined; }
}

async function crewChanges(uid) {
  const tables = ["qa_reports","qa_replies"];
  const [reports,replies] = await Promise.all(tables.map(table=>readPages(options=>
    cloudClient.from(table).select("pilot,sync_revision",options).eq("captain",uid),["pilot"])));
  const versions = new Map(replies.map(row=>[row.pilot,row.sync_revision]));
  const changed = reports.filter(({pilot,sync_revision})=>{
    const known = crewRevisions.get(pilot);
    return !known || known.member!==crew[pilot] || known.report!==sync_revision || known.reply!==versions.get(pilot);
  });
  const [rows,plans] = await Promise.all(tables.map(async table=>{
    const packets = [];
    for (let i=0;i<changed.length;i+=50) {
      if (cloudUser?.id!==uid) throw new Error(tr("Update postponed."));
      const ids = changed.slice(i,i+50).map(row=>row.pilot);
      packets.push(...await readPages(options=>cloudClient.from(table).select("pilot,packet,sync_revision",options)
        .eq("captain",uid).in("pilot",ids),["pilot"]));
    }
    return packets;
  }));
  return {reports,rows,plans};
}

async function refreshCrew() {
  if (refreshing || !cloudUser || !captainMode || $("bridge").hidden) return;
  if (reviewDirty) return tr("Save your review before refreshing.");
  refreshing = true;
  const uid = cloudUser.id;
  try {
    const {reports,rows,plans} = await crewChanges(uid);
    if (uid!==cloudUser?.id || !captainMode || $("bridge").hidden || reviewDirty) return tr("Update postponed.");
    const saved = new Map(plans.map(({pilot,packet})=>{
      if (checkPacket(packet,"reply").pilot!==pilot) throw new Error(tr("The reply does not match the pilot ID."));
      return [pilot,packet];
    }));
    const changes = [];
    const imported = [];
    const errors = [];
    const invalid = new Set();
    for (const {pilot,packet} of rows) {
      try {
        if (checkPacket(packet,"report").pilot!==pilot) throw new Error(tr("The report does not match the pilot ID."));
        const old = crew[pilot];
        requireNewer(packet,old?.report);
        if (old?.report.updated===packet.updated && !(saved.get(pilot)?.updated>old.reply.updated) &&
          Object.keys(packet.entries).every(id=>packet.entries[id].code===old.report.entries[id]?.code)) continue;
        changes.push(...reportChanges(old?.report,packet));
        imported.push(packet);
      } catch (error) {
        invalid.add(pilot);
        errors.push(`${pilot.slice(0,6)}: ${error.message}`);
      }
    }
    const active = new Set(reports.map(row=>row.pilot));
    const fetched = new Set(rows.map(row=>row.pilot));
    for (const pilot of cloudCrew.keys()) {
      if (!active.has(pilot) || invalid.has(pilot) || (!fetched.has(pilot) && !crew[pilot])) {
        cloudCrew.delete(pilot);
        crewRevisions.delete(pilot);
      }
    }
    if (imported.length) addReports(imported,saved);
    const versions = new Map(plans.map(row=>[row.pilot,row.sync_revision]));
    for (const {pilot,sync_revision} of rows) {
      if (invalid.has(pilot)) continue;
      cloudCrew.set(pilot,saved.get(pilot)?.updated ?? 0);
      crewRevisions.set(pilot,{report:sync_revision,reply:versions.get(pilot),member:crew[pilot]});
    }
    updateSendButton();
    if (changes.length) {
      const news = $("crewNews");
      news.hidden = false;
      news.prepend(...changes.slice(0,20).map(text=>node("p",text)));
      while (news.childElementCount>20) news.lastChild.remove();
    }
    const message = `${tr("Crew")} · ${reports.length} · ${new Date().toLocaleTimeString(language)}`;
    if (errors.length) throw new Error(errors.join("; "));
    $("cloudStatus").textContent = message;
    return message;
  } finally { refreshing = false; }
}

let crewCardVisible;
async function updateCrewPresence() {
  if (crewCardVisible===undefined) {
    const shared = await checked(cloudClient.rpc("qa_crew_card",{cmd:"status",card:{pilot:journal.pilot}}));
    crewCardVisible ??= shared;
  }
  if (crewCardVisible && cloudUser) {
    const active = await checked(cloudClient.rpc("qa_crew_card",{cmd:"ping",card:crewCardData()}));
    if (!active) crewCardVisible = false;
  }
}

function pollCrew() {
  if (document.hidden || !navigator.onLine || !cloudUser) return;
  updateCrewPresence().catch(error=>syncStatus(`${tr("Crew")}: ${error.message}`));
  queueTeamProgress(true);
  if (captainMode && !$("bridge").hidden) {
    refreshCrew().catch(error=>announce(`${tr("Update error")}: ${error.message}`));
  } else if (!$("map").hidden || !$("bridge").hidden || !$("play").hidden) {
    fetchReview(true).catch(error=>syncStatus(`${tr("Could not load feedback")}: ${error.message}`));
  }
}
async function sendReview(packet) {
  const {pilot} = packet;
  if (!cloudUser || !cloudCrew.has(pilot)) throw new Error(tr("Refresh the crew list and select a learner."));
  if (!packet.updated) throw new Error(tr("Save your review first."));
  const captain = cloudUser.id;
  await checked(cloudClient.from("qa_replies").upsert({pilot,captain,packet}));
  if (cloudUser?.id===captain && cloudCrew.has(pilot)) cloudCrew.set(pilot,packet.updated);
}

async function fetchReview(automatic=false) {
  const owner = cloudUser.id;
  const pilot = journal.pilot;
  let query = cloudClient.from("qa_replies").select("packet").eq("pilot",pilot);
  if (automatic && reply) query = query.gt("packet->updated",reply.updated);
  const row = await checked(query.maybeSingle());
  if (owner!==cloudUser?.id || pilot!==journal.pilot) return;
  if (!row) return tr("No new feedback yet.");
  if (automatic && reply && row.packet.updated<=reply.updated) return;
  acceptReply(row.packet);
  if (automatic) {
    if (!$("bridge").hidden && !captainMode) announce(`✦ ${tr("New reply")} · ${tr("Captain’s feedback")}`);
  }
  return tr("Feedback received.");
}
function initSync() {
  try {
    const url = new URL(location.href);
    const id = new URLSearchParams(url.hash.slice(1)).get("invite");
    if (id!==null) {
      if (!uuidPattern.test(id)) throw new Error(tr("Invalid invitation link."));
      sessionStorage.setItem(invitationKey,id);
      url.hash = "";
      history.replaceState(null,"",url);
    }
    invitation = sessionStorage.getItem(invitationKey);
    $("invitePrompt").hidden = !invitation;
    $("invitePrompt").onclick = () => openBridge(false,"logAccount");
    const resume = sessionStorage.getItem(returnKey);
    sessionStorage.removeItem(returnKey);
    connectCloud().then(ready=>{
      if (!ready) return;
      if ((invitation || resume) && !$("map").hidden) openBridge(!invitation && resume==="captain","logAccount");
      else if (!$("bridge").hidden) renderCloud();
      scheduleUpload();
      if (!$("map").hidden) pollCrew();
    }).catch(error=>syncStatus(`${tr("Cloud")}: ${error.message}`));
    setInterval(()=>{
      pollCrew();
      uploadProgress();
      if (!document.hidden && navigator.onLine && cloudUser && !isLanguageOwner(cloudUser)) updateLanguageAccess(cloudUser);
    },30000);
    window.addEventListener("online",()=>{ pollCrew();uploadProgress(); });
    document.addEventListener("visibilitychange",()=>{ if (document.hidden) uploadProgress(); else pollCrew(); });
  } catch (error) { storageError(error); }
}

async function createCloudClient() {
  if (!supabaseUrl || !publishableKey) throw new Error(tr("Set the Supabase project URL and publishable key."));
  if (location.protocol==="file:") throw new Error(tr("To enter, open the application through HTTPS or localhost."));
  await new Promise((resolve,reject)=>{
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js";
    script.integrity = "sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7";
    script.crossOrigin = "anonymous";
    const timer = setTimeout(fail,4000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      reject(new Error(tr("Could not load the Supabase client.")));
    }
    script.onload = ()=>{ clearTimeout(timer); resolve(); };
    script.onerror = fail;
    document.head.append(script);
  });
  return window.supabase.createClient(supabaseUrl,publishableKey,{auth:{flowType:"pkce"}});
}

async function connectCloud() {
  cloudClient ??= await createCloudClient();
  if (!watchingAuth) {
    watchingAuth = true;
    cloudClient.auth.onAuthStateChange((event,session)=>{
      if (!useSession(session)) return;
      if (event==="INITIAL_SESSION" || event==="USER_UPDATED" || event==="TOKEN_REFRESHED") {
        setTimeout(()=>updateLanguageAccess(cloudUser),0);
      }
    });
  }
  const {session} = await checked(cloudClient.auth.getSession());
  if (!useSession(session)) return false;
  $("orbitLink").hidden = !cloudUser;
  return true;
}

function cloudAction(label,run) {
  return action(label,async event=>{
    const button = event.currentTarget;
    button.disabled = true;
    announce(tr("Connecting…"));
    try {
      const message = await run();
      if (message) announce(message);
    } catch (error) { announce(`${tr("Communication error")}: ${error.message}`); }
    finally { button.disabled = false; }
  });
}

async function checked(query) {
  const {data,error} = await query;
  if (error) throw error;
  return data;
}

// Supabase can cap a response below our requested page size.
async function readPages(select,order) {
  const rows = [];
  const uid = cloudUser?.id;
  let total;
  do {
    let query = select(rows.length ? {} : {count:"exact"});
    for (const column of order) query = query.order(column);
    const {data,count,error} = await query.range(rows.length,rows.length+99);
    if (error) throw error;
    if (uid!==cloudUser?.id) throw new Error(tr("Update postponed."));
    total ??= count;
    if (total==null || (!data.length && rows.length<total)) throw new Error(tr("List changed. Refresh to try again."));
    rows.push(...data);
  } while (rows.length<total);
  return rows;
}

function languageMembers(reports,grants) {
  const members = new Map(grants.map(({user_id})=>[user_id,{id:user_id,name:"",login:"",allowed:true}]));
  for (const {owner,name,login} of reports) {
    members.set(owner,{id:owner,name:name?.trim() || "",login:login ? `@${login}` : "",allowed:members.has(owner)});
  }
  return [...members.values()].sort((a,b)=>Number(b.allowed)-Number(a.allowed) ||
    (a.login || a.name || a.id).localeCompare(b.login || b.name || b.id));
}

function languageAccessPanel(uid) {
  const panel = node("details");
  const body = node("div");
  body.className = "accessBody";
  const search = node("input");
  search.type = "search";
  search.placeholder = tr("Search by GitHub login, call sign or ID");
  search.setAttribute("aria-label",search.placeholder);
  const manual = node("details");
  const input = node("input");
  input.placeholder = tr("User ID from the flight log");
  input.setAttribute("aria-label",input.placeholder);
  const list = node("div");
  list.className = "accessList";
  const status = node("div");
  status.setAttribute("role","status");
  const load = action(tr("Refresh access list"),()=>run(refresh,status));
  const manualStatus = node("div");
  manualStatus.setAttribute("role","status");
  const add = action(tr("Grant access"),()=>change(input.value.trim().toLowerCase(),false,manualStatus));
  const grants = () => cloudClient.from("qa_russian_access");
  let members = [];
  let busy = false;
  async function run(task,message) {
    if (busy || uid!==cloudUser?.id) return;
    busy = true;
    for (const control of body.querySelectorAll("button,input")) control.disabled = true;
    message.textContent = tr("Connecting…");
    try {
      message.textContent = await task();
    } catch (error) {
      message.textContent = error.code==="23505" ? tr("Access already granted.") :
        error.code==="23503" ? tr("Account not found. Use the account ID, not the pilot ID.") :
        `${tr("Communication error")}: ${error.message}`;
    } finally {
      busy = false;
      for (const control of body.querySelectorAll("button,input")) control.disabled = false;
    }
  }
  function render() {
    const query = search.value.trim().toLowerCase();
    list.replaceChildren();
    for (const member of members) {
      const {id,login,name,allowed} = member;
      if (![login,name,id].some(value=>value.toLowerCase().includes(query))) continue;
      const row = node("div");
      row.className = "accessRow";
      const info = node("div");
      info.append(node("b",[login,name].filter(Boolean).join(" · ") || tr("Account and ID")),node("small",id));
      const message = node("div");
      message.setAttribute("role","status");
      const button = action("",()=>change(id,member.allowed,message,button));
      updateButton(button,allowed,login || name || id);
      row.append(info,button,message);
      list.append(row);
    }
    if (!list.childElementCount) list.append(node("small",query ? tr("No matches.") : tr("No shared reports or grants yet.")));
  }
  function updateButton(button,allowed,label) {
    button.textContent = allowed ? tr("Revoke access") : tr("Grant access");
    button.setAttribute("aria-label",`${button.textContent} · ${label}`);
    button.className = allowed ? "" : "primaryCrew";
  }
  function change(id,allowed,message,button) {
    return run(async()=>{
      if (!uuidPattern.test(id) || id===uid) return tr("Enter another user's account ID.");
      const member = members.find(m=>m.id===id);
      if (!button && member?.allowed) return tr("Access already granted.");
      const query = allowed ? grants().delete().eq("user_id",id) : grants().insert({user_id:id});
      const row = await checked(query.select("user_id").single());
      if (row?.user_id!==id) throw new Error(tr("Could not confirm the access change."));
      if (member) member.allowed = !allowed;
      else members.push({id,login:"",name:"",allowed:true});
      if (button) updateButton(button,!allowed,member.login || member.name || id);
      else {
        input.value = "";
        render();
      }
      return allowed ? tr("Language access revoked.") : tr("Access granted. The language menu updates within 30 seconds while the app is open.");
    },message);
  }
  async function refresh() {
    const [reports,rows] = await Promise.all([
      readPages(options=>cloudClient.from("qa_reports").select("owner,name:packet->>name,login:packet->>github",options).eq("captain",uid),["owner"]),
      readPages(options=>grants().select("user_id",options),["user_id"])
    ]);
    members = languageMembers(reports,rows);
    render();
    return "";
  }
  search.oninput = render;
  const tools = node("div");
  tools.className = "accessTools";
  tools.append(search,load);
  manual.append(node("summary",tr("Add by account ID")),input,add,manualStatus);
  body.append(node("small",tr("Names come from shared reports. Verify the account ID before granting access.")),tools,status,list,manual);
  panel.append(node("summary",tr("Russian language access")),body);
  panel.ontoggle = () => { if (panel.open) load.click(); };
  return panel;
}

function renderCloud() {
  const el = $("cloud");
  $("teamStation").hidden = !cloudUser || !captainMode;
  $("teamSignIn").hidden = !!cloudUser;
  $("myTeams").hidden = !cloudUser || captainMode;
  $("teamDeck").replaceChildren();
  $("myTeams").replaceChildren();
  if (!$("myTeams").hidden) renderTeams(false);
  if (!$("teamDeck").hidden) selectStation($("teamStation").hidden ? "crewDeck" : "teamDeck");
  const manageAccess = captainMode && isLanguageOwner(cloudUser);
  $("accessStation").hidden = !manageAccess;
  $("accessDeck").replaceChildren();
  if (manageAccess) {
    const access = languageAccessPanel(cloudUser.id);
    $("accessDeck").append(access);
    access.open = !$("accessDeck").hidden;
  } else if (!$("accessDeck").hidden) selectStation("crewDeck");
  $("crewNews").hidden = !captainMode || !$("crewNews").childElementCount;
  el.replaceChildren();
  if (location.protocol==="file:" || (!supabaseUrl && !publishableKey)) {
    el.append(node("small",tr("Local mode. Progress stays on this device.")));
    return;
  }
  el.className = "console";
  if (invitation && !captainMode) {
    el.append(node("b",tr("✦ Crew invitation")),node("span",`ID ${tr("of the captain")}: ${invitation}. ${tr("Check")} ID ${tr("with your mentor. Nothing is sent to the new captain until you accept")}.`),
      action(tr("Reject the invitation"),clearInvitation));
  }
  if (!cloudUser) {
    el.append(node("small",tr("Sign in to sync your private progress and code across devices. Sharing with a captain is optional.")));
    el.append(cloudAction(tr("Sign in with GitHub"),async()=>{
      if (!await connectCloud()) return;
      if (!cloudUser) {
        sessionStorage.setItem(returnKey,captainMode ? "captain" : "pilot");
        await checked(cloudClient.auth.signInWithOAuth({provider:"github",options:{redirectTo:location.origin+location.pathname}}));
      }
      renderCloud();
      return cloudUser ? tr("Connected.") : tr("Transition to GitHub…");
    }));
    return;
  }
  const uid = cloudUser.id;
  const reports = () => cloudClient.from("qa_reports");
  const profile = node("div",githubName(cloudUser) ? `@${githubName(cloudUser)}` : "GitHub");
  const avatar = githubAvatar(githubName(cloudUser));
  if (avatar) profile.prepend(avatar);
  const status = node("small",$("syncState").textContent);
  status.id = "cloudStatus";
  const account = node("details");
  account.append(node("summary",tr("Account and ID")),node("span",`${tr("My")} ID: ${uid}`),
    cloudAction(tr("Copy my ID"),async()=>{
      await navigator.clipboard.writeText(uid);
      return tr("ID copied.");
    }),node("small",tr("Signing out does not delete local data on this device.")),
    cloudAction(tr("Sign out"),async()=>{
      await checked(cloudClient.auth.signOut());
      return tr("Signed out.");
    }));
  el.append(profile,status);
  if (captainMode) {
    const link = node("input");
    link.readOnly = true;
    link.setAttribute("aria-label",tr("Invitation link"));
    link.value = `${location.origin}${location.pathname}#invite=${uid}`;
    const copy = cloudAction(tr("Copy invitation link"),async()=>{
      await navigator.clipboard.writeText(link.value);
      return tr("Link copied.");
    });
    copy.className = "primaryCrew";
    const tools = node("div");
    tools.className = "crewLinks";
    tools.append(copy,cloudAction(tr("Refresh crew"),refreshCrew));
    account.append(node("b",tr("Invitation link")),link,
      node("small",tr("The dashboard refreshes every 30 seconds. When editing, the update is suspended.")),
      action(tr("Clear notifications"),()=>{ $("crewNews").replaceChildren();$("crewNews").hidden = true; }));
    el.append(tools,account);
    setTimeout(pollCrew,0);
    return;
  }
  const mentor = node("input");
  mentor.placeholder = tr("Captain ID");
  mentor.setAttribute("aria-label",tr("ID of the captain"));
  const link = subscription();
  if (link) el.append(node("b",`☁ ${tr("Automatic captain reports enabled")}`));
  mentor.value = link?.captain ?? invitation ?? "";
  if (link && invitation && invitation!==link.captain) {
    el.append(node("small",tr("Already connected to another captain. This invitation has not changed who receives your reports.")));
  }
  mentor.readOnly = !!invitation || !!link;
  const settings = node("details");
  settings.append(node("summary",tr("Sharing with your captain")));
  if (link) settings.append(node("small",`${tr("Captain")}: ${link.captain}`));
  const auto = cloudAction(link ? tr("Stop automatic reports") : invitation ? tr("Join crew and send automatic reports") : tr("Send reports automatically"),async()=>{
      const key = syncKey();
      if (link) {
        if (sharingReport || revoking) throw new Error(tr("Wait for the current sharing operation to finish."));
        localStorage.removeItem(key);
        syncStatus("");
        renderCloud();
        return tr("Automatic reports are off. The captain retains data already shared.");
      }
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error(tr("Enter a captain ID different from your own."));
      if (!confirmReport(captain,tr("Automatically share progress, notes, GitHub login and SOS with this captain?"))) return tr("Sharing cancelled.");
      await shareReport(captain,false,true);
      syncStatus(tr("☁ Automatic reports enabled"));
      clearInvitation();
      scheduleUpload();
      return tr("Progress shared. Automatic reports are on.");
    });
  const sharing = link ? settings : el;
  if (!link && !invitation) el.append(node("small",tr("Open your captain’s invitation link or enter their ID below.")),mentor);
  sharing.append(node("small",tr("Reports include your GitHub login, call sign, progress, questions and SOS. Only attached SOS snapshots include code automatically.")));
  if (!link) auto.className = "primaryCrew";
  const include = node("label");
  const includeCode = node("input");
  includeCode.type = "checkbox";
  include.append(includeCode,tr("Include the latest passing solutions from the editor"));
  sharing.append(auto,include,cloudAction(tr("Send report once"),async()=>{
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error(tr("Check the captain ID."));
      if (!confirmReport(captain,includeCode.checked ? tr("Send report with passing solutions?") : tr("Send report without passing solutions?"))) return tr("Sharing cancelled.");
      await shareReport(captain,includeCode.checked);
      includeCode.checked = false;
      if (invitation===captain) clearInvitation();
      return tr("Report sent.");
    }));
  el.append(cloudAction(tr("Get review"),()=>fetchReview()));
  settings.append(
    cloudAction(tr("Stop sharing and delete the shared report"),async()=>{
      if (sharingReport || revoking) throw new Error(tr("Wait for the current sharing operation to finish."));
      if (!confirm(tr("Delete your report and the captain’s reply from the cloud? Local copies will remain."))) return tr("Removal cancelled.");
      revoking = true;
      try {
        localStorage.removeItem(syncKey());
        if (uploading) await Promise.allSettled([uploading]);
        if (cloudUser?.id!==uid) return tr("Update postponed.");
        await checked(reports().delete().eq("owner",uid));
        if (cloudUser?.id!==uid) return tr("Update postponed.");
        syncStatus("");
        renderCloud();
        return tr("Sharing stopped. Your private profile is unchanged.");
      } finally { revoking = false; }
    }));
  el.append(settings,account);
  setTimeout(pollCrew,0);
}

function clearInvitation() {
  invitation = null;
  sessionStorage.removeItem(invitationKey);
  $("invitePrompt").hidden = true;
  renderCloud();
}
