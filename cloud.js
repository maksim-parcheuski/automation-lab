"use strict";

// Public project settings only. Empty values keep the application fully offline.
const supabaseUrl = "https://cnzzikzkwicqobjsrxsz.supabase.co";
const publishableKey = "sb_publishable_x3wvaLGlZ4lbfMgVVvsm-g_l-1ti0HY";
let cloudClient, cloudUser;
const cloudCrew = new Set();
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
    if (item.sos && !old?.sos) changes.push(`SOS · ${lessonName(id)}`);
    if (before && item.passed && !old?.passed) changes.push(`★ Пройдено · ${lessonName(id)}`);
  }
  if (!before) changes.unshift("Новый участник");
  return changes.map(text=>`${after.name || after.github || after.pilot.slice(0,6)}: ${text}`);
}

function syncKey() {
  return `qa-evolution:sync:${cloudUser.id}:${journal.pilot}`;
}
function subscription() {
  if (!cloudUser) return;
  const value = JSON.parse(localStorage.getItem(syncKey()));
  if (value && (!uuidPattern.test(value.captain) || !validTime(value.sent))) throw new Error("Проверь настройки автосохранения.");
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
    if (!row) throw new Error("Доступ отозван. Проверь подключение в журнале.");
  } else await checked(reports.upsert({pilot:packet.pilot,owner,captain,packet}));
  return packet.updated;
}
async function uploadProgress() {
  if (!cloudUser || uploading) return;
  try {
    const link = subscription();
    if (!link || journal.updated<=link.sent) return;
    const key = syncKey();
    syncStatus("Сохраняем прогресс…");
    uploading = sendProgress(link.captain,false,true);
    const sent = await uploading;
    if (!cloudUser || syncKey()!==key || subscription()?.captain!==link.captain) return;
    localStorage.setItem(key,JSON.stringify({...link,sent}));
    syncStatus(`☁ Сохранено · ${new Date().toLocaleTimeString("ru-RU")}`);
    if (journal.updated>sent) scheduleUpload();
  } catch (error) { syncStatus(`Не синхронизировано: ${error.message}`); }
  finally { uploading = undefined; }
}

async function refreshCrew() {
  if (refreshing || !cloudUser || !captainMode || $("bridge").hidden) return;
  if (reviewDirty) return "Сохрани текущий разбор перед обновлением.";
  refreshing = true;
  const uid = cloudUser.id;
  try {
    const [rows,plans] = await Promise.all(["qa_reports","qa_replies"].map(table=>
      checked(cloudClient.from(table).select("pilot,packet").eq("captain",uid))));
    if (uid!==cloudUser?.id || !captainMode || $("bridge").hidden || reviewDirty) return "Обновление отложено.";
    const saved = new Map(plans.map(({pilot,packet})=>{
      if (checkPacket(packet,"reply").pilot!==pilot) throw new Error("Неверный ответ капитана.");
      return [pilot,packet];
    }));
    const changes = [];
    const imported = [];
    const errors = [];
    for (const {pilot,packet} of rows) {
      try {
        if (checkPacket(packet,"report").pilot!==pilot) throw new Error("Неверный ID отчёта.");
        const old = crew[pilot];
        requireNewer(packet,old?.report);
        if (old?.report.updated===packet.updated && !(saved.get(pilot)?.updated>old.reply.updated) &&
          Object.keys(packet.entries).every(id=>packet.entries[id].code===old.report.entries[id]?.code)) continue;
        changes.push(...reportChanges(old?.report,packet));
        imported.push(packet);
      } catch (error) { errors.push(`${pilot.slice(0,6)}: ${error.message}`); }
    }
    if (imported.length) addReports(imported,saved,true);
    cloudCrew.clear();
    rows.forEach(row=>cloudCrew.add(row.pilot));
    if (changes.length) {
      const news = $("crewNews");
      news.hidden = false;
      news.prepend(...changes.slice(0,20).map(text=>node("p",text)));
      while (news.childElementCount>20) news.lastChild.remove();
    }
    const message = `Экипаж · ${rows.length} · ${new Date().toLocaleTimeString("ru-RU")}`;
    if (errors.length) throw new Error(errors.join("; "));
    $("cloudStatus").textContent = message;
    return message;
  } finally { refreshing = false; }
}

function pollCrew() {
  if (document.hidden || !navigator.onLine || !cloudUser) return;
  if (captainMode && !$("bridge").hidden) {
    refreshCrew().catch(error=>announce(`Ошибка обновления: ${error.message}`));
  } else if (!$("map").hidden || !$("bridge").hidden) {
    fetchReview(true).catch(error=>syncStatus(`Не удалось получить разбор: ${error.message}`));
  }
}
async function fetchReview(automatic=false) {
  const owner = cloudUser.id;
  const pilot = journal.pilot;
  let query = cloudClient.from("qa_replies").select("packet").eq("pilot",pilot);
  if (automatic && reply) query = query.gt("packet->updated",reply.updated);
  const row = await checked(query.maybeSingle());
  if (owner!==cloudUser?.id || pilot!==journal.pilot) return;
  if (!row) return "Нового ответа пока нет.";
  if (automatic && reply && row.packet.updated<=reply.updated) return;
  acceptReply(row.packet);
  if (automatic) {
    $("orders").textContent = "✦ Новый ответ капитана";
    if (!$("bridge").hidden && !captainMode) announce("Пришёл новый разбор. Открой экспедицию ниже.");
  }
  return "Разбор получен.";
}
function initSync() {
  try {
    const url = new URL(location.href);
    const id = new URLSearchParams(url.hash.slice(1)).get("invite");
    if (id!==null) {
      if (!uuidPattern.test(id)) throw new Error("Некорректная ссылка приглашения.");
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
    }).catch(error=>syncStatus(`Облако: ${error.message}`));
    setInterval(()=>{ pollCrew();uploadProgress(); },30000);
    window.addEventListener("online",()=>{ pollCrew();uploadProgress(); });
    document.addEventListener("visibilitychange",()=>{ if (document.hidden) uploadProgress(); else pollCrew(); });
  } catch (error) { storageError(error); }
}

async function connectCloud() {
  if (cloudClient) return;
  if (!supabaseUrl || !publishableKey) throw new Error("Нужны URL проекта и публичный ключ Supabase.");
  if (location.protocol==="file:") throw new Error("Для входа открой приложение через HTTPS или localhost.");
  await new Promise((resolve,reject)=>{
    const script = node("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js";
    script.integrity = "sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7";
    script.crossOrigin = "anonymous";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Не удалось загрузить клиент Supabase."));
    document.head.append(script);
  });
  cloudClient = window.supabase.createClient(supabaseUrl,publishableKey,{auth:{flowType:"pkce"}});
  cloudClient.auth.onAuthStateChange((event,session)=>{
    const changed = cloudUser?.id!==session?.user.id;
    cloudUser = session?.user;
    if (changed) {
      cloudCrew.clear();
      clearTimeout(uploadTimer);
      $("crewNews").replaceChildren();
      syncStatus("");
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
    announce("Связь с базой…");
    try {
      const message = await run();
      if (message) announce(message);
    } catch (error) { announce(`Ошибка связи: ${error.message}`); }
    finally { button.disabled = false; }
  });
}

async function checked(query) {
  const {data,error} = await query;
  if (error) throw error;
  return data;
}

function renderCloud() {
  const el = $("cloud");
  $("crewNews").hidden = !captainMode || !$("crewNews").childElementCount;
  el.replaceChildren();
  if (location.protocol==="file:" || (!supabaseUrl && !publishableKey)) {
    el.append(node("small","Локальный режим · Обмен через JSON. Облако не подключено."));
    return;
  }
  el.className = "console";
  if (invitation && !captainMode) {
    el.append(node("b","✦ Приглашение в экипаж"),node("span",`ID капитана: ${invitation}. Сверь ID с ментором. До подтверждения приглашения новому капитану ничего не отправляется.`),
      action("Отклонить приглашение",clearInvitation));
  }
  if (!cloudUser) {
    el.append(cloudAction("Войти через GitHub",async()=>{
      await connectCloud();
      if (!cloudUser) {
        sessionStorage.setItem(returnKey,captainMode ? "captain" : "pilot");
        await checked(cloudClient.auth.signInWithOAuth({provider:"github",options:{redirectTo:location.origin+location.pathname}}));
      }
      renderCloud();
      return cloudUser ? "Подключено." : "Переход на GitHub…";
    }));
    return;
  }
  const uid = cloudUser.id;
  const reports = () => cloudClient.from("qa_reports");
  const replies = () => cloudClient.from("qa_replies");
  const profile = node("div",githubName(cloudUser) ? `@${githubName(cloudUser)}` : "GitHub");
  const avatar = githubAvatar(githubName(cloudUser));
  if (avatar) profile.prepend(avatar);
  const status = node("small",$("syncState").textContent);
  status.id = "cloudStatus";
  el.append(profile,node("span",`Мой ID: ${uid}`),node("small","Выход не удаляет локальные данные на этом устройстве."),status,
    cloudAction("Выйти",async()=>{
      await checked(cloudClient.auth.signOut());
      return "Выход выполнен.";
    }));
  if (captainMode) {
    const link = node("input");
    link.readOnly = true;
    link.setAttribute("aria-label","Ссылка приглашения");
    link.value = `${location.origin}${location.pathname}#invite=${uid}`;
    el.append(node("b","Пригласить ученика"),link,cloudAction("Скопировать приглашение",async()=>{
      link.select();
      await navigator.clipboard.writeText(link.value);
      return "Ссылка скопирована.";
    }),node("small","Открытый кабинет обновляется каждые 30 секунд. При редактировании обновление приостановлено."),
      cloudAction("Получить отчёты экипажа",refreshCrew),
      action("Очистить уведомления",()=>{ $("crewNews").replaceChildren();$("crewNews").hidden = true; }),
      cloudAction("Отправить сохранённый разбор выбранному ученику",async()=>{
        if (!cloudCrew.has(reviewing) || !crew[reviewing]) throw new Error("Сначала получи отчёты и выбери ученика.");
        const {reply:packet,report} = crew[reviewing];
        if (!packet.updated) throw new Error("Сначала сохрани разбор.");
        await checked(replies().upsert({pilot:reviewing,captain:uid,packet}));
        return `Разбор отправлен: ${report.name || report.pilot}`;
      }));
    setTimeout(pollCrew,0);
    return;
  }
  const mentor = node("input");
  mentor.placeholder = "ID капитана из его кабинета";
  mentor.setAttribute("aria-label","ID капитана");
  const link = subscription();
  if (link) el.append(node("b",`☁ Автосохранение включено · Капитан: ${link.captain}`));
  mentor.value = invitation ?? link?.captain ?? "";
  el.append(mentor,node("small","Отчёт содержит логин GitHub, позывной, прогресс, вопросы и SOS. Автосохранение заменяет облачный снимок без кода."),
    cloudAction(link ? "Выключить автосохранение" : invitation ? "Принять и включить автосохранение" : "Включить автосохранение",async()=>{
      const key = syncKey();
      if (link) {
        localStorage.removeItem(key);
        syncStatus("");
        renderCloud();
        return "Автосохранение выключено. Переданные данные остались у капитана.";
      }
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error("Проверь ID капитана: нужен другой аккаунт.");
      if (!confirm(`Передавать прогресс, логин, заметки и SOS капитану ${captain} автоматически, без кода решений?`)) return "Отправка отменена.";
      const sent = await sendProgress(captain,false);
      localStorage.setItem(key,JSON.stringify({captain,sent}));
      syncStatus("☁ Автосохранение включено");
      clearInvitation();
      scheduleUpload();
      return "Прогресс передан. Автосохранение включено.";
    }),
    cloudAction("Передать отчёт капитану",async()=>{
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error("Проверь ID капитана.");
      if (!confirm(`Открыть капитану ${captain} доступ к отчёту${$("includeCode").checked ? " с кодом" : " без кода"}?`)) return "Отправка отменена.";
      await sendProgress(captain,$("includeCode").checked);
      if (invitation===captain) clearInvitation();
      return "Отчёт передан.";
    }),
    cloudAction("Получить разбор",()=>fetchReview()),
    cloudAction("Восстановить свой отчёт из облака",async()=>{
      const row = await checked(reports().select("packet").eq("owner",uid).maybeSingle());
      if (!row) return "В облаке нет отчёта.";
      return restoreReport(row.packet) ? "Журнал восстановлен." : "Восстановление отменено.";
    }),
    cloudAction("Отозвать доступ и удалить облачную копию",async()=>{
      if (!confirm("Удалить из облака свой отчёт и ответ капитана? Локальные копии останутся.")) return "Удаление отменено.";
      localStorage.removeItem(syncKey());
      if (uploading) await Promise.allSettled([uploading]);
      await checked(reports().delete().eq("owner",uid));
      syncStatus("");
      renderCloud();
      return "Облачных копий нет. Локальные копии сохраняются.";
    }));
  setTimeout(pollCrew,0);
}

function clearInvitation() {
  invitation = null;
  sessionStorage.removeItem(invitationKey);
  $("invitePrompt").hidden = true;
  renderCloud();
}
