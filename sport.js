/* Sportliche Mini-Spiele, auf dem Grundgerüst von spiel.js (LernSpiel.starte):
     fussball – Match 4 gegen 4 von oben: Finger/Maus führt den Spieler, kurzes Tippen passt oder schiesst
     elfmeter – abwechselnd schiessen und halten, bei Gleichstand weitere Runden
     huhn     – Hühnerjagd: fliegende Hühner treffen, Eulen verschonen, nachladen */
(() => {
  "use strict";
  const L = window.LernSpiel;
  const TAU = Math.PI * 2, zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a, b) => Math.max(a, Math.min(b, x)), weit = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
  const kreis = (ctx, x, y, r, f) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = f; ctx.fill(); };
  function zeichneBall(ctx, x, y, r, dreh = 0) {
    kreis(ctx, x, y, r, "#fff"); ctx.strokeStyle = "#222"; ctx.lineWidth = Math.max(1, r * 0.12); ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.rotate(dreh); kreis(ctx, 0, 0, r * 0.34, "#222");
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; kreis(ctx, Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, r * 0.17, "#222"); }
    ctx.restore();
  }
  function schrift(ctx, text, x, y, gr, farbe = "#fff") {
    ctx.font = `bold ${gr}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = gr / 6; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(text, x, y); ctx.fillStyle = farbe; ctx.fillText(text, x, y);
  }
  // Unbewegte Hintergründe nur einmal zeichnen (schont ältere Handys)
  function vorlage(B, H, male) { const d = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement("canvas"); c.width = B * d; c.height = H * d; const x = c.getContext("2d"); x.scale(d, d); male(x); return (ctx) => ctx.drawImage(c, 0, 0, B, H); }
  // Meldet die Leertaste nur beim Drücken, nicht solange sie gehalten wird
  const taste = (e, code) => { let alt = false; return () => { const jetzt = e.tasten.has(code), neu = jetzt && !alt; alt = jetzt; return neu; }; };

  // ---------- Fussball-Match ----------
  const FUSS = {
    leicht: { tempo: 0.72, klau: 0.7, schuss: 0.7, torwart: 0.6 },
    mittel: { tempo: 0.82, klau: 1.1, schuss: 0.9, torwart: 0.85 },
    schwer: { tempo: 0.95, klau: 1.7, schuss: 1.3, torwart: 1.1 }
  };
  function fussball(container, opt = {}) {
    const st = FUSS[opt.stufe] || FUSS.mittel;
    let stand = [0, 0];
    return L.starte(container, {
      ...opt, sekunden: Math.max(60, (opt.sekunden || 30) * 2), ohneLeben: true, titel: "Fussball-Match", einheit: "Tore",
      mitte: () => `Du ${stand[0]} : ${stand[1]} Gegner`, links: () => "",
      schluss: () => `${stand[0] > stand[1] ? "Gewonnen!" : stand[0] < stand[1] ? "Verloren." : "Unentschieden."} Endstand ${stand[0]} : ${stand[1]}.`,
      anleitung: ["Blau bist du. Finger oder Maus führt", "den Spieler mit dem gelben Ring.", "Kurz tippen = Pass oder Schuss dorthin"]
    }, (env) => {
      const { ctx, B, H, s, e } = env, hoch = H > B, rand = 14, oben = 34;
      // Feld in eigenen Koordinaten: u = Richtung gegnerisches Tor, v = quer
      const lang = (hoch ? H - oben : B) - 2 * rand, breit = (hoch ? B : H - oben) - 2 * rand;
      const xy = (p) => hoch ? { x: rand + p.v, y: oben + rand + lang - p.u } : { x: rand + p.u, y: oben + rand + p.v };
      const uv = (x, y) => hoch ? { u: lang - (y - oben - rand), v: x - rand } : { u: x - rand, v: y - oben - rand };
      const E = Math.sqrt(lang * breit) / 450, R = 12 * E, BR = 6.5 * E, TOR = breit * 0.17, REIB = 1.15, leer = taste(e, "Space");
      const plaetze = [[0.05, 0.5, true], [0.28, 0.5], [0.42, 0.2], [0.42, 0.8]];
      let teams, ball, besitz, pause, text, aktiv, druck = 0, halte = 0, kick = null;
      const anstoss = (team) => {
        teams = [0, 1].map(t => plaetze.map(([a, b, tw], i) => ({ t, i, tw: !!tw, u: (t ? 1 - a : a) * lang, v: b * breit, starr: 0, lauf: 0 })));
        ball = { u: lang / 2, v: breit / 2, du: 0, dv: 0, sperre: null, dreh: 0 }; besitz = null; aktiv = teams[0][1];
        const p = teams[team][1]; p.u = lang / 2 + (team ? 1 : -1) * R * 1.6; besitz = p;
      };
      anstoss(0); pause = 0; text = "";
      const eigenes = (t) => t ? lang : 0, gegen = (t) => t ? 0 : lang;
      function schiesse(p, ziel, tempo) { const d = Math.max(1, weit(p, ziel)); ball.u = p.u + (ziel.u - p.u) / d * R; ball.v = p.v + (ziel.v - p.v) / d * R; ball.du = (ziel.u - p.u) / d * tempo; ball.dv = (ziel.v - p.v) / d * tempo; ball.sperre = { p, t: 0.35 }; besitz = null; halte = 0; }
      const passTempo = (d) => klemm(d * REIB * 1.35 + 40 * E, 140 * E, 430 * E);
      function geh(p, ziel, tempo, dt) { const d = weit(p, ziel); if (p.starr > 0 || d < 2) return; const w = Math.min(d, tempo * dt); p.u += (ziel.u - p.u) / d * w; p.v += (ziel.v - p.v) / d * w; p.lauf += w; }
      const torschuss = (p, t, streu) => { const tw = teams[1 - t][0], seite = tw.v > breit / 2 ? -1 : 1; schiesse(p, { u: gegen(t) + (t ? -20 : 20), v: breit / 2 + seite * TOR * 0.72 + zuf(-1, 1) * streu * TOR }, 440 * E); };
      const freierMann = (p, t) => teams[t].filter(m => m !== p && !m.tw).map(m => ({ m, w: (t ? -1 : 1) * (m.u - p.u) + Math.min(...teams[1 - t].map(g => weit(g, m))) * 1.4 })).sort((a, b) => b.w - a.w)[0].m;

      function eingabe(dt) {
        // kurzes Tippen erkennen: Druck unter 0.22 s
        for (const k of e.klicks) if (!k.taste) { kick = { ...uv(k.x, k.y), t: 0 }; }
        if (kick) { kick.t += dt; if (kick.t > 0.22 && e.halten && !e.maus) kick = null; }
        const tipp = kick && (e.maus || !e.halten) ? kick : null; if (tipp) kick = null;
        const mein = besitz && besitz.t === 0 && !besitz.tw ? besitz : null;
        if (mein) aktiv = mein;
        else { const n = teams[0].filter(p => !p.tw).sort((a, b) => weit(a, ball) - weit(b, ball))[0]; if (n !== aktiv && weit(n, ball) < weit(aktiv, ball) - R * 1.5) aktiv = n; }
        let ziel = null; const w = { u: 0, v: 0 }, T = (c) => e.tasten.has(c);
        const x = (T("ArrowRight") || T("KeyD") ? 1 : 0) - (T("ArrowLeft") || T("KeyA") ? 1 : 0), y = (T("ArrowDown") ? 1 : 0) - (T("ArrowUp") || T("KeyW") ? 1 : 0);
        if (x || y) { if (hoch) { w.u = -y; w.v = x; } else { w.u = x; w.v = y; } ziel = { u: aktiv.u + w.u * 60, v: aktiv.v + w.v * 60 }; }
        else if (e.zeigerX !== null && (e.maus || e.halten)) ziel = uv(e.zeigerX, e.zeigerY);
        else if (!mein) ziel = ball; // ohne Eingabe läuft der Spieler zum Ball
        if (ziel) geh(aktiv, { u: klemm(ziel.u, 0, lang), v: klemm(ziel.v, 0, breit) }, (mein ? 128 : 146) * E, dt);
        if (mein && tipp) { if (tipp.u > lang * 0.9 && Math.abs(tipp.v - breit / 2) < TOR * 1.6) schiesse(mein, { u: lang + 20, v: tipp.v + zuf(-1, 1) * TOR * 0.12 }, 450 * E); else schiesse(mein, tipp, passTempo(weit(mein, tipp))); }
        else if (leer() && mein) { if (mein.u > lang * 0.55) torschuss(mein, 0, 0.15); else { const m = freierMann(mein, 0); schiesse(mein, m, passTempo(weit(mein, m))); } }
      }
      function team(t, dt) {
        const tempo = (t ? st.tempo : 0.9) * 138 * E, vor = t ? -1 : 1, hat = besitz && besitz.t === t;
        const jaeger = teams[t].filter(p => !p.tw).sort((a, b) => weit(a, ball) - weit(b, ball))[0];
        for (const p of teams[t]) {
          p.starr = Math.max(0, p.starr - dt);
          if (p.tw) { const ziel = { u: eigenes(t) + vor * R * 1.3, v: klemm(ball.v, breit / 2 - TOR, breit / 2 + TOR) }; geh(p, ziel, (t ? st.torwart : 0.85) * 120 * E, dt); continue; }
          if (t === 0 && p === aktiv) continue;
          if (p === besitz) { // nur Gegner: dribbeln, passen, schiessen
            const nah = Math.min(...teams[0].filter(g => !g.tw).map(g => weit(g, p))), rest = p.u;
            if (rest < lang * 0.36 && Math.random() < st.schuss * dt * (rest < lang * 0.2 ? 3 : 1)) { torschuss(p, 1, 0.75); continue; }
            if (nah < R * 3.2 && Math.random() < 1.3 * dt) { const m = freierMann(p, 1); schiesse(p, m, passTempo(weit(p, m))); continue; }
            const g = teams[0].filter(x => !x.tw && x.u < p.u + R).sort((a, b) => weit(a, p) - weit(b, p))[0], aus = g && weit(g, p) < R * 5 ? Math.sign(p.v - g.v || 1) * breit * 0.3 : 0;
            geh(p, { u: p.u - 60, v: klemm(breit / 2 + (p.v - breit / 2) * 0.7 + aus, R, breit - R) }, tempo * 0.92, dt); continue;
          }
          if (!hat && p === jaeger && t === 1) { geh(p, ball, tempo, dt); continue; }
          // Grundordnung, mit dem Ball verschoben
          const g = plaetze[p.i], b = t ? lang - ball.u : ball.u, a = klemm(g[0] * lang * 0.6 + b * 0.5 + (hat ? lang * 0.13 : -lang * 0.04), R, lang * 0.88);
          geh(p, { u: t ? lang - a : a, v: g[1] * breit * 0.8 + ball.v * 0.2 }, tempo * 0.85, dt);
        }
      }
      function tor(t) { stand[t]++; s.punkte = stand[0]; text = t ? "Tor für den Gegner" : "TOOOR!"; pause = 1.4; const m = xy(ball); env.funken(m.x, m.y, t ? "#ef5350" : "#ffd54f", 26, 420); naechster = 1 - t; }
      let naechster = 0;
      return {
        update(dt) {
          if (pause > 0) { pause -= dt; if (pause <= 0) { text = ""; anstoss(naechster); } return; }
          eingabe(dt); team(0, dt); team(1, dt);
          const alle = [...teams[0], ...teams[1]];
          // Spieler schieben sich auseinander und bleiben auf dem Feld
          for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) { const a = alle[i], b = alle[j], d = weit(a, b) || 1, m = R * 1.7 - d; if (m > 0) { const du = (a.u - b.u) / d * m / 2, dv = (a.v - b.v) / d * m / 2; a.u += du; a.v += dv; b.u -= du; b.v -= dv; } }
          for (const p of alle) { p.u = klemm(p.u, R * 0.6, lang - R * 0.6); p.v = klemm(p.v, R, breit - R); }
          if (besitz) {
            const p = besitz, vor = p.t ? -1 : 1; ball.u += (p.u + vor * R * 0.95 - ball.u) * Math.min(1, dt * 16); ball.v += (p.v - ball.v) * Math.min(1, dt * 16); ball.dreh += dt * 9; ball.du = ball.dv = 0;
            if (p.tw) { halte += dt; if (halte > 0.7) { const m = freierMann(p, p.t); schiesse(p, m, passTempo(weit(p, m))); } }
            else for (const g of teams[1 - p.t]) { // Ball abnehmen
              if (g.starr > 0 || weit(g, p) > R * 2.1) continue;
              druck = (g.t ? st.klau : 2.6) * dt; if (Math.random() < druck) { besitz = g; p.starr = 0.55; halte = 0; break; }
            }
          } else {
            ball.u += ball.du * dt; ball.v += ball.dv * dt; const br = Math.exp(-REIB * dt); ball.du *= br; ball.dv *= br; ball.dreh += Math.hypot(ball.du, ball.dv) * dt / 14;
            if (ball.sperre && (ball.sperre.t -= dt) <= 0) ball.sperre = null;
            if (ball.v < BR || ball.v > breit - BR) { ball.v = klemm(ball.v, BR, breit - BR); ball.dv *= -0.75; }
            for (const p of alle.sort((a, b) => weit(a, ball) - weit(b, ball)).slice(0, 2)) if (!(ball.sperre && ball.sperre.p === p) && p.starr <= 0 && weit(p, ball) < R + BR + (p.tw ? R * 0.35 : 0)) { besitz = p; halte = 0; break; }
            if (!besitz && (ball.u < 0 || ball.u > lang)) { if (Math.abs(ball.v - breit / 2) < TOR) tor(ball.u < 0 ? 1 : 0); else { ball.u = klemm(ball.u, 1, lang - 1); ball.du *= -0.7; } }
          }
        },
        zeichne() {
          ctx.fillStyle = "#2e7d32"; ctx.fillRect(0, 0, B, H);
          const n = 10; for (let i = 0; i < n; i += 2) { const a = xy({ u: lang * i / n, v: 0 }), b = xy({ u: lang * (i + 1) / n, v: breit }); ctx.fillStyle = "#338a38"; ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }
          const kasten = (u1, v1, u2, v2, fuell) => { const a = xy({ u: u1, v: v1 }), b = xy({ u: u2, v: v2 }), r = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)]; if (fuell) { ctx.fillStyle = fuell; ctx.fillRect(...r); } ctx.strokeRect(...r); };
          ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; kasten(0, 0, lang, breit); kasten(lang / 2, 0, lang / 2, breit);
          const m = xy({ u: lang / 2, v: breit / 2 }); ctx.beginPath(); ctx.arc(m.x, m.y, breit * 0.14, 0, TAU); ctx.stroke();
          for (const t of [0, 1]) { const g = eigenes(t), w = t ? -1 : 1; kasten(g, breit / 2 - TOR * 1.7, g + w * lang * 0.13, breit / 2 + TOR * 1.7); kasten(g, breit / 2 - TOR, g - w * rand * 0.85, breit / 2 + TOR, "rgba(255,255,255,.55)"); }
          for (const p of [...teams[0], ...teams[1]]) {
            const o = xy(p), f = p.t ? (p.tw ? "#ff9800" : "#d32f2f") : (p.tw ? "#00acc1" : "#1f5fd1"), w = Math.sin(p.lauf / (7 * E)) * R * 0.35;
            ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(o.x + 2, o.y + 4, R, R * 0.8, 0, 0, TAU); ctx.fill();
            kreis(ctx, o.x - R * 0.45, o.y + w, R * 0.35, "#222"); kreis(ctx, o.x + R * 0.45, o.y - w, R * 0.35, "#222");
            kreis(ctx, o.x, o.y, R, p.starr > 0 ? "#9e9e9e" : f); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
            if (p.t) { ctx.beginPath(); ctx.moveTo(o.x - R * 0.9, o.y); ctx.lineTo(o.x + R * 0.9, o.y); ctx.stroke(); } // Querstreifen: Teams auch ohne Farbe erkennbar
            kreis(ctx, o.x, o.y, R * 0.5, ["#e0ac69", "#8d5524", "#f1c27d", "#c68642"][p.i]);
            if (p === aktiv) { ctx.strokeStyle = "#ffeb3b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x, o.y, R * 1.35, 0, TAU); ctx.stroke(); }
          }
          const o = xy(ball); zeichneBall(ctx, o.x, o.y, BR, ball.dreh);
          if (text) schrift(ctx, text, B / 2, H / 2, B < 420 ? 34 : 46, "#ffeb3b");
        }
      };
    });
  }

  // ---------- Elfmeterschiessen ----------
  const ELF = {
    leicht: { pendel: 0.75, gruen: 0.24, lesen: 0.2, flug: 1.05, griff: 1.25, tipp: 1 },
    mittel: { pendel: 1.05, gruen: 0.17, lesen: 0.36, flug: 0.8, griff: 1.05, tipp: 0.75 },
    schwer: { pendel: 1.45, gruen: 0.11, lesen: 0.5, flug: 0.62, griff: 0.9, tipp: 0 }
  };
  function elfmeter(container, opt = {}) {
    const st = ELF[opt.stufe] || ELF.mittel, stand = [0, 0]; let runde = 1;
    return L.starte(container, {
      ...opt, sekunden: 600, ohneLeben: true, ohneZeit: true, titel: "Elfmeterschiessen", einheit: "Punkte",
      mitte: () => `Du ${stand[0]} : ${stand[1]} Gegner`, rechts: () => runde > 5 ? "Verlängerung" : `Runde ${runde}/5`,
      schluss: () => `${stand[0] > stand[1] ? "Gewonnen!" : stand[0] < stand[1] ? "Verloren." : "Unentschieden."} ${stand[0]} : ${stand[1]} im Elfmeterschiessen.`,
      anleitung: ["Schiessen: ins Tor tippen,", "wenn der Zeiger im grünen Feld ist", "Halten: dorthin tippen, wo der Ball hinfliegt"]
    }, (env) => {
      const { ctx, B, H, s, e } = env;
      const tw = Math.min(B * 0.84, 520, H), th = tw * 0.4, tx = (B - tw) / 2, ty = 34 + (H - 34) * 0.13, boden = ty + th, balkenY = H - 34, leer = taste(e, "Space");
      const punkt = { x: B / 2, y: Math.min(H - 84, boden + (H - boden) * 0.55) }, feld = (n) => ({ x: tx + tw * [1 / 6, 1 / 2, 5 / 6][(n - 1) % 3], y: ty + th * (n <= 3 ? 0.27 : 0.75) });
      const hinten = vorlage(B, H, (ctx) => {
          const g = ctx.createLinearGradient(0, 0, 0, ty + th * 0.7); g.addColorStop(0, "#10203f"); g.addColorStop(1, "#33517f"); ctx.fillStyle = g; ctx.fillRect(0, 0, B, H);
          for (let r = 0; r < 5; r++) for (let i = 0; i < B / 15; i++) kreis(ctx, i * 15 + (r % 2) * 7, 46 + r * 13, 5, ["#5c7cab", "#c0584f", "#d9c27a", "#7c9a6e"][(i * 7 + r * 3) % 4]);
          ctx.fillStyle = "#2e7d32"; ctx.fillRect(0, boden - th * 0.12, B, H); ctx.fillStyle = "#338a38"; for (let i = 0; i < 4; i += 2) ctx.fillRect(0, boden + (H - boden) * i / 4, B, (H - boden) / 4);
          ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 1; i < 16; i++) { ctx.moveTo(tx + tw * i / 16, ty); ctx.lineTo(tx + tw * i / 16, boden); } for (let i = 1; i < 7; i++) { ctx.moveTo(tx, ty + th * i / 7); ctx.lineTo(tx + tw, ty + th * i / 7); } ctx.stroke();
          ctx.strokeStyle = "#fff"; ctx.lineWidth = 7; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(tx, boden); ctx.lineTo(tx, ty); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx + tw, boden); ctx.stroke();
      });
      let z; const schussNeu = () => { z = { art: "schuss", teil: "zielen", t: zuf(0, 2), k: { x: B / 2, y: boden - th * 0.36 } }; };
      const paradeNeu = () => { const ziel = { x: tx + tw * zuf(0.1, 0.9), y: ty + th * zuf(0.18, 0.85) }, ehrlich = Math.random() < st.tipp, andere = tx + tw - (ziel.x - tx); z = { art: "parade", teil: "anlauf", t: 0, dauer: zuf(1.1, 1.9), ziel, blick: st.tipp ? Math.sign((ehrlich ? ziel.x : andere) - B / 2) : 0, hand: { x: B / 2, y: ty + th * 0.6 }, soll: null }; };
      schussNeu();
      const zeiger = () => { const p = (z.t * st.pendel) % 2; return p < 1 ? p : 2 - p; };
      const fertig = (gut, text) => { z.teil = "ende"; z.t = 0; z.gut = gut; z.text = text; };
      function wahl() { const k = e.klicks[0]; if (leer()) return feld(Math.random() < 0.5 ? 4 : 6); if (!k) return null; return k.taste ? (k.taste <= 6 ? feld(k.taste) : null) : { x: k.x, y: k.y }; }
      function weiter() {
        if (z.art === "schuss") return paradeNeu();
        if ((runde >= 5 && stand[0] !== stand[1]) || runde >= 9) return env.ende();
        runde++; schussNeu();
      }
      return {
        update(dt) {
          z.t += dt; const w = wahl();
          if (z.art === "schuss") {
            if (z.teil === "zielen" && w && w.y < balkenY - 14) {
              const ab = Math.abs(zeiger() - 0.5), fehl = Math.max(0, ab - st.gruen) * tw * 1.1, a = zuf(0, TAU); z.ziel = { x: w.x + Math.cos(a) * fehl, y: Math.min(boden - 8, w.y + Math.sin(a) * fehl * 0.7 - fehl * 0.35) };
              const gelesen = Math.random() < st.lesen; z.sprung = { x: gelesen ? klemm(z.ziel.x, tx + tw * 0.14, tx + tw * 0.86) : tx + tw * [0.18, 0.5, 0.82][Math.floor(Math.random() * 3)], y: gelesen ? klemm(z.ziel.y, ty + th * 0.2, boden - th * 0.2) : ty + th * zuf(0.35, 0.75) }; z.teil = "flug"; z.t = 0;
            } else if (z.teil === "flug" && z.t >= 0.55) {
              const drin = z.ziel.x > tx + 6 && z.ziel.x < tx + tw - 6 && z.ziel.y > ty + 6, gehalten = drin && Math.abs(z.ziel.x - z.sprung.x) < tw * 0.13 && Math.abs(z.ziel.y - z.sprung.y) < th * 0.3;
              if (drin && !gehalten) { stand[0]++; s.punkte++; env.funken(z.ziel.x, z.ziel.y, "#ffd54f", 20, 340); fertig(true, "Tor!"); } else fertig(false, gehalten ? "Gehalten!" : "Daneben!");
            } else if (z.teil === "ende" && z.t > 1.2) weiter();
          } else {
            if (w && z.teil !== "ende" && !z.soll && (z.teil === "flug" || z.t > z.dauer - 0.25)) z.soll = { x: klemm(w.x, tx, tx + tw), y: klemm(w.y, ty, boden) };
            if (z.soll) { z.hand.x += (z.soll.x - z.hand.x) * Math.min(1, dt * 16); z.hand.y += (z.soll.y - z.hand.y) * Math.min(1, dt * 16); }
            if (z.teil === "anlauf" && z.t >= z.dauer) { z.teil = "flug"; z.t = 0; }
            else if (z.teil === "flug" && z.t >= st.flug) {
              if (Math.hypot(z.hand.x - z.ziel.x, (z.hand.y - z.ziel.y) * 1.1) < tw * 0.115 * st.griff) { s.punkte++; env.funken(z.ziel.x, z.ziel.y, "#81c784", 20, 320); fertig(true, "Gehalten!"); } else { stand[1]++; fertig(false, "Tor für den Gegner"); }
            } else if (z.teil === "ende" && z.t > 1.2) weiter();
          }
        },
        zeichne() {
          hinten(ctx);
          if (z.art === "schuss") {
            // Torwart
            const an = z.teil === "zielen" ? 0 : Math.min(1, (z.teil === "flug" ? z.t : 1) / 0.45), sx = z.sprung ? z.k.x + (z.sprung.x - z.k.x) * an : z.k.x + Math.sin(z.t * 3) * 7, sy = z.sprung ? z.k.y + (z.sprung.y - z.k.y) * an : z.k.y, neig = z.sprung ? klemm((z.sprung.x - B / 2) / tw * 3, -1.2, 1.2) * an : 0, q = th / 150;
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(neig); ctx.lineCap = "round"; ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 15 * q; ctx.beginPath(); ctx.moveTo(-6 * q, -14 * q); ctx.lineTo(-30 * q, -46 * q); ctx.moveTo(6 * q, -14 * q); ctx.lineTo(30 * q, -46 * q); ctx.stroke();
            kreis(ctx, -32 * q, -50 * q, 9 * q, "#fff"); kreis(ctx, 32 * q, -50 * q, 9 * q, "#fff"); ctx.strokeStyle = "#222"; ctx.lineWidth = 13 * q; ctx.beginPath(); ctx.moveTo(-7 * q, 18 * q); ctx.lineTo(-12 * q, 50 * q); ctx.moveTo(7 * q, 18 * q); ctx.lineTo(12 * q, 50 * q); ctx.stroke();
            ctx.fillStyle = "#ff9800"; ctx.fillRect(-15 * q, -22 * q, 30 * q, 44 * q); kreis(ctx, 0, -36 * q, 13 * q, "#e0ac69"); ctx.restore();
            const f = z.teil === "zielen" ? 0 : z.teil === "flug" ? z.t / 0.55 : 1, r = 17 - 8 * f; zeichneBall(ctx, punkt.x + ((z.ziel ? z.ziel.x : 0) - punkt.x) * f, punkt.y + ((z.ziel ? z.ziel.y : 0) - punkt.y) * f - Math.sin(f * Math.PI) * 24, r, f * 9);
            // Kraftbalken
            const bw = Math.min(B * 0.8, 380), bx = (B - bw) / 2; ctx.fillStyle = "#c62828"; ctx.fillRect(bx, balkenY, bw, 16); ctx.fillStyle = "#43a047"; ctx.fillRect(bx + bw * (0.5 - st.gruen), balkenY, bw * st.gruen * 2, 16); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(bx, balkenY, bw, 16);
            if (z.teil === "zielen") { z.stopp = bx + bw * zeiger(); } ctx.fillStyle = "#fff"; ctx.fillRect(z.stopp - 3, balkenY - 7, 6, 30);
            if (z.teil === "zielen") schrift(ctx, "Du schiesst: Tippe ins Tor", B / 2, punkt.y - 34, B < 420 ? 16 : 20);
          } else {
            const f = z.teil === "anlauf" ? 0 : z.teil === "flug" ? Math.min(1, z.t / st.flug) : 1, start = { x: B / 2, y: punkt.y - 6 };
            if (z.teil === "anlauf") { // Schütze läuft an, der Pfeil zeigt, wohin er schaut
              const n = z.t / z.dauer, px = B / 2 - 60 * (1 - n) - 12, py = punkt.y - 6 + 22 * (1 - n), b = Math.sin(z.t * 14) * 8; ctx.strokeStyle = "#222"; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(px, py - 14); ctx.lineTo(px - b, py + 14); ctx.moveTo(px, py - 14); ctx.lineTo(px + b, py + 14); ctx.stroke(); ctx.fillStyle = "#d32f2f"; ctx.fillRect(px - 11, py - 46, 22, 34); kreis(ctx, px, py - 56, 10, "#8d5524");
              if (z.blick) schrift(ctx, z.blick < 0 ? "← 👀" : "👀 →", px, py - 82, 20, "#ffeb3b");
            }
            zeichneBall(ctx, start.x + (z.ziel.x - start.x) * f, start.y + (z.ziel.y - start.y) * f, 10 + 13 * f, f * 10);
            const h = z.hand, hr = tw * 0.05 * st.griff; for (const k of [-1, 1]) { ctx.save(); ctx.translate(h.x + k * hr * 1.05, h.y); ctx.rotate(k * 0.2); ctx.fillStyle = "#26c6da"; ctx.strokeStyle = "#004d56"; ctx.lineWidth = 2; for (let i = -1.5; i <= 1.5; i++) { ctx.beginPath(); ctx.ellipse(i * hr * 0.42, -hr * 0.9, hr * 0.2, hr * 0.55, 0, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(0, 0, hr * 0.9, hr * 0.85, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
            if (z.teil === "anlauf") schrift(ctx, "Du hältst: Warte auf den Schuss", B / 2, H - 22, B < 420 ? 16 : 20);
          }
          if (z.teil === "ende") schrift(ctx, z.text, B / 2, boden + 30, B < 420 ? 30 : 40, z.gut ? "#ffeb3b" : "#ff8a80");
        }
      };
    });
  }

  // ---------- Hühnerjagd ----------
  const HUHN = {
    leicht: { tempo: 60, takt: 1.0, min: 0.6, eule: 0.06, gross: 1.2, laden: 0.9 },
    mittel: { tempo: 90, takt: 0.8, min: 0.42, eule: 0.13, gross: 1, laden: 1.2 },
    schwer: { tempo: 130, takt: 0.62, min: 0.32, eule: 0.2, gross: 0.86, laden: 1.5 }
  };
  function huhn(container, opt = {}) {
    const st = HUHN[opt.stufe] || HUHN.mittel, MAX = 8;
    return L.starte(container, {
      ...opt, ohneLeben: true, titel: "Hühnerjagd", einheit: "Punkte", mitte: () => "",
      anleitung: ["Hühner antippen. Kleine sind weit weg", "und geben mehr Punkte.", "Eulen verschonen (−3 Punkte)!"]
    }, (env) => {
      const { ctx, B, H, s, e, massstab } = env, boden = H * 0.8, leer = taste(e, "Space");
      let tiere = [], federn = [], texte = [], naechstes = 0.2, patronen = MAX, laden = 0, knall = 0; const f = { x: B / 2, y: H / 2, da: false };
      const wolken = Array.from({ length: 4 }, () => ({ x: Math.random() * B, y: zuf(50, H * 0.35), g: zuf(0.6, 1.2) }));
      function neu() {
        const ebene = Math.floor(Math.random() * 3), g = [0.52, 0.78, 1.1][ebene] * st.gross * massstab, r = Math.random() < 0.5 ? 1 : -1, eule = Math.random() < st.eule;
        tiere.push({ ebene, g, r, eule, x: r > 0 ? -40 * g : B + 40 * g, y: zuf(70, boden - 60 - ebene * 12), tempo: r * (st.tempo + s.zeit * 1.4) * zuf(0.8, 1.35) * massstab * [0.75, 0.95, 1.2][ebene], phase: zuf(0, 6), welle: zuf(6, 26), tot: false, dy: 0, dreh: 0 });
      }
      const mitte = (t) => ({ x: t.x, y: t.y + Math.sin(t.phase * 0.35) * t.welle });
      const nachladen = () => { if (laden <= 0 && patronen < MAX) laden = st.laden; };
      function schuss(x, y) {
        if (x > B - 26 * MAX * 0.62 - 20 && y > H - 40) return nachladen();
        if (laden > 0) return; if (patronen <= 0) return nachladen();
        patronen--; knall = 0.12; f.kx = x; f.ky = y;
        const t = tiere.filter(t => !t.tot).sort((a, b) => b.ebene - a.ebene).find(t => { const m = mitte(t); return Math.hypot(m.x - x, m.y - y) < 27 * t.g + 7; });
        if (t) {
          const m = mitte(t), p = t.eule ? -3 : 3 - t.ebene; s.punkte = Math.max(0, s.punkte + p); t.y = m.y; t.welle = 0; t.tot = true; t.dy = -120; texte.push({ x: m.x, y: m.y - 20, t: 0.9, text: p > 0 ? "+" + p : "−3", f: p > 0 ? "#ffeb3b" : "#ff8a80" });
          for (let i = 0; i < 12; i++) federn.push({ x: m.x, y: m.y, vx: zuf(-110, 110), vy: zuf(-130, 40), t: zuf(0.7, 1.4), d: zuf(0, 6), f: t.eule ? "#8d6e63" : i % 3 ? "#fff" : "#d7a86e" });
        } else env.funken(x, y, "#cfd8dc", 5, 140);
        if (patronen <= 0) nachladen();
      }
      function zeichneTier(t) {
        const m = mitte(t), fl = Math.sin(t.phase * 2.4); ctx.save(); ctx.translate(m.x, m.y); ctx.scale(t.g * t.r, t.g); ctx.rotate(t.dreh);
        ctx.lineWidth = 2; ctx.strokeStyle = "#3e2723";
        const teil = (x, y, a, b, d, farbe) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, d, 0, TAU); ctx.fillStyle = farbe; ctx.fill(); ctx.stroke(); };
        if (t.eule) {
          teil(0, 4 - fl * 5, 11, 26, 1.2, "#6d4c41"); teil(0, 0, 18, 22, 0, "#8d6e63"); teil(0, 6, 11, 13, 0, "#d7ccc8"); for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 5, -18); ctx.lineTo(k * 15, -29); ctx.lineTo(k * 16, -14); ctx.fillStyle = "#6d4c41"; ctx.fill(); ctx.stroke(); teil(k * 7, -9, 7, 7, 0, "#fff"); kreis(ctx, k * 7, -9, 3.2, "#111"); }
          ctx.fillStyle = "#f9a825"; ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(3, -4); ctx.lineTo(0, 3); ctx.fill();
        } else {
          ctx.fillStyle = "#6d4c41"; ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(-36, -18); ctx.lineTo(-32, -5); ctx.lineTo(-38, 4); ctx.lineTo(-18, 6); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = "#f9a825"; ctx.beginPath(); ctx.moveTo(-6, 15); ctx.lineTo(-14, 25); ctx.moveTo(2, 15); ctx.lineTo(-5, 26); ctx.stroke(); ctx.strokeStyle = "#3e2723";
          teil(0, 0, 23, 17, 0, "#a1662f"); ctx.fillStyle = "#e53935"; for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.arc(14 + k * 6, -29 + k * 2, 5, 0, TAU); ctx.fill(); } teil(20, -14, 12, 13, 0, "#b9793e");
          ctx.beginPath(); ctx.moveTo(30, -16); ctx.lineTo(43, -11); ctx.lineTo(30, -6); ctx.closePath(); ctx.fillStyle = "#fbc02d"; ctx.fill(); ctx.stroke();
          teil(19, -19, 5.5, 6.5, 0, "#fff"); teil(26, -18, 5, 6, 0, "#fff"); if (t.tot) { ctx.beginPath(); for (const k of [19, 26]) { ctx.moveTo(k - 3, -22); ctx.lineTo(k + 3, -16); ctx.moveTo(k + 3, -22); ctx.lineTo(k - 3, -16); } ctx.stroke(); } else { kreis(ctx, 21, -18, 2.3, "#111"); kreis(ctx, 27, -17, 2.3, "#111"); }
          ctx.save(); ctx.translate(-3, -4); ctx.rotate(-fl * 0.9); teil(-6, -10, 9, 17, 0.5, "#c68642"); ctx.restore();
        }
        ctx.restore();
      }
      const huegel = (ctx, y, a, l, v, farbe) => { ctx.fillStyle = farbe; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= B + 10; x += 10) ctx.lineTo(x, y + Math.sin(x / l + v) * a); ctx.lineTo(B + 10, H); ctx.fill(); };
      const baum = (ctx, x, y, g) => { ctx.fillStyle = "#5d4037"; ctx.fillRect(x - 5 * g, y - 40 * g, 10 * g, 44 * g); kreis(ctx, x, y - 62 * g, 30 * g, "#2e7d32"); kreis(ctx, x - 20 * g, y - 46 * g, 21 * g, "#388e3c"); kreis(ctx, x + 20 * g, y - 46 * g, 21 * g, "#388e3c"); };
      const himmel = vorlage(B, H, (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, boden); g.addColorStop(0, "#5fb3e8"); g.addColorStop(1, "#e3f3fb"); ctx.fillStyle = g; ctx.fillRect(0, 0, B, H); kreis(ctx, B * 0.84, H * 0.22, 24, "#fff3b0"); });
      const fern = vorlage(B, H, (x) => huegel(x, H * 0.6, 16, 70, 1, "#a5d6a7"));
      const wald = vorlage(B, H, (x) => { huegel(x, H * 0.7, 13, 55, 3, "#81c784"); baum(x, B * 0.14, H * 0.74, massstab); baum(x, B * 0.9, H * 0.76, massstab * 0.85); });
      const wiese = vorlage(B, H, (x) => huegel(x, boden + 4, 7, 40, 5, "#558b2f"));
      return {
        update(dt) {
          const v = 330 * dt, T = (c) => e.tasten.has(c); if (T("ArrowLeft") || T("KeyA")) { f.x -= v; f.da = true; } if (T("ArrowRight") || T("KeyD")) { f.x += v; f.da = true; } if (T("ArrowUp") || T("KeyW")) { f.y -= v; f.da = true; } if (T("ArrowDown")) { f.y += v; f.da = true; }
          if (e.zeigerX !== null) { f.x = e.zeigerX; f.y = e.zeigerY; f.da = e.maus; } f.x = klemm(f.x, 0, B); f.y = klemm(f.y, 40, H);
          for (const k of e.klicks) if (!k.taste) schuss(k.x, k.y); if (leer()) schuss(f.x, f.y);
          if (laden > 0 && (laden -= dt) <= 0) patronen = MAX; knall = Math.max(0, knall - dt);
          if ((naechstes -= dt) <= 0) { neu(); naechstes = Math.max(st.min, st.takt - s.zeit * 0.012) * zuf(0.7, 1.3); }
          for (const t of tiere) { t.phase += dt * 6; if (t.tot) { t.dy += 700 * dt; t.y += t.dy * dt; t.dreh += dt * 9; t.x += t.tempo * 0.3 * dt; } else t.x += t.tempo * dt; }
          tiere = tiere.filter(t => t.y < H + 60 && t.x > -80 && t.x < B + 80);
          for (const x of federn) { x.t -= dt; x.vy += 90 * dt; x.vx *= 0.98; x.x += (x.vx + Math.sin(x.d + x.t * 9) * 30) * dt; x.y += x.vy * dt; } federn = federn.filter(x => x.t > 0);
          for (const x of texte) { x.t -= dt; x.y -= 34 * dt; } texte = texte.filter(x => x.t > 0); for (const w of wolken) { w.x += 6 * dt * w.g; if (w.x > B + 60) w.x = -60; }
        },
        zeichne() {
          himmel(ctx);
          for (const w of wolken) { ctx.globalAlpha = 0.85; kreis(ctx, w.x, w.y, 15 * w.g, "#fff"); kreis(ctx, w.x + 17 * w.g, w.y - 6 * w.g, 19 * w.g, "#fff"); kreis(ctx, w.x + 37 * w.g, w.y, 14 * w.g, "#fff"); ctx.globalAlpha = 1; }
          const ebene = (n) => tiere.filter(t => t.ebene === n).forEach(zeichneTier);
          fern(ctx); ebene(0); wald(ctx); ebene(1); wiese(ctx); ebene(2);
          for (const x of federn) { ctx.save(); ctx.globalAlpha = Math.min(1, x.t * 2); ctx.translate(x.x, x.y); ctx.rotate(x.d + x.t * 3); ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.6, 0, 0, TAU); ctx.fillStyle = x.f; ctx.fill(); ctx.restore(); }
          for (const x of texte) schrift(ctx, x.text, x.x, x.y, 24, x.f);
          // Munition: Farbkugeln, Tippen darauf lädt nach
          for (let i = 0; i < MAX; i++) kreis(ctx, B - 18 - i * 16, H - 18, 6, i < patronen && laden <= 0 ? "#ff7043" : "rgba(0,0,0,.28)");
          if (laden > 0) schrift(ctx, "Lädt nach …", B - 74, H - 40, 15);
          if (knall > 0) { ctx.globalAlpha = knall * 7; kreis(ctx, f.kx, f.ky, 13, "#ff7043"); ctx.globalAlpha = 1; }
          if (f.da) { ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 15, 0, TAU); ctx.moveTo(f.x - 22, f.y); ctx.lineTo(f.x - 7, f.y); ctx.moveTo(f.x + 7, f.y); ctx.lineTo(f.x + 22, f.y); ctx.moveTo(f.x, f.y - 22); ctx.lineTo(f.x, f.y - 7); ctx.moveTo(f.x, f.y + 7); ctx.lineTo(f.x, f.y + 22); ctx.stroke(); }
        }
      };
    });
  }

  Object.assign(L, { fussball, elfmeter, huhn, sportVersion: "31" });
})();
