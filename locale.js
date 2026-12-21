"use strict";

const languageKey = "qa-evolution:language";
let language = "uk";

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
    }
    if (revision!==accessRevision || cloudUser?.id!==user.id) return;
  }
  picker.querySelector('[value="ru"]')?.remove();
  if (allowed) {
    picker.add(new Option(tr("Russian"),"ru"));
    picker.value = language;
  } else if (language==="ru") {
    try { localStorage.removeItem(languageKey); }
    catch (error) { storageError(error); }
    location.reload();
  }
}

async function startLocalizedApp() {
  const picker = document.getElementById("language");
  let startupError;
  try {
    const preferred = localStorage.getItem(languageKey);
    if (preferred==="en") language = "en";
    if (preferred==="ru" && location.protocol!=="file:") {
      cloudClient = await createCloudClient();
      const {user} = await checked(cloudClient.auth.getUser());
      if (await canUseRussian(cloudClient,user)) {
        language = "ru";
        picker.add(new Option(tr("Russian"),"ru"));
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
  picker.onchange = () => {
    try {
      localStorage.setItem(languageKey,picker.value);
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
  if (startupError) syncStatus(startupError.message);
}

if (typeof document!=="undefined") startLocalizedApp().catch(error=>{
  document.body.replaceChildren(error.message);
  document.body.hidden = false;
  console.error(error);
});
