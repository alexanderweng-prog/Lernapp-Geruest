/* Lern-App-Inhalte aus der Planungs-App (über Supabase), nur mit Klassencode.
   Wird vor app.js geladen: Der zuletzt geladene Stand wird sofort eingebaut, der aktuelle im Hintergrund geholt.
   Inhalt pro Lektion: { kapitel: {id, titel, icon, karten}, uebungen: [...], sortieren: [...] } oder { probetest: {...} }; dazu pro Kapitel «aktuell» oder «repetition».
   Ohne Klassenlink zeigt die App nur inhalt/thema.js (das leere Gerüst) und einen Hinweis.
   Zusammenführen wie im Workflow (lektion.mjs): Kapitel nach id, Karten nach Titel, Fragen nach Text, ohne Doppel. */
(() => {
  "use strict";
  const V = "32";
  const A = window.LernAuswertung;
  const M = window.LERNINHALT;
  if (!M || !A) { window.LernInhalte = { version: V }; return; }
  const BASIS = JSON.parse(JSON.stringify({ kapitel: M.kapitel || [], uebungen: M.uebungen || [], sortieren: M.sortieren || [] }));
  const BASIS_PUNKTE = M.punkte;
  const K_CACHE = "lernapp.inhalte.";
  const lies = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* voll oder gesperrt */ } };
  const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  // Kennung wie in der Planungs-App (kapId): «Sexualkunde» wird «sexualkunde», statt dass der Inhalt verschwindet
  const kennung = (s) => /^[a-z0-9-]{1,60}$/.test(s || "") ? s : String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "thema";

  // Titel der Klasse nur zur Anzeige (M.titel bleibt: daran hängt der gespeicherte Lernfortschritt)
  const titelSetzen = (t) => { const x = String(t || "").trim().slice(0, 60); if (x) M.klassenTitel = x; else delete M.klassenTitel; };
  function einbauen(zeilen, bereiche) {
    const m = JSON.parse(JSON.stringify(BASIS));
    let neu = 0, pk, ziel; const tests = [];
    for (const z of zeilen || []) {
      const l0 = z && z.inhalt;
      // Probetest zu einer Prüfung: { probetest: { id, titel, hinweis, minuten, fragen } }
      if (l0 && l0.punkte && typeof l0.punkte === "object") { pk = l0.punkte; continue; } // Einstellung zu Punkten und Pokalen
      if (l0 && l0.ziel && typeof l0.ziel === "object") { ziel = l0.ziel; continue; } // Klassenziel
      const pt = l0 && l0.probetest;
      if (pt && pt.id && Array.isArray(pt.fragen) && pt.fragen.length && !window.Lernapp.pruefeMaterial({ ...M, ...BASIS, probetest: pt }).length) { tests.push({ ...pt, id: String(pt.id), minuten: Math.min(180, Math.max(1, Math.round(Number(pt.minuten) || 15))) }); continue; }
      if (!l0 || !l0.kapitel || !l0.kapitel.titel) continue;
      const l = { ...l0, kapitel: { ...l0.kapitel, id: kennung(String(l0.kapitel.id || l0.kapitel.titel)) } };
      const vorher = JSON.stringify(m), nochmals = l.kapitel.id === "nochmals";
      // «Nochmals üben» (Wiederholung aus der Planungs-App): Die Frage zieht aus ihrem Kapitel hierher um, damit sie nicht doppelt kommt
      if (nochmals) { const hier = new Set((l.uebungen || []).map(u => norm(u && u.frage))); m.uebungen = m.uebungen.filter(u => !hier.has(norm(u.frage))); }
      let kap = m.kapitel.find(k => k.id === l.kapitel.id);
      if (kap && kap.bereich === "repetition") delete kap.bereich;
      if (!kap) { kap = { id: l.kapitel.id, titel: String(l.kapitel.titel), icon: l.kapitel.icon || "📘", karten: [] }; if (nochmals) m.kapitel.unshift(kap); else m.kapitel.push(kap); }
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
    // Aktuell / Repetition pro Kapitel, wie in der Planungs-App eingestellt
    for (const k of m.kapitel) { const b = bereiche && bereiche[k.id]; if (b === "repetition") k.bereich = "repetition"; else if (b === "aktuell") delete k.bereich; }
    M.kapitel = m.kapitel; M.uebungen = m.uebungen; M.sortieren = m.sortieren; M.probetests = tests; M.punkte = pk || BASIS_PUNKTE; M.ziel = ziel;
    return neu;
  }

  const code = A.aktiv() ? A.code() : null;
  if (code) {
    const alt0 = lies(K_CACHE + code, null);
    const stand0 = Array.isArray(alt0) ? { inhalte: alt0, kapitel: {} } : alt0 || { inhalte: [], kapitel: {} };
    let listeNeu = false;
    titelSetzen(stand0.titel); einbauen(stand0.inhalte, stand0.kapitel);
    fetch(`${A.cfg.url}/rest/v1/rpc/lernapp_stand`, { method: "POST", headers: { "Content-Type": "application/json", apikey: A.cfg.schluessel }, body: JSON.stringify({ c: code }) })
      .then(r => r.ok ? r.json() : undefined)
      .then(stand => {
        // undefined: Serverfehler oder Supabase pausiert -> zuletzt geladener Stand bleibt
        // null: Code unbekannt oder Klasse deaktiviert -> nichts zeigen
        if (stand === null) { A.klasseWeg(code); stand = { inhalte: [], kapitel: {} }; }
        else if (stand && Array.isArray(stand.inhalte)) listeNeu = A.klasseMerken(code, stand.titel);
        if (!stand || !Array.isArray(stand.inhalte)) return;
        const neu = { titel: typeof stand.titel === "string" ? stand.titel : "", inhalte: stand.inhalte, kapitel: stand.kapitel && typeof stand.kapitel === "object" ? stand.kapitel : {} };
        if (JSON.stringify(neu) === JSON.stringify(stand0)) { if (listeNeu && window.LernappAktualisiert) window.LernappAktualisiert(); return; }
        schreib(K_CACHE + code, neu);
        titelSetzen(neu.titel); einbauen(neu.inhalte, neu.kapitel);
        if (window.LernappAktualisiert) window.LernappAktualisiert();
      })
      .catch(() => { /* offline: zuletzt geladener Stand bleibt */ });
  }
  window.LernInhalte = { einbauen, mitKlasse: !!code, version: V };
})();
