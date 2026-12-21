/* =========================================================
   Atelier Kickstart : analyser et personnaliser sa propre ROM
   =========================================================
   Tout se passe dans le navigateur, sur une ROM de la Bibliothèque (jamais envoyée nulle part) :
   - liste des modules résidents (étiquettes RomTag $4AFC : nom, version, type, priorité, taille) ;
   - désactiver / réactiver un module (son mot $4AFC devient $4AFD : exec ne le voit plus), changer sa priorité ;
   - ajouter un module résident prévu pour la ROM (exécutable Amiga à hunks, sans BSS), relogé dans l'espace libre ;
     exec garde, à nom égal, la version la plus récente ;
   - somme de contrôle recalculée, enregistrement comme nouvelle ROM de la Bibliothèque, démarrage immédiat ;
   - export .rom, ou en deux moitiés 16 bits pour graver les deux EPROM 27C400 d'un A1200.
   La ROM modifiée reste pour l'usage personnel : le Kickstart d'origine appartient à ses ayants droit. */

const KS = { src: null, orig: null, rom: null, base: 0, log: [], free: null };

/* ---- Lecture / écriture big-endian ---- */
const ksR32 = (u8, i) => ((u8[i] << 24) | (u8[i + 1] << 16) | (u8[i + 2] << 8) | u8[i + 3]) >>> 0;
const ksW32 = (u8, i, v) => { u8[i] = v >>> 24; u8[i + 1] = (v >>> 16) & 255; u8[i + 2] = (v >>> 8) & 255; u8[i + 3] = v & 255; };
const ksBaseOf = u8 => u8.length === 262144 ? 0xFC0000 : 0x1000000 - u8.length; /* 512 Ko : $F80000 */
const ksHex = (v, n) => "$" + (v >>> 0).toString(16).toUpperCase().padStart(n || 6, "0");

/* Somme de contrôle Kickstart : somme des mots longs avec report ; une ROM valide donne $FFFFFFFF */
function ksSum(u8) {
  let s = 0;
  for (let i = 0; i + 3 < u8.length; i += 4) { s += ksR32(u8, i); if (s > 0xFFFFFFFF) s -= 0xFFFFFFFF; }
  return s >>> 0;
}
function ksFixSum(u8) {
  const p = u8.length - 24; ksW32(u8, p, 0);
  ksW32(u8, p, (~ksSum(u8)) >>> 0);
}

/* Chaîne C à une adresse de la ROM */
function ksStr(u8, base, addr) {
  const i = addr - base; if (i < 0 || i >= u8.length) return "";
  let s = ""; for (let k = i; k < u8.length && k < i + 120 && u8[k]; k++) s += String.fromCharCode(u8[k]);
  return s.replace(/[\r\n]+$/, "");
}

/* Modules résidents : $4AFC (actif) ou $4AFD (désactivé ici), suivi d'un pointeur sur lui-même */
const KS_TYPES = { 0: "inconnu", 3: "device", 8: "ressource", 9: "bibliothèque", 15: "système", 6: "tâche" };
function ksScan(u8, base) {
  const mods = [];
  for (let i = 0; i + 26 <= u8.length; i += 2) {
    if (u8[i] !== 0x4A || (u8[i + 1] !== 0xFC && u8[i + 1] !== 0xFD) || ksR32(u8, i + 2) !== base + i) continue;
    const addr = base + i, end = ksR32(u8, i + 6);
    mods.push({
      off: i, addr, on: u8[i + 1] === 0xFC, end, flags: u8[i + 10], ver: u8[i + 11], type: u8[i + 12],
      pri: (u8[i + 13] << 24) >> 24, name: ksStr(u8, base, ksR32(u8, i + 14)), id: ksStr(u8, base, ksR32(u8, i + 18))
    });
  }
  mods.forEach((m, k) => {
    const next = k + 1 < mods.length ? mods[k + 1].addr : base + u8.length - 32;
    m.size = m.end > m.addr && m.end <= base + u8.length ? m.end - m.addr : next - m.addr;
  });
  return mods;
}

/* Plus grand espace libre (octets $FF ou $00 à la suite), hors modules et hors fin de ROM (somme, vecteurs) */
function ksFree(u8, mods) {
  const busy = new Uint8Array(u8.length);
  for (const m of mods) busy.fill(1, m.off, Math.min(u8.length, m.off + Math.max(26, m.size)));
  busy.fill(1, u8.length - 32);
  /* Le remplissage $FF d'abord (celui des ROM gravées) ; une suite de zéros peut être une table : seulement si elle
     est bien plus grande */
  let best = { off: 0, len: 0 };
  for (const fill of [0xFF, 0x00]) {
    if (fill === 0x00 && best.len >= 256) break;
    let start = -1;
    for (let i = 0; i <= u8.length; i++) {
      const ok = i < u8.length && u8[i] === fill && !busy[i];
      if (ok && start < 0) start = i;
      if (!ok && start >= 0) {
        const s = (start + 15) & ~15, len = (i - s) & ~3; /* une marge de 16 octets après le code qui précède */
        if (len > best.len) best = { off: s, len, fill };
        start = -1;
      }
    }
  }
  return best;
}

/* ---- Exécutable Amiga à hunks → modules relogés à une adresse de la ROM ---- */
function ksParseHunks(u8) {
  let p = 0; const rl = () => { const v = ksR32(u8, p); p += 4; return v; };
  if (rl() !== 0x3F3) throw new Error("ce n'est pas un exécutable Amiga (HUNK_HEADER absent)");
  while (rl()) {} /* noms de bibliothèques résidentes */
  const n = rl(), first = rl(), last = rl(), hunks = [];
  for (let k = first; k <= last; k++) { let s = rl(); if ((s >>> 30) === 3) rl(); hunks.push({ size: (s & 0x3FFFFFFF) * 4, data: null, bss: false, rel: [] }); }
  if (n !== hunks.length) throw new Error("en-tête de hunks incohérent");
  let h = -1;
  while (p + 4 <= u8.length) {
    const t = rl() & 0x3FFFFFFF;
    if (t === 0x3E9 || t === 0x3EA) { const len = rl() * 4; h++; hunks[h].data = u8.slice(p, p + len); p += len; }
    else if (t === 0x3EB) { const len = rl() * 4; h++; hunks[h].bss = len > 0 || hunks[h].size > 0; }
    else if (t === 0x3EC) { for (let c; (c = rl());) { const to = rl(); for (let k = 0; k < c; k++) hunks[h].rel.push([to, rl()]); } }
    else if (t === 0x3FC || t === 0x3F7) { /* RELOC32SHORT : mots de 16 bits */
      const rw = () => { const v = (u8[p] << 8) | u8[p + 1]; p += 2; return v; };
      for (let c; (c = rw());) { const to = rw(); for (let k = 0; k < c; k++) hunks[h].rel.push([to, rw()]); }
      if (p & 2) p += 2;
    }
    else if (t === 0x3F0) { for (let l; (l = rl());) p += (l & 0xFFFFFF) * 4 + 4; }
    else if (t === 0x3F1) { p += rl() * 4; }
    else if (t === 0x3F2) { /* HUNK_END */ }
    else throw new Error("hunk " + ksHex(t, 3) + " non géré");
  }
  if (hunks.some(x => x.bss)) throw new Error("le module a besoin de mémoire vive (hunk BSS) : il n'est pas prévu pour la ROM");
  return hunks;
}
function ksPlace(hunks, addr) {
  const at = []; let a = addr;
  for (const x of hunks) { at.push(a); a += (Math.max(x.size, x.data ? x.data.length : 0) + 3) & ~3; }
  const out = new Uint8Array(a - addr);
  hunks.forEach((x, k) => {
    if (x.data) out.set(x.data, at[k] - addr);
    for (const [to, o] of x.rel) { const i = at[k] - addr + o; ksW32(out, i, (ksR32(out, i) + at[to]) >>> 0); }
  });
  return out;
}

/* ---- État de l'atelier ---- */
async function ksLoad(rec) {
  let u8 = await plainRomBytes(new Uint8Array(await rec.blob.arrayBuffer()));
  if (!u8) { toast("Ce Kickstart Amiga Forever est chiffré : importez d'abord rom.key.", true); return; }
  u8 = undoubleRom(u8);
  if (u8.length !== 262144 && u8.length !== 524288) { toast("Taille inhabituelle (" + u8.length + " octets) : l'atelier lit les ROM de 256 et 512 Ko.", true); return; }
  Object.assign(KS, { src: rec, orig: u8.slice(), rom: u8.slice(), base: ksBaseOf(u8), log: [] });
  kickRender();
}
const ksMods = () => ksScan(KS.rom, KS.base);
function ksChange(txt) { KS.log.push(txt); kickRender(); }
function ksToggle(off) {
  const m = ksMods().find(x => x.off === off); if (!m) return;
  if (m.on && /^(exec\.library|expansion\.library|strap|romboot\.library|dos\.library)$/.test(m.name)
    && !confirm(m.name + " est indispensable au démarrage : sans lui, l'Amiga ne démarrera plus sur cette ROM. Le désactiver quand même ?")) return;
  KS.rom[off + 1] = m.on ? 0xFD : 0xFC;
  ksChange((m.on ? "Désactivé : " : "Réactivé : ") + m.name);
}
function ksSetPri(off, v) {
  const m = ksMods().find(x => x.off === off); v = Math.max(-128, Math.min(127, Math.round(+v || 0)));
  if (!m || m.pri === v) return;
  KS.rom[off + 13] = v & 255; ksChange("Priorité de " + m.name + " : " + m.pri + " → " + v);
}
function ksAddBytes(u8, what, patch) {
  try {
    const hunks = ksParseHunks(u8), mods = ksMods(), free = ksFree(KS.rom, mods);
    if (patch) patch(hunks);
    const need = hunks.reduce((s, x) => s + ((Math.max(x.size, x.data ? x.data.length : 0) + 3) & ~3), 0);
    if (need > free.len) throw new Error("il faut " + need + " octets, il en reste " + free.len + " de libres dans la ROM : désactivez puis retirez un module dont vous n'avez pas besoin");
    const blob = ksPlace(hunks, KS.base + free.off);
    const found = ksScan(blob, KS.base + free.off);
    if (!found.length) throw new Error("aucune étiquette RomTag : ce fichier n'est pas un module résident");
    KS.rom.set(blob, free.off);
    const m = found[0], old = mods.filter(x => x.on && x.name === m.name);
    let txt = "Ajouté : " + (m.id || m.name) + " (" + need + " octets à " + ksHex(KS.base + free.off) + ")";
    if (old.length) txt += old.some(x => x.ver >= m.ver) ? " — attention : la ROM contient déjà ce module en version égale ou plus récente, désactivez l'ancien" : " — remplace la version " + old.map(x => x.ver).join(", ");
    ksChange(txt);
    return true;
  } catch (e) { toast(what + " : " + e.message, true); return false; }
}
function ksAddFile(file) { file.arrayBuffer().then(buf => ksAddBytes(new Uint8Array(buf), file.name)); }
/* Retirer un module désactivé : sa place (de l'étiquette à rt_EndSkip) redevient libre ($FF) */
function ksRemove(off) {
  const m = ksMods().find(x => x.off === off); if (!m || m.on) return;
  if (!(m.end > m.addr && m.end <= KS.base + KS.rom.length - 32)) { toast(m.name + " : sa fin (rt_EndSkip) n'est pas fiable, il reste en place.", true); return; }
  if (!confirm("Retirer " + m.name + " de la ROM ? Ses " + (m.end - m.addr) + " octets deviennent libres pour d'autres modules.")) return;
  KS.rom.fill(0xFF, m.off, m.end - KS.base);
  ksChange("Retiré : " + m.name + " (" + (m.end - m.addr) + " octets libérés)");
}

/* Écran de démarrage d'exemple (wasm/app/kickstart/ecran-demarrage.s, assemblé par le 68k Trainer) : ses quatre
   lignes de texte sont des fiches de 32 octets (couleur, ordonnée, 30 caractères) qu'on remplace avant l'ajout */
const KS_ECRAN = "AAAD8wAAAAAAAAABAAAAAAAAAAAAAAC9AAAD6QAAAL1K/AAAAAAAAALyAQEA2AAAAr4AAALOAAAAGkjnPz4oTkP6AotwAE6u/dgmQEqAZwABRiA8AABSjCI8AAEAAk6u/zoqQEqAZwABJixLQe1QZHACIjwAAAFAJDwAAAEATq7+eitNUGxB7SgAK0hQcEPtUABOrv86Qe1QZCtIUARD7VAAIGsAmk6u/75wAXgQLDwAAAEvYQAA6HAAeBQsPAAAASthAADaRfoBhHgAGBpnDnoAGhphAADkReoAHmDsQfoBOEPtUIxwDCLYUcj//CANdHB2ATIC0kEywUhAMsBUQTLBSEAywNC8AAAoAFRCUcv/5CI8LAH//nQAIsEy/AGAMALkSDYC5kvhS4BDMsDSvAQAAABSQrR8ADJm3nD+IoBB+QDf8ABhAACqQ+1QjCFJAIAxQACIMXyDgACWPjwAx2EAAJAIOQAGAL/gAWcEUc//8GEAAH4hawAmAIAxQACIIk0gPAAAUowsTE6u/y4iSyxMTq7+YkzffPxwAE51Q+1QAE6u/qpD7VAAIAQiBCQGJgaWfABATu7+zkPtUAAgBE6u/qogSnb/UoNKGGb6IDwAAAFAIgPniZCB4ogiBUPtUABOrv8QQ+1QACBKIANO7v/EICgABMC8AAH/ALC8AAEvAGbuICgABMC8AAH/ALC8AAEvAGfuTnUB/AAAAI4sgQCQLMEAkgA4AJQA0AEAIgABAgAAAQQAAAEIAAABCgAAAYIPgAGED/8BhgWvA0ZBTUlHQSAxMjAwAAAAAAAAAAAAAAAAAAAAAAAAAAACZEtpY2tzdGFydCAzLjIgYmlzAAAAAAAAAAAAAAAAAAKWRGVtYXJyYWdlLi4uAAAAAAAAAAAAAAAAAAAAAAAAAchCb3V0b24gZ2F1Y2hlIDogcGFzc2VyAAAAAAAAAAAAZ3JhcGhpY3MubGlicmFyeQBlY3Jhbi5kZW1hcnJhZ2UAZWNyYW4uZGVtYXJyYWdlIDEuMCAoMjEuMTIuMjAyNikNCgAATnEAAAPsAAAABQAAAAAAAAACAAAABgAAAA4AAAASAAAAFgAAAAAAAAPy";
function ksAddEcran() {
  const vals = [...$$("#abKick [data-ks-txt]")].map(i => i.value);
  const u8 = Uint8Array.from(atob(KS_ECRAN), c => c.charCodeAt(0));
  ksAddBytes(u8, "Écran de démarrage", hunks => {
    const d = hunks[0].data, mark = [3, 70, 65, 77, 73, 71, 65]; /* 3, 70, "AMIGA" */
    let at = -1;
    for (let i = 0; i < d.length - 7 && at < 0; i++) if (mark.every((v, k) => d[i + k] === v)) at = i;
    if (at < 0) throw new Error("textes introuvables");
    vals.forEach((t, k) => {
      const r = at + k * 32 + 2; d.fill(0, r, r + 30);
      [...t.slice(0, 29)].forEach((c, j) => { d[r + j] = c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63; });
    });
  });
}
async function ksSave(boot) {
  if (!KS.rom) return;
  const u8 = KS.rom.slice(); ksFixSum(u8);
  const typed = ($("#ksName") && $("#ksName").value.trim()) || "";
  const base = typed || (KS.src.label || KS.src.name).replace(/\s*\(perso[^)]*\)\s*$/, "");
  const name = base + " (perso " + new Date().toLocaleDateString("fr-FR") + ")";
  const rec = { id: newId(), kind: "rom", name: name.replace(/[\\/:*?"<>|]/g, "-") + ".rom", label: name, size: u8.length, blob: new Blob([u8]),
    crc: crc32u8(u8), added: Date.now(), kickVer: kickVersion(u8), custom: { from: KS.src.id, log: KS.log.slice(), aros: KS.src.id === "aros" || !!(KS.src.custom && KS.src.custom.aros), ext: KS.src.custom && KS.src.custom.ext } };
  await DB.put(rec);
  if (u8.length === 262144) S.romId500 = rec.id; else S.romId = rec.id;
  saveSettings();
  try { await renderRomChoices(); } catch (e) {}
  Object.assign(KS, { src: rec, orig: u8.slice(), rom: u8.slice(), log: [] });
  kickRender();
  toast("ROM enregistrée dans la Bibliothèque et choisie pour l'" + (u8.length === 262144 ? "Amiga 500" : "Amiga 1200") + " : " + name + "."
    + (running && !boot ? " Éteignez puis rallumez pour l'utiliser." : ""));
  if (boot) {
    S.model = u8.length === 262144 ? "a500" : (S.model === "a500" || S.model === "cd32" || S.model === "cdtv" ? "a1200" : S.model); saveSettings();
    if (running) await powerOff();
    if (typeof abClose === "function") abClose();
    powerOn();
  }
}
function ksExport(split) {
  if (!KS.rom) return;
  const u8 = KS.rom.slice(); ksFixSum(u8);
  const nm = (KS.src.label || KS.src.name).replace(/[^\w.() -]+/g, "_").replace(/\.rom$/i, "");
  if (!split) return download(u8, nm + ".rom");
  /* A1200 / A4000 : deux EPROM 16 bits, l'une les bits 31-16 de chaque mot long, l'autre les bits 15-0 */
  const hi = new Uint8Array(u8.length / 2), lo = new Uint8Array(u8.length / 2);
  for (let i = 0, j = 0; i < u8.length; i += 4, j += 2) { hi[j] = u8[i]; hi[j + 1] = u8[i + 1]; lo[j] = u8[i + 2]; lo[j + 1] = u8[i + 3]; }
  download(hi, nm + "-hi.bin"); setTimeout(() => download(lo, nm + "-lo.bin"), 400);
}

/* ---- Interface (panneau « Atelier Kickstart » de la configuration) ---- */
const ksEsc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
async function kickRender() {
  const box = $("#abKick"); if (!box) return;
  const roms = (await DB.all()).filter(r => r.kind === "rom" && !r.cd32).sort((a, b) => a.added - b.added);
  const opts = roms.map(r => `<option value="${r.id}"${KS.src && KS.src.id === r.id ? " selected" : ""}>${ksEsc(r.label || r.name)}</option>`).join("");
  let html = `<div class="ks-top"><label>ROM de la Bibliothèque <select id="ksPick"><option value="">— choisir —</option><option value="aros"${KS.src && KS.src.id === "aros" ? " selected" : ""}>AROS (libre, intégré)</option>${opts}</select></label></div>`;
  if (!KS.rom) {
    html += `<p class="hint">Choisissez une ROM : l'atelier en montre les modules et vous permet de la personnaliser. Rien ne quitte ce navigateur. La ROM modifiée est pour votre usage : le Kickstart d'origine appartient à ses ayants droit (AROS, lui, est libre).</p>`;
  } else {
    const mods = ksMods(), sum = ksSum(KS.rom), free = ksFree(KS.rom, mods), v = kickVersion(KS.rom);
    KS.free = free;
    html += `<p class="ks-info">${KS.rom.length / 1024} Ko à ${ksHex(KS.base)} · ${v ? "version " + v[0] + "." + v[1] + " · " : ""}${mods.length} modules · `
      + (sum === 0xFFFFFFFF ? "somme de contrôle correcte" : "somme de contrôle " + (KS.log.length ? "à recalculer (automatique à l'enregistrement)" : "incorrecte")) + ` · espace libre : ${(free.len / 1024).toFixed(1)} Ko</p>`;
    html += `<div class="ks-table"><table><thead><tr><th>Actif</th><th>Module</th><th>Version</th><th>Type</th><th>Priorité</th><th>Taille</th><th>Adresse</th><th></th></tr></thead><tbody>`
      + mods.map(m => `<tr class="${m.on ? "" : "off"}" title="${ksEsc(m.id)}"><td><input type="checkbox" data-ks-on="${m.off}"${m.on ? " checked" : ""}></td>`
        + `<td>${ksEsc(m.name || "?")}</td><td>${m.ver}</td><td>${KS_TYPES[m.type] || m.type}</td>`
        + `<td><input type="number" min="-128" max="127" value="${m.pri}" data-ks-pri="${m.off}"></td><td>${(m.size / 1024).toFixed(1)} Ko</td><td>${ksHex(m.addr)}</td><td>${m.on ? "" : `<button type="button" class="gad small" data-ks-rm="${m.off}">Retirer</button>`}</td></tr>`).join("")
      + `</tbody></table></div>`;
    html += `<details class="ks-ecran"><summary>Écran de démarrage personnel</summary>
      <p class="hint">Un module de 830 octets qui affiche votre écran 4 secondes juste avant « insérez une disquette » (bouton gauche de la souris : passer). Source à modifier dans le 68k Trainer : wasm/app/kickstart/ecran-demarrage.s.</p>
      ${["AMIGA 1200", "Kickstart 3.2 bis", "Demarrage...", "Bouton gauche : passer"].map((t, k) => `<label>${["Titre", "Ligne 2", "Ligne 3", "Ligne 4"][k]} <input type="text" maxlength="29" data-ks-txt value="${t}"></label>`).join("")}
      <button type="button" class="gad" data-ks="ecran">Ajouter l'écran de démarrage</button></details>
      <label class="ks-name">Nom de ma ROM <input type="text" id="ksName" maxlength="60" placeholder="${ksEsc((KS.src.label || KS.src.name).replace(/\s*\(perso[^)]*\)\s*$/, ""))}" value="${ksEsc(KS.name || "")}"></label>`;
    html += `<div class="ks-btns">
      <button type="button" class="gad" data-ks="add">Ajouter un module…</button>
      <button type="button" class="gad" data-ks="reset"${KS.log.length ? "" : " disabled"}>Annuler les modifications</button>
      <button type="button" class="gad primary" data-ks="save"${KS.log.length ? "" : " disabled"}>Enregistrer ma ROM</button>
      <button type="button" class="gad" data-ks="boot">Enregistrer et démarrer</button>
      <button type="button" class="gad" data-ks="rom">Exporter .rom</button>
      <button type="button" class="gad" data-ks="eprom"${KS.rom.length === 524288 ? "" : " hidden"}>Exporter pour EPROM (2 × 16 bits)</button></div>`;
    if (KS.log.length) html += `<ul class="ks-log">${KS.log.map(t => "<li>" + ksEsc(t) + "</li>").join("")}</ul>`;
    if (KS.src.custom && KS.src.custom.log && KS.src.custom.log.length && !KS.log.length)
      html += `<p class="hint">ROM personnalisée. Modifications : ${ksEsc(KS.src.custom.log.join(" ; "))}.</p>`;
  }
  html += `<details class="ks-help"><summary>Ce que l'atelier peut améliorer, et ce qui se règle ailleurs</summary>
    <ul>
      <li><b>Correctifs, disques durs</b> : remplacez un module par une version plus récente que vous possédez (scsi.device pour les disques de plus de 4 Go, FastFileSystem, exec…), ou ajoutez un module. Il doit être prévu pour la ROM : exécutable Amiga avec une étiquette RomTag et sans BSS (Remus et les modules « ROM-able » en fournissent).</li>
      <li><b>Écran de démarrage</b> : c'est le module <i>strap</i> qui le dessine ; un module ajouté de priorité plus haute peut s'afficher avant lui.</li>
      <li><b>Vitesse</b> : Configuration → Démarrage rapide → « Amiga amélioré » (68030, mémoire Fast, lecteurs turbo).</li>
      <li><b>Graphismes du Workbench</b> : carte graphique RTG (panneau Carte RTG, cœur WinUAE 6) et ses pilotes, installés sur le disque dur ; pas dans la ROM.</li>
      <li><b>Internet</b> : sur un vrai Amiga, une pile TCP/IP (Roadshow, AmiTCP) installée sur le disque ; un navigateur ne donne pas de connexion réseau directe à l'émulateur.</li>
      <li><b>EPROM</b> : l'export « 2 × 16 bits » donne les deux fichiers à graver pour un A1200 ou un A4000 (27C400) ; selon le programmateur, il faut parfois inverser l'ordre des octets.</li>
    </ul></details>`;
  box.innerHTML = html;
}
{
  const park = document.createElement("div"); park.hidden = true;
  park.innerHTML = `<div id="abKick" class="ks"></div>`; document.body.appendChild(park);
  const box = park.firstChild;
  box.addEventListener("change", async e => {
    const t = e.target;
    if (t.id === "ksPick") {
      if (KS.log.length && !confirm("Abandonner les modifications non enregistrées ?")) { t.value = KS.src ? KS.src.id : ""; return; }
      if (!t.value) { Object.assign(KS, { src: null, rom: null, log: [] }); return kickRender(); }
      if (t.value === "aros") {
        const u8 = await fetchGz("aros-rom.bin.gz");
        return ksLoad({ id: "aros", name: "AROS.rom", label: "AROS", blob: new Blob([u8]) });
      }
      return ksLoad(await DB.get(t.value));
    }
    if (t.dataset.ksOn) ksToggle(+t.dataset.ksOn);
    if (t.dataset.ksPri) ksSetPri(+t.dataset.ksPri, t.value);
    if (t.id === "ksName") KS.name = t.value;
  });
  box.addEventListener("click", e => {
    const rm = e.target.closest("[data-ks-rm]"); if (rm) return ksRemove(+rm.dataset.ksRm);
    const b = e.target.closest("[data-ks]"); if (!b || b.disabled) return;
    const k = b.dataset.ks;
    if (k === "add") pickFile("", ksAddFile);
    else if (k === "reset") { KS.rom = KS.orig.slice(); KS.log = []; kickRender(); }
    else if (k === "save") ksSave(false);
    else if (k === "boot") ksSave(true);
    else if (k === "rom") ksExport(false);
    else if (k === "eprom") ksExport(true);
    else if (k === "ecran") ksAddEcran();
  });
}
