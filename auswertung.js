/* Anonyme Auswertung für die Lehrperson (formativ).
   Gesendet wird nur, wenn die App mit einem Klassencode geöffnet wurde (…/?klasse=CODE).
   Pro beantwortete Aufgabe: Klassencode, Kapitel, Aufgaben-Kennung, Fragetext, Typ, Modus, richtig/falsch,
   erster Versuch auf diesem Gerät ja/nein. Kein Name, kein Login, keine Geräte-Kennung, keine Uhrzeit.
   Ziel: Supabase. Der Schlüssel ist der öffentliche (publishable) Schlüssel: Er erlaubt nur das Einfügen
   mit einem aktiven Klassencode, kein Lesen. Klassencodes legt die Lehrperson über die Planungs-App an. */
(() => {
  "use strict";
  const cfg = { url: "https://pkyvwegohgljtvdarahb.supabase.co", schluessel: "sb_publishable_0-o95-dBE8MPg_TVyQSzuA_4OQkneJ8" };
  const K_CODE = "lernapp.klassencode", K_QUEUE = "lernapp.auswertung.queue", K_VERSUCHE = "lernapp.auswertung.versuche", K_KLASSEN = "lernapp.klassen";
  const lies = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* gesperrt */ } };

  // Klassencode aus der Adresse übernehmen; ?klasse=aus beendet das Senden auf diesem Gerät
  // Jeder Tab behält seine Klasse (meine), auch wenn in einem anderen Tab eine andere geöffnet wird. Ohne Klasse in der Adresse gilt die zuletzt geöffnete.
  const CODE_RE = /^[a-z0-9-]{4,32}$/, K_TAB = "lernapp.klassencode.tab"; let meine = null;
  try {
    const q = new URLSearchParams(location.search).get("klasse");
    if (q === "aus") { schreib(K_CODE, null); schreib(K_KLASSEN, []); }
    else if (q && CODE_RE.test(q)) { schreib(K_CODE, q); meine = q; }
    else { let tab = null; try { tab = sessionStorage.getItem(K_TAB); } catch { /* gesperrt */ } meine = tab && CODE_RE.test(tab) ? tab : lies(K_CODE, null); }
    if (meine) sessionStorage.setItem(K_TAB, meine);
  } catch { /* egal */ }
  const aus = () => { try { return localStorage.getItem(K_CODE) === "null"; } catch { return false; } };
  const code = () => aus() ? null : meine;

  // «Meine Klassen»: geöffnete Klassen auf diesem Gerät [{ c: Code, t: Titel }], nur zum Umschalten
  const klassen = () => { const l = lies(K_KLASSEN, []); return Array.isArray(l) ? l.filter(x => x && CODE_RE.test(x.c || "")) : []; };
  const klasseWeg = (c) => schreib(K_KLASSEN, klassen().filter(x => x.c !== c));
  function klasseMerken(c, t) { // true, wenn sich die Liste geändert hat
    const l = klassen(), titel = String(t || "").trim().slice(0, 60) || "Klasse", alt = l.find(x => x.c === c);
    if (alt && alt.t === titel) return false;
    if (alt) alt.t = titel; else l.push({ c, t: titel });
    schreib(K_KLASSEN, l.slice(-12)); return true;
  }
  const aktiv = () => !!(cfg.url && cfg.schluessel && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url) && code());

  function kennung(kapitel, frage) { let h = 0; for (const c of kapitel + "|" + frage) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); }
  const TYPEN = new Set(["auswahl", "mehrfach", "zuordnen"]);

  function melden(f, richtig, modus) {
    if (!aktiv() || !f || !TYPEN.has(f.typ)) return;
    const kapitel = String(f.kapitel || "probetest").toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 60) || "probetest";
    const frage = String(f.frage || "").replace(/\s+/g, " ").trim().slice(0, 200); if (!frage) return;
    const aufgabe = kennung(kapitel, frage);
    const versuche = lies(K_VERSUCHE, {}); const erster = !versuche[aufgabe]; versuche[aufgabe] = 1; schreib(K_VERSUCHE, versuche);
    const q = lies(K_QUEUE, []); q.push({ klasse: code(), kapitel, aufgabe, frage, typ: f.typ, modus, richtig: !!richtig, erster });
    schreib(K_QUEUE, q.slice(-300));
    if (q.length >= 8) senden();
  }

  let laeuft = false;
  async function senden(beimVerlassen = false) {
    if (!aktiv() || laeuft) return;
    const q = lies(K_QUEUE, []); if (!q.length) return;
    laeuft = true;
    // Jede Antwort geht an die Klasse, in der sie gegeben wurde. Pro Klasse eine Anfrage: Eine gesperrte Klasse hält die anderen nicht auf.
    try { await Promise.all([...new Set(q.map(x => x.klasse))].map(k => sendeKlasse(k, q.filter(x => x.klasse === k).slice(0, 50), beimVerlassen))); }
    finally { laeuft = false; }
  }
  async function sendeKlasse(k, teil, beimVerlassen) {
    try {
      const r = await fetch(cfg.url + "/rest/v1/lernapp_antworten", {
        method: "POST", keepalive: beimVerlassen,
        headers: { "Content-Type": "application/json", apikey: cfg.schluessel, Prefer: "return=minimal" },
        body: JSON.stringify(teil)
      });
      // Bei ungültigem Code oder abgelehnten Daten nicht endlos wiederholen
      if (r.ok || r.status === 400 || r.status === 401 || r.status === 403 || r.status === 409) { let n = teil.length; schreib(K_QUEUE, lies(K_QUEUE, []).filter(x => x.klasse !== k || n-- <= 0)); }
    } catch { /* offline: später nochmals */ }
  }
  addEventListener("pagehide", () => senden(true));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") senden(true); });
  setInterval(() => senden(), 60000);

  // Hinweis für die Lernenden
  function hinweis() {
    if (!aktiv() || document.getElementById("auswertung-hinweis")) return;
    const p = document.createElement("p");
    p.id = "auswertung-hinweis"; p.className = "muted auswertung-hinweis";
    p.textContent = "Deine Antworten werden anonym für die Klasse ausgewertet (ohne Namen), damit der Unterricht angepasst werden kann.";
    document.body.append(p);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hinweis); else hinweis();

  window.LernAuswertung = { melden, senden, aktiv, code, klassen, klasseMerken, klasseWeg, cfg, version: "31" };
})();
