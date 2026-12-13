/*
  LERNINHALT – diese Datei kannst du jederzeit austauschen.

  Regeln:
  - Alles nach "window.LERNINHALT =" muss gültiges JSON sein
    (doppelte Anführungszeichen, keine Kommas am Ende einer Liste).
  - Du kannst den Teil zwischen den geschweiften Klammern auch als
    eigene .json-Datei speichern und in der App unter
    «Lehrperson → Material laden» importieren.
  - Fragetypen: "auswahl", "mehrfach", "zuordnen", "offen"
    (Details in der README.md)
  - Gerüst ohne Thema: «platzhalter» beim ersten echten Thema ersetzen.
*/
window.LERNINHALT = {
  "titel": "Neues Thema",
  "fach": "",
  "stufe": "",
  "maskottchen": {
    "name": "Maskottchen",
    "bild": "bilder/maskottchen.png",
    "begruessung": "Hoi! Hier entsteht eine neue Lern-App. Die Lehrperson fügt die Kapitel bald ein.",
    "lob": [
      "Super gemacht!",
      "Genau richtig!",
      "Stark! Weiter so!"
    ],
    "trost": [
      "Fast! Lies die Erklärung nochmals.",
      "Kein Problem, aus Fehlern lernt man."
    ]
  },
  "lehrperson": {
    "salz": "abda51460737e63a3def6c11",
    "pruefwert": "2446dfcda468b51b7db1362a9173872f065bab025e42dbb2c5678bb3645d9b27"
  },
  "begleiter": {
    "name": "Begleiter",
    "bild": "",
    "zeigen": false
  },
  "spiel": {
    "fragenProRunde": 3,
    "sekunden": 30,
    "spiele": [
      "flug",
      "faenger",
      "jagd",
      "turm",
      "sortieren",
      "stadt"
    ]
  },
  "sortieren": [],
  "kapitel": [
    {
      "id": "platzhalter",
      "titel": "Platzhalter",
      "icon": "📄",
      "karten": [
        {
          "titel": "Noch kein Thema",
          "text": "Diese Lern-App ist ein leeres Gerüst. Die Kapitel kommen über die Planungs-App und den Workflow oder über «Lehrperson → Editor».",
          "merksatz": "Dieses Kapitel wird beim ersten echten Thema ersetzt."
        }
      ]
    }
  ],
  "uebungen": [
    {
      "kapitel": "platzhalter",
      "typ": "auswahl",
      "frage": "Platzhalterfrage: Welche Antwort ist richtig?",
      "optionen": [
        "Diese",
        "Nicht diese"
      ],
      "richtig": 0,
      "erklaerung": "Platzhalter, wird ersetzt."
    },
    {
      "kapitel": "platzhalter",
      "typ": "auswahl",
      "frage": "Zweite Platzhalterfrage: Welche Antwort ist richtig?",
      "optionen": [
        "Nicht diese",
        "Diese"
      ],
      "richtig": 1,
      "erklaerung": "Platzhalter, wird ersetzt."
    }
  ]
};
