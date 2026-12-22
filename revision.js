"use strict";

// Gaps between days 0, 1, 3, 7 and 14. Late reviews still get a full gap.
const reviewGaps = [1,2,4,7];
const reviewDay = 86400000;

function validRevision(value) {
  return isRecord(value) && validTime(value.at) && value.at>1 &&
    Number.isInteger(value.level) && value.level>=0 && value.level<=reviewGaps.length &&
    Number.isInteger(value.score) && value.score>=0 && value.score<=3 &&
    (value.level>0)===(value.score===3);
}

function reviewDate(item) {
  if (!item || item.passed<=1) return null;
  const level = item.revision?.level ?? 0;
  if (level===reviewGaps.length) return null;
  return (item.revision?.at ?? item.passed)+reviewGaps[level]*reviewDay;
}

function gradeRevision(item,score,now) {
  const due = reviewDate(item);
  if (due===null || now<due) return null;
  return {at:now,score,level:score===3 ? (item.revision?.level ?? 0)+1 : 0};
}

function firstPassLabel(item) {
  return item.firstHinted ? tr("First pass · hint opened") : tr("First pass · no hint opened");
}

function revisionPlan(entries,now) {
  const scheduled = [];
  const practice = [];
  let hinted = 0, unaided = 0, retained = 0;
  for (const planet of schoolPlanets) {
    const id = planet.ids.at(-1);
    const item = entries[id];
    const due = reviewDate(item);
    if (due!==null && released(id)) scheduled.push({planet,id,due});
    if (item?.revision?.level===reviewGaps.length) retained++;
    let focus;
    for (const mission of planet.ids) {
      const entry = entries[mission];
      if (!entry) continue;
      if (entry.firstHinted===true) hinted++;
      if (entry.firstHinted===false) unaided++;
      const failed = entry.check?.attempts>0 && !entry.check.passed;
      const mistakes = entry.check?.mistakes || (entry.check?.attempts && entry.check.first<3);
      const priority = !entry.passed && (failed || entry.hints || mistakes) ? 3 :
        entry.firstHinted ? 2 : mistakes ? 1 : 0;
      if (priority && (!focus || priority>focus.priority)) focus = {planet,id:mission,priority};
    }
    if (!released(id)) continue;
    if (item?.revision?.score<3) practice.push({planet,id:focus?.id ?? id,priority:4});
    else if (focus && !item?.revision) practice.push(focus);
  }
  scheduled.sort((a,b)=>a.due-b.due);
  practice.sort((a,b)=>b.priority-a.priority);
  return {scheduled,practice,hinted,unaided,retained,due:scheduled.filter(row=>row.due<=now)};
}

function showRevisionReminder() {
  const button = $("reviewDue");
  const count = journal ? revisionPlan(journal.entries,Date.now()).due.length : 0;
  button.hidden = !count;
  button.textContent = `${tr("Review due")} · ${count}`;
  button.onclick = showProgress;
}

function reviewTime(date) {
  return new Date(date).toLocaleString(language,{dateStyle:"medium",timeStyle:"short"});
}

function renderRevisionPlan() {
  const panel = $("revisionPlan");
  panel.hidden = !journal;
  if (!journal) return;
  const now = Date.now();
  const {scheduled,due,practice,hinted,unaided,retained} = revisionPlan(journal.entries,now);
  panel.replaceChildren(node("h2",tr("Your practice plan")),
    node("p",`${tr("First pass · no hint opened")}: ${unaided} · ${tr("First pass · hint opened")}: ${hinted}`),
    node("small",tr("Only recorded first passes count. This tracks the Hint button, not outside help.")));
  const reasons = [null,tr("Earlier mistakes"),tr("First pass · hint opened"),tr("Unfinished after difficulty"),tr("Review missed")];
  if (practice.length) {
    panel.append(node("h3",tr("Try again without hints")));
    for (const {id,planet,priority} of practice.slice(0,3)) {
      const row = node("div");
      const drill = journal.entries[id]?.passed && walkthroughs[planet.ids[0]]?.practice;
      row.append(node("span",`${planet.title} · ${reasons[priority]}`),action(drill ? tr("Independent practice") : byId.get(id).title,()=>{
        openGame(reachableMission(id));
        if (drill) {
          const panel = $("walkthrough");
          panel.open = panel.querySelector("details").open = true;
          panel.querySelector("textarea").focus();
        }
      }));
      panel.append(row);
    }
  }
  panel.append(node("h3",`${tr("Review due")}: ${due.length} · ${tr("Review cycles complete")}: ${retained}`),
    node("small",tr("After each planet: days 1, 3, 7 and 14. A missed answer restarts the cycle tomorrow. Stars and captain checks stay unchanged.")));
  if (!scheduled.length && !retained) panel.append(node("p",tr("Finish a planet to schedule your first review.")));
  const later = node("details");
  later.append(node("summary",`${tr("Upcoming reviews")} · ${scheduled.length-due.length}`));
  for (const {id,planet,due:date} of scheduled) {
    const level = journal.entries[id].revision?.level ?? 0;
    const row = node("div");
    row.append(node("span",`${planet.title} · ${level}/${reviewGaps.length}`));
    if (date<=now) {
      row.append(action(tr("Start review"),()=>openCheck(id,renderRevisionPlan,true)));
      panel.append(row);
    } else {
      row.append(node("small",reviewTime(date)));
      later.append(row);
    }
  }
  if (scheduled.length>due.length) panel.append(later);
}
