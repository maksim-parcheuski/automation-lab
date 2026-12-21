"use strict";

// Public project settings only. Empty values keep the application fully offline.
const supabaseUrl = "https://cnzzikzkwicqobjsrxsz.supabase.co";
const publishableKey = "sb_publishable_x3wvaLGlZ4lbfMgVVvsm-g_l-1ti0HY";
let cloudClient, cloudUser;
const cloudCrew = new Set();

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
    if (cloudUser?.id!==session?.user.id) cloudCrew.clear();
    cloudUser = session?.user;
    if (!$("bridge").hidden) renderCloud();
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
      announce(message);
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
  el.replaceChildren();
  if (location.protocol==="file:" || (!supabaseUrl && !publishableKey)) {
    el.append(node("small","Локальный режим · Обмен через JSON. Облако не подключено."));
    return;
  }
  el.className = "console";
  if (!cloudUser) {
    el.append(cloudAction("Войти через GitHub",async()=>{
      await connectCloud();
      if (!cloudUser) {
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
  el.append(node("span",`Мой ID: ${uid}`),node("small","Обмен по кнопке. Выход не удаляет локальные данные на этом устройстве."),
    cloudAction("Выйти",async()=>{
      await checked(cloudClient.auth.signOut());
      return "Выход выполнен.";
    }));
  if (captainMode) {
    el.append(node("small","Передай свой ID ученику. Полученные отчёты сохраняются в локальном экипаже."),
      cloudAction("Получить отчёты экипажа",async()=>{
        const rows = await checked(reports().select("pilot,packet").eq("captain",uid));
        const plans = await checked(replies().select("pilot,packet").eq("captain",uid));
        const imported = rows.map(({pilot,packet})=>{
          if (packet.pilot!==pilot) throw new Error("Идентификатор отчёта не совпадает.");
          return packet;
        });
        const saved = new Map(plans.map(({pilot,packet})=>{
          if (checkPacket(packet,"reply").pilot!==pilot) throw new Error("Неверный ответ капитана.");
          return [pilot,packet];
        }));
        addReports(imported,saved);
        cloudCrew.clear();
        rows.forEach(row=>cloudCrew.add(row.pilot));
        return `Получено отчётов: ${rows.length}`;
      }),
      cloudAction("Отправить сохранённый разбор выбранному ученику",async()=>{
        if (!cloudCrew.has(reviewing) || !crew[reviewing]) throw new Error("Сначала получи отчёты и выбери ученика.");
        const {reply:packet,report} = crew[reviewing];
        if (!packet.updated) throw new Error("Сначала сохрани разбор.");
        await checked(replies().upsert({pilot:reviewing,captain:uid,packet}));
        return `Разбор отправлен: ${report.name || report.pilot}`;
      }));
    return;
  }
  const mentor = node("input");
  mentor.placeholder = "ID капитана из его кабинета";
  mentor.setAttribute("aria-label","ID капитана");
  el.append(mentor,
    cloudAction("Передать отчёт капитану",async()=>{
      const captain = mentor.value.trim().toLowerCase();
      if (!uuidPattern.test(captain) || captain===uid) throw new Error("Проверь ID капитана.");
      const packet = reportFor(journal,$("includeCode").checked);
      if (!confirm(`Открыть капитану ${captain} доступ к отчёту${$("includeCode").checked ? " с кодом" : " без кода"}?`)) return "Отправка отменена.";
      await checked(reports().upsert({pilot:packet.pilot,owner:uid,captain,packet}));
      return "Отчёт передан.";
    }),
    cloudAction("Получить разбор",async()=>{
      const row = await checked(replies().select("packet").eq("pilot",journal.pilot).maybeSingle());
      if (!row) return "Ответа пока нет.";
      acceptReply(row.packet);
      return "Разбор получен.";
    }),
    cloudAction("Восстановить свой отчёт из облака",async()=>{
      const row = await checked(reports().select("packet").eq("owner",uid).maybeSingle());
      if (!row) return "В облаке нет отчёта.";
      return restoreReport(row.packet) ? "Журнал восстановлен." : "Восстановление отменено.";
    }),
    cloudAction("Отозвать доступ и удалить облачную копию",async()=>{
      if (!confirm("Удалить из облака свой отчёт и ответ капитана? Локальные копии останутся.")) return "Удаление отменено.";
      await checked(reports().delete().eq("owner",uid));
      return "Облачных копий нет. Локальные копии сохраняются.";
    }));
}
