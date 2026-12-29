# Lern-App-Gerüst

Online: https://alexanderweng-prog.github.io/Lernapp-Geruest/

Leeres Gerüst einer Lern- und Spiele-App, aufgebaut wie die MuI-Lernapp, aber ohne Thema, Fach und Figuren.
Für eine neue Lern-App: dieses Repo kopieren (GitHub: «Use this template» oder neues Repo und Dateien hochladen),
dann in `inhalt/thema.js` Titel, Fach, Stufe und Maskottchen setzen und das Kapitel `platzhalter` ersetzen.
Die Kapitel kommen über die Planungs-App (Supabase, nur mit Klassenlink).

## Starten

`index.html` doppelklicken, die App läuft im Browser. Es braucht weder Internet noch Installation.
Zum Verteilen an die Klasse den ganzen Ordner weitergeben oder z. B. über GitHub Pages veröffentlichen.

Funktionen:
- **Theorie lernen**: Lernkarten pro Kapitel, jeweils mit Merksatz. Die App merkt sich, welche Karten gelernt sind.
- **Üben**: Fragen pro Kapitel oder gemischt, mit sofortiger Rückmeldung und Erklärung.
- **Probetest**: pro Prüfung einer, freigegeben in der Planungs-App (Klasse → Themen & Prüfungen). Wie der echte Test, mit Timer, Selbstbewertung der offenen Fragen und Note nach dem Notenschlüssel.
- **Lernen & Spielen**: Jede richtige Antwort lädt Energie. Ist sie voll (Standard: 3 richtige Antworten), gibt es eine Spielrunde.
  Falsch beantwortete Fragen kommen kurz danach nochmals. Offene Fragen sind ausgeschlossen, weil sie sich selbst bewerten lassen.
  Zu Beginn wählen die Schüler/innen ein Spiel. Bei den meisten folgt eine Stufe (Leicht, Mittel, Schwer); Rekorde gelten pro Stufe:
  - 🚀 **Flug** (Geschicklichkeit): gedrückt halten = steigen, Münzen sammeln, Hindernissen ausweichen
  - ⭐ **Fänger** (Geschicklichkeit): Sterne fangen, rote Kreuze meiden; Maus/Finger oder ← →
  - 🎯 **Klick-Jagd** (Reaktion): rote Ziele auf den Feldern antippen, Münzen nicht; drei Stufen (Leicht, Mittel, Schwer mit 16 Feldern), Rekorde pro Stufe; bei Leicht und Mittel auch mit Tasten 1–9
  - ⚽ **Fussball-Match** (`sport.js`): 4 gegen 4 von oben, 60 Sekunden. Finger halten oder Maus bewegen = laufen, kurz tippen = Pass oder Schuss dorthin; Pfeile und Leertaste. Rekord = eigene Tore.
  - 🥅 **Elfmeterschiessen** (`sport.js`): abwechselnd schiessen (ins Tor tippen, Zeiger im grünen Feld) und halten. Fünf Runden, bei Gleichstand bis zu neun. 1 Punkt pro Tor und pro gehaltenen Ball.
  - 🐔 **Hühnerjagd** (`sport.js`): fliegende Hühner antippen (weit weg = mehr Punkte), Eulen verschonen, 8 Kugeln, dann nachladen.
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

## Unterrichtsbereich (`unterricht.html`)

Pro Lektion ein QR-Code bzw. Link (`unterricht.html?l=CODE`), erstellt in der Planungs-App. Die Seite zeigt nur, was die Lehrperson freigegeben hat, und fragt während der Lektion etwa alle 5 Sekunden nach Neuem. Gesperrte Teile liefert der Server nicht. Kein Konto, keine Namen. Material läuft in einem abgeschotteten Rahmen (`iframe sandbox`).

Mitschauen: Startet die Lehrperson es in der Beamer-Steuerung, zeigt die Seite den freigegebenen Teil und die Folie vom Beamer (`lernapp_mit`, etwa alle 2 Sekunden). Nicht Freigegebenes erscheint als «Schau nach vorne». Lernende können aussteigen, danach steht wieder ihr vorheriger Teil da.
Der Ordner `stil/` enthält Schriften (OFL) und Hintergründe der Stile. Sie stammen aus der Planungs-App (`schriften.js`, `stile.js`) und müssen neu erzeugt werden, wenn sich ein Stil ändert.

## Inhalte ändern: nur über die Planungs-App

Die App hat keinen Editor. Alle Inhalte (Lernkarten, Übungen, Sortieraufgaben, Arbeitsblätter, «aktuell» oder «Repetition» pro Kapitel) gibt die Lehrperson in der Planungs-App frei. Sie kommen über Supabase und gelten nur für Geräte, die den Link der Klasse (`?klasse=CODE`) geöffnet haben. Jede Klasse sieht nur ihre eigenen Inhalte.

`inhalt/thema.js` bleibt das leere Gerüst (Maskottchen, Spiele-Einstellungen, Platzhalter-Kapitel). Ohne Klassenlink zeigt die App nur dieses Gerüst und einen Hinweis, den Link der Klasse zu öffnen.

## Anonyme Auswertung (optional)

Wird die App mit einem Klassencode geöffnet (`…/?klasse=CODE`), meldet sie pro beantwortete Auswahl-, Mehrfach- oder Zuordnungsaufgabe anonym: Klassencode, Kapitel, Aufgabe, richtig/falsch, erster Versuch auf diesem Gerät, Datum. Keine Namen, kein Login, keine Geräte-Kennung. Ohne Code wird nichts gesendet; `?klasse=aus` schaltet das Senden auf einem Gerät ab.

- Code: `auswertung.js`. Ziel ist eine Supabase-Datenbank; der eingetragene öffentliche Schlüssel erlaubt nur das Einfügen mit einem aktiven Klassencode, kein Lesen.
- «Meine Klassen»: Wer mehrere Klassenlinks geöffnet hat (z. B. NuT und MuI), schaltet auf der Startseite um. Die Liste liegt nur auf dem Gerät. Jeder Tab behält seine Klasse, und jede Antwort geht an die Klasse, in der sie gegeben wurde.
- Klassencodes erstellt und auswertet die Lehrperson in der Planungs-App (Klasse → «Lern-App-Auswertung»).

## Punkte, Pokale, Abzeichen

`punkte.js`: 100 Punkte pro richtige Antwort bei «Lernen & Spielen», beim Üben und im Probetest dazu der Lern-Bonus (Standard 5 %, in der Planungs-App pro Klasse einstellbar oder ganz aus). Dieselbe Frage gibt am gleichen Tag nur noch rund 10 Punkte. Offene Fragen und die Spiele selbst geben keine. Alles bleibt auf dem Gerät, es wird nichts gesendet.

- **Tagesaufgabe:** 5 Fragen pro Tag, zuerst zuletzt falsche, dann solche, die mindestens 7 Tage zurückliegen, dann neue. Falsche kommen nochmals. Danach 100 Extrapunkte. Erscheint ab 5 geschlossenen Fragen.
- **Hund gestalten** (`hund.js`): Fell, Kopf, Brille, Hals. Freigeschaltet nach Gesamtpunkten, es werden keine Punkte ausgegeben. Nur mit dem gezeichneten Hund, nicht mit eigenem `begleiter.bild`.

## Klassenziel (optional)

`ziel.js`: Die Klasse sammelt gemeinsam richtige Antworten. Anzahl, Belohnung und Zeitraum setzt die Lehrperson in der Planungs-App (`{ ziel: { anzahl, belohnung, ab, bis } }`). Die Supabase-Funktion `lernapp_ziel` gibt nur die Gesamtzahl der Klasse zurück; jede Aufgabe zählt höchstens 25-mal pro Tag, damit nicht eine Person das Ziel allein durchklickt.

## Digitale Arbeitsblätter (optional)

Auf der Seite einer Lektion (`unterricht.html`) sind auch normale Arbeitsblätter ausfüllbar: Das Blatt läuft in einem abgeschotteten Rahmen, `blaetter.js` speichert den Entwurf auf dem Gerät und sendet die Abgabe.

Dort senden die Geräte beim Ausfüllen auch Zwischenstände für die Live-Statistik der Lehrperson: Antworten der geschlossenen Aufgaben und eine zufällige Kennung, die nur für dieses eine Blatt gilt (sonst zählen Korrekturen doppelt). Offene Antworten gehen nur als «ausgefüllt» weg. Der Server löscht Zwischenstände, die älter als 20 Stunden sind, beim nächsten Zugriff.

Mit Klassencode zeigt die Startseite freigegebene Arbeitsblätter (`blaetter.js`). Die Aufgaben kommen ohne Lösungen aus Supabase; abgegeben werden nur die Antworten, immer anonym (kein Name, keine Nummer). Erstellt, freigegeben und ausgewertet werden die Blätter in der Planungs-App (Lektion → «2 Material» → «Digitales Arbeitsblatt»).

## Lern-App-Inhalte aus der Planungs-App

`inhalte.js` lädt mit Klassencode über die Supabase-Funktion `lernapp_stand` den Titel der Klasse, die freigegebenen Inhalte aller Lektionen und den Bereich pro Kapitel, und fügt sie zum Gerüst hinzu: Kapitel nach id, Karten nach Titel, Fragen nach Text, ohne Doppel. Fehlerhafte Inhalte einer Lektion werden ausgelassen. Der zuletzt geladene Stand bleibt im Browser und gilt auch offline oder wenn Supabase pausiert. Der Titel der Klasse wird nur angezeigt; der gespeicherte Lernfortschritt hängt weiter an `titel`/`fach` in `thema.js`.

## Online-Version

Online: https://alexanderweng-prog.github.io/Lernapp-Geruest/ – GitHub Pages baut die Seite bei jedem Push auf `main` neu (1–2 Minuten). Pushes braucht es nur noch für Änderungen am Programm, nicht für Inhalte.

## Aufbau der Inhalte

Das Format gilt für das Gerüst in `inhalt/thema.js` und für die Inhalte aus Supabase (dort pro Lektion `kapitel`, `uebungen`, `sortieren`).
Probetests kommen aus der Planungs-App als `{ probetest: { id, titel, hinweis, minuten, fragen } }`, die Einstellung zu den Punkten als `{ punkte: { an, bonus } }`.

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

## Folgeblätter

Hat ein Arbeitsblatt Folgeblätter, fragt die App nach der Abgabe `lernapp_folge` und zeigt den Vorschlag («Nochmals üben» oder «Weiterdenken»); beide sind wählbar. Der Inhalt kommt ohne Lösungen aus `lernapp_folgeblatt`, nur solange das Arbeitsblatt freigegeben ist. Zählen auch Freitexte, meldet der Server `wartet`, bis sie bewertet sind: Der Vorschlag ist dann vorläufig, und die App fragt nach (6 Minuten lang etwa alle 12 Sekunden, danach jede Minute, höchstens eine halbe Stunde).

## Kästchen in Tabellen

Kreuze (z. B. Ampel grün/gelb/rot) gehen über `lernapp_kreuze_senden` weg: ohne Namen, mit eigener zufälliger Kennung, getrennt von den Antworten. Die Lehrperson sieht nur Summen der Klasse, erst ab 5 Geräten.
