/* Punkte, Pokale und Abzeichen. Alles bleibt auf diesem Gerät (localStorage), nichts wird gesendet.
   100 Punkte pro richtige Antwort beim Spielen, beim Üben und im Probetest dazu der Lern-Bonus (Standard 5 %).
   Bonus und «aus» stellt die Lehrperson in der Planungs-App ein: M.punkte = { an, bonus } (über inhalte.js).
   Bewusst so: Eine Frage gibt nur einmal pro Tag volle Punkte (sonst lohnt sich Durchklicken), nichts verfällt,
   Abzeichen gibt es vor allem für Wiederholen und für korrigierte Fehler. */
(() => {
  "use strict";
  const { speicher, h } = window.Lernapp, M = window.LERNINHALT || {};
  const KEY = "lernapp.punkte", BASIS = 100, WIEDER = 10, KARTE = 20, TAG = 86400000;
  const leer = { punkte: 0, richtig: 0, fragen: {}, tage: [], karten: {}, abz: {}, z: {} };
  const p = Object.assign(leer, speicher.lesen(KEY, null) || {});
  const sichern = () => speicher.schreiben(KEY, p);
  const cfg = () => { const c = M.punkte || {}, b = Number(c.bonus ?? 5); return { an: c.an !== false, bonus: Number.isFinite(b) ? Math.min(100, Math.max(0, b)) : 5 }; };
  const heute = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / TAG); };
  const zahl = (n) => Math.round(n).toLocaleString("de-CH");
  function kennung(f) { let x = 0; for (const c of (f.kapitel || "") + "|" + String(f.frage).replace(/\s+/g, " ").trim()) x = (x * 31 + c.charCodeAt(0)) | 0; return (x >>> 0).toString(36); }
  const plus = (k, n = 1) => { p.z[k] = (p.z[k] || 0) + n; };

  const POKALE = [["🥉", "Bronze-Pokal", 1000], ["🥈", "Silber-Pokal", 5000], ["🥇", "Gold-Pokal", 15000], ["🏆", "Platin-Pokal", 40000], ["💎", "Diamant-Pokal", 100000]];
  const zaehler = (k) => () => p.z[k] || 0;
  // [id, Symbol, Name, Beschreibung, Ziel, Stand]
  const ABZEICHEN = [
    ["start", "🌱", "Erster Schritt", "1 Frage richtig beantwortet", 1, () => p.richtig],
    ["r100", "💯", "Hundert", "100 richtige Antworten", 100, () => p.richtig],
    ["r500", "🚀", "Fünfhundert", "500 richtige Antworten", 500, () => p.richtig],
    ["fehler1", "🔧", "Aus Fehlern gelernt", "5 Fragen richtig, die vorher falsch waren", 5, zaehler("korrigiert")],
    ["fehler2", "🛠️", "Fehler-Profi", "30 Fragen richtig, die vorher falsch waren", 30, zaehler("korrigiert")],
    ["lang1", "🧠", "Langzeitgedächtnis", "10 Fragen nach mindestens 7 Tagen nochmals richtig", 10, zaehler("spaeter")],
    ["lang2", "🐘", "Elefantengedächtnis", "50 Fragen nach mindestens 7 Tagen nochmals richtig", 50, zaehler("spaeter")],
    ["tage3", "📅", "Dabei", "An 3 verschiedenen Tagen gelernt", 3, () => p.tage.length],
    ["tage15", "🗓️", "Stammgast", "An 15 verschiedenen Tagen gelernt", 15, () => p.tage.length],
    ["null", "🎯", "Fehlerfrei", "Eine Übung mit mindestens 5 Fragen ohne Fehler", 1, zaehler("fehlerfrei")],
    ["karten", "📚", "Leseratte", "30 Lernkarten gelernt", 30, () => Object.keys(p.karten).length],
    ["kap1", "⭐", "Kapitel-Profi", "Alle Fragen eines Kapitels richtig beantwortet", 1, zaehler("kapitel")],
    ["kap5", "🌟", "Themen-Meister", "Alle Fragen von 5 Kapiteln richtig beantwortet", 5, zaehler("kapitel")],
    ["test1", "📝", "Gut vorbereitet", "Einen Probetest gemacht", 1, zaehler("tests")],
    ["test5", "🏅", "Starke Note", "Note 5 oder besser im Probetest", 1, zaehler("note5")],
    ["test+", "📈", "Verbessert", "Einen Probetest wiederholt und besser abgeschnitten", 1, zaehler("besser")],
    ["tag5", "☀️", "Tagwerk", "5 Tagesaufgaben geschafft", 5, zaehler("tagesaufgaben")],
    ["tag30", "🌞", "Ausdauer", "30 Tagesaufgaben geschafft", 30, zaehler("tagesaufgaben")],
    ["spiele", "🎮", "Vielseitig", "5 verschiedene Spiele gespielt", 5, () => Object.keys(p.spiele || {}).length],
    ["rekord", "🔥", "Rekordjäger", "10 eigene Spielrekorde gebrochen", 10, zaehler("rekorde")]
  ].map(([id, icon, name, text, ziel, stand]) => ({ id, icon, name, text, ziel, stand }));

  // ---------- Meldungen ----------
  const schlange = []; let laeuft = false;
  function melde(icon, titel, text) { schlange.push([icon, titel, text]); if (!laeuft) naechste(); }
  function naechste() {
    const m = schlange.shift(); if (!m) { laeuft = false; return; } laeuft = true;
    let box = document.getElementById("pk-meldung"); if (!box) { box = h("div", { id: "pk-meldung", role: "status" }); document.body.append(box); }
    box.replaceChildren(h("span", { class: "pk-icon", "aria-hidden": "true" }, m[0]), h("span", {}, h("strong", {}, m[1]), h("br"), m[2])); box.className = "da";
    setTimeout(() => { box.className = ""; box.replaceChildren(); setTimeout(naechste, 250); }, 3500);
  }
  function pruefen(vorher) {
    for (const [icon, name, ab] of POKALE) if (vorher < ab && p.punkte >= ab) melde(icon, name + "!", `Du hast ${zahl(ab)} Punkte erreicht.`);
    if (hundDa) { const n = window.LernHund.neu(vorher, p.punkte); if (n.length) melde("🐶", "Neu für deinen Hund", n.join(", ")); }
    for (const a of ABZEICHEN) if (!p.abz[a.id] && a.stand() >= a.ziel) { p.abz[a.id] = heute(); melde(a.icon, "Abzeichen: " + a.name, a.text); }
    sichern(); anzeigen();
  }
  const tagMerken = () => { const t = heute(); if (!p.tage.includes(t)) p.tage = [...p.tage, t].slice(-400); };

  // ---------- Tagesaufgabe ----------
  // Bis 5 Fragen: zuerst solche, die zuletzt falsch waren, dann lange nicht geübte, dann neue. Unterbrochen? Es geht mit dem Rest weiter.
  const TAGES = 5, TAGBONUS = 100;
  const tag = () => p.tag && p.tag.t === heute() ? p.tag : { t: heute(), n: 0 };
  function tagFragen(pool, zahl) {
    const t = heute(), rang = (f) => { const e = p.fragen[kennung(f)] || {}; return e.f ? 0 : e.r === t ? 4 : e.r && t - e.r >= 7 ? 1 : !e.r ? 2 : 3; };
    return window.Lernapp.mischen(pool).map(f => [rang(f), f]).sort((a, b) => a[0] - b[0]).slice(0, zahl).map(x => x[1]);
  }
  function tagKarte(alle, los) {
    const pool = alle.filter(f => f.typ !== "offen"), g = tag(); if (!cfg().an || pool.length < TAGES) return null;
    if (g.fertig) return h("article", { class: "card tag-karte" }, h("h3", {}, "☀️ Tagesaufgabe"), h("p", {}, "✅ Für heute geschafft. Morgen gibt es neue Fragen."));
    return h("article", { class: "card tag-karte" }, h("h3", {}, "☀️ Tagesaufgabe"), h("p", {}, g.n ? `Noch ${TAGES - g.n} von ${TAGES} Fragen, dann bekommst du ${TAGBONUS} Extrapunkte.` : `${TAGES} Fragen, etwa 5 Minuten, ${TAGBONUS} Extrapunkte.`),
      h("button", { class: "btn btn-primary", type: "button", onclick: () => los(tagFragen(pool, TAGES - tag().n || TAGES)) }, g.n ? "Weitermachen" : "Tagesaufgabe starten"));
  }
  // Nach jeder richtigen Antwort der Tagesaufgabe; gibt beim Abschluss die Extrapunkte zurück
  function tagPlus() {
    const g = tag(); if (!cfg().an || g.fertig) return 0; g.n++; p.tag = g; if (g.n < TAGES) { sichern(); return 0; }
    const v = p.punkte; g.fertig = 1; plus("tagesaufgaben"); p.punkte += TAGBONUS; pruefen(v); return TAGBONUS;
  }

  // ---------- Hund ----------
  let hundDa = false;
  const look = () => window.LernHund.look(cfg().an ? p.look : null, p.punkte);
  function hundSeite(zeige, startseite) {
    const H = window.LernHund, l = look(), bild = (x) => { const b = h("span", { class: "hund-bild" }); b.innerHTML = H.svg(x).replace('role="img" aria-label="Hund"', 'aria-hidden="true"'); return b; };
    const gross = h("div", { class: "hund-gross", role: "img", "aria-label": "Dein Hund" }, bild(l));
    const zeichne = (fokus) => { hundSeite(zeige, startseite); if (fokus) { const e = document.querySelector(`[data-hund="${fokus}"]`); if (e) e.focus({ preventScroll: true }); } };
    const y = window.scrollY, war = document.querySelector(".hund-seite");
    zeige(h("div", { class: "stack hund-seite" },
      h("div", { class: "row between" }, h("button", { class: "btn btn-ghost", type: "button", onclick: () => auf() }, "← Sammlung"), h("span", { class: "muted" }, `${zahl(p.punkte)} Punkte`)),
      h("h1", {}, "Dein Hund"), h("article", { class: "card hund-buehne" }, gross), h("p", { class: "muted" }, "Neue Sachen bekommst du mit deinen Punkten. Du gibst dabei keine Punkte aus."),
      Object.entries(H.TEILE).map(([art, t]) => h("section", {}, h("h2", {}, t.name), h("div", { class: "hund-raster" }, t.wahl.map(([id, name, ab]) => {
        const frei = p.punkte >= ab, an = l[art] === id;
        return h("button", { type: "button", class: "hund-wahl" + (an ? " an" : ""), disabled: !frei, "aria-pressed": an ? "true" : "false", "data-hund": art + "-" + id, onclick: () => { p.look = { ...l, [art]: id }; sichern(); zeichne(art + "-" + id); } },
          bild({ ...l, [art]: id }), h("strong", {}, name), h("span", { class: "muted" }, frei ? (an ? "Gewählt ✓" : "") : `🔒 ab ${zahl(ab)}`)); }))))));
    if (war) window.scrollTo(0, y);
  }

  // ---------- Ereignisse aus app.js ----------
  // Gibt die Punkte für diese Antwort zurück. Offene Fragen bewerten die Lernenden selbst, darum gibt es dort keine Punkte.
  function antwort(f, richtig, modus) {
    if (!cfg().an || !f || f.typ === "offen") return 0;
    const id = kennung(f), t = heute(), e = p.fragen[id] || {}, vorher = p.punkte; let n = 0; // e: r = zuletzt richtig (Tag), f = offen falsch
    tagMerken();
    if (richtig) {
      n = Math.round((e.r === t ? WIEDER : BASIS) * (modus === "spielen" ? 1 : 1 + cfg().bonus / 100));
      if (e.f) plus("korrigiert"); if (e.r && t - e.r >= 7) plus("spaeter");
      p.fragen[id] = { r: t }; p.richtig++; p.punkte += n;
      const kap = f.kapitel, alle = (M.uebungen || []).filter(u => u.kapitel === kap && u.typ !== "offen");
      p.kap = p.kap || {}; if (kap && !p.kap[kap] && alle.length >= 3 && alle.every(u => (p.fragen[kennung(u)] || {}).r)) { p.kap[kap] = 1; plus("kapitel"); }
    } else p.fragen[id] = { ...e, f: 1 };
    pruefen(vorher); return n;
  }
  function karte(kap, titel) { const id = kap + "|" + titel; if (!cfg().an || p.karten[id]) return 0; const v = p.punkte; p.karten[id] = 1; p.punkte += KARTE; tagMerken(); pruefen(v); return KARTE; }
  function uebung(richtig, von) { if (cfg().an && von >= 5 && richtig === von) { plus("fehlerfrei"); pruefen(p.punkte); } }
  function test(note, besser) { if (!cfg().an) return; plus("tests"); if (note >= 5) plus("note5"); if (besser) plus("besser"); pruefen(p.punkte); }
  function spiel(id, rekord) { if (!cfg().an) return; (p.spiele = p.spiele || {})[id] = 1; if (rekord) plus("rekorde"); pruefen(p.punkte); }

  // ---------- Anzeige ----------
  const pokal = () => POKALE.filter(x => p.punkte >= x[2]).pop(), nach = () => POKALE.find(x => p.punkte < x[2]);
  let auf = null, aufHund = null;
  function anzeigen() {
    let b = document.getElementById("pk-knopf"); if (!cfg().an) { if (b) b.remove(); return; }
    if (!b) { b = h("button", { id: "pk-knopf", type: "button", class: "pk-knopf", onclick: () => auf && auf() }); document.querySelector(".topbar").append(b); }
    b.textContent = `${(pokal() || ["⭐"])[0]} ${zahl(p.punkte)}`; b.setAttribute("aria-label", `${zahl(p.punkte)} Punkte. Pokale und Abzeichen ansehen`);
  }
  function balken(ist, ziel) { return h("div", { class: "balken", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": ziel, "aria-valuenow": Math.min(ist, ziel) }, h("span", { style: `width:${Math.min(100, 100 * ist / ziel)}%` })); }
  const anzahl = () => ABZEICHEN.filter(a => p.abz[a.id]).length;
  function naechsterPokal() { const n = nach(); return n ? [h("p", { class: "muted" }, `Noch ${zahl(n[2] - p.punkte)} Punkte bis zum ${n[1]} ${n[0]}`), balken(p.punkte, n[2])] : [h("p", {}, "Du hast alle Pokale.")]; }
  function startkarte() {
    anzeigen(); if (!cfg().an) return null;
    return h("article", { class: "card pk-karte" }, h("h3", {}, "🏆 Deine Sammlung"), h("p", {}, h("strong", {}, `${zahl(p.punkte)} Punkte`), ` · ${anzahl()} von ${ABZEICHEN.length} Abzeichen`), naechsterPokal(),
      h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: () => auf() }, "Pokale und Abzeichen ansehen"), hundDa ? h("button", { class: "btn", type: "button", onclick: () => aufHund() }, "🐶 Hund gestalten") : null));
  }
  function seite(zeige, startseite) {
    const { bonus } = cfg();
    zeige(h("div", { class: "stack" },
      h("div", { class: "row between" }, h("button", { class: "btn btn-ghost", type: "button", onclick: startseite }, "← Übersicht"), h("span", { class: "muted" }, "Sammlung")),
      h("article", { class: "card resultat" }, h("p", { class: "muted" }, "Deine Punkte"), h("div", { class: "note-gross" }, zahl(p.punkte)), naechsterPokal()),
      hundDa ? h("div", { class: "row" }, h("button", { class: "btn btn-primary", type: "button", onclick: () => aufHund() }, "🐶 Hund gestalten")) : null,
      h("h2", {}, "Pokale"),
      h("div", { class: "pk-raster" }, POKALE.map(([icon, name, ab]) => h("div", { class: "pk-feld" + (p.punkte >= ab ? " hat" : "") }, h("span", { class: "pk-icon", "aria-hidden": "true" }, icon), h("strong", {}, name), h("span", { class: "muted" }, p.punkte >= ab ? "Gewonnen ✓" : `ab ${zahl(ab)} Punkten`)))),
      h("h2", {}, `Abzeichen (${anzahl()} von ${ABZEICHEN.length})`),
      h("div", { class: "pk-raster" }, ABZEICHEN.map(a => { const hat = !!p.abz[a.id], s = Math.min(a.stand(), a.ziel); return h("div", { class: "pk-feld" + (hat ? " hat" : "") }, h("span", { class: "pk-icon", "aria-hidden": "true" }, a.icon), h("strong", {}, a.name), h("span", { class: "muted" }, a.text), h("span", { class: "pk-stand" }, hat ? "Geschafft ✓" : `${s} von ${a.ziel}`)); })),
      h("details", { class: "card" }, h("summary", {}, h("strong", {}, "So bekommst du Punkte")), h("ul", {},
        h("li", {}, `Üben und Probetest: ${Math.round(BASIS * (1 + bonus / 100))} Punkte pro richtige Antwort`), h("li", {}, `Lernen & Spielen: ${BASIS} Punkte pro richtige Antwort`),
        h("li", {}, `Dieselbe Frage am gleichen Tag nochmals: rund ${WIEDER} Punkte. Am nächsten Tag zählt sie wieder voll.`), h("li", {}, `Neue Lernkarte: ${KARTE} Punkte`), h("li", {}, `Tagesaufgabe geschafft: ${TAGBONUS} Punkte zusätzlich`),
        h("li", {}, "Offene Fragen und die Spiele selbst geben keine Punkte. Mit Spielen sammelst du Rekorde und Abzeichen.")),
        h("p", { class: "muted" }, "Punkte und Abzeichen sind nur auf diesem Gerät gespeichert. Niemand sonst sieht sie."))));
  }
  window.LernPunkte = { antwort, karte, uebung, test, spiel, startkarte, tagKarte, tagPlus, look, anzeigen, text: (n) => n ? `+${zahl(n)} Punkte ⭐ ` : "", verbinden: (zeige, start, hund, vorher) => { hundDa = hund; auf = () => { if (vorher() !== false) seite(zeige, start); }; aufHund = () => hundSeite(zeige, start); anzeigen(); }, version: "29" };
})();
