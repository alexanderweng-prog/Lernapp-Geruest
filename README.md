# Lern-App-Gerüst

Online: https://alexanderweng-prog.github.io/Lernapp-Geruest/

Leeres Gerüst einer Lern- und Spiele-App, aufgebaut wie die MuI-Lernapp, aber ohne Thema, Fach und Figuren.
Für eine neue Lern-App: dieses Repo kopieren (GitHub: «Use this template» oder neues Repo und Dateien hochladen),
dann in `inhalt/thema.js` Titel, Fach, Stufe und Maskottchen setzen und das Kapitel `platzhalter` ersetzen.
Im Workflow kommen die Kapitel über die Planungs-App (Lern-App-Pakete) und `/workflow-app-sync`.

## Starten

`index.html` doppelklicken, die App läuft im Browser. Es braucht weder Internet noch Installation.
Zum Verteilen an die Klasse den ganzen Ordner weitergeben oder z. B. über GitHub Pages veröffentlichen.

Funktionen:
- **Theorie lernen**: Lernkarten pro Kapitel, jeweils mit Merksatz. Die App merkt sich, welche Karten gelernt sind.
- **Üben**: Fragen pro Kapitel oder gemischt, mit sofortiger Rückmeldung und Erklärung.
- **Probetest**: wie der echte Test, mit Timer, Selbstbewertung der offenen Fragen und Note nach dem Notenschlüssel.
- **Lernen & Spielen**: Jede richtige Antwort lädt Energie. Ist sie voll (Standard: 3 richtige Antworten), gibt es eine Spielrunde.
  Falsch beantwortete Fragen kommen kurz danach nochmals. Offene Fragen sind ausgeschlossen, weil sie sich selbst bewerten lassen.
  Zu Beginn wählen die Schüler/innen eines von vier Spielen. Bei Flug, Fänger und Klick-Jagd folgt eine Stufe (Leicht, Mittel, Schwer); Rekorde gelten pro Stufe:
  - 🚀 **Flug** (Geschicklichkeit): gedrückt halten = steigen, Münzen sammeln, Hindernissen ausweichen
  - ⭐ **Fänger** (Geschicklichkeit): Sterne fangen, rote Kreuze meiden; Maus/Finger oder ← →
  - 🎯 **Klick-Jagd** (Reaktion): rote Ziele auf den Feldern antippen, Münzen nicht; drei Stufen (Leicht, Mittel, Schwer mit 16 Feldern), Rekorde pro Stufe; bei Leicht und Mittel auch mit Tasten 1–9
  - 🏰 **Turmverteidigung** (Strategie): Angriffswellen laufen über einen Weg zum Ziel. Jede richtige Antwort bringt 2 Münzen für Türme
    (🧱 Mauerturm, 🔭 Fernturm, ⚡ Schnellturm, 🐕 Begleiter bremst); Türme lassen sich zweimal verbessern oder verkaufen. Die Angreifer werden mit jeder Welle zäher,
    ab Welle 2 kommen schnelle, ab Welle 3 zähe Gegner, alle 5 Wellen ein Endgegner. Rekord = abgewehrte Wellen pro Stufe.
  - 🗂️ **Sortier-Rennen** (Lernspiel, ohne Fragen dazwischen): Karten mit Begriffen fallen herunter und müssen in die richtige Kiste
    (Tippen oder Tasten 1–4). Bei Fehlern zeigt das Spiel die richtige Kiste, am Ende kommt eine Liste aller Fehler. Die Sortieraufgaben
    stehen im Material unter `sortieren` und kommen über die Lern-App-Pakete der Planungs-App.
  - 🏗️ **Meine Stadt** (ruhig, ohne Zeitdruck): Aufbauspiel mit Rohstoffen. Jede richtige Antwort gibt eine Belohnung je nach Schwere der Frage: leicht 1 Gold, mittel 2 Gold + 1 Grundrohstoff (Holz oder Nahrung), schwer 3 Gold + 1 Grundrohstoff + 1 Edelrohstoff (Stein, ab Stufe Stadt Ziegel). Holzfäller, Felder, Läden u. a. liefern bei jedem Besuch der Stadt Rohstoffe; Häuser bringen Einwohner. Mit 4 Einwohnern kommt Stein dazu (Stufe Dorf), mit 8 Lehm und Ziegel (Stufe Stadt). Der Spielstand bleibt gespeichert

  In `inhalt/thema.js` unter `spiel`: Antworten pro Runde, Rundendauer und welche Spiele zur Auswahl stehen (Änderung über den Workflow).

Der Lernfortschritt wird nur im Browser des jeweiligen Geräts gespeichert.

### Aktuell und Repetition

Kapitel sind nach Themen aufgebaut, nicht nach Terminen. Jedes Kapitel gehört zu einem von zwei Bereichen:
- **aktuell** (Standard): Stoff bis zur nächsten Prüfung. Erscheint als Kachel auf der Startseite.
- **repetition**: Stoff früherer Prüfungen. Erscheint im aufklappbaren Bereich «🔁 Repetition». Die Schüler/innen wählen
  pro Kapitel, ob es in «Gemischt üben» und «Lernen & Spielen» mitkommt (Standard: nicht gewählt). Theorie und Üben pro Kapitel gehen immer.

Im Material: `"bereich": "repetition"` beim Kapitel. Der Workflow setzt ihn nach einer Prüfung automatisch (Planungs-App: Prüfung abschliessen).
Sortieraufgaben mit `"kapitel": "<id>"` folgen der Wahl ihres Kapitels, ohne `kapitel` sind sie immer dabei.
Der Fortschritt hängt an Fach und Stufe. Neue Kapitel löschen ihn nicht mehr; ein alter Stand wird beim ersten Öffnen übernommen.

## Inhalte ändern: nur über Planungs-App und Workflow

Die App selbst hat keinen Editor, keinen KI-Import und kein «Material laden» mehr. Inhalte ändern sich nur so:
1. In der Planungs-App (Lektion → Veröffentlichen → Lern-App) ein Paket erstellen und freigeben,
   oder in einer Claude-Code-Sitzung mit dem Repo «Workflow» (Skills `/workflow-feedback`, `/workflow-pruefung`).
2. `/workflow-app-sync` bzw. `werkzeuge/lektion.mjs` im Repo «Workflow» prüft das Paket und schreibt es in `inhalt/thema.js`.
3. Push auf `main`, die Online-Version aktualisiert sich.

Früher im Browser gespeichertes eigenes Material wird beim nächsten Öffnen entfernt; es gilt nur noch `inhalt/thema.js`.

## Anonyme Auswertung (optional)

Wird die App mit einem Klassencode geöffnet (`…/?klasse=CODE`), meldet sie pro beantwortete Auswahl-, Mehrfach- oder Zuordnungsaufgabe anonym: Klassencode, Kapitel, Aufgabe, richtig/falsch, erster Versuch auf diesem Gerät, Datum. Keine Namen, kein Login, keine Geräte-Kennung. Ohne Code wird nichts gesendet; `?klasse=aus` schaltet das Senden auf einem Gerät ab.

- Code: `auswertung.js`. Ziel ist eine Supabase-Datenbank; der eingetragene öffentliche Schlüssel erlaubt nur das Einfügen mit einem aktiven Klassencode, kein Lesen.
- Klassencodes erstellt und auswertet die Lehrperson in der Planungs-App (Klasse → «Lern-App-Auswertung»).

## Digitale Arbeitsblätter (optional)

Mit Klassencode zeigt die Startseite freigegebene Arbeitsblätter (`blaetter.js`). Die Aufgaben kommen ohne Lösungen aus Supabase; abgegeben werden nur die Antworten, immer anonym (kein Name, keine Nummer). Erstellt, freigegeben und ausgewertet werden die Blätter in der Planungs-App (Lektion → «2 Material» → «Digitales Arbeitsblatt»).

## Lern-App-Inhalte aus der Planungs-App (optional)

Mit Klassencode lädt `inhalte.js` die Lernkarten, Übungen und Sortieraufgaben, die in der Planungs-App vor einer Lektion freigegeben wurden (Supabase, Funktion `lernapp_inhalte_liste`), und fügt sie zu `inhalt/thema.js` hinzu: Kapitel nach id, Karten nach Titel, Fragen nach Text, ohne Doppel. Fehlerhafte Inhalte einer Lektion werden ausgelassen. Der zuletzt geladene Stand bleibt im Browser und gilt auch offline. Ohne Klassencode zeigt die App nur `inhalt/thema.js`.

## Lehrerbereich mit Passwort

Der Bereich «Lehrperson» (Fortschritt löschen) ist mit einem Passwort geschützt.
Gespeichert wird nur ein Prüfwert (gesalzen, 20 000-mal SHA-256), nicht das Passwort selbst.
Nach dem Entsperren bleibt der Bereich offen, bis der Browser-Tab geschlossen oder «Sperren» geklickt wird.

Passwort ändern: über den Workflow (neuer Prüfwert in `inhalt/thema.js` unter `lehrperson`).

Grenzen: Die App läuft ganz im Browser. Wer sich mit Webentwicklung auskennt, kann einen solchen Schutz umgehen.
Er hält Schülerinnen und Schüler aus dem Lehrerbereich fern, ist aber kein Hochsicherheitsschutz.
Änderungen im Lehrerbereich betreffen ohnehin nur den eigenen Browser, nie die veröffentlichte Version.

## Online-Version und neues Material verteilen

Online: https://alexanderweng-prog.github.io/Lernapp-Geruest/ – GitHub Pages baut die Seite bei jedem Push auf `main` neu (1–2 Minuten).
Neues Material kommt nur über Planungs-App und Workflow (siehe oben) in den Branch `main`, Ordner `inhalt`
über «Add file → Upload files» hochladen und bestätigen. Nach etwa einer Minute ist die Seite aktualisiert,
die Schülerinnen und Schüler laden die Seite neu.

## Material austauschen

Alle Inhalte stehen in **`inhalt/thema.js`**. Die übrigen Dateien bleiben unverändert.

### Direkt in der Datei (nur über den Workflow)

`inhalt/thema.js` wird nur vom Workflow geschrieben (`werkzeuge/lektion.mjs` im Repo «Workflow»), nicht von Hand.

### Aufbau

```
titel, fach, stufe
maskottchen: name, bild, begruessung, lob[], trost[]
begleiter:  name, bild, zeigen          (optional; Hund neben dem Maskottchen, ohne Bild wird ein gezeichneter Hund verwendet)
spiel:      fragenProRunde, sekunden, spiele[]   (optional; Standard 3, 30, alle Spiele)
sortieren[]: { titel, kapitel (optional), kategorien: [{ name, begriffe: [...] }] }   (optional; 2 bis 4 Kisten, mind. 4 Begriffe)
kapitel[]:  id, titel, icon, bereich (aktuell|repetition, optional), karten[]: { titel, text, merksatz }
uebungen[]: { kapitel: <id>, typ, frage, ... , erklaerung }
probetest:  titel, minuten, hinweis, notenschluessel[], fragen[]
```

Fragetypen:

| typ | Felder | Bewertung |
|---|---|---|
| `auswahl` | `optionen[]`, `richtig` (Index, ab 0) | automatisch |
| `mehrfach` | `optionen[]`, `richtig[]` (Liste von Indizes) | automatisch, alle richtig nötig |
| `zuordnen` | `paare[]: { links, rechts }` | automatisch, Teilpunkte |
| `offen` | `musterloesung`, `punkte` | Selbstbewertung nach Ansicht der Lösung |

Optional bei jeder Frage: `schwierigkeit` (1 bis 3, sonst nach Fragetyp: auswahl 1, zuordnen 2, mehrfach 3), `punkte`, `abschnitt` (Überschrift im Probetest) und `kontext`
(Text oder Tabelle `{ "kopf": [...], "zeilen": [[...], ...] }`).

Fehlt der `notenschluessel`, rechnet die App mit Note = 1 + 5 × Punkte ÷ Maximum, gerundet auf Viertelnoten.

Wichtig: Nach `window.LERNINHALT =` muss gültiges JSON stehen, also doppelte Anführungszeichen und kein Komma nach
dem letzten Eintrag einer Liste.

## Maskottchen-Bild

Lege ein Bild als `bilder/maskottchen.png` ab, idealerweise quadratisch mit transparentem Hintergrund.
Ein anderer Dateiname geht auch, dann `maskottchen.bild` in `inhalt/thema.js` anpassen.
Ohne Bild zeigt die App eine neutrale Platzhalter-Figur.

Verwende nur Bilder, für die ihr Nutzungsrechte habt.
