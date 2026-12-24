"use strict";

const key = profileKey("qa-evolution:lab:v4");
const byId = new Map(lessons.map(game => [game.id,game]));
const worldAt = id => worlds.find(world => world.ids.includes(id));
// Gate launches, not the catalog: old saves and captain reports still reference all worlds.
const releasedIds = worlds.filter(world=>world.robotZone!==undefined).flatMap(world=>world.ids);
const released = id => releasedIds.includes(id);
const releasedBadges = badges.filter(([id])=>released(id));
const comingSoon = "Coming soon";
function missionAction(id,label,handler) {
  const button = action(released(id) ? label : `${label} · ${comingSoon}`,handler);
  button.disabled = !released(id);
  return button;
}
const cleared = new Set();
const lastKey = profileKey("qa-evolution:last");
const done = id => cleared.has(id);
function progressLabel(ids,passed=done) {
  const available = ids.filter(released);
  return available.length ? `${available.filter(passed).length}/${available.length}` : comingSoon;
}
function prerequisite(id) {
  const world = worldAt(id);
  const previous = world.ids[world.ids.indexOf(id)-1];
  return (world.requires ?? []).find(required => !done(required)) ||
    (previous && !done(previous) ? previous : null);
}
function storageError(error) {
  document.getElementById("storage").textContent = `${tr("Progress storage error")}: ${error.message}`;
}
function legacyProgress() {
  if (profileAccount) return [];
  // These orders are frozen: older versions saved counts rather than lesson IDs.
  const robot = "step route loop repair limit repeat sensor dive blank code shorten final".split(" ");
  const sandbox = "color charge rows quotes power pair threshold formula".split(" ");
  const box = ["probe","test"];
  const saved = JSON.parse(pilotStorage.getItem("qa-evolution:lab:v3"));
  const valid = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
  if (saved) {
    if (!valid(saved.robot,robot.length) || !valid(saved.sandbox,sandbox.length) ||
        !valid(saved.box,box.length) || (saved.box && !saved.sandbox)) {
      throw new Error(tr("Incorrect data on progress"));
    }
    return [...robot.slice(0,saved.robot),...sandbox.slice(0,saved.sandbox),...box.slice(0,saved.box)];
  }
  const previous = JSON.parse(pilotStorage.getItem("qa-evolution:lab:v2"));
  const bonus = ["color",...box];
  if (previous && valid(previous.robot,robot.length) && valid(previous.bonus,3)) {
    return [...robot.slice(0,previous.robot),...bonus.slice(0,previous.bonus)];
  }
  const old = Number(pilotStorage.getItem("qa-evolution:lab:v1"));
  if (previous || !valid(old,6)) throw new Error(tr("Could not read the previous save"));
  return [...robot.slice(0,3),...bonus].slice(0,old);
}
try {
  const ids = JSON.parse(pilotStorage.getItem(key)) ?? legacyProgress();
  if (!Array.isArray(ids) || !ids.every(id => byId.has(id))) throw new Error(tr("Unknown missions in saved progress"));
  ids.forEach(id => cleared.add(id));
} catch (error) { storageError(error); }

function complete(id) {
  cleared.add(id);
  try { pilotStorage.setItem(key,JSON.stringify([...cleared])); }
  catch (error) { storageError(error); }
}

function resumeLesson() {
  let last;
  try { last = pilotStorage.getItem(lastKey); }
  catch (error) { storageError(error); }
  if (!byId.has(last)) return;
  const ids = worldAt(last).ids;
  const next = done(last) ? ids.find(id => !done(id)) : last;
  if (next && !prerequisite(next)) return next;
}

