/* Hund gestalten: Fellfarben, Hüte, Brillen und Halsschmuck. Freigeschaltet wird mit der Gesamtzahl der Punkte.
   Punkte werden dabei nicht ausgegeben. Alles eigene, neutrale Zeichnungen; das Aussehen bleibt auf dem Gerät. */
(() => {
  "use strict";
  // Fell: [Körper, Schatten, Schwanz, Ohr, hell]
  const FELL = { gold: ["#e8b878", "#d9a25f", "#c98b4f", "#a8693a", "#f6e3c3"], schoko: ["#8d5f3f", "#7a4f33", "#6b442b", "#4e301d", "#d9b48f"], grau: ["#a9b1bb", "#929ba6", "#7f8893", "#5f6873", "#e9edf1"], schwarz: ["#4a4f59", "#3d424b", "#343841", "#24272e", "#c9ced6"], weiss: ["#f4f0e8", "#ddd6c8", "#cfc6b5", "#b3a78f", "#ffffff"], blau: ["#6fa8e8", "#5a92d2", "#4a80bf", "#2f5f9c", "#dcebfb"], pink: ["#f09ac0", "#dc83ab", "#cc7099", "#a94d78", "#fde4ef"], gruen: ["#7cc48a", "#66ad74", "#569a64", "#397547", "#dff3e3"] };
  const st = 'stroke="#1c2233" stroke-width="1.5" stroke-linejoin="round"';
  const TEILE = {
    fell: { name: "Fell", wahl: [["gold", "Goldbraun", 0], ["schoko", "Schokolade", 300], ["grau", "Grau", 1000], ["schwarz", "Schwarz", 2500], ["weiss", "Weiss", 5000], ["blau", "Blau", 9000], ["pink", "Pink", 14000], ["gruen", "Grün", 20000]] },
    hut: { name: "Kopf", wahl: [["", "Ohne", 0],
      ["muetze", "Mütze", 600, `<path d="M55 36 Q56 13 75 13 Q93 14 93 36 Z" fill="#d32f2f" ${st}/><rect x="52" y="31" width="44" height="8" rx="4" fill="#fff" ${st}/><circle cx="74" cy="12" r="5" fill="#fff" ${st}/>`],
      ["cap", "Cap", 1800, `<path d="M54 35 Q55 15 74 15 Q92 15 93 35 Z" fill="#1f5fd1" ${st}/><path d="M88 35 Q108 32 113 38 Q100 41 86 38 Z" fill="#174a9f" ${st}/>`],
      ["party", "Partyhut", 3500, `<path d="M58 34 L76 3 L90 34 Q74 39 58 34 Z" fill="#8e44ad" ${st}/><circle cx="72" cy="25" r="2.6" fill="#f5b83d"/><circle cx="80" cy="29" r="2.6" fill="#4cc583"/><circle cx="76" cy="15" r="2.4" fill="#fff"/><circle cx="76" cy="4" r="3.6" fill="#f5b83d" ${st}/>`],
      ["koch", "Kochmütze", 7000, `<path d="M58 34 L58 22 Q48 16 56 9 Q62 3 69 7 Q75 0 83 6 Q93 4 95 13 Q96 20 90 22 L90 34 Z" fill="#fff" ${st}/><path d="M58 28 H90" stroke="#c9ced6" stroke-width="1.5"/>`],
      ["zylinder", "Zylinder", 12000, `<rect x="59" y="5" width="30" height="28" rx="2" fill="#24272e" ${st}/><rect x="59" y="24" width="30" height="6" fill="#d32f2f"/><ellipse cx="74" cy="33" rx="27" ry="4.5" fill="#24272e" ${st}/>`],
      ["doktor", "Doktorhut", 22000, `<path d="M60 26 V37 Q74 42 89 37 V26 Z" fill="#24272e" ${st}/><path d="M44 21 L74 10 L104 21 L74 32 Z" fill="#343841" ${st}/><path d="M74 21 L99 25 V37" fill="none" stroke="#f5b83d" stroke-width="2"/><circle cx="99" cy="39" r="3" fill="#f5b83d"/>`],
      ["krone", "Krone", 40000, `<path d="M55 35 L52 13 L64 24 L74 8 L84 24 L96 13 L93 35 Z" fill="#f5b83d" ${st}/><circle cx="74" cy="28" r="3" fill="#d32f2f"/><circle cx="62" cy="29" r="2.3" fill="#1f5fd1"/><circle cx="86" cy="29" r="2.3" fill="#1f5fd1"/>`]] },
    brille: { name: "Brille", wahl: [["", "Ohne", 0],
      ["rund", "Runde Brille", 1400, `<circle cx="80" cy="45" r="8" fill="#fff" fill-opacity=".35" stroke="#1c2233" stroke-width="2.2"/><path d="M72 45 L56 43 M88 45 L95 48" stroke="#1c2233" stroke-width="2.2" fill="none"/>`],
      ["sonne", "Sonnenbrille", 4500, `<path d="M70 39 H92 Q93 52 82 52 Q71 52 70 39 Z" fill="#24272e" ${st}/><path d="M71 41 L55 42" stroke="#24272e" stroke-width="3"/><path d="M75 42 L81 48" stroke="#fff" stroke-width="1.6" opacity=".7"/>`],
      ["ski", "Skibrille", 10000, `<rect x="67" y="36" width="28" height="18" rx="8" fill="#ff8a3d" ${st}/><rect x="70" y="39" width="22" height="12" rx="6" fill="#9be1ff"/><path d="M67 45 L53 42" stroke="#1c2233" stroke-width="4"/>`]] },
    hals: { name: "Hals", wahl: [["", "Rotes Halsband", 0],
      ["schal", "Schal", 2200, `<path d="M55 68 Q72 81 91 68 L92 77 Q72 90 54 77 Z" fill="#2e9e63" ${st}/><path d="M61 79 L56 99 L67 100 L70 82 Z" fill="#2e9e63" ${st}/><path d="M57 94 L68 95" stroke="#fff" stroke-width="2"/>`],
      ["fliege", "Fliege", 6000, `<path d="M73 78 L60 70 V87 Z M73 78 L86 70 V87 Z" fill="#8e44ad" ${st}/><circle cx="73" cy="78" r="3.6" fill="#6c3483" ${st}/>`],
      ["medaille", "Medaille", 16000, `<path d="M61 73 L73 91 L85 73" fill="none" stroke="#1f5fd1" stroke-width="4"/><circle cx="73" cy="95" r="8" fill="#f5b83d" ${st}/><path d="M73 90 l1.5 3.2 3.5.4 -2.6 2.3 .8 3.5 -3.2-1.8 -3.2 1.8 .8-3.5 -2.6-2.3 3.5-.4z" fill="#fff"/>`]] }
  };
  const teil = (art, id) => TEILE[art].wahl.find(w => w[0] === id) || TEILE[art].wahl[0];
  // Aussehen prüfen: nur Bekanntes und Freigeschaltetes
  function look(l, punkte) { const r = {}; for (const a of Object.keys(TEILE)) { const w = teil(a, (l || {})[a]); r[a] = w[2] <= punkte ? w[0] : TEILE[a].wahl[0][0]; } return r; }
  function svg(l) {
    const x = l || {}, [k, s, sw, o, h] = FELL[x.fell] || FELL.gold, z = (a) => x[a] ? teil(a, x[a])[3] || "" : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Hund">
      <ellipse cx="58" cy="113" rx="36" ry="5" fill="#000" opacity=".12"/>
      <path class="hund-schwanz" d="M30 90 Q12 80 15 60" stroke="${sw}" stroke-width="8" fill="none" stroke-linecap="round"/>
      <ellipse cx="38" cy="104" rx="13" ry="7" fill="${s}"/><ellipse cx="50" cy="90" rx="27" ry="19" fill="${k}"/><ellipse cx="67" cy="86" rx="12" ry="15" fill="${h}"/>
      <rect x="58" y="90" width="10" height="20" rx="5" fill="${k}"/><rect x="71" y="90" width="10" height="20" rx="5" fill="${k}"/>
      <ellipse cx="63" cy="110" rx="7" ry="4" fill="${h}"/><ellipse cx="76" cy="110" rx="7" ry="4" fill="${h}"/>
      <circle cx="74" cy="52" r="22" fill="${k}"/>
      ${z("hals") || `<path d="M58 70 Q72 79 88 69" stroke="#d32f2f" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="73" cy="79" r="4.5" fill="#f5b83d" stroke="#b9850f" stroke-width="1"/>`}
      <ellipse cx="90" cy="60" rx="14" ry="10" fill="${h}"/><ellipse cx="101" cy="55" rx="5.5" ry="4.5" fill="#1c2233"/>
      <path d="M91 67 Q95 71 100 66" stroke="#1c2233" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M93 69 Q96 79 99 68" fill="#ef6f7a"/>
      <circle cx="80" cy="45" r="4.2" fill="#1c2233"/><circle cx="81.4" cy="43.6" r="1.4" fill="#fff"/>
      ${z("brille")}<path d="M62 32 Q46 34 50 64 Q60 62 67 43 Z" fill="${o}"/>${z("hut")}</svg>`;
  }
  const neu = (vorher, jetzt) => Object.values(TEILE).flatMap(t => t.wahl).filter(w => w[2] > vorher && w[2] <= jetzt).map(w => w[1]);
  window.LernHund = { TEILE, look, svg, neu, version: "31" };
})();
