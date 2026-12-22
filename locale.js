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
    option.remove();
    picker.value = language;
  }
  if (!allowed && language==="ru") {
    try { pilotStorage.removeItem(profileKey(languageKey)); await cacheWrites; }
    catch (error) { storageError(error); }
    location.reload();
  }
}

function languageView() {
  if (!$("profile").hidden) return {panel:"profile"};
  if (!$("hangar").hidden) return {panel:"hangar"};
  if (!$("bridge").hidden) return {panel:"bridge",captain:captainMode,reviewing,
    section:$("logSections").querySelector('[aria-pressed="true"]')?.getAttribute("aria-controls"),
    lesson:$("review").querySelector("select")?.value};
  if (!$("course").hidden) return {panel:"course",track:$("tracks").querySelector('[aria-pressed="true"]').dataset.track};
  if (!$("play").hidden) return {panel:"play",id:current,route:learningRoutes.findIndex(([, ,ids])=>ids===activeRoute?.ids),
    project:activeRoute?.project,contract:activeRoute?.project && activeRoute.ids.length===1 ? activeRoute.ids[0] : undefined,
    assigned:activeRoute?.title===tr("Captain’s assignments")};
  return {panel:"map"};
}

function restoreLanguageView() {
  const saved = sessionStorage.getItem(profileKey(languageViewKey));
  if (!saved) return;
  sessionStorage.removeItem(profileKey(languageViewKey));
  const view = JSON.parse(saved);
  if (view.panel==="profile") showProgress();
  if (view.panel==="hangar") $("dockLink").click();
  for (const [id,draft] of view.drafts ?? []) reviewDrafts.set(id,draft);
  if (view.panel==="bridge" && journal) {
    if (view.reviewing && crew[view.reviewing]) reviewing = view.reviewing;
    openBridge(view.captain,view.section);
    if (view.captain && crew[reviewing] && byId.has(view.lesson)) showReview(reviewing,view.lesson,false);
  }
  if (view.panel==="course" && [...$("tracks").children].some(b=>b.dataset.track===view.track)) showCourse(view.track);
  if (view.panel==="play" && byId.has(view.id) && !prerequisite(view.id)) {
    if (view.project && view.project.learner!==profileAccount) return openGame(view.id);
    if (view.project && byId.has(view.contract)) return launchRoute(view.project.name,[view.contract],view.id,view.project);
    const route = view.assigned && !view.project ? [tr("Captain’s assignments"),"",assignedMissions(reply)] : learningRoutes[view.route];
    if (route?.[2].length) launchRoute(view.project?.name ?? route[0],route[2],view.id,view.project);
    else openGame(view.id);
  }
}

async function startLocalizedApp() {
  const picker = document.getElementById("language");
  let startupError;
  if (location.protocol!=="file:" && supabaseUrl && publishableKey) {
    try {
      cloudClient = await createCloudClient();
      const {session} = await checked(cloudClient.auth.getSession());
      profileAccount = session?.user.id;
      cloudUser = session?.user;
    } catch (error) {
      startupError = error;
    }
  }
  let restored;
  try { restored = await prepareProfile(); }
  catch (error) {
    if (profileAccount && !profileState?.revision) throw error;
    startupError = error;
  }
  try {
    const preferred = pilotStorage.getItem(profileKey(languageKey));
    if (preferred==="uk") language = "uk";
    if (preferred==="ru" && cloudUser) {
      const {user} = await checked(cloudClient.auth.getUser());
      if (user?.id===profileAccount && await canUseRussian(cloudClient,user)) {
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
  picker.onchange = async () => {
    if (picker.value===language) return;
    try {
      sessionStorage.setItem(profileKey(languageViewKey),JSON.stringify({...languageView(),drafts:[...reviewDrafts]}));
      pilotStorage.setItem(profileKey(languageKey),picker.value);
      await cacheWrites;
      if (cacheFailure) throw cacheFailure;
      location.reload();
    } catch (error) {
      picker.value = language;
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
  startProfileSync(restored);
  try { restoreLanguageView(); }
  catch (error) { storageError(error); }
  if (startupError) syncStatus(startupError.message);
}

if (typeof document!=="undefined") startLocalizedApp().catch(error=>{
  const retry = document.createElement("button");
  retry.textContent = tr("Retry");
  retry.onclick = ()=>location.reload();
  document.body.replaceChildren(error.message,retry);
  document.body.hidden = false;
  console.error(error);
});
