"use strict";

// Only learning metrics cross project boundaries, never lesson text or solutions.
function fleetProgress(log) {
  const progress = {};
  for (const [id,item] of Object.entries(log.entries)) {
    progress[id] = {passed:item.passed,runs:item.runs,hints:item.hints};
    if (item.check) {
      const {attempts,first,last,mistakes} = item.check;
      progress[id].check = {attempts,first,last,mistakes};
    }
  }
  return {pilot:log.pilot,callsign:log.name,revision:log.updated,progress};
}

let teamUpload;

async function syncTeamProgress(retry=false) {
  if (!cloudUser || !journal) return;
  const uid = cloudUser.id;
  const pilot = journal.pilot;
  const pending = `qa-evolution:team-sync:${uid}:${pilot}`;
  const currentProfile = ()=>cloudUser?.id===uid && journal?.pilot===pilot;
  if (!retry && Number(localStorage.getItem(pending))<=journal.updated) {
    localStorage.setItem(pending,String(journal.updated));
  }
  if (teamUpload?.key===pending) return teamUpload.promise;
  if (!localStorage.getItem(pending)) return;
  const upload = {key:pending};
  teamUpload = upload;
  async function flush() {
    while (currentProfile()) {
      const revision = localStorage.getItem(pending);
      if (!revision) return;
      if (!validTime(Number(revision)) || Number(revision)>journal.updated) {
        throw new Error(tr("Newer team progress is pending. Reload this tab before continuing."));
      }
      const data = fleetProgress(journal);
      await checked(cloudClient.from("qa_members").update(data).eq("learner",uid)
        .eq("pilot",pilot).lte("revision",data.revision));
      if (!currentProfile()) return;
      if (localStorage.getItem(pending)===revision) {
        localStorage.removeItem(pending);
        return;
      }
    }
  }
  upload.promise = flush().finally(()=>{ if (teamUpload===upload) teamUpload=undefined; });
  return upload.promise;
}

async function queueTeamProgress(retry=false) {
  const uid = cloudUser?.id;
  const pilot = journal?.pilot;
  const valid = ()=>uid===cloudUser?.id && pilot===journal?.pilot;
  try {
    await syncTeamProgress(retry);
    if (valid()) $("teamSyncState").textContent = "";
  } catch (error) {
    if (valid()) $("teamSyncState").textContent = `${tr("Team progress not synced")}: ${error.message}`;
  }
}

function teamRoute(team) {
  return routesQA.find(([, ,ids])=>ids[0]===team.route);
}

function teamProgress(members,ids) {
  const active = members.filter(m=>m.pilot);
  const finished = active.filter(m=>ids.every(id=>m.progress[id]?.passed)).length;
  return `${tr("Finished the route")}: ${finished}/${active.length}`;
}

async function teamDirectory(uid,managing) {
  if (managing) {
    return readPages(options=>{
      const teams = cloudClient.from("qa_teams").select("id,name,captain,route,energy",options);
      return isLanguageOwner(cloudUser) ? teams : teams.eq("captain",uid);
    },["name","id"]);
  }
  const rows = await readPages(options=>cloudClient.from("qa_members")
    .select("team,pilot,project:qa_teams!inner(id,name,captain,route,energy)",options).eq("learner",uid),["team"]);
  return rows.map(row=>({...row.project,pilot:row.pilot})).sort((a,b)=>a.name.localeCompare(b.name));
}

function openProjectChannel({project,title}) {
  const dialog = $("projectChannel");
  $("channelTitle").textContent = `SOS · ${title}`;
  $("askCaptain").setAttribute("aria-expanded","true");
  dialog.onclose = ()=>{
    $("askCaptain").setAttribute("aria-expanded","false");
    $("channelBody").replaceChildren();
  };
  dialog.showModal();
  if (cloudUser?.id!==project.learner || !cloudUser) {
    $("channelBody").textContent = tr("Sign in to the original account to contact this project.");
    return;
  }
  renderTeams(false,project);
}

function missionOptions(select,excluded=[],contracts=false) {
  const skip = new Set(excluded);
  for (const world of worlds) {
    const group = node("optgroup");
    group.label = world.title;
    if (contracts && !released(world.ids[0])) {
      group.label += ` · ${comingSoon}`;
      group.disabled = true;
    }
    for (const id of world.ids) {
      if (!skip.has(id)) group.append(new Option(lessonName(id),id));
    }
    if (group.childElementCount) select.append(group);
  }
}

function renderTeams(managing,project) {
  const root = $(project ? "channelBody" : managing ? "teamDeck" : "myTeams");
  const uid = cloudUser.id;
  const commander = isLanguageOwner(cloudUser);
  const drafts = new Map();
  const filters = new Map();
  const selections = new Map();
  const box = node("div");
  box.className = "console fleetConsole";
  const body = node("div");
  const status = node("div");
  status.setAttribute("role","status");
  const valid = ()=>cloudUser?.id===uid && box.isConnected;
  const table = name=>cloudClient.from(name);
  function field(label,max=36) {
    const el = node("input");
    el.placeholder = label;
    el.setAttribute("aria-label",label);
    el.maxLength = max;
    return el;
  }
  function account(input) {
    const id = input.value.trim().toLowerCase();
    if (!uuidPattern.test(id)) throw new Error(tr("Enter a valid account ID."));
    return id;
  }
  async function run(task) {
    if (!valid() || box.inert) return;
    box.inert = true;
    status.textContent = tr("Connecting…");
    try {
      const changed = task && await task();
      if (!valid()) return;
      if (!task || changed) await load();
      status.textContent = changed ? tr("Saved") : "";
    } catch (error) {
      status.textContent = `${tr("Fleet")}: ${error.message}`;
      status.scrollIntoView({block:"nearest"});
    } finally { box.inert = false; }
  }
  const command = (label,task)=>action(label,()=>run(task));
  const title = node("div");
  title.className = "crewToolbar";
  title.append(node("h2",managing ? tr("Fleet") : tr("My teams")),command(tr("Refresh teams")));
  const search = field(tr("Search teams"),60);
  search.type = "search";
  const empty = node("small",tr("No matching teams."));
  empty.hidden = true;
  search.oninput = ()=>{
    const term = search.value.trim().toLowerCase();
    const cards = [...body.querySelectorAll("[data-team]")];
    for (const card of cards) card.hidden = !card.dataset.name.includes(term);
    empty.hidden = !cards.length || cards.some(card=>!card.hidden);
  };
  if (!project) box.append(title,search,empty);
  else box.append(command(tr("Refresh teams")));
  box.append(status,body);
  root.replaceChildren(box);

  function createTeam() {
    const form = node("details");
    const name = field(tr("Project name"),60);
    const captain = field(tr("Captain ID"));
    captain.value = uid;
    form.append(node("summary",tr("Create team")),name,node("small",tr("Captain ID")),captain,
      command(tr("Create team"),async()=>{
        if (!name.value.trim()) throw new Error(tr("Enter a project name."));
        await checked(table("qa_teams").insert({name:name.value.trim(),captain:account(captain)}).select("id").single());
        return true;
      }));
    return form;
  }

  function controlsFor(team,card) {
    const route = node("select");
    route.setAttribute("aria-label",tr("Team route"));
    route.add(new Option(tr("No active route"),""));
    for (const [name,,ids] of routesQA) {
      const available = ids.every(released);
      const option = new Option(available ? `${name} · ${ids.length}` : `${name} · ${comingSoon}`,ids[0]);
      option.disabled = !available;
      route.add(option);
    }
    route.value = team.route ?? "";
    const invite = field(tr("Learner account ID"));
    card.append(route,command(tr("Assign route to everyone"),async()=>{
      await checked(table("qa_teams").update({route:route.value || null}).eq("id",team.id).select("id").single());
      return true;
    }),invite,command(tr("Invite learner"),async()=>{
      const learner = account(invite);
      if (learner===team.captain) throw new Error(tr("Enter another user's account ID."));
      await checked(table("qa_members").insert({team:team.id,learner}).select("team").single());
      return true;
    }));
    if (commander) {
      const change = node("details");
      const next = field(tr("Captain ID"));
      change.append(node("summary",tr("Change captain")),next,command(tr("Change captain"),async()=>{
        const successor = account(next);
        if (!confirm(`${team.name} · ${tr("Change captain")} → ${successor}?`)) return false;
        await checked(cloudClient.rpc("qa_change_captain",{t:team.id,successor}));
        return true;
      }));
      card.append(change);
    }
  }

  function projectChannel(team,m,notes,section) {
    const match = query=>query.eq("team",team.id).eq("learner",m.learner);
    const key = mission=>`${team.id}:${m.learner}:${m.pilot}:${mission}`;
    const conflict = tr("This conversation changed. Refresh teams and review the latest message before sending.");
    async function change(row,data) {
      const saved = await checked(match(table("qa_project_notes").update(data))
        .eq("mission",row.mission).eq("sync_revision",row.sync_revision).select("team").maybeSingle());
      if (!saved) throw new Error(conflict);
    }
    for (const row of notes) {
      const thread = node("div");
      thread.className = "projectThread";
      thread.append(node("b",`${row.sos ? "SOS · " : ""}${byId.has(row.mission) ? lessonName(row.mission) : row.mission}`),node("p",row.note));
      if (row.sos) displaySOSAttachment(thread,row.sos_attachment);
      if (row.answer) thread.append(node("p",`${tr("Captain")}: ${row.answer}`));
      if (managing) {
        const answer = node("textarea");
        answer.maxLength = 1200;
        answer.setAttribute("aria-label",tr("Captain’s feedback"));
        const id = key(row.mission);
        const draft = drafts.get(id);
        answer.value = draft?.text ?? row.answer;
        answer.oninput = ()=>drafts.set(id,{text:answer.value,revision:row.sync_revision});
        if (draft && draft.revision!==row.sync_revision) thread.append(node("small",tr("Message updated. Review your draft before sending.")));
        thread.append(answer,command(tr("Send"),async()=>{
          if (!answer.value.trim()) throw new Error(tr("Enter a message."));
          await change(row,{answer:answer.value.trim()});
          drafts.delete(id);
          return true;
        }));
      } else if (row.sos) thread.append(command(tr("Close SOS"),async()=>{
        await change(row,{sos:false});
        return true;
      }));
      section.append(thread);
    }
    if (managing) return;
    const mission = node("select");
    mission.setAttribute("aria-label",tr("Project note"));
    missionOptions(mission);
    mission.value = selections.get(team.id) ?? current ?? team.route ?? lessons[0].id;
    const text = node("textarea");
    text.maxLength = 1200;
    text.placeholder = tr("Project note");
    text.setAttribute("aria-label",text.placeholder);
    const sos = node("input");
    sos.type = "checkbox";
    const label = node("label");
    label.append(sos," SOS");
    const warning = node("small",tr("Message updated. Review your draft before sending."));
    const existing = ()=>notes.find(n=>n.mission===mission.value);
    const attachment = node("div");
    let consent;
    function updateConsent() {
      consent = sosConsent(attachment,sos.checked && sosSnapshot(mission.value));
      if (existing()?.sos_attachment) attachment.append(node("small",tr("Sending without an attachment removes the previous snapshot.")));
    }
    text.oninput = ()=>drafts.set(key(mission.value),{
      text:text.value,sos:sos.checked,revision:existing()?.sync_revision
    });
    sos.onchange = ()=>{ text.oninput(); updateConsent(); };
    mission.onchange = ()=>{
      selections.set(team.id,mission.value);
      const draft = drafts.get(key(mission.value));
      const row = existing();
      text.value = draft?.text ?? row?.note ?? "";
      sos.checked = draft?.sos ?? (!!project || !!row?.sos);
      updateConsent();
      warning.hidden = !draft || draft.revision===row?.sync_revision;
    };
    mission.onchange();
    mission.disabled = !!project;
    section.append(node("small",tr("Only this project’s captain receives this message. Editing replaces your previous note and clears its reply.")),
      mission,warning,text,label,attachment,command(`${tr("Send")} · ${team.name}`,async()=>{
        const data = {note:text.value.trim(),sos:sos.checked,sos_attachment:consent?.() ?? null};
        if (!data.note) throw new Error(tr("Enter a message."));
        const row = existing();
        if (row) await change(row,data);
        else await checked(table("qa_project_notes").insert({...data,team:team.id,learner:uid,mission:mission.value}).select("team").single());
        drafts.delete(key(mission.value));
        return true;
      }));
  }

  function memberCard(team,m,notes,ids,expanded) {
    const section = node("details");
    const name = m.callsign || m.learner;
    const progress = progressLabel(ids.length ? ids : releasedIds,id=>m.progress[id]?.passed);
    const alerts = notes.filter(n=>n.sos && (!managing || !n.answer)).length;
    section.append(node("summary",`${name} · ${m.pilot ? progress : tr("Invitation pending")}${alerts ? ` · SOS ${alerts}` : ""}`));
    section.dataset.member = `${team.id}:${m.learner}`;
    section.open = !managing || expanded.has(section.dataset.member);
    const populate = ()=>{
      if (!section.open || section.childElementCount>1) return;
      memberActions(team,m,notes,section,name,ids);
    };
    section.ontoggle = populate;
    populate();
    return section;
  }

  function memberActions(team,m,notes,section,name,ids) {
    if (!m.pilot && !managing) {
      section.append(node("p",tr("Joining shares your full learning progress, not personal notes, code or SOS. Each learner completes the entire route.")),
        command(tr("Join team"),async()=>{
          await checked(table("qa_members").update(fleetProgress(journal)).eq("team",team.id).eq("learner",uid)
            .is("pilot",null).select("team").single());
          return true;
        }));
    } else if (m.pilot) {
      if (byId.has(m.contract)) {
        section.append(node("b",`${tr("Contract")} · ${specialties[m.specialty]} · ${lessonName(m.contract)}`),
          node("small",m.contracted ? `✓ +25 QC` : tr("Captain confirmation unlocks a 25 QC bonus.")));
        if (!managing && !m.contracted && m.pilot===journal.pilot) {
          section.append(missionAction(m.contract,tr("Start contract"),()=>launchProject(team,[m.contract])));
        }
      }
      if (managing && team.captain===uid && m.learner!==uid) {
        const offer = node("details");
        const role = node("select");
        role.setAttribute("aria-label",tr("Specialty"));
        for (const [value,title] of Object.entries(specialties)) role.add(new Option(title,value));
        if (m.specialty) role.value = m.specialty;
        const task = node("select");
        task.setAttribute("aria-label",tr("Contract"));
        task.add(new Option(tr("No contract"),""));
        missionOptions(task,m.awarded,true);
        if (m.contract && !m.contracted) task.value = m.contract;
        offer.append(node("summary",tr("Assign role and contract")),role,task,command(tr("Save"),async()=>{
          await checked(cloudClient.rpc("qa_dispatch",{t:team.id,student:m.learner,job:task.value || null,specialty_name:role.value}));
          return true;
        }));
        section.append(offer);
      }
      if (managing) {
        const all = node("details");
        all.append(node("summary",tr("All learning progress")));
        for (const [id,item] of Object.entries(m.progress)) {
          if (!byId.has(id) || !item) continue;
          all.append(node("p",`${item.passed ? "★" : "○"} ${lessonName(id)} · ${tr("Runs")}: ${item.runs} · ${tr("Hints")}: ${item.hints}${item.check ? ` · ${checkSummary(item.check)}` : ""}`));
          if (m.awarded.includes(id)) all.append(node("small",`✓ ${tr("Confirmed")} · +50 QC`));
          else if (item.passed && team.captain===uid && m.learner!==uid) {
            all.append(command(tr("Confirm mission · +50 QC"),async()=>{
              if (!confirm(`${name} · ${lessonName(id)} · +50 QC?`)) return false;
              const {error} = await cloudClient.rpc("qa_award",{t:team.id,student:m.learner,mission:id});
              if (error?.code==="23505") throw new Error(tr("This mission has already earned QC."));
              if (error) throw error;
              return true;
            }));
          }
        }
        section.append(node("small",m.learner),all);
      } else if (m.pilot===journal.pilot) {
        if (ids.length) section.append(missionAction(ids[0],tr("Continue the expedition"),()=>launchProject(team,ids)));
        section.append(command(tr("Share latest progress"),async()=>{
          await syncTeamProgress();
          if (valid()) $("teamSyncState").textContent = "";
          return true;
        }));
      } else section.append(node("p",tr("Restore the original pilot profile to sync progress.")));
      if (!managing || team.captain===uid) projectChannel(team,m,notes,section);
    }
    const remove = managing ? tr("Remove learner") : tr("Leave team");
    section.append(command(remove,async()=>{
      if (!confirm(`${team.name} · ${name}\n${tr("Remove membership and delete project notes?")}`)) return false;
      await checked(table("qa_members").delete().eq("team",team.id).eq("learner",m.learner).select("team").single());
      return true;
    }));
  }

  function teamRows(team,name,order) {
    return readPages(options=>{
      let query = table(name).select("*",options).eq("team",team.id);
      if (!managing) query = query.eq("learner",uid);
      if (project && name==="qa_project_notes") query = query.eq("mission",current);
      return query;
    },order);
  }

  async function loadTeam(team,card,expanded) {
    const content = node("div");
    content.className = "teamContent";
    content.textContent = tr("Connecting…");
    card.append(content);
    try {
      const [roster,notes] = await Promise.all([
        teamRows(team,"qa_members",["learner"]),teamRows(team,"qa_project_notes",["learner","mission"])
      ]);
      if (!valid() || !content.isConnected) return;
      const byLearner = new Map();
      for (const note of notes) {
        if (!byLearner.has(note.learner)) byLearner.set(note.learner,[]);
        byLearner.get(note.learner).push(note);
      }
      content.replaceChildren(crewStation(team.energy));
      const ids = teamRoute(team)?.[2] ?? [];
      if (team.captain===uid || roster.some(m=>m.learner===uid && m.pilot===journal.pilot)) {
        content.append(orbitButton(team));
      }
      if (managing) {
        if (ids.length) content.append(node("b",ids.every(released) ? teamProgress(roster.filter(m=>m.learner!==team.captain),ids) : comingSoon));
        controlsFor(team,content);
      }
      const filter = field(tr("Search by call sign or ID"),60);
      filter.type = "search";
      if (managing && roster.length>1) content.append(filter);
      const sections = roster.map(m=>{
        const section = memberCard(team,m,byLearner.get(m.learner) ?? [],ids,expanded);
        content.append(section);
        return section;
      });
      const noMatch = node("small",tr("No matching pilots."));
      noMatch.hidden = true;
      content.append(noMatch);
      filter.oninput = ()=>{
        filters.set(team.id,filter.value);
        const term = filter.value.trim().toLowerCase();
        sections.forEach((section,i)=>{
          section.hidden = !`${roster[i].callsign} ${roster[i].learner}`.toLowerCase().includes(term);
        });
        noMatch.hidden = sections.some(section=>!section.hidden);
      };
      if (roster.length>1 && filters.has(team.id)) {
        filter.value = filters.get(team.id);
        filter.oninput();
      }
    } catch (error) {
      if (!valid() || !content.isConnected) return;
      content.replaceChildren(node("small",`${tr("Fleet")}: ${error.message}`),action(tr("Retry"),()=>{
        content.remove();
        loadTeam(team,card,expanded);
      }));
    }
  }

  async function load() {
    if (project) {
      const [team,members,notes] = await Promise.all([
        checked(table("qa_teams").select("id,name,route").eq("id",project.id).maybeSingle()),
        teamRows(project,"qa_members",["learner"]),teamRows(project,"qa_project_notes",["learner","mission"])
      ]);
      if (!valid()) return;
      if (!team || members[0]?.pilot!==journal.pilot) throw new Error(tr("Sign in to the original account to contact this project."));
      body.replaceChildren();
      projectChannel(team,members[0],notes,body);
      return;
    }
    const teams = await teamDirectory(uid,managing);
    if (!valid()) return;
    const opened = new Set([...body.querySelectorAll("details[open][data-team]")].map(d=>d.dataset.team));
    const expanded = new Set([...body.querySelectorAll("details[open][data-member]")].map(d=>d.dataset.member));
    body.replaceChildren();
    if (managing && commander) body.append(createTeam());
    search.hidden = teams.length<2;
    if (search.hidden) search.value = "";
    for (const team of teams) {
      const card = node("details");
      card.dataset.team = team.id;
      card.dataset.name = team.name.toLowerCase();
      card.open = opened.has(team.id);
      const title = !managing && !team.pilot ? tr("Invitation pending") : teamRoute(team)?.[0] ?? tr("No active route");
      card.append(node("summary",`${team.name} · ${title}`),node("small",`${tr("Captain")}: ${team.captain}`));
      card.ontoggle = ()=>{
        if (card.open && !card.querySelector(".teamContent")) loadTeam(team,card,expanded);
      };
      body.append(card);
    }
    search.oninput();
    if (!body.querySelector("[data-team]")) body.append(node("small",tr("No teams yet.")));
  }
  run();
}
