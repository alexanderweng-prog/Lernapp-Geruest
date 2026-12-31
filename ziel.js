/* Klassenziel: Die ganze Klasse sammelt richtige Antworten. M.ziel = { anzahl, belohnung, ab, bis } kommt aus der Planungs-App (über inhalte.js).
   Den Stand liefert die Supabase-Funktion lernapp_ziel als eine einzige Zahl für die Klasse: keine Namen, keine Rangliste, kein eigener Anteil. */
(() => {
  "use strict";
  const { speicher, h } = window.Lernapp, A = window.LernAuswertung, M = window.LERNINHALT || {};
  const KEY = "lernapp.ziel", TAG = /^\d{4}-\d\d-\d\d$/;
  const zahl = (n) => Math.round(n).toLocaleString("de-CH"), datum = (s) => s.split("-").reverse().map(Number).join(".");
  let geholt = 0, holt = false;
  const ziel = () => { const z = M.ziel; return z && A.aktiv() && Number(z.anzahl) > 0 && TAG.test(z.ab || "") ? z : null; };
  const schluessel = (z) => A.code() + "|" + z.ab;
  const stand = (z) => { const c = speicher.lesen(KEY, null); return c && c.k === schluessel(z) ? c.n : null; };
  const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

  function inhalt(z) {
    const n = stand(z), max = Number(z.anzahl), da = n !== null && n >= max, vorbei = TAG.test(z.bis || "") && heute() > z.bis;
    return [h("h3", {}, da ? "🎉 Klassenziel erreicht!" : "🤝 Klassenziel"),
      h("p", {}, n === null ? "Der Stand wird geladen …" : h("span", {}, h("strong", {}, zahl(n)), ` von ${zahl(max)} richtigen Antworten der ganzen Klasse`)),
      n === null ? null : h("div", { class: "balken ziel-balken", role: "progressbar", "aria-label": "Klassenziel", "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": Math.min(n, max) }, h("span", { style: `width:${Math.min(100, 100 * n / max)}%` })),
      z.belohnung ? h("p", {}, "🎁 ", String(z.belohnung)) : null,
      da ? null : h("p", { class: "muted" }, vorbei ? `Das Ziel lief bis ${datum(z.bis)}.` : `Jede richtige Antwort zählt, egal von wem.${TAG.test(z.bis || "") ? ` Zeit bis ${datum(z.bis)}.` : ""}`)].filter(Boolean);
  }
  const zeichnen = () => { const e = document.getElementById("ziel-karte"), z = ziel(); if (e && z) e.replaceChildren(...inhalt(z)); };
  async function holen() {
    const z = ziel(); if (!z || holt || Date.now() - geholt < 15000) return; holt = true;
    try {
      await A.senden(); // zuerst die eigenen Antworten, damit sie mitzählen
      const r = await fetch(`${A.cfg.url}/rest/v1/rpc/lernapp_ziel`, { method: "POST", headers: { "Content-Type": "application/json", apikey: A.cfg.schluessel }, body: JSON.stringify({ c: A.code() }) });
      const n = r.ok ? await r.json() : null; geholt = Date.now();
      if (Number.isFinite(n)) { speicher.schreiben(KEY, { k: schluessel(z), n }); zeichnen(); }
    } catch { /* offline: letzter Stand bleibt */ } finally { holt = false; }
  }
  setInterval(() => { if (document.visibilityState === "visible" && document.getElementById("ziel-karte")) holen(); }, 30000);
  function karte() { const z = ziel(); if (!z) return null; setTimeout(holen, 0); return h("article", { class: "card ziel-karte", id: "ziel-karte" }, inhalt(z)); }
  window.LernZiel = { karte, version: "32" };
})();
