/* Digitale Arbeitsblätter (Lernkontrolle). Erscheinen nur, wenn die App mit Klassencode geöffnet wurde.
   Aufgaben kommen ohne Lösungen aus Supabase; erstellt und ausgewertet werden sie in der Planungs-App.
   Abgabe: nur die Antworten und das Datum, immer anonym (kein Name, keine Nummer).
   Auf der Seite einer Lektion gehen zusätzlich Zwischenstände an die Lehrperson (Live-Statistik), siehe zwischenstand(). */
(() => {
  "use strict";
  const V = "32";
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
  // Punkte sehen die Lernenden nur bei Prüfungen und Probeprüfungen, erkannt am Titel (gleiche Regel wie in der Planungs-App). Gerechnet wird immer mit Punkten.
  const mitPunkten = (titel) => /prüfung|probetest|\btest\b|lernkontrolle/i.test(String(titel || "").replace(/überprüfung|prüfungsvorbereitung|vorbereitung (auf|für) (die |eine )?(prüfung|lernkontrolle|test)/gi, ""));
  const wieGut = (r, pkt) => pkt ? `${r.p} von ${r.max} P` : r.p === r.max ? "Richtig" : r.p > 0 ? "Teilweise richtig" : "Noch nicht richtig";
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

  // ---------- Live-Statistik ----------
  // Zwischenstand während dem Ausfüllen. Die Kennung ist zufällig, gilt nur für dieses eine Blatt und verhindert, dass Korrekturen doppelt zählen.
  // Offene Antworten gehen nur als «ausgefüllt» weg, ohne Text. Der Server löscht Zwischenstände nach 20 Stunden.
  const K_LIVE = "lernapp.blatt.live", merkLive = {};
  function liveKennung(id) {
    const alle = lies(K_LIVE, {}); let g = alle[id] || merkLive[id];
    if (!g) { g = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join(""); merkLive[id] = g; schreib(K_LIVE, Object.fromEntries([...Object.entries(alle).slice(-30), [id, g]])); }
    return g;
  }
  function zwischenstand(b, code) {
    const g = liveKennung(b.id); let timer = 0, laeuft = false, warten = null, zuletzt = "", aus = false, pech = 0;
    async function senden() {
      clearTimeout(timer); timer = 0; if (laeuft || !warten || aus) return;
      const { a, f } = warten; warten = null;
      const p = { b: b.id, c: code, v: b.version, g, a: b.aufgaben.map((x, i) => a[i] == null ? null : x.typ === "offen" ? { o: 1 } : a[i]), f }, t = JSON.stringify([p.a, f]);
      if (t === zuletzt) return;
      laeuft = true;
      try { if (await rpc("lernapp_zwischenstand", p) === false) aus = true; else { zuletzt = t; pech = 0; } }
      catch (e) { if (e.status && e.status < 500 && e.status !== 429) aus = true; else if (++pech < 6) warten = warten || { a, f }; }
      laeuft = false; if (warten && !aus) planen(pech ? 5000 * pech : 1500);
    }
    function planen(ms) { if (!timer) timer = setTimeout(senden, ms + Math.random() * 800); }
    // Höchstens alle paar Sekunden senden; die Abgabe geht sofort weg
    return (antworten, fertig) => { if (aus || !code) return; warten = { a: JSON.parse(JSON.stringify(antworten)), f: !!fertig }; if (fertig) { clearTimeout(timer); timer = 0; senden(); } else planen(2000); };
  }

  // ---------- Folgeblätter ----------
  // Der Server schlägt nach der Abgabe eines vor; wählen darf man beide
  const NAME = { leicht: "Nochmals üben", schwer: "Weiterdenken" };
  const codeVon = (ctx) => ctx.code || A().code();
  // Freitexte zählen erst, wenn sie bewertet sind (r.wartet): bis dahin vorläufiger Vorschlag und ab und zu nachfragen
  function folgeWahl(haupt, antworten, ctx) {
    const { h } = L(), box = h("div", { class: "folge", hidden: "", "aria-live": "polite" }), start = Date.now(); let versuche = 0, gewartet = false, zuletzt = "";
    const knopf = (s, art) => h("button", { class: "btn " + art, type: "button", onclick: () => folgeblatt(haupt, s, ctx) }, NAME[s]);
    function zeichne(r) {
      const v = r.vorschlag, t = v + "|" + !!r.wartet; if (t === zuletzt) return; zuletzt = t;
      const andere = v === "leicht" ? "schwer" : "leicht", hinweis = r.wartet ? (v ? "Deine Texte werden noch bewertet. Der Vorschlag kann sich noch ändern." : "Deine Texte werden noch bewertet, dann kommt ein Vorschlag. Du kannst auch schon selbst wählen.") : gewartet ? "Deine Texte sind jetzt auch bewertet." : "";
      box.replaceChildren(h("p", {}, h("strong", {}, "Wie weiter? "), v ? `Vorschlag für dich: ${NAME[v]}. Du darfst auch das andere Blatt wählen.` : ""), ...(hinweis ? [h("p", { class: "muted" }, hinweis)] : []), h("div", { class: "row" }, ...(v ? [knopf(v, "btn-primary"), knopf(andere, "btn-ghost")] : [knopf("leicht", "btn-ghost"), knopf("schwer", "btn-ghost")])));
      box.hidden = false;
    }
    const spaeter = (ms) => setTimeout(() => { if (!box.isConnected) return; if (document.hidden) spaeter(5000); else holen(); }, ms);
    const holen = () => rpc("lernapp_folge", { b: haupt, c: codeVon(ctx), a: antworten }).then(r => {
      if (!r || !(NAME[r.vorschlag] || r.wartet)) return; versuche = 0; if (!NAME[r.vorschlag]) r.vorschlag = "";
      zeichne(r); if (!r.wartet) return; gewartet = true;
      const seit = Date.now() - start; if (seit < 30 * 60000) spaeter((seit < 6 * 60000 ? 10000 : 60000) + Math.random() * 4000);
    }).catch(e => { if ((!e.status || e.status >= 500) && ++versuche < 5) spaeter(3000 * versuche); });
    holen(); return box;
  }
  async function folgeblatt(haupt, s, ctx) {
    const { h } = L(); if (ctx.vorFolge) ctx.vorFolge(haupt, s);
    const zurueck = () => h("button", { class: "btn btn-ghost", type: "button", onclick: ctx.startseite }, "← Übersicht");
    ctx.zeige(h("div", { class: "stack" }, zurueck(), h("p", { class: "muted" }, "Wird geladen …")));
    let r, weg = false;
    try { r = await rpc("lernapp_folgeblatt", { b: haupt, c: codeVon(ctx), w: s }); weg = !r; } catch (e) { r = null; }
    if (ctx.gilt && !ctx.gilt(haupt, s)) return;
    if (!r) { ctx.zeige(h("div", { class: "stack" }, zurueck(), h("div", { class: "hinweis-box" }, weg ? "Dieses Blatt ist nicht mehr freigegeben. Frag deine Lehrperson." : "Laden hat nicht geklappt. Prüfe die Verbindung."), weg ? null : h("button", { class: "btn", type: "button", onclick: () => folgeblatt(haupt, s, ctx) }, "Nochmals versuchen"))); return; }
    blatt(r, { ...ctx, folge: { haupt, s } }); window.scrollTo(0, 0);
  }
  const andereStufe = (ctx, text, art) => { const s = ctx.folge.s === "leicht" ? "schwer" : "leicht"; return L().h("button", { class: "btn " + art, type: "button", onclick: () => folgeblatt(ctx.folge.haupt, s, ctx) }, text(NAME[s])); };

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
    const live = ctx.live ? zwischenstand(b, ctx.code) : () => {};
    const sichern = () => { schreib(entwurfKey, antworten); live(antworten); };
    const fertig = lies(K_FERTIG, {})[b.id + ":" + b.version];

    const meldung = h("p", { class: "lp-meldung", role: "alert" });

    const knoten = b.aufgaben.map((a, i) => h("article", { class: "card" },
      h("div", { class: "frage-kopf" }, h("span", {}, `Aufgabe ${i + 1}`), mitPunkten(b.titel) ? h("span", {}, `${maxPunkte(a)} P`) : null),
      h("p", { class: "frage-text" }, a.frage || ""),
      eingabe(a, i, antworten, sichern)));

    const abgeben = h("button", { class: "btn btn-primary", type: "button", onclick: async () => {
      meldung.textContent = "";
      const leer = antworten.filter(x => x == null).length;
      if (!confirm(leer ? `${leer} ${leer === 1 ? "Aufgabe ist" : "Aufgaben sind"} noch leer. Trotzdem abgeben?` : "Arbeitsblatt abgeben? Danach kannst du nichts mehr ändern.")) return;
      abgeben.disabled = true; abgeben.textContent = "Wird gesendet …";
      try {
        const r = await rpc("lernapp_abgeben", { b: b.id, c: ctx.code || A().code(), a: antworten });
        const f = lies(K_FERTIG, {}); f[b.id + ":" + b.version] = { a: antworten }; schreib(K_FERTIG, f);
        schreib(entwurfKey, null); live(antworten, true);
        resultat(b, antworten, r && r.loesungen, ctx);
      } catch (e) {
        abgeben.disabled = false; abgeben.textContent = "Abgeben";
        meldung.textContent = e.status ? "Das Arbeitsblatt ist nicht mehr verfügbar. Frag deine Lehrperson." : "Senden hat nicht geklappt (keine Verbindung?). Deine Antworten sind gespeichert. Versuche es nochmals.";
      }
    } }, "Abgeben");

    ctx.zeige(h("div", { class: "stack" },
      h("div", { class: "row between" },
        h("button", { class: "btn btn-ghost", type: "button", onclick: ctx.startseite }, "← Übersicht"),
        ctx.folge ? andereStufe(ctx, n => `Lieber «${n}»`, "btn-ghost") : h("span", { class: "muted" }, "Arbeitsblatt")),
      h("h1", {}, b.titel),
      b.einleitung ? h("p", { class: "card un-text" }, b.einleitung) : null,
      fertig ? h("p", { class: "card muted" }, "Du hast dieses Arbeitsblatt schon abgegeben. Gibst du es nochmals ab, sieht deine Lehrperson beide Abgaben.") : null,
      fertig && fertig.a && !ctx.folge ? folgeWahl(b.id, fertig.a, ctx) : null,
      h("p", { class: "muted" }, "Anonym: Deine Lehrperson sieht nur, wie die Klasse pro Aufgabe abgeschnitten hat." + (ctx.live ? " Das sieht sie schon während dem Ausfüllen." : "")),
      knoten,
      b.aufgaben.some(a => a.typ === "offen") ? h("p", { class: "muted" }, "Schreibe in den Antworten keine Namen.") : null,
      meldung,
      h("div", { class: "row end" }, abgeben)));
    if (!fertig || antworten.some(x => x != null)) live(antworten);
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
      let p = 0, max = 0, offen = 0, gut = 0; const pkt = mitPunkten(b.titel);
      const karten = b.aufgaben.map((a, i) => {
        const r = bewerte(a, loesungen[i], antworten[i]); max += r.max;
        if (r.offen) offen++; else { p += r.p; if (r.p === r.max) gut++; }
        return h("article", { class: "card blatt-loesung " + (r.offen ? "" : r.p === r.max ? "ok" : "nok") },
          h("div", { class: "frage-kopf" }, h("span", {}, `Aufgabe ${i + 1}`), h("span", {}, r.offen ? (pkt ? `${r.max} P · bewertet deine Lehrperson` : "Bewertet deine Lehrperson") : wieGut(r, pkt))),
          h("p", { class: "frage-text" }, a.frage || ""),
          h("p", {}, h("strong", {}, r.offen ? "Musterlösung: " : "Lösung: "), loesungText(a, loesungen[i])));
      });
      teile.push(h("article", { class: "card resultat" }, h("p", { class: "muted" }, "Automatisch korrigiert"),
        h("div", { class: "note-gross" }, pkt ? `${p} von ${max - b.aufgaben.filter(a => a.typ === "offen").reduce((s, a) => s + maxPunkte(a), 0)} P` : `${gut} von ${b.aufgaben.length - offen} richtig`),
        offen ? h("p", {}, `Dazu ${offen} offene ${offen === 1 ? "Aufgabe" : "Aufgaben"}, die deine Lehrperson bewertet.`) : null), ...karten);
    }
    if (ctx.folge) teile.push(h("div", { class: "row" }, andereStufe(ctx, n => `Weiter mit «${n}»`, "btn-primary")));
    else teile.splice(3, 0, folgeWahl(b.id, antworten, ctx));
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
  // Kreuze in Tabellen (z. B. Ampel) gehen mit eigener zufälliger Kennung weg, getrennt von den Antworten. Die Lehrperson bekommt nur Summen.
  function kreuzSender(b, code, s, sichern) {
    let timer = 0, laeuft = false, pech = 0;
    async function senden() {
      timer = 0; if (laeuft || !code) return; laeuft = true; const x = Object.keys(s.k || {}), t = JSON.stringify(x);
      try { await rpc("lernapp_kreuze_senden", { b: b.id, c: code, g: s.kg, x }); s.kw = t; sichern(); pech = 0; } catch { pech++; }
      laeuft = false; if (JSON.stringify(Object.keys(s.k || {})) !== s.kw && pech < 6) planen(5000 * pech + 1500);
    }
    const planen = (ms) => { if (!timer) timer = setTimeout(senden, ms + Math.random() * 800); };
    return () => { if (!s.kg) s.kg = [...crypto.getRandomValues(new Uint8Array(12))].map(v => v.toString(16).padStart(2, "0")).join(""); if (JSON.stringify(Object.keys(s.k || {})) !== (s.kw || "[]")) planen(2000); };
  }
  // rahmen: iframe mit dem Blatt; b: { id, version, aufgaben }; code: Klassencode; melde: kurze Meldung
  function material(rahmen, b, code, melde, ctx) {
    const key = K_MAT + b.id, wie = b.aufgaben.map(a => JSON.stringify(a)), alt = lies(key, null) || {};
    // Neue Fassung des Blatts: Antworten zu unveränderten Aufgaben mitnehmen
    const s = { wie, v: b.version, a: wie.map(w => { const i = (alt.wie || []).indexOf(w); return i >= 0 ? (alt.a || [])[i] || null : null; }), ab: alt.v === b.version ? alt.ab : null, k: alt.k, kg: alt.kg, kw: alt.kw };
    const ich = mat = { sendet: false };
    const live = zwischenstand(b, code), sichern = () => schreib(key, s), kreuzeSenden = kreuzSender(b, code, s, sichern);
    const rueck = () => s.ab && s.ab.l && b.aufgaben.map((a, i) => { const l = s.ab.l[i], r = bewerte(a, l, s.a[i]), t = loesungText(a, l);
      return { art: r.offen ? "" : r.p === r.max ? "ok" : "nok", text: (r.offen ? "Bewertet deine Lehrperson." : wieGut(r, mitPunkten(b.titel))) + (t ? `\n${r.offen ? "Musterlösung" : "Lösung"}: ${t}` : "") }; });
    const zeigen = (mehr) => rahmen.contentWindow && rahmen.contentWindow.postMessage({ blatt: 1, zu: !!s.ab || ich.sendet, text: ich.sendet ? "Wird gesendet …" : s.ab ? "Abgegeben ✓" : "Abgeben", rueck: rueck(), ...mehr }, "*");
    const knopf = L().h("button", { class: "btn btn-primary", type: "button" });
    // Platz für die Wahl des Folgeblatts, sichtbar sobald abgegeben ist
    const platz = knopf.folge = L().h("div", { class: "folge-platz" });
    const folgen = () => platz.replaceChildren(...(s.ab && ctx ? [folgeWahl(b.id, s.a, ctx)] : []));
    const beschriften = () => { knopf.textContent = ich.sendet ? "Wird gesendet …" : s.ab ? "Bearbeiten" : "Abgeben"; knopf.disabled = ich.sendet; };
    async function abgeben() {
      if (ich.sendet) return;
      if (s.ab) { if (!confirm("Nochmals bearbeiten? Gibst du danach wieder ab, sieht deine Lehrperson beide Abgaben.")) return; s.ab = null; sichern(); live(s.a); folgen(); beschriften(); zeigen(); return; }
      const leer = s.a.filter(x => x == null).length;
      if (leer === s.a.length) { melde("Du hast noch nichts ausgefüllt."); return; }
      if (!confirm(leer ? `${leer} ${leer === 1 ? "Aufgabe ist" : "Aufgaben sind"} noch leer. Trotzdem abgeben?` : "Arbeitsblatt abgeben?")) return;
      ich.sendet = true; beschriften(); zeigen();
      try {
        const r = await rpc("lernapp_abgeben", { b: b.id, c: code, a: s.a });
        s.ab = { l: (r && r.loesungen) || null }; sichern(); live(s.a, true); if (mat === ich) folgen(); melde("Abgegeben. Danke!");
      } catch (e) {
        melde(e.status ? "Abgeben geht nicht mehr: Das Arbeitsblatt ist gesperrt. Frag deine Lehrperson." : "Senden hat nicht geklappt (keine Verbindung?). Deine Antworten sind gespeichert. Versuche es nochmals.");
      }
      ich.sendet = false; if (mat === ich) { beschriften(); zeigen(s.ab && s.ab.l ? { oben: true } : {}); }
    }
    knopf.addEventListener("click", abgeben);
    ich.empfang = (ev) => {
      const d = ev.data; if (!d || !d.blatt || ev.source !== rahmen.contentWindow) return;
      if (d.was === "kreuze") {
        if (d.x && typeof d.x === "object") { s.k = Object.fromEntries(Object.keys(d.x).slice(0, 400).map(n => [n.slice(0, 220), 1])); sichern(); kreuzeSenden(); } else { rahmen.contentWindow.postMessage({ kreuze: s.k || {} }, "*"); kreuzeSenden(); }
      } else if (d.was === "bereit") zeigen({ a: s.a });
      else if (d.was === "abgeben" && !s.ab) abgeben();
      else if (d.was === "antwort" && b.aufgaben[d.i] && !s.ab && !ich.sendet) { s.a[d.i] = sauber(b.aufgaben[d.i], d.x); sichern(); live(s.a); }
    };
    if (!s.ab) live(s.a);
    folgen(); beschriften(); return knopf;
  }
  addEventListener("message", (ev) => { if (mat) mat.empfang(ev); });
  const materialEnde = () => { mat = null; };

  window.LernBlaetter = { mitPunkten, folgeblatt, karte, material, materialEnde, blatt, rpc, bewerte, version: V };
})();
