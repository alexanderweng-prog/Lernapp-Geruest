/* Unterrichtsbereich: Seite zu einer einzelnen Lektion (QR-Code/Link: unterricht.html?l=CODE).
   Zeigt nur, was die Lehrperson in der Planungs-App freigegeben hat, und fragt regelmässig nach Neuem.
   Gesperrtes liefert der Server gar nicht erst. Kein Konto, kein Name. Beim Ausfüllen eines Arbeitsblatts gehen Zwischenstände
   mit einer zufälligen Kennung pro Blatt an die Lehrperson (blaetter.js, zwischenstand). */
(() => {
  "use strict";
  const V = "21";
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
  async function oeffne(t) {
    B.materialEnde();
    offen = { id: t.id, version: t.version, art: t.art }; neu.delete(t.id);
    const zurueck = () => h("button", { class: "btn btn-ghost", type: "button", onclick: uebersicht }, "← Übersicht");
    zeige(h("div", { class: "stack" }, zurueck(), h("p", { class: "muted" }, "Wird geladen …")));
    let r;
    try { r = await holen(t); } catch {
      if (offen && offen.id === t.id) zeige(h("div", { class: "stack" }, zurueck(), h("div", { class: "hinweis-box" }, "Laden hat nicht geklappt. Prüfe die Verbindung."), h("button", { class: "btn", type: "button", onclick: () => oeffne(t) }, "Nochmals versuchen")));
      return;
    }
    if (!offen || offen.id !== t.id) return;
    if (!r) { uebersicht(); melde("Dieser Teil ist nicht mehr freigegeben."); return; }
    if (t.art === "blatt") {
      if (!r.blatt) { uebersicht(); melde("Dieses Arbeitsblatt ist nicht mehr freigegeben."); return; }
      B.blatt(r.blatt, { code: stand.klasse, zeige, startseite: uebersicht, live: true }); window.scrollTo(0, 0); return;
    }
    // Bilder einsetzen (jedes Bild ist nur einmal übertragen)
    let html = String(r.html || "");
    for (const [k, v] of Object.entries(r.bilder || {})) if (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v)) html = html.split("@@" + k + "@@").join(v);
    document.body.classList.add("un-voll");
    // Eigener abgeschotteter Rahmen: kein Zugriff auf diese Seite oder ihren Speicher
    const f = h("iframe", { class: "un-rahmen", title: t.titel, sandbox: "allow-scripts allow-popups allow-popups-to-escape-sandbox", allow: "fullscreen" });
    const knopf = r.blatt && r.blatt.aufgaben && stand.klasse ? B.material(f, r.blatt, stand.klasse, melde) : null;
    f.srcdoc = html;
    zeige(h("div", { class: "un-leiste" }, zurueck(), h("strong", {}, t.titel), knopf), f);
    f.addEventListener("load", () => f.focus(), { once: true });
  }
  function melde(t) { meldung.textContent = t; meldung.classList.add("an"); clearTimeout(melde.t); melde.t = setTimeout(() => { meldung.classList.remove("an"); meldung.textContent = ""; }, 5000); }

  // ---------- Stand holen ----------
  async function laden() {
    if (laeuft) return; laeuft = true; clearTimeout(timer);
    try {
      const s = await B.rpc("lernapp_unterricht_stand", { u: code });
      fehler = 0; netz.textContent = "";
      if (!s || !Array.isArray(s.teile)) {
        if (stand || !text) { stand = null; text = "zu"; offen = null; document.body.classList.remove("un-voll"); hinweis("Diese Lektion ist nicht (mehr) offen. Frag deine Lehrperson nach dem aktuellen QR-Code."); }
      } else {
        const t = JSON.stringify(s);
        if (t !== text) {
          const erstes = !stand, vorher = new Map((stand ? stand.teile : []).map(x => [x.id, x.version]));
          stand = s; text = t;
          document.title = s.titel || "Unterricht"; document.getElementById("un-titel").textContent = s.titel || "Lektion"; document.getElementById("un-klasse").textContent = s.klassenname || "Unterricht";
          const frisch = erstes ? [] : s.teile.filter(x => !vorher.has(x.id));
          for (const x of frisch) { neu.add(x.id); setTimeout(() => { if (neu.delete(x.id) && !offen) uebersicht(); }, 60000); }
          if (offen) {
            const o = s.teile.find(x => x.id === offen.id);
            if (!o) { uebersicht(); melde("Deine Lehrperson hat diesen Teil gesperrt."); }
            else if (o.version !== offen.version && o.art !== "blatt") oeffne(o);
          } else uebersicht();
          if (frisch.length) melde("Neu freigegeben: " + frisch.map(x => x.titel).join(", "));
        }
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
    const takt = heute || !stand ? TAKT : TAKT_SPAETER;
    // Leicht gestreut, damit nicht alle Geräte gleichzeitig fragen
    timer = setTimeout(laden, Math.min(TAKT_SPAETER, takt * Math.min(4, 1 + fehler)) * (0.85 + Math.random() * 0.3));
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else if (code) laden(); });
  document.getElementById("home-btn").addEventListener("click", uebersicht);

  window.LernUnterricht = { version: V, laden };
  if (![window.Lernapp.version, B.version, window.LernAuswertung.version].every(v => v === V)) { hinweis("Die Dateien der App passen nicht zusammen. Bitte die Seite neu laden."); return; }
  if (!code) { hinweis("Scanne den QR-Code der Lektion oder öffne den Link deiner Lehrperson."); return; }
  hinweis("Lektion wird geladen …"); laden();
})();
