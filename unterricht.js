/* Unterrichtsbereich: Seite zu einer einzelnen Lektion (QR-Code/Link: unterricht.html?l=CODE).
   Zeigt nur, was die Lehrperson in der Planungs-App freigegeben hat, und fragt regelmässig nach Neuem.
   Gesperrtes liefert der Server gar nicht erst. Kein Konto, kein Name. Beim Ausfüllen eines Arbeitsblatts gehen Zwischenstände
   mit einer zufälligen Kennung pro Blatt an die Lehrperson (blaetter.js, zwischenstand). */
(() => {
  "use strict";
  const V = "32";
  const { h } = window.Lernapp, B = window.LernBlaetter;
  const CODE_RE = /^u-[a-z0-9]{10,24}$/, K_LETZTE = "lernapp.unterricht.letzte";
  const app = document.getElementById("app"), netz = document.getElementById("un-netz"), meldung = document.getElementById("un-meldung");
  const TAKT = 5000, TAKT_SPAETER = 60000;
  const ART = {
    praesentation: ["🖥️", "Präsentation"], arbeitsblatt: ["📄", "Arbeitsblatt"], dossier: ["📚", "Dossier"], merkblatt: ["📌", "Merkblatt"], postenblatt: ["🗂️", "Postenblatt"], loesung: ["✅", "Lösung"],
    blatt: ["📝", "Digitales Arbeitsblatt"], lernapp: ["🎮", "Lern-App"], auftrag: ["👉", "Auftrag"], info: ["ℹ️", "Information"], zusatz: ["⭐", "Zusatzaufgabe"], hausaufgabe: ["🏠", "Hausaufgabe"], link: ["🔗", "Link"]
  };
  const DIREKT = new Set(["auftrag", "info", "zusatz", "hausaufgabe", "link"]);

  let code = new URLSearchParams(location.search).get("l");
  try { if (CODE_RE.test(code || "")) localStorage.setItem(K_LETZTE, code); else code = code ? "" : localStorage.getItem(K_LETZTE); } catch { /* gesperrt */ }

  let stand = null, text = "", offen = null, timer = 0, laeuft = false, fehler = 0;
  // Mitschauen: mit = {teil, folie} vom Server oder null; folgt = dieses Gerät schaut mit; davor = was vorher offen war
  let mit = null, folgt = false, davor = null, mitTimer = 0, mitPech = 0;
  const neu = new Set(), voll = new Map();
  const zeige = (...k) => { app.replaceChildren(...k); };
  const hinweis = (t) => zeige(h("div", { class: "hinweis-box" }, t));
  const sicherLink = (u) => /^https:\/\//i.test(String(u || "")) ? String(u) : "";
  const datum = (d) => { const x = new Date(d + "T12:00:00"); return isNaN(x) ? "" : x.toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long" }); };

  // ---------- Übersicht ----------
  function karte(t) {
    const [icon, name] = ART[t.art] || ["📄", "Material"], i = t.inhalt || {}, url = sicherLink(i.url);
    const kopf = [h("span", { class: "un-art" }, h("span", { "aria-hidden": "true" }, icon), " ", name, neu.has(t.id) ? h("span", { class: "un-neu" }, "neu") : null), h("strong", {}, t.titel)];
    if (DIREKT.has(t.art)) return h("article", { class: "card un-teil " + t.art + (neu.has(t.id) ? " neu" : "") }, kopf,
      i.text ? h("p", { class: "un-text" }, i.text) : null,
      url ? h("p", {}, h("a", { class: "btn", href: url, target: "_blank", rel: "noopener noreferrer" }, "Link öffnen")) : null);
    if (t.art === "lernapp") return h("a", { class: "card un-teil oeffnen" + (neu.has(t.id) ? " neu" : ""), href: "./?klasse=" + encodeURIComponent(stand.klasse || "") }, kopf, h("span", { class: "muted" }, "Lern-App öffnen →"));
    return h("button", { class: "card un-teil oeffnen" + (neu.has(t.id) ? " neu" : ""), type: "button", onclick: () => oeffne(t) }, kopf, h("span", { class: "muted" }, t.art === "blatt" || i.blatt ? "Ausfüllen und abgeben →" : "Ansehen →"));
  }
  function uebersicht() {
    offen = null; B.materialEnde(); document.body.classList.remove("un-voll");
    if (!stand) return;
    const gruppen = [];
    for (const t of stand.teile) { const g = gruppen[gruppen.length - 1]; if (g && g.name === t.phase) g.teile.push(t); else gruppen.push({ name: t.phase, teile: [t] }); }
    zeige(h("div", { class: "stack" },
      h("div", {}, h("h1", {}, stand.titel || "Lektion"), h("p", { class: "muted" }, stand.datum ? datum(stand.datum) : "")),
      gruppen.length ? gruppen.map(g => h("section", { class: "un-gruppe" }, g.name ? h("h2", {}, g.name) : null, g.teile.map(karte)))
        : h("div", { class: "card un-warten" }, h("strong", {}, "Du bist in der Lektion."), h("p", { class: "muted" }, "Noch ist nichts freigegeben. Neues erscheint hier von selbst."))));
  }

  // ---------- Einzelner Teil ----------
  function holen(t) {
    const key = t.id + ":" + t.version;
    if (t.art === "blatt") return B.rpc("lernapp_unterricht_teil", { u: code, t: t.id });
    if (!voll.has(key)) voll.set(key, B.rpc("lernapp_unterricht_teil", { u: code, t: t.id }).catch(e => { voll.delete(key); throw e; }));
    return voll.get(key);
  }
  // Umgebung für Arbeitsblätter dieses Teils. Ein Folgeblatt gehört zum gleichen Teil und bleibt offen, auch wenn sich der Teil ändert
  const blattCtx = (t) => ({ code: stand.klasse, zeige, startseite: uebersicht, live: true,
    vorFolge: (haupt, s) => { B.materialEnde(); document.body.classList.remove("un-voll"); if (folgt) { folgt = false; davor = null; einstieg.hidden = !mit; } offen = { id: t.id, version: t.version, art: "blatt", mit: false, folge: { haupt, s } }; },
    gilt: (haupt, s) => !!offen && !!offen.folge && offen.folge.haupt === haupt && offen.folge.s === s });
  async function oeffne(t, mitschau = false) {
    B.materialEnde(); document.body.classList.remove("un-voll");
    offen = { id: t.id, version: t.version, art: t.art, mit: mitschau }; neu.delete(t.id);
    const zurueck = () => mitschau ? aussteigen() : h("button", { class: "btn btn-ghost", type: "button", onclick: uebersicht }, "← Übersicht");
    if (DIREKT.has(t.art) || t.art === "lernapp") { zeige(h("div", { class: "stack un-mitkarte" }, zurueck(), karte(t))); return; }
    zeige(h("div", { class: "stack" }, zurueck(), h("p", { class: "muted" }, "Wird geladen …")));
    let r;
    try { r = await holen(t); } catch {
      if (offen && offen.id === t.id) zeige(h("div", { class: "stack" }, zurueck(), h("div", { class: "hinweis-box" }, "Laden hat nicht geklappt. Prüfe die Verbindung."), h("button", { class: "btn", type: "button", onclick: () => oeffne(t, mitschau) }, "Nochmals versuchen")));
      return;
    }
    if (!offen || offen.id !== t.id || offen.mit !== mitschau) return;
    if (!r && mitschau) { offen = null; vorne(); return; }
    if (!r) { uebersicht(); melde("Dieser Teil ist nicht mehr freigegeben."); return; }
    if (t.art === "blatt") {
      if (!r.blatt) { uebersicht(); melde("Dieses Arbeitsblatt ist nicht mehr freigegeben."); return; }
      B.blatt(r.blatt, blattCtx(t)); window.scrollTo(0, 0); return;
    }
    // Bilder einsetzen (jedes Bild ist nur einmal übertragen)
    let html = String(r.html || "");
    for (const [k, v] of Object.entries(r.bilder || {})) if (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v)) html = html.split("@@" + k + "@@").join(v);
    // Früher freigegebene Blätter enthalten noch Punkte bei den Aufgaben
    if (!B.mitPunkten(t.titel)) html = html.replace(/(<h3><b>Aufgabe \d+<\/b>) ?<span>(?:<[^>]*>)*\([\d.,]+ Punkte?\)(?:<\/[^>]*>)*<\/span>(?=<\/h3>)/g, "$1");
    if (r.blatt) r.blatt.titel = r.blatt.titel || t.titel;
    document.body.classList.add("un-voll");
    if (mitschau) html = html.replace(/<\/body>/i, () => LENKER + "</body>");
    // Eigener abgeschotteter Rahmen: kein Zugriff auf diese Seite oder ihren Speicher
    const f = h("iframe", { class: "un-rahmen", title: t.titel, sandbox: "allow-scripts allow-popups allow-popups-to-escape-sandbox", allow: "fullscreen" });
    const knopf = r.blatt && r.blatt.aufgaben && stand.klasse ? B.material(f, r.blatt, stand.klasse, melde, blattCtx(t)) : null;
    f.srcdoc = html;
    zeige(h("div", { class: "un-leiste" }, zurueck(), h("strong", {}, t.titel), knopf), ...(knopf ? [knopf.folge] : []), f); if (mitschau) offen.rahmen = f;
    f.addEventListener("load", () => f.focus(), { once: true });
  }
  function melde(t) { meldung.textContent = t; meldung.classList.add("an"); clearTimeout(melde.t); melde.t = setTimeout(() => { meldung.classList.remove("an"); meldung.textContent = ""; }, 5000); }

  // ---------- Mitschauen ----------
  // Folie oder Seite von aussen setzen. Die Knöpfe zum Blättern sind weg, solange das Gerät mitschaut
  const LENKER = `<style>nav[aria-label="Folien"]{display:none!important}</style><script>(function(){var s=document.querySelectorAll("section"),b=document.querySelectorAll("body>img"),f=!!document.querySelector('nav[aria-label="Folien"]'),letzte=-1;
addEventListener("message",function(e){if(e.source!==parent||!e.data||e.data.was!=="folie")return;var n=Math.max(0,e.data.n|0);if(f)s.forEach(function(x,k){x.classList.toggle("an",k===Math.min(n,s.length-1))});else if(b.length&&n!==letzte){letzte=n;b[Math.min(n,b.length-1)].scrollIntoView()}});
if(f)["keydown","touchstart","touchend","click"].forEach(function(t){document.addEventListener(t,function(e){if(!e.target.closest||!e.target.closest("a"))e.stopImmediatePropagation()},true)});parent.postMessage({was:"bereit"},"*")})()<\/script>`;
  const schieb = () => { if (offen && offen.rahmen && offen.rahmen.contentWindow && mit) offen.rahmen.contentWindow.postMessage({ was: "folie", n: mit.folie | 0 }, "*"); };
  addEventListener("message", (ev) => { if (offen && offen.rahmen && ev.source === offen.rahmen.contentWindow && ev.data && ev.data.was === "bereit") schieb(); });
  const einstieg = h("button", { class: "btn btn-primary un-einstieg", type: "button", hidden: "", onclick: () => { davor = offen; folgt = true; folge(); } }, "👀 Mitschauen");
  document.body.append(einstieg);
  const aussteigen = () => h("button", { class: "btn btn-ghost", type: "button", onclick: () => verlasse() }, "Selber weiterarbeiten");
  function zurueckZu() { const v = davor, d = v && stand && stand.teile.find(x => x.id === v.id); davor = null; if (d && v.folge) B.folgeblatt(v.folge.haupt, v.folge.s, blattCtx(d)); else if (d) oeffne(d); else uebersicht(); }
  function verlasse() { folgt = false; einstieg.hidden = !mit; zurueckZu(); }
  function vorne() { B.materialEnde(); offen = null; document.body.classList.remove("un-voll"); zeige(h("div", { class: "stack" }, aussteigen(), h("div", { class: "card un-vorne" }, h("span", { "aria-hidden": "true" }, "👀"), h("h1", {}, "Schau nach vorne")))); }
  function folge() {
    einstieg.hidden = true; const t = mit.teil && stand && stand.teile.find(x => x.id === mit.teil);
    if (!t) { if (mit.teil) { clearTimeout(timer); timer = setTimeout(laden, 300); } if (offen || !app.querySelector(".un-vorne")) vorne(); return; }
    if (offen && offen.mit && offen.id === t.id && offen.version === t.version) schieb(); else oeffne(t, true);
  }
  function mitStand(m) {
    const war = mit; mit = m && typeof m === "object" ? { teil: m.teil || null, folie: m.folie | 0 } : null; clearTimeout(mitTimer);
    if (!mit) { einstieg.hidden = true; if (war && folgt) { folgt = false; zurueckZu(); melde("Mitschauen ist beendet."); } return; }
    if (!war) { davor = offen; folgt = true; melde("Deine Lehrperson zeigt dir etwas."); }
    if (folgt) { if (!war || war.teil !== mit.teil || war.folie !== mit.folie || (mit.teil && !offen)) folge(); } else einstieg.hidden = false;
    if (!document.hidden) mitTimer = setTimeout(mitHolen, (folgt ? 2000 : 5000) * Math.min(4, 1 + mitPech) * (0.85 + Math.random() * 0.3));
  }
  async function mitHolen() { let m; try { m = await B.rpc("lernapp_mit", { u: code }); mitPech = 0; } catch { mitPech++; m = mit; } if (mit) mitStand(m); }
  // Nur auffrischen, wenn nicht gerade etwas gezeigt wird
  const auffrischen = () => { if (!offen && !(mit && folgt)) uebersicht(); };

  // ---------- Stand holen ----------
  async function laden() {
    if (laeuft) return; laeuft = true; clearTimeout(timer);
    try {
      const s = await B.rpc("lernapp_unterricht_stand", { u: code });
      fehler = 0; netz.textContent = "";
      if (!s || !Array.isArray(s.teile)) {
        if (stand || !text) { stand = null; text = "zu"; offen = null; davor = null; mit = null; folgt = false; clearTimeout(mitTimer); einstieg.hidden = true; document.body.classList.remove("un-voll"); hinweis("Diese Lektion ist nicht (mehr) offen. Frag deine Lehrperson nach dem aktuellen QR-Code."); }
      } else {
        const m = s.mit || null; delete s.mit; const t = JSON.stringify(s);
        if (t !== text) {
          const erstes = !stand, vorher = new Map((stand ? stand.teile : []).map(x => [x.id, x.version]));
          stand = s; text = t;
          document.title = s.titel || "Unterricht"; document.getElementById("un-titel").textContent = s.titel || "Lektion"; document.getElementById("un-klasse").textContent = s.klassenname || "Unterricht";
          const frisch = erstes ? [] : s.teile.filter(x => !vorher.has(x.id));
          for (const x of frisch) { neu.add(x.id); setTimeout(() => { if (neu.delete(x.id)) auffrischen(); }, 60000); }
          if (offen) {
            const o = s.teile.find(x => x.id === offen.id);
            if (!o && mit && folgt) vorne(); else if (!o) { uebersicht(); melde("Deine Lehrperson hat diesen Teil gesperrt."); }
            else if (o.version !== offen.version && o.art !== "blatt" && !offen.folge) oeffne(o, offen.mit);
          } else auffrischen();
          if (frisch.length) melde("Neu freigegeben: " + frisch.map(x => x.titel).join(", "));
        }
        // Läuft das Mitschauen schon, ist mitHolen zuständig: Dieser Stand könnte älter sein
        if (!mit) mitStand(m); else if (folgt && mit.teil && !offen) folge();
      }
    } catch {
      fehler++; netz.textContent = "Keine Verbindung";
      if (!stand && !text) hinweis("Die Lektion lässt sich nicht laden. Prüfe die Internetverbindung. Die Seite versucht es von selbst wieder.");
    }
    laeuft = false; planen();
  }
  function planen() {
    clearTimeout(timer); if (document.hidden) return;
    const heute = stand && stand.datum && stand.datum === stand.heute;
    const takt = mit ? 2 * TAKT : heute || !stand ? TAKT : TAKT_SPAETER;
    // Leicht gestreut, damit nicht alle Geräte gleichzeitig fragen
    timer = setTimeout(laden, Math.min(TAKT_SPAETER, takt * Math.min(4, 1 + fehler)) * (0.85 + Math.random() * 0.3));
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { clearTimeout(timer); clearTimeout(mitTimer); } else if (code) { laden(); if (mit) mitHolen(); } });
  document.getElementById("home-btn").addEventListener("click", () => { if (mit && folgt) { davor = null; verlasse(); } else uebersicht(); });

  window.LernUnterricht = { version: V, laden };
  if (![window.Lernapp.version, B.version, window.LernAuswertung.version].every(v => v === V)) { hinweis("Die Dateien der App passen nicht zusammen. Bitte die Seite neu laden."); return; }
  if (!code) { hinweis("Scanne den QR-Code der Lektion oder öffne den Link deiner Lehrperson."); return; }
  hinweis("Lektion wird geladen …"); laden();
})();
