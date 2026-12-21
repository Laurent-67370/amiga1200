/* =========================================================
   Préréglages « Matériel d'origine » / « Amiga amélioré »
   =========================================================
   Deux réglages d'un clic pour comparer un jeu ou une démo sur la machine telle qu'elle sortait d'usine et sur une
   machine modernisée (Kickstart récent, carte accélératrice, mémoire Fast, lecteurs turbo).
   - Origine : processeur d'origine au cycle près, aucune extension, lecteurs à vitesse réelle, chipset du modèle ;
     Kickstart 1.3 (A500, choix automatique) ou 3.0 / 3.1 (A1200) s'ils sont dans la Bibliothèque.
   - Amélioré : 68030 + FPU et 8 Mo de Fast (A1200), processeur rapide, lecteurs turbo ; le Kickstart le plus récent
     de la Bibliothèque (3.1.4, 3.2…) s'il y en a un.
   Le Kickstart n'est changé que si la Bibliothèque en contient un qui convient ; le reste s'applique toujours. */

const PRESET_HW = {
  orig: { cpu: "orig", compat: "max", accel: "none", fast: "0", z3: "0", rtg: "0", floppy: "orig" },
  plus: {
    a1200: { cpu: "max", compat: "normal", accel: "030", fast: "8", z3: "0", rtg: "0", floppy: "turbo" },
    a500: { cpu: "max", compat: "normal", fast: "8", floppy: "turbo" },
    a600: { cpu: "max", compat: "normal", fast: "8", floppy: "turbo" },
    a3000: { cpu: "max", compat: "normal", accel: "040", floppy: "turbo" },
    a4000: { cpu: "max", compat: "normal", accel: "040", floppy: "turbo" }
  }
};
const presetModel = () => S.model === "cd32" || S.model === "cdtv" ? null : (S.model || "a1200");
function presetHw(kind) {
  const m = presetModel(); if (!m) return null;
  if (kind === "orig") return Object.assign({}, PRESET_HW.orig, CHIP_DEFAULTS);
  return PRESET_HW.plus[m] || PRESET_HW.plus.a1200;
}

/* Kickstart de la Bibliothèque avec leur version (37 = 2.04, 39 = 3.0, 40 = 3.1, 45+ = 3.1.4, 3.2…) */
async function presetKicks() {
  const out = [];
  for (const r of (await DB.all()).filter(x => x.kind === "rom" && !x.cd32)) {
    if (r.kickVer === undefined) { try { r.kickVer = kickVersion(new Uint8Array(await r.blob.slice(0, 16).arrayBuffer())); await DB.put(r); } catch (e) { r.kickVer = null; } }
    if (r.kickVer) out.push(r);
  }
  return out;
}
/* Kickstart à prendre : { key: "romId"|"romId500", id } ou null (on n'y touche pas) */
async function presetRom(kind) {
  const m = presetModel(); if (m !== "a1200" && m !== "a500") return null;
  const key = m === "a500" ? "romId500" : "romId", ks = await presetKicks();
  if (kind === "orig") {
    if (m === "a500") return { key, id: "auto" }; /* le 1.x le plus proche du 1.3 */
    const o = ks.filter(r => r.kickVer[0] === 39 || r.kickVer[0] === 40).sort((a, b) => b.kickVer[0] - a.kickVer[0]);
    return o.length ? { key, id: o[0].id } : null;
  }
  const best = ks.filter(r => r.kickVer[0] >= (m === "a500" ? 37 : 40)).sort((a, b) => b.kickVer[0] - a.kickVer[0] || (b.kickVer[1] || 0) - (a.kickVer[1] || 0))[0];
  return best ? { key, id: best.id } : null;
}
const presetRomName = async id => {
  if (id === "auto") { const e = await romFor500(); if (e === "aros") return "AROS (aucun Kickstart 1.x dans la Bibliothèque)"; id = e; }
  if (id === "aros") return "AROS";
  const r = await DB.get(id); return r ? (r.label || r.name) : "?";
};

/* Préréglage qui correspond aux réglages actuels ("orig", "plus" ou "") */
function presetCurrent() {
  for (const kind of ["orig", "plus"]) {
    const hw = presetHw(kind);
    const def = Object.assign({ z3: "0", rtg: "0", accel: "none" }, CHIP_DEFAULTS);
    if (hw && Object.keys(hw).every(k => String(S[k] === undefined ? (def[k] || "") : S[k]) === String(hw[k]))) return kind;
  }
  return "";
}
function presetUi() {
  const box = $("#presetBox"); if (!box) return;
  const m = presetModel(), cur = presetCurrent();
  for (const b of box.querySelectorAll("button[data-preset]")) { b.disabled = !m; b.setAttribute("aria-pressed", String(b.dataset.preset === cur)); }
  $("#presetState").textContent = !m ? "Les consoles CD gardent leur matériel d'origine."
    : cur === "orig" ? "Actuellement : matériel d'origine." : cur === "plus" ? "Actuellement : Amiga amélioré." : "Actuellement : réglages personnalisés.";
}
async function presetApply(kind) {
  const hw = presetHw(kind); if (!hw) return;
  Object.assign(S, hw);
  const rom = await presetRom(kind);
  let romTxt = "";
  if (rom) { S[rom.key] = rom.id; romTxt = " Kickstart : " + await presetRomName(rom.id) + "."; }
  else if (presetModel() === "a1200" || presetModel() === "a500")
    romTxt = kind === "orig" ? " Kickstart inchangé (aucun 3.0 / 3.1 dans la Bibliothèque)." : " Kickstart inchangé (aucun plus récent dans la Bibliothèque).";
  saveSettings(); syncSettingsForm();
  try { await renderRomChoices(); } catch (e) {}
  if (typeof renderLauncherSoon === "function") renderLauncherSoon();
  presetUi();
  toast((kind === "orig" ? "Matériel d'origine" : "Amiga amélioré") + " :" + romTxt + (running ? " S'applique au prochain allumage." : ""));
}
{
  const box = $("#presetBox");
  if (box) box.addEventListener("click", e => { const b = e.target.closest("button[data-preset]"); if (b && !b.disabled) presetApply(b.dataset.preset); });
  const _s = syncSettingsForm; syncSettingsForm = () => { _s(); presetUi(); };
  $("#winSettings").addEventListener("change", () => presetUi());
  presetUi();
}
