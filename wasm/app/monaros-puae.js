
/* =========================================================
   Mon AROS : AROS libre personnalisé (message d'accueil, tiroir Perso, thème AmigaOS3.x),
   fabriqué par la compilation GitHub (wasm/monaros) et publié dans monaros/.
   Un clic : téléchargement la première fois (rangé dans la Bibliothèque), puis démarrage.
   ========================================================= */
const MONAROS = "monaros/";
async function monArosInfo() {
  try { const r = await fetch(MONAROS + "version.json", { cache: "no-cache" }); return r.ok ? await r.json() : null; }
  catch (e) { return null; }
}
/* Téléchargement d'un fichier .gz avec progression (le disque fait plusieurs dizaines de Mo) */
async function monArosFetch(url, onPct) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("fichier " + url + " introuvable (" + r.status + ")");
  const total = +r.headers.get("content-length") || 0;
  let got = 0;
  const count = new TransformStream({ transform(ch, c) { got += ch.length; if (total && onPct) onPct(Math.min(99, Math.floor(got * 100 / total))); c.enqueue(ch); } });
  return new Uint8Array(await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
let monArosBusy = false;
async function monArosStart() {
  if (running || starting || monArosBusy) return;
  const btn = $("#lMonAros");
  const info = await monArosInfo();
  if (!info) { toast("Mon AROS n'est pas encore publié sur ce site.", true); return; }
  const all = await DB.all();
  let rom = all.find(r => r.kind === "rom" && r.monaros === info.version);
  let hd = all.find(r => r.kind === "hdf" && r.monaros === info.version);
  monArosBusy = true;
  const label = btn ? btn.textContent : "";
  try {
    if (!hd) {
      if (!confirm("Télécharger Mon AROS (" + info.mo + " Mo) ?\n\nIl sera rangé dans la Bibliothèque comme un disque dur : vos fichiers y restent d'une fois sur l'autre.")) return;
      if (all.some(r => r.kind === "hdf" && r.monaros)) toast("Nouvelle version de Mon AROS : l'ancienne reste dans la Bibliothèque, avec vos fichiers.");
    }
    if (!rom) {
      const u8 = await monArosFetch(MONAROS + "rom.bin.gz");
      rom = { id: newId(), kind: "rom", name: "Mon AROS " + info.version + ".rom", size: u8.length, blob: new Blob([u8]), crc: crc32u8(u8), added: Date.now(),
        label: "AROS de Mon AROS (" + info.version + ")", kickVer: kickVersion(u8), custom: { aros: true, ext: MONAROS + "ext.bin.gz" }, monaros: info.version };
      await DB.put(rom);
    }
    if (!hd) {
      toast("Téléchargement de Mon AROS…");
      const u8 = await monArosFetch(MONAROS + "disque.hdf.gz", p => { if (btn) btn.textContent = "Mon AROS " + p + " %"; });
      if (btn) btn.textContent = "Rangement…";
      hd = { id: newId(), kind: "hdf", name: "Mon AROS.hdf", size: u8.length, blob: new Blob([u8]), crc: crc32u8(u8), added: Date.now(),
        profile: { model: "a1200", accel: "030", fast: "8", cpu: "max" }, kick: rom.id, monaros: info.version };
      await DB.put(hd);
    } else if (hd.kick !== rom.id) { hd.kick = rom.id; await DB.put(hd); }
  } catch (e) { toast("Mon AROS : " + (e.message || e), true); return; }
  finally { monArosBusy = false; if (btn) btn.textContent = label; }
  toast("Mon AROS démarre : AROS " + info.version + ", A1200 avec 68030 et 8 Mo de Fast (profil du disque).");
  launchWith(hd);
}
(async () => {
  const foot = $("#lOpen") && $("#lOpen").parentNode; if (!foot) return;
  const b = document.createElement("button");
  b.className = "gad"; b.id = "lMonAros"; b.textContent = "Mon AROS";
  b.title = "AROS libre personnalisé : un Amiga 1200 complet sur disque dur, prêt à démarrer";
  b.onclick = monArosStart;
  b.hidden = true;
  foot.insertBefore(b, $("#lOpen"));
  const info = await monArosInfo();
  if (info) { b.hidden = false; b.title += " (AROS " + info.version + ", " + info.mo + " Mo à télécharger la première fois)"; }
})();
