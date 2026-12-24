# Bauplan für den persönlichen CCAT-Trainer

Die Umsetzung verwendet Next.js und Node.js 24 nach dem BetTracker-Stack. SQLite speichert die Versuche auf dem Server. Die Seite öffnet ohne Anmeldung und verwendet eine Browserkennung für den persönlichen Verlauf. Die hier skizzierten Python-Dateien sind Zuständigkeiten im ursprünglichen Entwurf. Die produktive Konfiguration steht in [HOSTING.md](HOSTING.md).

Du kannst einen Aufgabentyp auswählen, unter Zeitdruck üben und Fehler mit einem Lösungsweg nacharbeiten. Für die Prüfungssimulation startest du einen gemischten Durchlauf mit 50 neuen Aufgaben und 15 Minuten Gesamtzeit. Beide Modi speichern ihre Ergebnisse lokal.

## Prüfungsformat und Umfang

Criteria nennt drei Bereiche: **Verbal Ability**, **Math & Logic** und **Spatial Reasoning**. Der CCAT hat 50 Multiple-Choice-Aufgaben in 15 Minuten. Der Rohwert ist die Zahl richtiger Antworten. Falsche Antworten geben keinen Punktabzug. Ein Taschenrechner ist nicht erlaubt. Criteria zieht Aufgaben aus einer umfangreichen Aufgabenbank. [Criteria-Kandidatenleitfaden](https://www.criteriacorp.com/candidates/ccat-prep), [Score Report Guide](https://www.criteriacorp.com/files/Criteria-ScoreReportGuide-CCAT.pdf#page=2), [Information Brief](https://www.criteriacorp.com/files/Criteria-InfoBrief-CCAT.pdf#page=6)

900 Sekunden geteilt durch 50 ergeben **18 Sekunden pro Aufgabe**, wenn du alle 50 sehen willst. Die 15 Minuten gelten für den gesamten Test. Criteria empfiehlt als allgemeine Strategie, nach ungefähr einer Minute an einer Aufgabe begründet zu raten und weiterzugehen. Die App verwendet 18 Sekunden als Richtwert fürs Tempo und misst deine Lösungszeit pro Typ. Für einen Standarddrill mit 10 Aufgaben stehen damit 3 Minuten zur Verfügung. Die Drilldauer bleibt einstellbar. Pro Typ zählen wir ab dem ersten Durchlauf deine tatsächliche Medianzeit. Vorher fehlt für die eigenen Aufgaben ein belastbarer typbezogener Zeitwert. [Criteria-Kandidatenleitfaden](https://www.criteriacorp.com/candidates/ccat-prep)

In den geprüften öffentlichen Criteria-Quellen fehlen eine vollständige Untertypenliste, feste Quoten pro Bereich und eine klare Angabe zur Rücknavigation. Die folgende Tabelle ist ein Katalog für die App. **Criteria** bezeichnet direkt beschriebene Formate oder Fähigkeiten. **Prep** bezeichnet konkretere Aufgabenformen aus unabhängigen Übungsquellen. Ein Prep-Format ist ein Übungsangebot und seine Zuordnung eine Entscheidung für diese App. [Criteria-Kandidatenleitfaden](https://www.criteriacorp.com/candidates/ccat-prep), [Score Report Guide](https://www.criteriacorp.com/files/Criteria-ScoreReportGuide-CCAT.pdf#page=4), [Prep-Formate](https://www.ccatpracticetest.com/criteria-ccat/), [Weitere Prep-Formate](https://passccat.com/practice), [Navigation in Prep-Quellen](https://clevercatprep.com/ccat-rules)

| Bereich und Aufgabentyp | Format und erster Lösungsschritt | Beleg |
| --- | --- | --- |
| Verbal · Antonyme | Das Gegenwort wählen. Zuerst die genaue Bedeutung des Ausgangsworts bestimmen. | Criteria-Muster |
| Verbal · Synonyme | Das bedeutungsähnlichste Wort wählen. Bedeutung, Wortart und Kontext abgleichen. | Prep, Wortschatz bei Criteria |
| Verbal · Wortanalogien | Eine Wortbeziehung auf ein zweites Paar übertragen. Die Beziehung zuerst als kurzen Satz formulieren. | Prep, Wortbeziehungen bei Criteria |
| Verbal · Satzergänzung | Eine oder zwei Lücken füllen. Auf Kontrast, Ursache und Ton des Satzes achten. | Criteria |
| Verbal · Wortvergleich und Aufmerksamkeit | Wörter, Namen oder Codes auf Übereinstimmung prüfen. Zeichen abschnittsweise vergleichen. | Wortvergleich und Aufmerksamkeit bei Criteria, Codes bei Prep |
| Verbal · Wortausreißer | Das Wort außerhalb einer gemeinsamen Kategorie finden. Erst die gemeinsame Eigenschaft benennen. | Prep |
| Math & Logic · Grundrechnen und einfache Algebra | Brüche, Dezimalzahlen, Rechenausdrücke oder einfache Gleichungen lösen. Kürzen oder die Unbekannte isolieren. | Criteria |
| Math & Logic · Verhältnisse, Prozente und Anteile | Einen Anteil oder eine Veränderung bestimmen. Bezugsgröße und gesuchte Einheit zuerst festlegen. | Proportionen bei Criteria, Prozentvarianten bei Prep |
| Math & Logic · Textaufgaben | Durchschnitt, Mengen, Geschwindigkeit, Weg, Zeit oder Arbeitsraten bestimmen. Erst die passende Beziehung aufstellen. | Textaufgaben, Durchschnitt und Geschwindigkeit bei Criteria, Arbeitsraten bei Prep |
| Math & Logic · Zahlenfolgen | Ein fehlendes Folgenglied ergänzen. Unterschiede, Faktoren und abwechselnde Regeln prüfen. | Prep |
| Math & Logic · Buchstabenfolgen | Einen fehlenden Buchstaben bestimmen. Bei Bedarf die Alphabetpositionen betrachten. | Prep |
| Math & Logic · Tabellen und Diagramme | Eine Zahl finden oder aus wenigen Werten etwas ableiten. Die Frage zuerst lesen und dann die relevante Zeile oder Achse suchen. | Prep |
| Math & Logic · Aussagenlogik | Aus Prämissen zwingend wahr, zwingend falsch oder unbestimmt ableiten. Nach einem Gegenbeispiel suchen. | Prep, Logik bei Criteria |
| Math & Logic · Reihenfolge und Anordnung | Personen oder Objekte nach mehreren Hinweisen ordnen. Die Hinweise in eine Kette oder Positionsliste übersetzen. | Prep |
| Spatial · Rotation und Spiegelung | Die passende Transformation einer Figur erkennen. Ein asymmetrisches Merkmal verfolgen. Rotation und Spiegelung sind einzeln trainierbar. | Criteria |
| Spatial · Figurenfolge | Das nächste Bild ergänzen. Position, Anzahl, Richtung und Füllung einzeln verfolgen. | Prep, Muster bei Criteria |
| Spatial · Figurenmatrix | Das fehlende Feld aus einer Zeilen- oder Spaltenregel ableiten. Die Regel an einer vollständigen Reihe prüfen. | Criteria-Muster zum visuellen Ergänzen, 3×3-Layout bei Prep |
| Spatial · Figurenausreißer | Die Figur finden, die eine gemeinsame Regel verletzt. Jeweils ein Merkmal durch alle Optionen verfolgen. | Criteria-Muster |

Quellen für die konkreten Beispiele und Zuordnungen in der Tabelle. [Criteria-Beispiele für Antonyme, Durchschnitt und Figurenausreißer](https://www.criteriacorp.com/candidates/ccat-prep), [Criteria-Beispiel für Geschwindigkeit](https://www.criteriacorp.com/assess/cognitive-aptitude/criteria-cognitive-aptitude-test-ccat), [Criteria-Beispiel für Musterergänzung](https://www.criteriacorp.com/files/Criteria-Overview-CCAT.pdf#page=1), [Prep-Katalog mit Aussagen und Anordnungen](https://clevercatprep.com/ccat-question-types)

## Verhalten der App

- **Üben.** Bereich oder Typ wählen, Standarddrill starten und bei Bedarf Zeit oder Anzahl ändern. Der Timer misst eine gemeinsame Sitzungsdauer. Ein optionaler Hinweis gibt den ersten Lösungsschritt. Nach der Antwort erscheinen die richtige Option und ein kurzer Lösungsweg. Die nächste Aufgabe startet auf Klick. Die App zählt die Lesezeit des Feedbacks getrennt von der aktiven Drillzeit. Hinweise werden im Ergebnis markiert.
- **Mock-Exam.** Vor dem Start werden 50 Aufgaben zusammengestellt und in fester Reihenfolge gespeichert. Ein globaler Timer läuft ab dem Start und läuft beim Neuladen weiter. Die Simulation zeigt jeweils eine Aufgabe mit fünf Optionen. Die Voreinstellung erlaubt Abgeben oder Überspringen und geht danach vorwärts. Diese Navigation ist eine Simulationsentscheidung. Lösungen werden nach Abschluss sichtbar. Das Zeitlimit schließt den Versuch automatisch.
- **Verlauf.** Jeder Versuch bleibt mit Datum, Modus, Einstellungen und Aufgaben abrufbar. Die Übersicht zeigt Rohwert, Anzahl beantwortet und Trefferquote unter den beantworteten Aufgaben. Pro Typ stehen richtige Antworten, falsche Antworten, übersprungene oder nicht erreichte Aufgaben und die Medianzeit der beantworteten Aufgaben. Kleine Stichproben zeigen ihren Umfang. Von einem Fehler aus kannst du eine neue Aufgabe desselben Typs starten. Trends vergleichen Durchläufe mit gleichem Testplan, gleicher Sprache und gleichem Zeitbudget. Der Verlauf zeigt persönliche Übungswerte. Ein offizielles Perzentil setzt eine Normierung der Aufgaben voraus. [Criteria zum Rohwert und Perzentil](https://www.criteriacorp.com/assess/cognitive-aptitude/criteria-cognitive-aptitude-test-ccat)

Vorgeschlagene Standards für die erste Version sind eine deutsche Oberfläche, englische Aufgaben für die Vorbereitung auf einen englischsprachigen CCAT und fünf Antwortoptionen nach den öffentlichen Beispielen. Das erste Mock-Profil enthält **17 Verbal, 17 Math & Logic und 16 Spatial** mit mindestens einer Aufgabe pro Katalogzeile. Es mischt die Reihenfolge und verwendet pro Bereich wiederholbare Quoten für die selbst definierten Schwierigkeitsstufen. Das sind Trainingsparameter. Kurze und lange Aufgaben dürfen im Mock beliebig viel vom Gesamtbudget beanspruchen.

## Daten und Aufgabengenerierung

**Lokale Browser-App.** Ein kleiner Python-Prozess stellt eine schlichte HTML-Oberfläche unter localhost bereit. Python berechnet Aufgaben und Punkte. SQLite speichert den Verlauf als lokale Datei. Die Oberfläche bleibt bei Üben, Mock-Exam und Verlauf. Für die Einzelplatznutzung genügt dieser Aufbau ohne externen Dienst. [Python-Dokumentation zu SQLite](https://docs.python.org/3/library/sqlite3.html)

| Datensatz | Gespeicherte Daten |
| --- | --- |
| Aufgabentyp | Bereich, Familie, Untertyp, Quellenstatus, Generator, regelbasierte Schwierigkeitsstufe und Generatorversion |
| Aufgabeninstanz | Kanonischer Inhaltsschlüssel, Text oder Figuren-Daten, Antwortoptionen, richtige Options-ID, Hinweis und Lösungsweg |
| Versuch | Modus, Sprache, Testplanversion, geordnete Positionen, Zeitbudget, Start, Frist bei Mocks, Status und Abschlussgrund einschließlich manuellem Abbruch |
| Antwortposition | Unveränderliche Aufgabeninstanz samt sichtbarer Optionsreihenfolge, gewählte Options-ID, Lösungszeit, Hinweisnutzung und Ergebniszustand |

- Mathe und Logik erzeugen Aufgaben aus geprüften Regeln. Brüche bleiben exakt und Zahlen bleiben kopfrechentauglich. Bei Aussagen und Anordnungen ermittelt eine separate Suche, welche Optionen aus den Prämissen folgen. Bei Folgen prüfen endliche, dokumentierte Regelfamilien, ob mehrere plausible Regeln zu unterschiedlichen angebotenen Antworten führen.
- Verbalaufgaben kombinieren redaktionell geprüfte englische Wortbeziehungen, Satzschablonen und falsche Optionen. Für Wort- und Satzaufgaben gehören Kontext, Mehrdeutigkeit und der Ausschluss einer zweiten richtigen Antwort zur Prüfung. Aufgaben zum Zeichenvergleich sind regelbasiert.
- Figuren basieren auf diskreten Eigenschaften wie Form, Anzahl, Position und Orientierung. Die App zeichnet diese im Browser. Die Prüfung berücksichtigt Symmetrien und visuell identische Antwortoptionen. Ein Distraktor steht für eine plausible falsche Regel, etwa Spiegelung bei einer Rotationsaufgabe. [NBME zu plausiblen Distraktoren](https://cmsru.rowan.edu/documents/education-documents/assessment-forms-documents/faculty-and-staff/nbme-item-writing-guide-2020.pdf#page=29)
- Der Generator bevorzugt ungesehene Inhalte. Er prüft Duplikate im laufenden Set und in einem jüngsten Fenster je Typ. Der Schlüssel ignoriert die Optionsreihenfolge und rein kosmetische Änderungen. Bei erschöpftem Pool weist die App vor dem Start auf mögliche Wiederholungen hin. Innerhalb eines Mocks bleiben die 50 Aufgaben eindeutig.
- Die Sitzung wird vor dem Start vollständig vorbereitet. Innerhalb einer Transaktion speichert die App die Antwort und den Fortschritt. Der Server prüft die gespeicherte Frist bei jedem Antwortversuch. Das Schließen nach Ablauf ist wiederholbar. Alte Auswertungen behalten die damals gezeigten Aufgaben und Lösungen, auch wenn sich der Generator ändert.

Der [Wegwerfprototyp](/tmp/ccat-plan.m8BqRN/check_rotations.py) vergleicht zwei Varianten für eine 3×3-Rotationsaufgabe mit fünf Optionen. Bei 1.000 Seeds ergab die Auswahl unterschiedlicher Figuren allein 62 Aufgaben mit mehreren richtigen Optionen. Der Ausschluss aller Rotationen der Ausgangsfigur aus den vier falschen Optionen ergab im selben Stichprobenumfang 0. Ein separater Koordinatenvergleich wertete beide Varianten aus. Deshalb gehört die Prüfung regeläquivalenter Optionen in den Generator. Gemessen wurde die Eindeutigkeit dieses einen Formats. Visuelle Verständlichkeit und Aufgabenschwierigkeit erfordern eine eigene Stichprobe.

## Umsetzung und Abnahme

Die Arbeitspakete entsprechen vier vorgeschlagenen PRs. Die Reihenfolge ist PR 1, PR 2, PR 3, PR 4. PR 2 hängt von PR 1 ab. PR 3 braucht den Generatorenkatalog aus PR 2. PR 4 braucht die gespeicherten Übungs- und Mock-Versuche. Die geplanten Dateinamen beschreiben Zuständigkeiten im leeren Repository. Für die Abnahme der Interaktionen prüfst du PR 1, PR 3 und PR 4 an der App.

### PR 1 · Einen bewerteten Drill speichern

- [ ] Dateien für App-Start, Aufgabenmodell, SQLite, Übungsoberfläche und Abnahmetest anlegen. Vorgeschlagene Pfade sind `app.py`, `ccat/models.py`, `ccat/storage.py`, `ccat/drill.py`, `templates/drill.html` und `tests/test_drill.py`.
- [ ] Je einen Typ pro Bereich durch den gesamten Ablauf führen. Aufgabe starten, Zeit messen, Hinweis öffnen, Antwort abgeben, Lösung lesen und Versuch speichern.
- [ ] Mit kontrollierter Uhr die Drillfrist und den Ausschluss der Feedback-Lesezeit prüfen. Doppelte Abgabe derselben Position aus zwei Tabs ergibt genau eine gespeicherte Antwort.
- [ ] Im Browser je eine Aufgabe richtig und falsch lösen. Nach Neustart sind Antwort, Lösungsweg und Hinweisnutzung über die Ergebnisansicht abrufbar.

### PR 2 · Alle Aufgabenfamilien verfügbar machen

- [ ] PR 1 verwenden und Generatoren unter `ccat/generators/`, geprüftes Wortmaterial unter `content/en/` und Abnahmetests unter `tests/test_generators.py` ergänzen. Die Typauswahl aus PR 1 um die weiteren Einträge erweitern.
- [ ] Alle Katalogzeilen trainierbar machen. Synonyme, Antonyme, Rotation und Spiegelung behalten eigene Einträge. Zu jeder Aufgabenvariante gehören ein Hinweis und ein Lösungsweg.
- [ ] Je regelbasiertem Generator mindestens 1.000 festgelegte Seeds auf genau eine richtige Option, fünf unterschiedliche Optionen und Reproduzierbarkeit prüfen. Vollständig prüfbare kleine Zustandsräume ausschöpfen. Doppeloptionen nach Normalisierung und bloß umsortierte Wiederholungen gezielt testen.
- [ ] Von jedem Typ eine Kurzübung in der App öffnen. Unabhängig gelöste Referenzaufgaben dokumentieren. Jede freigegebene Sprachschablone auf Grammatik und Mehrdeutigkeit prüfen. Eine feste Stichprobe gerenderter Figuren auf sichtbare Unterschiede prüfen.

### PR 3 · Eine volle Prüfung simulieren

- [ ] Den Testplan in `ccat/blueprints.py`, den Ablauf in `ccat/exam.py`, die Oberfläche in `templates/exam.html` und die Abnahme in `tests/test_exam.py` ergänzen. Schema und Speicherung aus PR 1 nutzen.
- [ ] Über mehrere feste Seeds prüfen, dass ein fertiges Set genau 50 eindeutige Aufgaben mit allen drei Bereichsquoten und allen aktuellen Katalogzeilen enthält. Dieselbe Auswahl bleibt nach Neuladen in derselben Reihenfolge bestehen.
- [ ] Im Browser einen vollständigen 15-Minuten-Durchlauf prüfen. Zusätzlich mit kontrollierter Uhr Neustart kurz vor und nach Frist, Doppelabgabe und eine verspätete Antwort abdecken. Die Zeit läuft ab Start durch. Bei Fristablauf endet genau ein Versuch. Eine verspätete Antwort ändert keinen Score. Vor Abschluss bleibt die Lösung verborgen.
- [ ] Für den automatischen Abnahmetest 24 richtige, 10 falsche, 3 übersprungene und 13 nicht erreichte Aufgaben erzeugen. Das muss 24 von 50 Punkten und eine Trefferquote von 24 aus 34 beantworteten Aufgaben ergeben.

### PR 4 · Fortschritt und Fehler nacharbeiten

- [ ] Nach PR 3 die Auswertung in `ccat/history.py`, die Verlaufssicht in `templates/history.html` und die Abnahme in `tests/test_history.py` ergänzen.
- [ ] Verlauf nach Modus anzeigen, vergleichbare Mocks im Trend gruppieren und die Fehlerliste pro Versuch anbieten. Aufgabendetails zeigen deine Antwort, die richtige Option, den Lösungsweg und die gemessene Zeit. Eine falsche Option darf ein mögliches Fehlermuster nahelegen. Der Bericht kennt nur die Antwort, keine Ursache.
- [ ] Im Browser zwei Mocks und einen Drill nach Neustart aufrufen. Die Summen müssen den gespeicherten Antwortpositionen entsprechen. Ein Wechsel der Testplanversion trennt die Trendgruppen. Eine alte Fehleransicht zeigt weiterhin die damaligen Optionen. Eine Folgeaufgabe aus der Fehleransicht hat denselben Typ und einen neuen Inhaltsschlüssel.

Vorgeschlagene Leistungsgrenzen auf deinem Rechner sind 200 Millisekunden für eine Drillantwort inklusive Speicherung, 1 Sekunde für das Zusammenstellen des Mocks bis zur Startbereitschaft und 1 Sekunde für den Abruf von 100 Versuchen. Miss die jeweiligen Abläufe end-to-end mit denselben Daten und wenigstens fünf Wiederholungen. Erfasse als Ausgangswert den ersten lauffähigen Stand je Ablauf. Für PR 1 gibt es im leeren Repository keinen Produkt-Ausgangswert. Die Zeitgrenzen sind Vorschläge für die Abnahme und wurden am Produkt noch nicht gemessen.

## Fachbegriffe für den Bauauftrag

Dein Vorhaben vereint einen **Aufgabentrainer** mit Sofortfeedback, eine **Prüfungssimulation** mit fester Frist und eine **persönliche Lernverlaufsanalyse**. Die Zeichen dafür sind die gezielte Typwahl, der vollständige 50er-Mock und der Wunsch, Fehler über mehrere Versuche hinweg wiederzufinden. Der Aufgabentrainer ist der gemeinsame Kern, weil beide Modi von wiederverwendbaren, eindeutig bewertbaren Aufgaben abhängen.

| Rang und Begriff | Bedeutung und Bezug zu deinem Wunsch | So kannst du ihn beauftragen |
| --- | --- | --- |
| 1 · Test Blueprint | Die Testspezifikation legt fest, welche Fähigkeiten in einem Durchlauf wie stark vertreten sind. Das macht den gewünschten gemischten Mock wiederholbar. | Versioniere die Quoten und prüfe sie bei jedem Mock. [NBME Blueprint Constraints](https://apps.nbme.org/nbmeresources/fbphelp/prod/NBME_ga_Content_Specifications.htm) |
| 2 · Automatic Item Generation | Regeln erzeugen neue Aufgabenvarianten aus definierten Modellen. Das liefert neue Fragen je Typ. | Implementiere Generatoren mit reproduzierbaren Seeds für alle Katalogzeilen. [Gierl und Lai](https://assets-global.website-files.com/605d05264268210d8056643a/61625ac220c80311d965c88d_emip%20AIG%20ITEMS%20module%202013.pdf#page=1) |
| 3 · Item Model | Eine Aufgabenvorlage beschreibt die veränderlichen Teile der Frage und ihrer Optionen. Damit kann eine Aufgabe neu aussehen und dieselbe Fähigkeit prüfen. | Definiere pro Typ die veränderlichen Parameter und die geprüfte Lösungsregel. [Gierl und Lai](https://assets-global.website-files.com/605d05264268210d8056643a/61625ac220c80311d965c88d_emip%20AIG%20ITEMS%20module%202013.pdf#page=1) |
| 4 · One-best-answer item | Eine Multiple-Choice-Aufgabe hat genau eine beste Antwort. Das macht deine Bewertung nachvollziehbar. | Verwerfe Aufgaben mit mehreren begründbaren Optionen und prüfe Sprachaufgaben redaktionell. [NBME Item-Writing Guide](https://cmsru.rowan.edu/documents/education-documents/assessment-forms-documents/faculty-and-staff/nbme-item-writing-guide-2020.pdf#page=29) |
| 5 · Distraktor | Eine falsche Option ist plausibel, wenn sie zu einer naheliegenden Fehlstrategie passt. Das macht die Fehleransicht konkreter. | Erzeuge falsche Optionen aus typischen Denkfehlern und beschreibe den naheliegenden Fehler im Lösungsweg. [NBME Item-Writing Guide](https://cmsru.rowan.edu/documents/education-documents/assessment-forms-documents/faculty-and-staff/nbme-item-writing-guide-2020.pdf#page=29) |
| 6 · Rohwert | Der Rohwert zählt die richtigen Antworten. Damit kannst du deine Mocks auf der Skala von 0 bis 50 verfolgen. | Berechne den Rohwert aus den gespeicherten Antworten und zeige die Abdeckung daneben. [Criteria Score Reports](https://www.criteriacorp.com/assess/cognitive-aptitude/criteria-cognitive-aptitude-test-ccat) |
| 7 · Formatives Feedback | Rückmeldung gibt einen Hinweis, erklärt die Lösung oder korrigiert einen möglichen Denkfehler. Damit kannst du Fehler direkt nacharbeiten. | Gib im Drill einen optionalen Hinweis und nach der Antwort einen kurzen Lösungsweg. [Shute, Focus on Formative Feedback](https://andymatuschak.org/files/papers/Shute%20-%202008%20-%20Focus%20on%20Formative%20Feedback.pdf) |
| 8 · Assessment Time Limit | Eine Frist kann für den gesamten Test gelten, während die Aufgabendauer einzeln erfasst wird. Das bildet deinen Wunsch nach echtem Zeitdruck und genauer Auswertung ab. | Speichere eine gemeinsame Mock-Frist und miss die Zeit je bearbeiteter Aufgabe. [1EdTech QTI Implementation Guide](https://www.imsglobal.org/spec/qti/v3p0/impl) |
| 9 · Antwortprotokoll | Ein Datensatz pro Antwort verbindet Auswahl, Ergebnis und Versuch. Damit lässt sich der persönliche Verlauf später neu auswerten. | Speichere Zeit, Antwort, Ergebnis und Hinweisnutzung pro Position. [Learning Guild mit xAPI-Beispieldaten](https://www.learningguild.com/articles/useful-xapi-queries-elearning-designers-should-know) |
| 10 · Property-Based Testing | Automatische Prüfungen testen dieselbe Eigenschaft an vielen erzeugten Eingaben. Damit prüfen wir, ob frische Aufgaben zuverlässig lösbar sind. | Prüfe je Generator Eindeutigkeit, Optionsduplikate und Reproduzierbarkeit mit generierten Fällen. [University of Toronto, Hypothesis](https://www.teach.cs.toronto.edu/~csc148h/notes/testing/hypothesis.html) |

- **Berufsprüfungen** wie USMLE verwenden einen Blueprint, um den Stoff über verschiedene Prüfungsformen hinweg vergleichbar abzudecken. Wir übernehmen die versionierten Quoten. Gleich schwierige oder psychometrisch gleichwertige Mocks müsste man mit Antwortdaten vieler Personen prüfen. [USMLE Content Outline](https://www.usmle.org/exam-resources/step-1-materials/step-1-content-outline-and-specifications)
- **Digitales Lernen** protokolliert einzelne Antworten und zeigt Lernenden Rückmeldung. Für dich reicht eine lokale Antworttabelle, die beide Trainingsmodi auswertet. Die App braucht den xAPI-Austauschstandard erst, falls später Daten mit einer anderen Lernplattform ausgetauscht werden sollen. [xAPI-Beispieldaten](https://www.learningguild.com/articles/useful-xapi-queries-elearning-designers-should-know), [Shute zu Feedback](https://andymatuschak.org/files/papers/Shute%20-%202008%20-%20Focus%20on%20Formative%20Feedback.pdf)
- **Softwaretests** verwerfen Eingaben, die eine definierte Eigenschaft verletzen. Wir übernehmen reproduzierbare Seeds und gezielt erzeugte Gegenbeispiele. Ein bestandener Rechentest kann die Natürlichkeit einer englischen Satzergänzung nicht beurteilen. [University of Toronto, Property-Based Testing](https://www.teach.cs.toronto.edu/~csc148h/notes/testing/hypothesis.html)

## Was ein Testentwickler vor der Freigabe prüfen würde

- **Abdeckung und Gültigkeit.** Eine Testentwicklerin schreibt für jeden Typ auf, welche Denkoperation geprüft wird, welche Aufgabenmerkmale variieren dürfen und welcher Fehler hinter einer falschen Option stehen kann. Sie startet mit den öffentlich gezeigten Criteria-Aufgaben, Kandidatenhinweisen und der Beschreibung der Teilwerte. Sie überträgt die Aufgabenstruktur auf eigenes Material. [Criteria-Leitfaden](https://www.criteriacorp.com/candidates/ccat-prep), [Criteria-Score-Report-Leitfaden](https://www.criteriacorp.com/files/Criteria-ScoreReportGuide-CCAT.pdf#page=4), [Gierl und Lai](https://assets-global.website-files.com/605d05264268210d8056643a/61625ac220c80311d965c88d_emip%20AIG%20ITEMS%20module%202013.pdf#page=1)
- **Methode.** Erstelle eine Quellenmatrix und versionierte Aufgabenvorlagen. Nutze exakte Arithmetik, getrennte Referenzlöser, systematisch erzeugte Testfälle und redaktionell gelöste Stichproben. Teste Zeit und Speicherung mit kontrollierter Uhr und einem vollständigen Browserdurchlauf.
- **Unabhängiger Nachweis.** Die öffentlichen Beispiele stützen die Zuordnung der Bereiche. Ein unabhängiger Löser oder ein zweiter Mensch löst die Aufgabenstichprobe ohne Lösungsschlüssel. Die gespeicherten Antworten einer festen Testserie ergeben denselben Rohwert und dieselbe Fehlerliste bei erneuter Auswertung. Ein Pilotdurchlauf liefert Hinweise zu Tempo und Verständlichkeit. Die Zuordnung zum offiziellen Schwierigkeitsniveau bleibt ohne Kalibrierungsdaten offen.

## Präzisierter Arbeitsauftrag

> Baue eine lokale Einzelplatz-App zur Vorbereitung auf den Criteria Cognitive Aptitude Test. Verwende die öffentlichen Criteria-Quellen für die drei Bereiche, die Zeit und die Wertung. Kennzeichne Aufgabentypen aus unabhängigen Prep-Quellen und die gewählten Quoten als Annahmen der Simulation.
>
> Modellier die Aufgabenfamilien und baue reproduzierbare Generatoren. Verwende eigenes englisches Aufgabenmaterial. Jede Aufgabe hat fünf unterschiedliche Optionen, eine eindeutige Lösung, einen knappen Hinweis und einen Lösungsweg. Prüfe Zahlen und Figuren mit einem unabhängigen Löser. Prüfe die Sprachschablonen redaktionell und halte je Familie eine unabhängig gelöste Stichprobe fest. Vermeide Wiederholungen anhand des kanonischen Inhalts.
>
> Implementiere einen zeitgesteuerten Drill pro Typ, einen gemischten Mock mit genau 50 Aufgaben und 15 Minuten und einen lokalen Verlauf mit Antwortzeiten und Fehleransicht. Speichere die gezeigten Aufgaben und Antworten so, dass Neuladen und spätere Generatoränderungen alte Ergebnisse reproduzierbar lassen. Verwende den Rohwert und persönliche Teilstatistiken für die Auswertung.
>
> Prototypisiere offene Entscheidungen, die ein Experiment klären kann, etwa die Prüfung konkurrierender Figurenregeln, die Wiederholungsrate eines Wortpools und das Zeitverhalten bei Neuladen. Vergleiche die Varianten anhand der beobachteten Fehler und empfehle diejenige, welche die Abnahmekriterien erfüllt. Frage mich bei Präferenzen wie Aufgabensprache oder Gewichtung, falls die vorgeschlagenen Standards geändert werden sollen.
