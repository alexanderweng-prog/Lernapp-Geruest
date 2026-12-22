/* Lern-App-Inhalte aus der Planungs-App (über Supabase), nur mit Klassencode.
   Wird vor app.js geladen: Der zuletzt geladene Stand wird sofort eingebaut, der aktuelle im Hintergrund geholt.
   Inhalt pro Lektion: { kapitel: {id, titel, icon, karten}, uebungen: [...], sortieren: [...] }.
   Zusammenführen wie im Workflow (lektion.mjs): Kapitel nach id, Karten nach Titel, Fragen nach Text, ohne Doppel. */
(() => {
  "use strict";
  const V = "15";
  const A = window.LernAuswertung;
  const M = window.LERNINHALT;
  if (!M || !A) { window.LernInhalte = { version: V }; return; }
  const BASIS = JSON.parse(JSON.stringify({ kapitel: M.kapitel || [], uebungen: M.uebungen || [], sortieren: M.sortieren || [] }));
  const K_CACHE = "lernapp.inhalte.";
  const lies = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* voll oder gesperrt */ } };
  const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  const ID_RE = /^[a-z0-9-]{1,60}$/;

  function einbauen(zeilen) {
    const m = JSON.parse(JSON.stringify(BASIS));
    let neu = 0;
    for (const z of zeilen || []) {
      const l = z && z.inhalt;
      if (!l || !l.kapitel || !ID_RE.test(String(l.kapitel.id || "")) || !l.kapitel.titel) continue;
      const vorher = JSON.stringify(m);
      let kap = m.kapitel.find(k => k.id === l.kapitel.id);
      if (kap && kap.bereich === "repetition") delete kap.bereich;
      if (!kap) { kap = { id: l.kapitel.id, titel: String(l.kapitel.titel), icon: l.kapitel.icon || "📘", karten: [] }; m.kapitel.push(kap); }
      const kt = new Set(kap.karten.map(k => norm(k.titel)));
      for (const k of l.kapitel.karten || []) if (k && k.titel && k.text && !kt.has(norm(k.titel))) { kap.karten.push({ titel: String(k.titel), text: String(k.text), ...(k.merksatz ? { merksatz: String(k.merksatz) } : {}) }); kt.add(norm(k.titel)); }
      const fr = new Set(m.uebungen.map(u => norm(u.frage)));
      for (const u0 of l.uebungen || []) if (u0 && u0.frage && !fr.has(norm(u0.frage))) { m.uebungen.push({ ...u0, kapitel: kap.id }); fr.add(norm(u0.frage)); }
      const st = new Set(m.sortieren.map(s => norm(s.titel)));
      for (const s of l.sortieren || []) if (s && s.titel && !st.has(norm(s.titel))) { m.sortieren.push({ ...s, kapitel: kap.id }); st.add(norm(s.titel)); }
      // Fehlerhafter Inhalt dieser Lektion: zurücknehmen, Rest behalten
      const probe = { ...M, kapitel: m.kapitel, uebungen: m.uebungen, sortieren: m.sortieren };
      if (window.Lernapp.pruefeMaterial(probe).length) { const alt = JSON.parse(vorher); m.kapitel = alt.kapitel; m.uebungen = alt.uebungen; m.sortieren = alt.sortieren; continue; }
      neu++;
    }
    // Platzhalter des Gerüsts ausblenden, sobald echte Inhalte da sind
    if (neu && m.kapitel.some(k => k.id !== "platzhalter")) {
      m.kapitel = m.kapitel.filter(k => k.id !== "platzhalter");
      m.uebungen = m.uebungen.filter(u => u.kapitel !== "platzhalter");
      m.sortieren = m.sortieren.filter(s => s.kapitel !== "platzhalter");
    }
    M.kapitel = m.kapitel; M.uebungen = m.uebungen; M.sortieren = m.sortieren;
    return neu;
  }

  const code = A.aktiv() ? A.code() : null;
  if (code) {
    einbauen(lies(K_CACHE + code, []));
    fetch(`${A.cfg.url}/rest/v1/rpc/lernapp_inhalte_liste`, { method: "POST", headers: { "Content-Type": "application/json", apikey: A.cfg.schluessel }, body: JSON.stringify({ c: code }) })
      .then(r => r.ok ? r.json() : null)
      .then(zeilen => {
        if (!Array.isArray(zeilen)) return;
        const alt = JSON.stringify(lies(K_CACHE + code, []));
        if (JSON.stringify(zeilen) === alt) return;
        schreib(K_CACHE + code, zeilen);
        einbauen(zeilen);
        if (window.LernappAktualisiert) window.LernappAktualisiert();
      })
      .catch(() => { /* offline: zuletzt geladener Stand bleibt */ });
  }
  window.LernInhalte = { einbauen, version: V };
})();
