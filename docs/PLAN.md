# Projektplan

**Stand:** Planung. Nächster Schritt: Phase 0.

## 1. Was wir bauen

Eine Taktik-App für iOS und Android, die sich wie TikTok bedient und wie das
Woodpecker-Buch trainiert. Eine Aufgabe füllt den Bildschirm. Du löst sie auf dem Brett und
wischst nach oben zur nächsten.

```text
┌──────────────────────────┐
│ 🔥 12      Zyklus 2 · 14T │   Streak, aktueller Zyklus
│ ▓▓▓▓▓▓▓░░░░░░  87 / 250  │   Fortschritt im Set
│                          │
│     Weiß am Zug          │
│  ┌────────────────────┐  │
│  │                    │  │
│  │    Schachbrett     │  │   Figuren ziehen oder antippen
│  │                    │  │
│  └────────────────────┘  │
│  ✓ Richtig   +3   0:42   │   Ergebnis nach dem Lösen
│                          │
│     ↑ nächste Aufgabe    │
└──────────────────────────┘
```

Weitere Bildschirme: Set erstellen, Ruhetag, Statistik, Einstellungen.

**Nicht in Version 1:** Accounts, Cloud-Sync, Ranglisten, Schach-Engine, eigene Aufgaben.

## 2. Die Regeln aus dem Buch in der App

| Buch | App |
| ---- | --- |
| Ein festes Set, z. B. 250 Aufgaben | Set wird einmal erstellt und danach nicht mehr verändert |
| Zyklus 1 dauert etwa vier Wochen | Ziel: 28 Tage, die App zeigt das nötige Tagespensum |
| Jeder Zyklus dauert halb so lang, aufgerundet | 28 → 14 → 7 → 4 → 2 → 1 Tage |
| Mindestens ein freier Tag, höchstens eine Woche | Ruhetag-Bildschirm nach jedem Zyklus |
| Aufgaben der Reihe nach lösen | Der Feed hat in jedem Zyklus dieselbe Reihenfolge |
| Bei Ratlosigkeit trotzdem einen Zug wählen | Weiterwischen erst nach einem Versuch |
| 1 Punkt für den ersten Zug und jeden markierten Zug | 1 Punkt für jeden richtigen eigenen Zug |
| Zeit und Anzahl pro Sitzung notieren | Die App misst beides automatisch |
| Fertig nach einem Tag oder sieben Zyklen | Ende, sobald das Set an einem Tag gelöst ist, sonst nach Zyklus 7 |
| In den letzten zwei Zyklen zählt Tempo | Die Zeit wird dort größer angezeigt |
| Set war zu groß | Am Ende von Zyklus 1 lässt es sich auf die gelösten Aufgaben kürzen |

### Zwei Konflikte und ihre Lösung

**Endloser Feed oder festes Set?** TikTok zeigt immer Neues, Woodpecker lebt von
Wiederholung. Deshalb zeigt der Feed genau die offenen Aufgaben des aktuellen Zyklus.

**Streak oder Ruhetag?** Eine normale Streak würde an Ruhetagen reißen. Deshalb gilt:

- Mindestens eine gelöste Aufgabe am Tag: Streak +1
- Ruhetag zwischen zwei Zyklen (höchstens 7 Tage): Streak bleibt stehen
- Trainingstag ohne Aufgabe: Streak zurück auf 0
- Es zählt der Kalendertag in der Zeitzone des Handys

## 3. Woher die Aufgaben kommen

Die Aufgaben im Buch sind urheberrechtlich geschützt und dürfen nicht in ein öffentliches
Repo. Wir nehmen die [Lichess-Datenbank](https://database.lichess.org/): über sechs
Millionen Aufgaben mit Rating und Themen, freigegeben unter CC0.

**Auswahl (Startwerte, später anpassbar):**

- Rating ab 1800, mit Stufen 1800–2100, 2100–2400 und 2400+
- Beliebtheit ab 90, mindestens 1000 Mal gespielt, Rating-Abweichung höchstens 80
- Innerhalb eines Sets von leichter nach schwerer sortiert

**Achtung beim Format:** Die gespeicherte Stellung (FEN) ist die *vor* dem Zug des Gegners.
Der erste Zug in `Moves` gehört dem Gegner und wird automatisch gespielt. Erst danach bist
du dran.

**Offline:**

```text
Lichess-CSV ──Skript──▶ JSON-Pakete ──▶ GitHub Pages ──Download──▶ SQLite auf dem Handy
                             │                                          ▲
                             └────── Startpaket, in der App enthalten ──┘
```

Der Feed liest immer aus SQLite, nie direkt aus dem Netz. So funktioniert er offline ohne
Sonderfälle. Eine Datei `manifest.json` listet Pakete, Versionen und Prüfsummen auf.

## 4. Technik

| Thema | Wahl | Warum |
| ----- | ---- | ----- |
| Basis | Expo mit TypeScript (strict) | Offizieller Weg für neue React-Native-Apps, Test direkt auf dem Handy |
| Navigation | Expo Router | In der Vorlage enthalten, Dateien sind Bildschirme |
| Animation | Reanimated, Gesture Handler | Flüssig, weil Animationen nicht im JS-Thread laufen |
| Schachregeln | chess.js | Legale Züge selbst zu schreiben wäre ein eigenes Projekt |
| Schachbrett | Selbst gebaut | Der beste Lernteil: Komponenten, State, Gesten |
| Speicher | expo-sqlite | Passt zu vielen Versuchen und Statistiken |
| State | React-Bordmittel | Eine Bibliothek erst, wenn wir ein echtes Problem damit lösen |
| Tests | Jest mit jest-expo | Vor allem für Zyklen, Punkte und Streak |

### Ordner

```text
src/
  app/          Bildschirme (Expo Router)
  components/   UI-Bausteine, z. B. Board, Piece
  features/     feed, training, streak, packs
  lib/          Reine Logik ohne React, leicht testbar
  db/           SQLite-Schema und Abfragen
scripts/        Hilfsskripte, z. B. Pakete aus der CSV bauen
docs/           Dokumentation
```

### Daten

| Tabelle | Inhalt |
| ------- | ------ |
| `puzzles` | ID, FEN, Züge, Rating, Themen |
| `sets` | Name, Erstellungsdatum |
| `set_puzzles` | Welche Aufgabe an welcher Position im Set steht |
| `cycles` | Set, Nummer, Zieltage, Start, Ende |
| `attempts` | Aufgabe, Zyklus, Punkte, Dauer, Zeitpunkt |

Streak und Statistik werden aus `attempts` und `cycles` berechnet, nicht extra gespeichert.
So können sie sich nicht widersprechen.

## 5. Wie wir zusammenarbeiten

Du programmierst, Claude erklärt und prüft. Jede Aufgabe läuft gleich ab:

1. **Erklären:** Was bauen wir, und welches Konzept ist neu?
2. **Branch:** Du legst ihn an, z. B. `feature/chessboard`.
3. **Programmieren:** Du schreibst den Code. Wenn du hängst, gibt es erst einen Hinweis, dann
   einen Ansatz, und die Lösung nur auf Wunsch.
4. **Review:** Claude liest deinen Code und erklärt Verbesserungen.
5. **Abschließen:** Commit, Pull Request, Squash-Merge.

## 6. Phasen

Jede Phase endet mit etwas, das du auf dem Handy ausprobieren kannst.

### Phase 0: Setup · `chore/setup-expo`

- **Bauen:** Expo-Projekt, ESLint, Prettier, Jest, CI für Lint, Typen und Tests
- **Lernen:** Projektstruktur, npm, TypeScript-Grundlagen, Git-Ablauf
- **Fertig, wenn:** die App auf deinem Handy startet und die CI grün ist

`create-expo-app` startet nicht in einem Ordner, der schon Dateien wie unser README enthält.
Deshalb erzeugen wir das Projekt daneben und kopieren es, ohne Vorhandenes zu überschreiben.
Du brauchst Node 22.13+ oder 24.3+. Im Projektordner, unter Windows in der Git Bash:

```bash
npx create-expo-app@latest ../expo-tmp/tactok --template default@sdk-58 --no-install
rm -rf ../expo-tmp/tactok/.git
cp -rn ../expo-tmp/tactok/. .
npm install
npx expo start
```

Unsere Icons in `assets/images/` heißen wie die der Vorlage und bleiben beim Kopieren
erhalten. In `app.json` änderst du dafür noch drei Stellen:

- `ios`: den Eintrag `icon` löschen, damit iOS unser `icon.png` statt des Expo-Logos nimmt
- `android.adaptiveIcon.backgroundColor`: `#1F2120`
- `expo-splash-screen`: `backgroundColor` auf `#1F2120`

Meldet Expo Go auf dem Handy eine falsche SDK-Version, unterstützt die Store-App SDK 58 noch
nicht. Dann nehmen wir `sdk-57` oder einen eigenen Development Build.

### Phase 1: Schachbrett · `feature/chessboard`

- **Bauen:** 8×8-Brett, das eine FEN anzeigt und sich für Schwarz drehen lässt
- **Lernen:** Komponenten, Props, Styling, Listen, reine Funktionen
- **Fertig, wenn:** beliebige FENs korrekt erscheinen und der FEN-Parser getestet ist

### Phase 2: Aufgabe lösen · `feature/solve-puzzle`

- **Bauen:** Züge per Antippen, dann per Ziehen. Gegnerzüge, Umwandlung, Punkte, Feedback
- **Lernen:** State, Hooks, `useReducer`, Gesten, erste Animationen
- **Fertig, wenn:** zehn Beispielaufgaben von Anfang bis Ende spielbar sind
- **Sonderfall:** Bei einem Matt in einem Zug zählt jeder Zug, der mattsetzt

### Phase 3: Feed · `feature/puzzle-feed`

- **Bauen:** vertikales Wischen, eine Aufgabe pro Bildschirm, Sperre bis zum ersten Versuch
- **Lernen:** `FlatList` mit Paging, Performance, Speicherung von Zwischenergebnissen
- **Fertig, wenn:** 100 Aufgaben flüssig laufen und Ziehen auf dem Brett nie den Feed scrollt

### Phase 4: Training · `feature/training-cycles`

- **Bauen:** SQLite, Set erstellen, Zyklen, Ruhetage, Fortsetzen nach Neustart
- **Lernen:** SQL, Migrationen, `async/await`, testgetriebene Logik
- **Fertig, wenn:** ein kleines Test-Set alle Zyklen durchläuft und kein Neustart Daten verliert

### Phase 5: Streak und Statistik · `feature/streak`

- **Bauen:** Streak, Tagespensum, Vergleich der Zyklen nach Punkten und Zeit
- **Lernen:** Datumslogik, Zeitzonen, Diagramme, Grenzfälle testen
- **Fertig, wenn:** Tests Mitternacht, Zeitumstellung und Ruhetage abdecken

### Phase 6: Aufgabenpakete · `feature/puzzle-packs`

- **Bauen:** Skript von CSV zu JSON, GitHub Pages, Download mit Prüfsumme
- **Lernen:** Node-Skripte, `fetch`, Fehlerbehandlung, automatisches Deployment
- **Fertig, wenn:** die App im Flugmodus startet und nach dem Download alles offline geht

### Phase 7: Feinschliff · `feature/ui-polish`

- **Bauen:** Farben, Schrift, Übergänge, Haptik, Töne, Onboarding, helles und dunkles Design
- **Lernen:** Design-Tokens, Micro-Interactions, Barrierefreiheit
- **Fertig, wenn:** drei Leute die App ohne Erklärung bedienen können

Farben und Abstände legen wir schon in Phase 1 zentral fest. So wird aus dem Feinschliff
kein Umbau.

### Phase 8: Release · `chore/release-setup`

- **Bauen:** Builds mit EAS, Changelog, Version `v0.1.0`
- **Lernen:** Semantic Versioning, Signierung, Store-Regeln
- **Fertig, wenn:** jemand anderes die App installieren und benutzen kann

## 7. Offene Entscheidungen

Bis du etwas anderes sagst, gilt der Vorschlag.

| Frage | Vorschlag | Nötig ab |
| ----- | --------- | :------: |
| Darf man ohne Versuch weiterwischen? | Nein, wie im Buch | Phase 3 |
| Was passiert nach einem falschen Zug? | Aufgabe endet, Lösung wird gezeigt | Phase 2 |
| Welche Schwierigkeit? | Ab Rating 1800 | Phase 6 |
| Wie groß ist ein Set? | 250, wählbar von 100 bis 1000 | Phase 4 |
| Freies Üben neben dem Training? | Erst nach Version 1 | später |
