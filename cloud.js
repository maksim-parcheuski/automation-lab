"use strict";

// Public project settings only. Empty values keep the application fully offline.
const supabaseUrl = "https://cnzzikzkwicqobjsrxsz.supabase.co";
const publishableKey = "sb_publishable_x3wvaLGlZ4lbfMgVVvsm-g_l-1ti0HY";
let cloudClient, cloudUser;
// Pilot ID -> latest reply revision confirmed by the cloud.
const cloudCrew = new Map();
const sendingReviews = new Set();
const invitationKey = "qa-evolution:invitation";
const returnKey = "qa-evolution:return";
let uploadTimer, uploading, refreshing, invitation;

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
  if (value && (!uuidPattern.test(value.captain) || !validTime(value.sent))) throw new Error(tr("Check your auto-save settings."));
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
async function sendProgress(captain,includeCode,automatic=false) {
  const owner = cloudUser.id;
  const packet = reportFor(journal,includeCode);
  packet.github = githubName(cloudUser);
  const reports = cloudClient.from("qa_reports");
  if (automatic) {
    const row = await checked(reports.update({packet}).eq("owner",owner).eq("pilot",packet.pilot)
      .eq("captain",captain).select("pilot").maybeSingle());
    if (!row) throw new Error(tr("Access withdrawn. Check the log connection."));
  } else await checked(reports.upsert({pilot:packet.pilot,owner,captain,packet}));
  return packet.updated;
}
async function uploadProgress() {
  if (!cloudUser || uploading) return;
  try {
    const link = subscription();
    if (!link || journal.updated<=link.sent) return;
    const key = syncKey();
    syncStatus(tr("Keeping the progress…"));
    uploading = sendProgress(link.captain,false,true);
    const sent = await uploading;
    if (!cloudUser || syncKey()!==key || subscription()?.captain!==link.captain) return;
    localStorage.setItem(key,JSON.stringify({...link,sent}));
    syncStatus(`☁ ${tr("Saved")} · ${new Date().toLocaleTimeString(language)}`);
    renderSOS();
    if (journal.updated>sent) scheduleUpload();
  } catch (error) {
    const message = `${tr("Out of sync")}: ${error.message}`;
    syncStatus(message);
    renderSOS(message);
  }
  finally { uploading = undefined; }
}

async function refreshCrew() {
  if (refreshing || !cloudUser || !captainMode || $("bridge").hidden) return;
  if (reviewDirty) return tr("Save the current analysis before updating.");
  refreshing = true;
  const uid = cloudUser.id;
  try {
    const [rows,plans] = await Promise.all(["qa_reports","qa_replies"].map(table=>
      checked(cloudClient.from(table).select("pilot,packet").eq("captain",uid))));
    if (uid!==cloudUser?.id || !captainMode || $("bridge").hidden || reviewDirty) return tr("Update postponed.");
    const saved = new Map(plans.map(({pilot,packet})=>{
      if (checkPacket(packet,"reply").pilot!==pilot) throw new Error(tr("Captain's wrong answer."));
      return [pilot,packet];
    }));
    const changes = [];
    const imported = [];
    const errors = [];
    for (const {pilot,packet} of rows) {
      try {
        if (checkPacket(packet,"report").pilot!==pilot) throw new Error(tr("Wrong ID report."));
        const old = crew[pilot];
        requireNewer(packet,old?.report);
        if (old?.report.updated===packet.updated && !(saved.get(pilot)?.updated>old.reply.updated) &&
          Object.keys(packet.entries).every(id=>packet.entries[id].code===old.report.entries[id]?.code)) continue;
        changes.push(...reportChanges(old?.report,packet));
        imported.push(packet);
      } catch (error) { errors.push(`${pilot.slice(0,6)}: ${error.message}`); }
    }
    cloudCrew.clear();
    rows.forEach(row=>cloudCrew.set(row.pilot,saved.get(row.pilot)?.updated ?? 0));
    if (imported.length) addReports(imported,saved,true);
    updateSendButton();
    if (changes.length) {
      const news = $("crewNews");
      news.hidden = false;
      news.prepend(...changes.slice(0,20).map(text=>node("p",text)));
      while (news.childElementCount>20) news.lastChild.remove();
    }
    const message = `${tr("Crew")} · ${rows.length} · ${new Date().toLocaleTimeString(language)}`;
    if (errors.length) throw new Error(errors.join("; "));
    $("cloudStatus").textContent = message;
    return message;
  } finally { refreshing = false; }
}

function pollCrew() {
  if (document.hidden || !navigator.onLine || !cloudUser) return;
  if (captainMode && !$("bridge").hidden) {
    refreshCrew().catch(error=>announce(`${tr("Update error")}: ${error.message}`));
  } else if (!$("map").hidden || !$("bridge").hidden || !$("play").hidden) {
    fetchReview(true).catch(error=>syncStatus(`${tr("Could not load feedback")}: ${error.message}`));
  }
}
async function sendReview(packet) {
  const {pilot} = packet;
  if (!cloudUser || !cloudCrew.has(pilot)) throw new Error(tr("Get your reports first and pick a student."));
  if (!packet.updated) throw new Error(tr("Save the analysis first."));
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
  if (!row) return tr("No new answer yet.");
  if (automatic && reply && row.packet.updated<=reply.updated) return;
  acceptReply(row.packet);
  if (automatic) {
    if (!$("bridge").hidden && !captainMode) announce(tr("There's a new analysis. Open the expedition below."));
  }
  return tr("Analysis obtained.");
}
function initSync() {
  try {
    const url = new URL(location.href);
    const id = new URLSearchParams(url.hash.slice(1)).get("invite");
    if (id!==null) {
      if (!uuidPattern.test(id)) throw new Error(tr("Incorrect reference of the invitation."));
      sessionStorage.setItem(invitationKey,id);
      url.hash = "";
      history.replaceState(null,"",url);
    }
    invitation = sessionStorage.getItem(invitationKey);
    $("invitePrompt").hidden = !invitation;
    $("invitePrompt").onclick = () => openBridge(false);
    const resume = sessionStorage.getItem(returnKey);
    sessionStorage.removeItem(returnKey);
    connectCloud().then(()=>{
      if ((invitation || resume) && !$("map").hidden) openBridge(!invitation && resume==="captain");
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
  if (!supabaseUrl || !publishableKey) throw new Error(tr("We do URL project and public key Supabase."));
  if (location.protocol==="file:") throw new Error(tr("To enter, open the application through HTTPS or localhost."));
  await new Promise((resolve,reject)=>{
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js";
    script.integrity = "sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7";
    script.crossOrigin = "anonymous";
    script.onload = resolve;
    script.onerror = () => reject(new Error(tr("I couldn't get the client back up Supabase.")));
    document.head.append(script);
  });
  return window.supabase.createClient(supabaseUrl,publishableKey,{auth:{flowType:"pkce"}});
}

async function connectCloud() {
  cloudClient ??= await createCloudClient();
  cloudClient.auth.onAuthStateChange((event,session)=>{
    const changed = cloudUser?.id!==session?.user.id;
    cloudUser = session?.user;
    if (changed || event==="INITIAL_SESSION" || event==="USER_UPDATED" || event==="TOKEN_REFRESHED") {
      setTimeout(()=>updateLanguageAccess(cloudUser),0);
    }
    if (changed) {
      cloudCrew.clear();
      updateSendButton();
      clearTimeout(uploadTimer);
      $("crewNews").replaceChildren();
      syncStatus("");
      renderSOS();
    }
    if (changed && !$("bridge").hidden) setTimeout(renderCloud,0);
  });
  const {data,error} = await cloudClient.auth.getSession();
  if (error) throw error;
  cloudUser = data.session?.user;
}

function cloudAction(label,run) {
  return action(label,async event=>{
    const button = event.currentTarget;
    button.disabled = true;
    announce(tr("Link to the base…"));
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
    message.textContent = tr("Link to the base…");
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
      checked(cloudClient.from("qa_reports").select("owner,name:packet->>name,login:packet->>github").eq("captain",uid)),
      checked(grants().select("user_id"))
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
  $("crewNews").hidden = !captainMode || !$("crewNews").childElementCount;
  el.replaceChildren();
  if (location.protocol==="file:" || (!supabaseUrl && !publishableKey)) {
    el.append(node("small",tr("Local mode · Exchange through JSON. Cloud not connected.")));
    return;
  }
  el.className = "console";
  if (invitation && !captainMode) {
    el.append(node("b",tr("✦ Crew invitation")),node("span",`ID ${tr("of the captain")}: ${invitation}. ${tr("Check")} ID ${tr("with your mentor. Nothing is sent to the new captain until you accept")}.`),
      action(tr("Reject the invitation"),clearInvitation));
  }
  if (!cloudUser) {
    el.append(cloudAction(tr("Sign in with GitHub"),async()=>{
      await connectCloud();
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
      return tr("Exit accomplished.");
    }));
  el.append(profile,status);
  if (captainMode) {
    const link = node("input");
    link.readOnly = true;
    link.setAttribute("aria-label",tr("Link of invitation"));
    link.value = `${location.origin}${location.pathname}#invite=${uid}`;
    const copy = cloudAction(tr("Copy invitation link"),async()=>{
      await navigator.clipboard.writeText(link.value);
      return tr("Link copied.");
    });
    copy.className = "primaryCrew";
    const tools = node("div");
    tools.className = "crewLinks";
    tools.append(copy,cloudAction(tr("Refresh crew"),refreshCrew));
    account.append(node("b",tr("Link of invitation")),link,
      node("small",tr("The dashboard refreshes every 30 seconds. When editing, the update is suspended.")),
      action(tr("Clear notifications"),()=>{ $("crewNews").replaceChildren();$("crewNews").hidden = true; }));
    el.append(tools,account);
    if (isLanguageOwner(cloudUser)) el.append(languageAccessPanel(uid));
    setTimeout(pollCrew,0);
    return;
  }
  const mentor = node("input");
  mentor.placeholder = tr("Captain ID");
  mentor.setAttribute("aria-label",tr("ID of the captain"));
  const link = subscription();
  if (link) el.append(node("b",`☁ ${tr("Connected to the captain · autosave on")}`));
  mentor.value = link?.captain ?? invitation ?? "";
  if (link && invitation && invitation!==link.captain) {
    el.append(node("small",tr("Already connected to another captain. This invitation has not changed who receives your reports.")));
  }
  mentor.readOnly = !!invitation || !!link;
  const settings = node("details");
  settings.append(node("summary",tr("Sharing and cloud backup")));
  if (link) settings.append(node("small",`${tr("Captain")}: ${link.captain}`));
  const auto = cloudAction(link ? tr("Turn off auto-save") : invitation ? tr("Join crew and enable autosave") : tr("Enable auto-save"),async()=>{
      const key = syncKey();
      if (link) {
        localStorage.removeItem(key);
        syncStatus("");
        renderCloud();
        return tr("Autosave is off. The captain retains data already shared.");
      }
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error(tr("Check ID Captain: I need another account."));
      if (!confirm(`${tr("Automatically share progress, notes, GitHub login and SOS without code with this captain?")}\n${captain}`)) return tr("Shipping cancelled.");
      const sent = await sendProgress(captain,false);
      localStorage.setItem(key,JSON.stringify({captain,sent}));
      syncStatus(tr("☁ Auto-save included"));
      clearInvitation();
      scheduleUpload();
      return tr("Progress transferred. Auto-save included.");
    });
  const sharing = link ? settings : el;
  if (!link && !invitation) el.append(node("small",tr("Open your captain’s invitation link or enter their ID below.")),mentor);
  sharing.append(node("small",tr("Report includes your login on GitHub, call sign, progress, questions and SOS. Autosave replaces the cloud copy with a report without code.")));
  if (!link) auto.className = "primaryCrew";
  sharing.append(auto,cloudAction(tr("Send report once"),async()=>{
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error(tr("Check ID of the captain."));
      if (!confirm(`${tr("Send report once")}${$("includeCode").checked ? tr(" with code") : tr(" without code")}?\n${tr("Captain")}: ${captain}`)) return tr("Shipping cancelled.");
      await sendProgress(captain,$("includeCode").checked);
      if (invitation===captain) clearInvitation();
      return tr("Report passed over.");
    }));
  el.append(cloudAction(tr("Get review"),()=>fetchReview()));
  settings.append(
    cloudAction(tr("Recover your report from the cloud"),async()=>{
      const row = await checked(reports().select("packet").eq("owner",uid).maybeSingle());
      if (!row) return tr("There's no report in the cloud.");
      return restoreReport(row.packet) ? tr("Journal restored.") : tr("Restoration cancelled.");
    }),
    cloudAction(tr("Revoke access and delete cloud copy"),async()=>{
      if (!confirm(tr("Delete your report and the captain’s reply from the cloud? Local copies will remain."))) return tr("Removal cancelled.");
      localStorage.removeItem(syncKey());
      if (uploading) await Promise.allSettled([uploading]);
      await checked(reports().delete().eq("owner",uid));
      syncStatus("");
      renderCloud();
      return tr("No cloud copies. Local copies are retained.");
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
