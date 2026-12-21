"use strict";

const shipParts = {
  ion:tr("Ion engine"),
  aegis:tr("Plasma shield"),
  delta:tr("Delta wings"),
  orbit:tr("Orbital drone")
};
let walletRevision = 0;

function initHangar() {
  $("dockLink").onclick = ()=>{
    $("hangar").open = true;
    $("hangar").querySelector("summary").focus();
    $("hangar").scrollIntoView({block:"start"});
  };
  $("hangar").ontoggle = ()=>{
    if ($("hangar").open && cloudUser) updateWallet();
  };
  resetWallet();
}

function fitShip(parts) {
  for (const sku of [...Object.keys(shipParts),"nova"]) {
    for (const id of ["ship","shipPreview"]) $(id).classList.toggle(`has-${sku}`,parts.includes(sku));
  }
}

function resetWallet() {
  walletRevision++;
  fitShip([]);
  $("dockLink").textContent = tr("Hangar");
  $("ledger").hidden = true;
  $("transactions").replaceChildren();
  $("modules").replaceChildren();
  $("modules").inert = false;
  $("walletStatus").textContent = cloudUser ? tr("Loading wallet…") : tr("Sign in through the flight log to earn QC and equip modules.");
  if (cloudUser) setTimeout(()=>updateWallet(),0);
}

async function updateWallet(operation="read",sku=null) {
  if (!cloudUser) return;
  const revision = ++walletRevision;
  const uid = cloudUser.id;
  const shop = $("modules");
  const status = $("walletStatus");
  const currentWallet = ()=>revision===walletRevision && uid===cloudUser?.id;
  shop.inert = true;
  status.textContent = tr("Loading wallet…");
  try {
    const {balance,prices,equipped,history} = await checked(cloudClient.rpc("qa_wallet",{operation,sku}));
    if (!currentWallet()) return;
    fitShip(equipped);
    $("dockLink").textContent = `${tr("Hangar")} · ${balance} QC`;
    const confirmed = history.filter(tx=>tx.kind==="mission").length;
    status.textContent = `${balance} QC · ${pilotRank(confirmed)} · ${tr("Confirmed")}: ${confirmed}${equipped.includes("nova") ? ` · ✦ ${tr("Nova crest")}` : ""}`;
    const next = pilotRanks.find(([minimum])=>minimum>confirmed);
    if (next) {
      const [target,rank] = next;
      const label = `${tr("Next rank")}: ${rank} · ${confirmed}/${target}`;
      const progress = node("progress");
      progress.max = target;
      progress.value = confirmed;
      progress.setAttribute("aria-label",label);
      status.append(node("div",label),progress);
    }
    status.append(node("p",tr("Earn 50 QC per mission confirmed by a project captain.")));
    shop.replaceChildren();
    for (const [id,name] of Object.entries(shipParts)) {
      const owned = history.some(tx=>tx.kind==="purchase" && tx.ref===id);
      const active = equipped.includes(id);
      const label = active ? tr("Unequip") : owned ? tr("Equip") : `${tr("Buy")} · ${prices[id]} QC`;
      const button = action("",()=>{
        if (!owned && !confirm(`${name} · ${prices[id]} QC?`)) return;
        updateWallet(active ? "remove" : owned ? "equip" : "buy",id);
      });
      button.append(node("b",name),node("small",label));
      button.disabled = !owned && balance<prices[id];
      if (button.disabled) button.append(node("small",`${tr("Still needed")}: ${prices[id]-balance} QC`));
      button.setAttribute("aria-pressed",active);
      shop.append(button);
    }
    $("ledger").hidden = false;
    $("transactions").replaceChildren();
    for (const tx of history) {
      const label = tx.kind==="expedition" ? `${tr("Team route")} · ${teamRoute({route:tx.ref})?.[0] ?? tx.ref}` :
        tx.kind==="welcome" ? tr("Welcome bonus") : tx.kind==="raid" ? `${tr("Seasonal raid")} · ${tx.ref}` :
        tx.kind==="purchase" ? shipParts[tx.ref] : `${tx.kind==="contract" ? `${tr("Contract")} · ` : ""}${byId.has(tx.ref) ? lessonName(tx.ref) : tx.ref}`;
      const line = node("div");
      line.append(node("span",`${new Date(tx.date).toLocaleDateString(language)} · ${label}`),
        node("b",`${tx.amount>0 ? "+" : ""}${tx.amount} QC`));
      $("transactions").append(line);
    }
    shop.inert = false;
    if (Object.hasOwn(shipParts,sku)) shop.children[Object.keys(shipParts).indexOf(sku)].focus({preventScroll:true});
  } catch (error) {
    if (currentWallet()) {
      status.textContent = `${tr("Communication error")}: ${error.message} `;
      status.append(action(tr("Refresh wallet"),()=>updateWallet()));
    }
  } finally {
    if (currentWallet()) shop.inert = false;
  }
}

function crewStation(energy) {
  const panel = node("div");
  panel.className = "crewStation";
  const stages = [[0,tr("Dock")],[3,tr("Solar arrays")],[8,tr("Research lab")],[16,tr("Orbital city")]];
  const level = stages.filter(([cost])=>energy>=cost).length;
  const graphic = node("div");
  graphic.className = "stationArt";
  graphic.setAttribute("aria-hidden","true");
  for (let i=0;i<level;i++) graphic.append(node("i"));
  panel.append(graphic,node("b",`${tr("Team station")} · ${level}/4 · ${stages[level-1][1]}`),
    node("small",`${tr("Energy")}: ${energy}${level<stages.length ? ` / ${stages[level][0]} → ${stages[level][1]}` : ""}`));
  return panel;
}
