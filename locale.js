"use strict";

const languageKey = "qa-evolution:language";
const languageViewKey = "qa-evolution:language-view";
let language = "en";

function tr(text) {
  if (language==="en" || !Object.hasOwn(translations,text)) return text;
  return translations[text][language==="uk" ? 0 : 1];
}

function isLanguageOwner(user) {
  return user?.identities?.some(identity=>identity.provider==="github" && String(identity.id)==="91889214") ?? false;
}

async function canUseRussian(client,user) {
  if (!user) return false;
  if (isLanguageOwner(user)) return true;
  const row = await checked(client.from("qa_russian_access").select("user_id").eq("user_id",user.id).maybeSingle());
  return row?.user_id===user.id;
}

function addRussian(picker) {
  const option = new Option("Русский","ru");
  option.lang = "ru";
  picker.add(option);
}

let accessRevision = 0;
async function updateLanguageAccess(user) {
  const picker = document.getElementById("language");
  const revision = ++accessRevision;
  let allowed = false;
  if (user) {
    try {
      const {user:verified} = await checked(cloudClient.auth.getUser());
      allowed = verified?.id===user.id && await canUseRussian(cloudClient,verified);
    } catch (error) {
      syncStatus(`GitHub: ${error.message}`);
      return;
    }
    if (revision!==accessRevision || cloudUser?.id!==user.id) return;
  }
  const option = picker.querySelector('[value="ru"]');
  if (allowed && !option) addRussian(picker);
  if (!allowed && option) {
    const pending = picker.value==="ru";
    option.remove();
    if (pending) {
      picker.value = language;
      $("applyLanguage").hidden = true;
    }
  }
  if (!allowed && language==="ru") {
    try { localStorage.removeItem(languageKey); }
    catch (error) { storageError(error); }
    location.reload();
  }
}

function languageView() {
  if (!$("bridge").hidden) return {panel:"bridge",captain:captainMode};
  if (!$("course").hidden) return {panel:"course",track:$("tracks").querySelector('[aria-pressed="true"]').dataset.track};
  if (!$("play").hidden) return {panel:"play",id:current,route:routesQA.findIndex(([, ,ids])=>ids===activeRoute?.ids),
    assigned:activeRoute?.title===tr("Captain’s assignments")};
  return {panel:"map"};
}

function restoreLanguageView() {
  const saved = sessionStorage.getItem(languageViewKey);
  if (!saved) return;
  sessionStorage.removeItem(languageViewKey);
  const view = JSON.parse(saved);
  if (view.panel==="bridge" && journal) openBridge(view.captain);
  if (view.panel==="course" && [...$("tracks").children].some(b=>b.dataset.track===view.track)) showCourse(view.track);
  if (view.panel==="play" && byId.has(view.id) && !prerequisite(view.id)) {
    const route = view.assigned ? [tr("Captain’s assignments"),"",assignedMissions(reply)] : routesQA[view.route];
    if (route?.[2].length) launchRoute(route[0],route[2],view.id);
    else openGame(view.id);
  }
}

async function startLocalizedApp() {
  const picker = document.getElementById("language");
  let startupError;
  try {
    const preferred = localStorage.getItem(languageKey);
    if (preferred==="uk") language = "uk";
    if (preferred==="ru" && location.protocol!=="file:") {
      cloudClient = await createCloudClient();
      const {user} = await checked(cloudClient.auth.getUser());
      if (await canUseRussian(cloudClient,user)) {
        language = "ru";
        addRussian(picker);
      }
    }
  } catch (error) {
    startupError = error;
  }
  document.documentElement.lang = language;
  const texts = document.createTreeWalker(document,NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode;
    if (text.parentElement?.parentElement!==picker) {
      const key = text.data.trim();
      if (key) text.data = text.data.replace(key,()=>tr(key));
    }
  }
  for (const element of document.querySelectorAll("[title],[aria-label],[placeholder]")) {
    for (const attr of ["title","aria-label","placeholder"]) {
      if (element.hasAttribute(attr)) element.setAttribute(attr,tr(element.getAttribute(attr)));
    }
  }
  picker.value = language;
  const apply = document.getElementById("applyLanguage");
  picker.onchange = () => { apply.hidden = picker.value===language; };
  apply.onclick = () => {
    const view = languageView();
    if ((reviewDrafts.size && !confirm(tr("Changing language will discard unsaved reviews. Continue?"))) ||
        (view.panel==="play" && !confirm(tr("Changing language restarts this mission. Saved progress is kept. Continue?")))) {
      picker.value = language;
      apply.hidden = true;
      picker.focus();
      return;
    }
    try {
      sessionStorage.setItem(languageViewKey,JSON.stringify(view));
      localStorage.setItem(languageKey,picker.value);
      location.reload();
    } catch (error) {
      picker.value = language;
      apply.hidden = true;
      storageError(error);
    }
  };
  const scripts = [...document.getElementById("application").content.querySelectorAll("script")];
  await Promise.all(scripts.map(source=>new Promise((resolve,reject)=>{
    const script = document.createElement("script");
    script.async = false;
    script.src = source.src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`${tr("Could not load")} ${source.src}`));
    document.head.append(script);
  })));
  document.body.hidden = false;
  try { restoreLanguageView(); }
  catch (error) { storageError(error); }
  if (startupError) syncStatus(startupError.message);
}

if (typeof document!=="undefined") startLocalizedApp().catch(error=>{
  document.body.replaceChildren(error.message);
  document.body.hidden = false;
  console.error(error);
});
