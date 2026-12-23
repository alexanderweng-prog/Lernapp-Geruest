/* Digitale Arbeitsblätter (Lernkontrolle). Erscheinen nur, wenn die App mit Klassencode geöffnet wurde.
   Aufgaben kommen ohne Lösungen aus Supabase; erstellt und ausgewertet werden sie in der Planungs-App.
   Abgabe: nur die Antworten und das Datum, immer anonym (kein Name, keine Nummer). */
(() => {
  "use strict";
  const V = "19";
  const A = () => window.LernAuswertung;
  const L = () => window.Lernapp;
  const K_ENTWURF = "lernapp.blatt.entwurf.", K_FERTIG = "lernapp.blatt.fertig";
  const lies = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const schreib = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* gesperrt */ } };

  async function rpc(name, body) {
    const cfg = A().cfg;
    const r = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.schluessel }, body: JSON.stringify(body) });
    let d = null; try { d = await r.json(); } catch { /* leer */ }
    if (!r.ok) { const e = new Error((d && d.message) || "Fehler " + r.status); e.status = r.status; throw e; }
    return d;
  }

  // ---------- Bewertung (gleiche Regeln wie in der Planungs-App) ----------
  const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  const zahl = (s) => { const t = String(s ?? "").replace(/['’\s]/g, "").replace(",", "."); return t === "" ? NaN : Number(t); };
  function maxPunkte(a) { return a.punkte || (a.typ === "zuordnen" ? (a.links || []).length : a.typ === "luecke" ? Math.max(1, (a.teile || []).length - 1) : 1); }
  function bewerte(a, l, x) {
    const max = maxPunkte(a);
    if (!l) return { p: 0, max };
    if (a.typ === "offen") return { p: null, max, offen: true };
    if (!x) return { p: 0, max };
    let anteil = 0;
    if (a.typ === "auswahl") anteil = x.i === l.richtig ? 1 : 0;
    else if (a.typ === "mehrfach") { const s = new Set(x.is || []), r = new Set(l.richtig || []); anteil = s.size === r.size && [...r].every(i => s.has(i)) ? 1 : 0; }
    else if (a.typ === "zuordnen") { const n = (l.paare || []).length; anteil = n ? (l.paare.filter((r, i) => (x.z || [])[i] === r).length / n) : 0; }
    else if (a.typ === "luecke") { const n = (l.antworten || []).length; anteil = n ? (l.antworten.filter((alts, i) => alts.some(v => norm(v) === norm((x.t || [])[i]))).length / n) : 0; }
    else if (a.typ === "zahl") { const w = zahl(x.w); anteil = Number.isFinite(w) && Math.abs(w - l.wert) <= (l.toleranz || 0) + 1e-9 ? 1 : 0; }
    return { p: Math.round(anteil * max * 4) / 4, max };
  }

  // ---------- Startseite ----------
  function karte(ctx) {
    if (!A() || !A().aktiv()) return null;
    const box = L().h("div", { class: "stack blatt-liste" });
    rpc("lernapp_blaetter_liste", { c: A().code() }).then(liste => {
      if (!Array.isArray(liste) || !liste.length) return;
      const fertig = lies(K_FERTIG, {});
      const { h } = L();
      box.replaceChildren(h("h2", {}, "📝 Arbeitsblätter"), h("div", { class: "grid" }, liste.map(b => {
        const erledigt = fertig[b.id + ":" + b.version];
        return h("button", { class: "card kachel blatt-kachel", type: "button", onclick: () => blatt(b, ctx) },
          h("strong", {}, b.titel),
          h("span", { class: "muted" }, `${b.aufgaben.length} ${b.aufgaben.length === 1 ? "Aufgabe" : "Aufgaben"}${erledigt ? " · ✓ abgegeben" : ""}`));
      })));
    }).catch(() => { /* offline oder kein Blatt: nichts anzeigen */ });
    return box;
  }

  // ---------- Arbeitsblatt ----------
  function blatt(b, ctx) {
    const { h } = L();
    const entwurfKey = K_ENTWURF + b.id + ":" + b.version;
    const antworten = lies(entwurfKey, null) || b.aufgaben.map(() => null);
    const sichern = () => schreib(entwurfKey, antworten);
    const fertig = lies(K_FERTIG, {})[b.id + ":" + b.version];

    const meldung = h("p", { class: "lp-meldung", role: "alert" });

    const knoten = b.aufgaben.map((a, i) => h("article", { class: "card" },
      h("div", { class: "frage-kopf" }, h("span", {}, `Aufgabe ${i + 1}`), h("span", {}, `${maxPunkte(a)} P`)),
      h("p", { class: "frage-text" }, a.frage || ""),
      eingabe(a, i, antworten, sichern)));

    const abgeben = h("button", { class: "btn btn-primary", type: "button", onclick: async () => {
      meldung.textContent = "";
      const leer = antworten.filter(x => x == null).length;
      if (!confirm(leer ? `${leer} ${leer === 1 ? "Aufgabe ist" : "Aufgaben sind"} noch leer. Trotzdem abgeben?` : "Arbeitsblatt abgeben? Danach kannst du nichts mehr ändern.")) return;
      abgeben.disabled = true; abgeben.textContent = "Wird gesendet …";
      try {
        const r = await rpc("lernapp_abgeben", { b: b.id, c: ctx.code || A().code(), a: antworten });
        const f = lies(K_FERTIG, {}); f[b.id + ":" + b.version] = 1; schreib(K_FERTIG, f);
        schreib(entwurfKey, null);
        resultat(b, antworten, r && r.loesungen, ctx);
      } catch (e) {
        abgeben.disabled = false; abgeben.textContent = "Abgeben";
        meldung.textContent = e.status ? "Das Arbeitsblatt ist nicht mehr verfügbar. Frag deine Lehrperson." : "Senden hat nicht geklappt (keine Verbindung?). Deine Antworten sind gespeichert. Versuche es nochmals.";
      }
    } }, "Abgeben");

    ctx.zeige(h("div", { class: "stack" },
      h("div", { class: "row between" },
        h("button", { class: "btn btn-ghost", type: "button", onclick: ctx.startseite }, "← Übersicht"),
        h("span", { class: "muted" }, "Arbeitsblatt")),
      h("h1", {}, b.titel),
      fertig ? h("p", { class: "card muted" }, "Du hast dieses Arbeitsblatt schon abgegeben. Gibst du es nochmals ab, sieht deine Lehrperson beide Abgaben.") : null,
      h("p", { class: "muted" }, "Anonym: Deine Lehrperson sieht nur, wie die Klasse pro Aufgabe abgeschnitten hat."),
      knoten,
      b.aufgaben.some(a => a.typ === "offen") ? h("p", { class: "muted" }, "Schreibe in den Antworten keine Namen.") : null,
      meldung,
      h("div", { class: "row end" }, abgeben)));
  }

  function eingabe(a, i, antworten, sichern) {
    const { h } = L();
    const setze = (v) => { antworten[i] = v; sichern(); };
    const x = antworten[i];
    if (a.typ === "auswahl" || a.typ === "mehrfach") {
      const mehr = a.typ === "mehrfach";
      const gew = new Set(mehr ? (x && x.is) || [] : x && Number.isInteger(x.i) ? [x.i] : []);
      const knoepfe = (a.optionen || []).map((o, j) => h("button", { class: "opt" + (gew.has(j) ? " gewaehlt" : ""), type: "button", "aria-pressed": String(gew.has(j)), onclick: () => {
        if (mehr) { gew.has(j) ? gew.delete(j) : gew.add(j); } else { gew.clear(); gew.add(j); }
        knoepfe.forEach((k, m) => { k.classList.toggle("gewaehlt", gew.has(m)); k.setAttribute("aria-pressed", String(gew.has(m))); });
        setze(gew.size ? (mehr ? { is: [...gew].sort((p, q) => p - q) } : { i: j }) : null);
      } }, o));
      return h("div", {}, mehr ? h("p", { class: "muted" }, "Mehrere Antworten möglich.") : null, h("div", { class: "optionen" }, knoepfe));
    }
    if (a.typ === "zuordnen") {
      const z = (x && x.z) || (a.links || []).map(() => null);
      return h("div", { class: "zuordnung" }, (a.links || []).map((l, j) => {
        const sel = h("select", { "aria-label": l, onchange: () => { z[j] = sel.value === "" ? null : Number(sel.value); setze(z.some(v => v != null) ? { z: [...z] } : null); } },
          h("option", { value: "" }, "– wählen –"), (a.rechts || []).map((r, k) => h("option", { value: String(k), selected: z[j] === k ? "" : null }, r)));
        return h("div", { class: "zuordnung-zeile" }, h("span", { class: "links" }, l), sel);
      }));
    }
    if (a.typ === "luecke") {
      const teile = a.teile || [""], t = (x && x.t) || teile.slice(1).map(() => "");
      const p = h("p", { class: "luecken-text" });
      teile.forEach((s, j) => {
        p.append(document.createTextNode(s));
        if (j < teile.length - 1) p.append(h("input", { class: "luecke", type: "text", "aria-label": `Lücke ${j + 1}`, value: t[j] || "", autocomplete: "off", oninput: (ev) => { t[j] = ev.target.value; setze(t.some(v => v.trim()) ? { t: [...t] } : null); } }));
      });
      return p;
    }
    if (a.typ === "zahl") return h("div", { class: "row" },
      h("input", { type: "text", inputmode: "decimal", class: "zahl-eingabe", "aria-label": "Antwort", value: (x && x.w) || "", oninput: (ev) => setze(ev.target.value.trim() ? { w: ev.target.value.trim() } : null) }),
      a.einheit ? h("span", {}, a.einheit) : null);
    const ta = h("textarea", { rows: "4", "aria-label": "Antwort", maxlength: "1500", oninput: () => setze(ta.value.trim() ? { text: ta.value.slice(0, 1500) } : null) });
    ta.value = (x && x.text) || "";
    return ta;
  }

  function loesungText(a, l) {
    if (!l) return "";
    if (a.typ === "auswahl") return (a.optionen || [])[l.richtig] || "";
    if (a.typ === "mehrfach") return (l.richtig || []).map(i => (a.optionen || [])[i]).join(", ");
    if (a.typ === "zuordnen") return (a.links || []).map((x, i) => `${x} → ${(a.rechts || [])[l.paare[i]]}`).join("; ");
    if (a.typ === "luecke") return (l.antworten || []).map(alts => alts[0]).join(" · ");
    if (a.typ === "zahl") return `${l.wert}${a.einheit ? " " + a.einheit : ""}`;
    return l.muster || "";
  }

  function resultat(b, antworten, loesungen, ctx) {
    const { h } = L();
    const teile = [h("div", { class: "row between" }, h("button", { class: "btn btn-ghost", type: "button", onclick: ctx.startseite }, "← Übersicht")),
      ctx.sprechblase ? ctx.sprechblase("Abgegeben! Danke.", { hopp: true }) : null, h("h1", {}, b.titel)];
    if (!loesungen) teile.push(h("p", { class: "card" }, "Deine Antworten sind bei deiner Lehrperson. Sie bespricht das Arbeitsblatt mit der Klasse."));
    else {
      let p = 0, max = 0, offen = 0;
      const karten = b.aufgaben.map((a, i) => {
        const r = bewerte(a, loesungen[i], antworten[i]); max += r.max;
        if (r.offen) offen++; else p += r.p;
        return h("article", { class: "card blatt-loesung " + (r.offen ? "" : r.p === r.max ? "ok" : "nok") },
          h("div", { class: "frage-kopf" }, h("span", {}, `Aufgabe ${i + 1}`), h("span", {}, r.offen ? `${r.max} P · bewertet deine Lehrperson` : `${r.p} von ${r.max} P`)),
          h("p", { class: "frage-text" }, a.frage || ""),
          h("p", {}, h("strong", {}, r.offen ? "Musterlösung: " : "Lösung: "), loesungText(a, loesungen[i])));
      });
      teile.push(h("article", { class: "card resultat" }, h("p", { class: "muted" }, "Automatisch korrigiert"),
        h("div", { class: "note-gross" }, `${p} von ${max - b.aufgaben.filter(a => a.typ === "offen").reduce((s, a) => s + maxPunkte(a), 0)} P`),
        offen ? h("p", {}, `Dazu ${offen} offene ${offen === 1 ? "Aufgabe" : "Aufgaben"}, die deine Lehrperson bewertet.`) : null), ...karten);
    }
    ctx.zeige(h("div", { class: "stack" }, teile));
  }

  // ---------- Ausfüllbares Arbeitsblatt (Seite der Lektion) ----------
  // Das Blatt steckt in einem abgeschotteten Rahmen und meldet nur Eingaben. Entwurf und Abgabe bleiben auf diesem Gerät gespeichert.
  const K_MAT = "lernapp.blatt.material.";
  let mat = null;
  function sauber(a, x) {
    if (!x || typeof x !== "object") return null;
    const ganz = (v) => Number.isInteger(v) && v >= 0 && v < 100, txt = (v, n) => String(v ?? "").slice(0, n), r = {};
    if (a.typ === "auswahl") return ganz(x.i) ? { i: x.i } : null;
    if (a.typ === "zuordnen") return Array.isArray(x.z) ? { z: x.z.slice(0, 40).map(v => ganz(v) ? v : null) } : null;
    if (a.typ === "luecke") return Array.isArray(x.t) ? { t: x.t.slice(0, 60).map(v => txt(v, 80)) } : null;
    if (a.typ === "zahl") return x.w ? { w: txt(x.w, 30) } : null;
    if (Array.isArray(x.is) && x.is.length) r.is = x.is.filter(ganz).slice(0, 40);
    if (a.typ !== "mehrfach") { if (Array.isArray(x.n)) r.n = x.n.slice(0, 40).map(v => txt(v, 2)); if (x.text) r.text = txt(x.text, 1500); }
    return Object.keys(r).length ? r : null;
  }
  // rahmen: iframe mit dem Blatt; b: { id, version, aufgaben }; code: Klassencode; melde: kurze Meldung
  function material(rahmen, b, code, melde) {
    const key = K_MAT + b.id, wie = b.aufgaben.map(a => JSON.stringify(a)), alt = lies(key, null) || {};
    // Neue Fassung des Blatts: Antworten zu unveränderten Aufgaben mitnehmen
    const s = { wie, v: b.version, a: wie.map(w => { const i = (alt.wie || []).indexOf(w); return i >= 0 ? (alt.a || [])[i] || null : null; }), ab: alt.v === b.version ? alt.ab : null };
    const ich = mat = { sendet: false };
    const sichern = () => schreib(key, s);
    const rueck = () => s.ab && s.ab.l && b.aufgaben.map((a, i) => { const l = s.ab.l[i], r = bewerte(a, l, s.a[i]), t = loesungText(a, l);
      return { art: r.offen ? "" : r.p === r.max ? "ok" : "nok", text: (r.offen ? "Bewertet deine Lehrperson." : `${r.p} von ${r.max} P`) + (t ? `\n${r.offen ? "Musterlösung" : "Lösung"}: ${t}` : "") }; });
    const zeigen = (mehr) => rahmen.contentWindow && rahmen.contentWindow.postMessage({ blatt: 1, zu: !!s.ab || ich.sendet, text: ich.sendet ? "Wird gesendet …" : s.ab ? "Abgegeben ✓" : "Abgeben", rueck: rueck(), ...mehr }, "*");
    const knopf = L().h("button", { class: "btn btn-primary", type: "button" });
    const beschriften = () => { knopf.textContent = ich.sendet ? "Wird gesendet …" : s.ab ? "Bearbeiten" : "Abgeben"; knopf.disabled = ich.sendet; };
    async function abgeben() {
      if (ich.sendet) return;
      if (s.ab) { if (!confirm("Nochmals bearbeiten? Gibst du danach wieder ab, sieht deine Lehrperson beide Abgaben.")) return; s.ab = null; sichern(); beschriften(); zeigen(); return; }
      const leer = s.a.filter(x => x == null).length;
      if (leer === s.a.length) { melde("Du hast noch nichts ausgefüllt."); return; }
      if (!confirm(leer ? `${leer} ${leer === 1 ? "Aufgabe ist" : "Aufgaben sind"} noch leer. Trotzdem abgeben?` : "Arbeitsblatt abgeben?")) return;
      ich.sendet = true; beschriften(); zeigen();
      try {
        const r = await rpc("lernapp_abgeben", { b: b.id, c: code, a: s.a });
        s.ab = { l: (r && r.loesungen) || null }; sichern(); melde("Abgegeben. Danke!");
      } catch (e) {
        melde(e.status ? "Abgeben geht nicht mehr: Das Arbeitsblatt ist gesperrt. Frag deine Lehrperson." : "Senden hat nicht geklappt (keine Verbindung?). Deine Antworten sind gespeichert. Versuche es nochmals.");
      }
      ich.sendet = false; if (mat === ich) { beschriften(); zeigen(s.ab && s.ab.l ? { oben: true } : {}); }
    }
    knopf.addEventListener("click", abgeben);
    ich.empfang = (ev) => {
      const d = ev.data; if (!d || !d.blatt || ev.source !== rahmen.contentWindow) return;
      if (d.was === "bereit") zeigen({ a: s.a });
      else if (d.was === "abgeben" && !s.ab) abgeben();
      else if (d.was === "antwort" && b.aufgaben[d.i] && !s.ab && !ich.sendet) { s.a[d.i] = sauber(b.aufgaben[d.i], d.x); sichern(); }
    };
    beschriften(); return knopf;
  }
  addEventListener("message", (ev) => { if (mat) mat.empfang(ev); });
  const materialEnde = () => { mat = null; };

  window.LernBlaetter = { karte, material, materialEnde, blatt, rpc, bewerte, version: V };
})();
