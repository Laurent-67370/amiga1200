
/* =========================================================
   Débogueur 68000 (cœur WinUAE 6) : bouton « Débogueur » ou Maj+F12 (comme dans WinUAE).
   C'est le débogueur de WinUAE, relié à la page (wasm-amiberry/patches/0002-debogueur-web.patch) : l'Amiga s'arrête
   sur une instruction, on lit les registres, le code désassemblé, la mémoire, les puces et la liste Copper, on avance
   d'une instruction, on pose des points d'arrêt. Les boutons envoient les commandes de WinUAE ; la ligne du bas
   accepte toutes les autres (h pour l'aide). Le fil de l'émulation attend la commande suivante : la page, elle,
   reste libre.
   ========================================================= */
const DBG = { ouvert: false, file: [], hist: [], hi: -1, timer: 0, buf: 0, attache: false, detacher: 0 };
function dbgDispo() {
  return !!(running && machine && machine.threaded && machine.M && typeof machine.M._amb_dbg_attach === "function");
}
function dbgArrete() { return !!(DBG.attache && machine && machine.M && machine.M._amb_dbg_waiting()); }
function dbgEcrire(t, cls) {
  const o = $("#dbgOut");
  if (cls) { const s = document.createElement("span"); s.className = cls; s.textContent = t; o.appendChild(s); }
  else o.appendChild(document.createTextNode(t));
  /* Tampon borné : on garde la fin */
  while (o.textContent.length > 200000 && o.firstChild) o.removeChild(o.firstChild);
  o.scrollTop = o.scrollHeight;
}
function dbgEnvoyer(cmd) {
  const M = machine.M, p = M.stringToNewUTF8(cmd);
  try { M._amb_dbg_cmd(p); } finally { M._free(p); }
}
/* L'Amiga s'arrête à l'instruction suivante (pris entre deux images, verrou du frontal) */
function dbgArreter() {
  if (!dbgDispo() || dbgArrete()) return;
  if (paused) $("#btnPause").click();
  const M = machine.M;
  if (!M._fe_lock()) return; /* déjà arrêté */
  try { M._amb_dbg_break(); } finally { M._fe_unlock(); }
}
/* Commande : envoyée tout de suite si l'Amiga est arrêté, sinon après l'arrêt */
function dbgCommande(cmd, echo = true) {
  if (!dbgDispo()) return;
  cmd = String(cmd || "").trim();
  if (!cmd) return;
  if (/^q\b/i.test(cmd)) { dbgEcrire("« q » (quitter l'émulateur) n'est pas disponible ici : fermez le panneau pour reprendre.\n", "dbg-note"); return; }
  if (echo) dbgEcrire("> " + cmd + "\n", "dbg-cmd");
  if (dbgArrete()) dbgEnvoyer(cmd);
  else { DBG.file.push(cmd); dbgArreter(); }
}
function dbgLire() {
  if (!dbgDispo()) { if (DBG.detacher) dbgDetacher(); dbgEtat(); return; }
  const M = machine.M;
  /* Fermeture : points d'arrêt retirés (« fd »), débogueur fermé (« x »), puis la page se détache */
  if (DBG.detacher) {
    if (!DBG.file.length && !dbgArrete()) return dbgDetacher();
    if (performance.now() - DBG.detacher > 3000) { machine.dbgLibere(true); return dbgDetacher(); }
  }
  if (!DBG.buf) DBG.buf = M._malloc(65536);
  for (let i = 0; i < 8; i++) {
    const n = M._amb_dbg_read(DBG.buf, 65536);
    if (!n) break;
    dbgEcrire(M.UTF8ToString(DBG.buf, n).replace(/\r/g, "").replace(/\n?>$/, "\n"));
  }
  if (dbgArrete() && DBG.file.length) dbgEnvoyer(DBG.file.shift());
  if (DBG.ouvert) dbgEtat();
}
function dbgDetacher() {
  clearInterval(DBG.timer); DBG.timer = 0; DBG.detacher = 0; DBG.file = [];
  if (machine && machine.M && typeof machine.M._amb_dbg_attach === "function") machine.M._amb_dbg_attach(0);
  DBG.attache = false;
}
function dbgEtat() {
  const e = $("#dbgEtat"); if (!e) return;
  const dispo = dbgDispo(), arr = dispo && dbgArrete();
  e.textContent = !running ? "Amiga éteint" : !dispo ? "cœur WinUAE 6 nécessaire" : arr ? "arrêté" : "en marche";
  e.className = "dbg-etat " + (arr ? "arrete" : dispo ? "marche" : "indispo");
  for (const b of $$("#dbgPanel [data-d]")) if (b.dataset.d !== "fermer" && b.dataset.d !== "effacer") b.disabled = !dispo;
  $("#dbgCmd").disabled = !dispo;
  if (arr) $("#statFps").textContent = "débogueur";
}
function dbgOuvrir() {
  if (DBG.ouvert) return;
  DBG.ouvert = true;
  $("#dbgPanel").hidden = false;
  document.body.classList.add("dbg-ouvert");
  DBG.detacher = 0; DBG.file = [];
  if (dbgDispo()) {
    machine.M._amb_dbg_attach(1); DBG.attache = true;
    if (!$("#dbgOut").textContent) dbgEcrire("Débogueur 68000 de WinUAE. « Arrêter » met l'Amiga en pause sur une instruction ; « Pas » exécute une instruction ; « Continuer » repart jusqu'au prochain point d'arrêt. Adresses en hexadécimal (ex. 40000, ou pc). Aide complète : h.\n", "dbg-note");
    dbgArreter();
  } else if (running) dbgEcrire(E.core !== "winuae6" ? "Le débogueur demande le cœur WinUAE 6 (Configuration → Processeur et FPU), puis rallumer l'Amiga.\n" : "Le débogueur n'est pas disponible dans ce navigateur.\n", "dbg-note");
  clearInterval(DBG.timer); DBG.timer = setInterval(dbgLire, 60);
  dbgEtat();
}
function dbgFermer() {
  if (!DBG.ouvert) return;
  DBG.ouvert = false; DBG.file = [];
  $("#dbgPanel").hidden = true;
  document.body.classList.remove("dbg-ouvert");
  if (machine) machine.inputBlocked = false;
  if (!DBG.attache || !dbgDispo()) return dbgDetacher();
  /* Points d'arrêt retirés et débogueur fermé, puis l'Amiga repart (voir dbgLire) */
  DBG.file = ["fd", "x"]; DBG.detacher = performance.now();
  if (!dbgArrete()) dbgArreter();
}
function dbgBasculer() { DBG.ouvert ? dbgFermer() : dbgOuvrir(); }
{
  const p = document.createElement("section");
  p.id = "dbgPanel"; p.className = "dbg-panel"; p.hidden = true;
  p.setAttribute("aria-label", "Débogueur 68000");
  p.innerHTML =
    '<header class="dbg-tete"><b>Débogueur 68000</b><span id="dbgEtat" class="dbg-etat"></span>' +
    '<button type="button" data-d="fermer" class="dbg-x" aria-label="Fermer le débogueur" title="Fermer (Maj+F12)">✕</button></header>' +
    '<div class="dbg-btns">' +
    '<button type="button" data-d="arreter" title="Arrêter l\'Amiga sur l\'instruction en cours">⏸ Arrêter</button>' +
    '<button type="button" data-d="g" title="Reprendre jusqu\'au prochain point d\'arrêt (g)">▶ Continuer</button>' +
    '<button type="button" data-d="t" title="Exécuter une instruction (t)">Pas</button>' +
    '<button type="button" data-d="z" title="Exécuter une instruction, un sous-programme (JSR, BSR) d\'un coup (z)">Pas par-dessus</button>' +
    '<button type="button" data-d="r" title="Registres du 68000 (r)">Registres</button>' +
    '<button type="button" data-d="d" title="Code désassemblé, à l\'adresse indiquée ou au PC (d)">Code</button>' +
    '<button type="button" data-d="m" title="Mémoire, à l\'adresse indiquée (m)">Mémoire</button>' +
    '<button type="button" data-d="c" title="Puces : CIA, lecteurs, registres des puces (c)">Puces</button>' +
    '<button type="button" data-d="o" title="Liste Copper en cours (o)">Copper</button>' +
    '<button type="button" data-d="h" title="Toutes les commandes du débogueur de WinUAE (h)">Aide</button></div>' +
    '<div class="dbg-adr"><label>Adresse <input id="dbgAdr" placeholder="ex. 40000" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text"></label>' +
    '<button type="button" data-d="f" title="Poser ou retirer un point d\'arrêt à l\'adresse (f) ; sans adresse : la liste">Point d\'arrêt</button>' +
    '<button type="button" data-d="effacer" title="Vider la fenêtre">Effacer</button></div>' +
    '<pre id="dbgOut" class="dbg-out" tabindex="0" aria-live="polite"></pre>' +
    '<form id="dbgForm" class="dbg-form"><input id="dbgCmd" placeholder="Commande (h pour l\'aide)" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send">' +
    '<button type="submit">Envoyer</button></form>';
  ($(".rig") || document.body).appendChild(p);
  p.addEventListener("click", e => {
    const b = e.target.closest("[data-d]"); if (!b) return;
    const k = b.dataset.d, adr = $("#dbgAdr").value.trim();
    if (k === "fermer") return dbgFermer();
    if (k === "effacer") { $("#dbgOut").textContent = ""; return; }
    if (k === "arreter") return dbgArreter();
    if (k === "d" || k === "m") return dbgCommande(adr ? k + " " + adr : k);
    if (k === "f") return dbgCommande(adr ? "f " + adr : "fl"); /* sans adresse : la liste (« f » seul ferait repartir l'Amiga) */
    dbgCommande(k);
  });
  $("#dbgForm").addEventListener("submit", e => {
    e.preventDefault();
    const c = $("#dbgCmd").value; if (!c.trim()) return;
    DBG.hist.push(c); DBG.hi = DBG.hist.length; $("#dbgCmd").value = "";
    dbgCommande(c);
  });
  $("#dbgCmd").addEventListener("keydown", e => {
    if (e.key === "ArrowUp" && DBG.hist.length) { DBG.hi = Math.max(0, DBG.hi - 1); e.target.value = DBG.hist[DBG.hi]; e.preventDefault(); }
    else if (e.key === "ArrowDown" && DBG.hist.length) { DBG.hi = Math.min(DBG.hist.length, DBG.hi + 1); e.target.value = DBG.hist[DBG.hi] || ""; e.preventDefault(); }
  });
  /* Ce qu'on tape dans le panneau ne part pas vers l'Amiga */
  p.addEventListener("focusin", () => { if (machine) machine.inputBlocked = true; });
  p.addEventListener("focusout", () => { if (machine) machine.inputBlocked = false; });
  /* Bouton dans la barre d'outils, groupe Machine (après « Pause ») */
  const shot = $("#btnPause");
  if (shot) {
    const b = document.createElement("button");
    b.className = "gad"; b.id = "btnDbg"; b.disabled = true; b.title = "Débogueur 68000 (Maj+F12)";
    b.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><ellipse cx="8" cy="9.5" rx="3.6" ry="4.5"/><path d="M8 5v9M4.4 9.5H1.5M14.5 9.5h-2.9M5 5.5 3 3.5M11 5.5l2-2M4.6 12.5 2.5 14M11.4 12.5l2.1 1.5M6 3.2a2 2 0 0 1 4 0"/></svg>Débogueur';
    b.onclick = dbgBasculer;
    shot.after(b);
  }
  window.addEventListener("keydown", e => {
    /* Maj+F12 comme dans WinUAE (F12 seul ouvre la configuration) */
    if (e.key === "F12" && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && running) { e.preventDefault(); e.stopImmediatePropagation(); dbgBasculer(); }
  }, true);
  /* Allumage, extinction : le bouton suit l'état de l'Amiga ; éteint, le panneau se ferme */
  const avant = setPowerUi;
  setPowerUi = st => {
    avant(st);
    const b = $("#btnDbg"); if (b) b.disabled = st !== "on";
    if (st === "off" && DBG.ouvert) dbgFermer();
  };
}
