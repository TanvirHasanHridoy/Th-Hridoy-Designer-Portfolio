import type { Studies } from './types'

export const studies: Studies = {
  jobflow: {
    metaTitle: 'JobFlow AI: Lebensläufe für jede Stellenanzeige',
    metaDescription:
      'Wie JobFlow AI Lebenslauf und Anschreiben an eine Stellenanzeige anpasst, übertriebene Aussagen markiert und die Übereinstimmung nachvollziehbar berechnet.',
    lead: 'Stellenanzeige einfügen. JobFlow schreibt Lebenslauf und Anschreiben aus der eigenen Erfahrung und markiert jede Formulierung, die weiter geht als das Profil.',
    what: [
      'JobFlow vergleicht eine Stellenanzeige mit dem eigenen Profil und zeigt, was passt, was fast passt und was fehlt. Dann formuliert es den Lebenslauf in den Worten der Anzeige um und schreibt ein Anschreiben dazu, auf Deutsch oder Englisch.',
      'Danach behält es den Überblick: Jede Bewerbung wandert von „Angepasst“ über „Beworben“ und „Gespräch“ bis zum Angebot. Kommt eine Woche lang keine Antwort, liegt eine Nachfrage schon als Entwurf bereit.',
    ],
    who: 'Menschen, die viele Bewerbungen schreiben und für jede einen eigenen Lebenslauf brauchen, in Deutschland oder im Ausland.',
    status: 'Online. Neue Anmeldungen sind zurzeit geschlossen.',
    hardTitle: 'Eine KI, die Lebensläufe verbessert, erfindet auch gern etwas dazu',
    hard: [
      'Soll ein Sprachmodell einen Lebenslauf an eine Anzeige anpassen, wird aus „zwei neuen Kollegen beim Einstieg geholfen“ schnell „die Einarbeitung geleitet“. Das liest sich besser, stimmt aber nicht.',
      'Deshalb prüft JobFlow den neuen Text gegen das Profil, aus dem er stammt. Formulierungen, die mehr behaupten, werden markiert, daneben steht, was im Profil wirklich steht. Behalten oder entfernen entscheidet der Mensch. Lücken bleiben als Lücken sichtbar.',
      'Bei der Übereinstimmung gilt dasselbe. Die KI ordnet Fähigkeiten nur ein: passt, passt fast, fehlt. Gezählt wird mit normalem Code, so lässt sich jeder Wert auf eine Liste zurückführen.',
    ],
    choices: [
      {
        title: 'Kontaktdaten bekommt die KI nicht',
        text: 'Foto, Unterschrift, E-Mail, Telefonnummer, Straße und Geburtsdatum werden aus dem Profil nicht gesendet. JobFlow setzt sie danach selbst ins Dokument ein.',
      },
      {
        title: 'Mehrere KI-Anbieter in fester Reihenfolge',
        text: 'Zuerst wird DeepSeek gefragt. Gemini springt ein, wenn DeepSeek überlastet ist oder ausfällt, zuletzt kommt OpenRouter. So legt ein einzelner Ausfall die App nicht lahm.',
      },
      {
        title: 'Unter der Hälfte sagt es Nein',
        text: 'Deckt ein Profil weniger als die Hälfte der wichtigsten Anforderungen ab, schreibt JobFlow für diese Stelle keinen Lebenslauf.',
      },
      {
        title: 'Der deutsche Lebenslauf ist ein eigenes Dokument',
        text: 'Er folgt deutschen Gewohnheiten, mit Ort, Datum und Unterschrift am Ende. Das Anschreiben ist nach DIN 5008 gesetzt. Es ist kein übersetzter englischer Lebenslauf.',
      },
      {
        title: 'PDFs mit echtem Text',
        text: 'Im PDF steht markierbarer Text und kein Bild einer Seite. So kann Bewerbungssoftware es lesen.',
      },
    ],
    proof: [
      { title: 'Die Live-Seite', text: 'Die Startseite begleitet eine Bewerbung von der Anzeige bis zum Angebot (auf Englisch).', href: 'https://job-flow.devhridoy.site' },
      { title: 'Die Datenschutzerklärung', text: 'Nennt jede Firma, die Daten erhält, und was genau sie bekommt (auf Englisch).', href: 'https://job-flow.devhridoy.site/privacy' },
      { title: 'Der Code', text: 'Er ist privat. Ich öffne ihn aber gern gemeinsam mit Ihnen und erkläre ihn.' },
    ],
    tour: ['Ein Wert, den man prüfen kann', 'Genau, fast oder gar nicht', 'Deutsche, britische und US-Layouts', 'Alle Bewerbungen an einem Ort', 'PDFs, die Maschinen lesen können'],
  },

  'co-doku': {
    metaTitle: 'Co-doku: Sudoku zu mehreren im Browser',
    metaDescription:
      'Wie man bei Co-doku auf demselben Sudoku um die Wette oder gemeinsam spielt, mit Prüfung auf dem Server, Sprachchat und Solospielen ohne Netz.',
    lead: 'Alle im Raum bekommen im selben Moment dasselbe Sudoku. Um die Wette oder gemeinsam auf einem Gitter.',
    what: [
      'Co-doku ist Sudoku mit anderen zusammen. Man öffnet einen Raum, teilt einen sechsstelligen Code und spielt gegen Freunde, oder man lässt sich in der Rangliste jemanden mit ähnlicher Wertung suchen. Im Koop-Modus füllen zwei Spieler von zwei Geräten aus dasselbe Gitter.',
      'Um Mitternacht gibt es ein neues Tagesrätsel für alle, und Tipps erklären den nächsten Schritt, statt nur ein Feld auszufüllen.',
    ],
    who: 'Alle, die Sudoku mögen und lieber nicht allein spielen. Es läuft im Browser, kostenlos und ohne Konto.',
    status: 'Online und kostenlos spielbar.',
    hardTitle: 'Zwei Menschen, ein Gitter, und niemand wartet oder schummelt',
    hard: [
      'Beim Wettrennen sieht man den Fortschritt des Gegners, während man selbst löst. Im Koop-Modus muss eine richtige Ziffer sofort auf beiden Bildschirmen stehen. Beides braucht eine dauerhafte Verbindung zwischen Browser und Server, dafür sind WebSockets da. Der Sprachchat läuft über WebRTC von Browser zu Browser.',
      'Ein Spiel im Browser lässt sich außerdem leicht manipulieren. Deshalb werden Ergebnisse auf dem Server geprüft, und eine Wertung ändert sich erst, wenn der Server das Spiel bestätigt hat.',
    ],
    choices: [
      { title: 'Der Server hat das letzte Wort', text: 'Er prüft jedes Ergebnis. In der Bestenliste stehen also Spiele, die wirklich gelöst wurden.' },
      { title: 'Gemeinsame Ziffern, eigene Notizen', text: 'Im Koop-Modus sehen beide jede richtige Ziffer, die Bleistiftnotizen bleiben aber privat. So kann jeder seinem eigenen Gedanken folgen.' },
      { title: 'Tipps, aus denen man lernt', text: 'Ein Tipp nennt die Technik für den nächsten Schritt, etwa Hidden Single oder X-Wing, und zeigt die Felder, die ihn beweisen.' },
      { title: 'Ein Gegner, auch wenn niemand online ist', text: 'Man kann gegen die Aufzeichnung eines früheren Spiels antreten oder Freunden einen Link mit der eigenen Zeit schicken.' },
      { title: 'Allein auch ohne Netz', text: 'Co-doku lässt sich wie eine App installieren, und Solospiele gehen auch offline.' },
    ],
    proof: [
      { title: 'Selbst spielen', text: 'Ein Solospiel startet in wenigen Sekunden, ohne Konto (auf Englisch).', href: 'https://co-doku.devhridoy.site' },
      { title: 'Acht Lösungstechniken', text: 'Jede mit einem durchgerechneten Beispiel erklärt, von Full House bis Swordfish (auf Englisch).', href: 'https://co-doku.devhridoy.site/sudoku-techniques/' },
      { title: 'So funktioniert es zu mehreren', text: 'Räume, Ranglistenspiele und Aufzeichnungen, auf der Seite des Spiels (auf Englisch).', href: 'https://co-doku.devhridoy.site/multiplayer-sudoku/' },
    ],
    tour: ['Wettrennen auf demselben Rätsel', 'Fähigkeiten, die stören', 'Ein Tagesrätsel für alle', 'Tipps, die erklären', 'Zu zweit auf einem Gitter'],
  },

  naptrip: {
    metaTitle: 'NapTrip: ein Wecker, der vor der Haltestelle klingelt',
    metaDescription:
      'Wie NapTrip, ein Prototyp mit React Native, zuverlässig wecken soll, auch wenn Android die App schließt oder der Fahrplandienst ausfällt.',
    lead: 'Im Zug einschlafen. NapTrip verfolgt die Fahrt und weckt vor der Haltestelle.',
    what: [
      'Man wählt ein Ziel und wie früh man geweckt werden möchte: nach Entfernung, Anzahl der Halte oder Minuten. NapTrip verfolgt dann im Hintergrund die Position, zeigt die Reststrecke und klingelt, sobald man nah genug ist.',
      'In Berlin und Brandenburg kennt es auch den Fahrplan. Es zeigt Ankünfte in Echtzeit mit Verspätungen und nutzt die tatsächliche Ankunft als zweiten Grund zu klingeln.',
    ],
    who: 'Pendler und Reisende, die in Bahn und Bus schlafen.',
    status: 'Prototyp für Android. Die Arbeit vom Dezember 2026 ist noch nicht auf einem Handy getestet.',
    hardTitle: 'Ein Wecker, der still versagt, ist schlimmer als keiner',
    hard: [
      'Die erste Version merkte sich die Fahrt nur im Arbeitsspeicher. Schloss Android die App, um Akku zu sparen, war die Fahrt weg und der Wecker klingelte nie. Auf dem Bildschirm war davon nichts zu sehen.',
      'Jetzt wird die Fahrt auf dem Handy gespeichert und wieder aufgenommen, wenn die App im Hintergrund neu startet. Zusätzlich überwacht Android selbst den Bereich um die Haltestelle, als zweiter Auslöser, der nicht von der Ortung der App abhängt. Wer einen bestimmten Zug gewählt hat, bekommt einen dritten Wecker kurz vor dessen Ankunft.',
    ],
    choices: [
      { title: 'Eine Prüfung vor dem Einschlafen', text: 'Vor dem Start zeigt eine Liste, was den Wecker verhindern könnte, etwa fehlende Rechte, Akkusparen oder zu geringe Lautstärke, jeweils mit einem Knopf zum Beheben.' },
      { title: 'GPS nur so genau wie nötig', text: 'Weit vom Ziel wird die Position seltener aktualisiert, um Akku zu sparen. Kurz davor alle zehn Meter.' },
      { title: 'Ein zweiter Fahrplandienst', text: 'Antwortet der erste Dienst nicht mehr, gehen die Anfragen an einen anderen, und der gestörte wird eine Weile in Ruhe gelassen.' },
      { title: 'Es merkt, wenn man vorbeifährt', text: 'War man schon nah dran und entfernt sich nun mit Reisegeschwindigkeit, klingelt NapTrip und bittet, die Haltestelle zu prüfen.' },
      { title: 'Fahrten bleiben auf dem Handy', text: 'Favoriten, gespeicherte Strecken und der Verlauf liegen nur auf dem Gerät.' },
    ],
    proof: [
      { title: 'Der Quellcode', text: 'Er ist vollständig öffentlich, samt Arbeitsplan und allem, was noch offen ist.', href: 'https://github.com/TanvirHasanHridoy/NapTrip' },
      { title: 'Die Wecklogik', text: 'Eine Datei entscheidet, wann es klingelt. Ein guter Einstieg zum Codelesen.', href: 'https://github.com/TanvirHasanHridoy/NapTrip/blob/main/src/services/alarmEngine.ts' },
      { title: 'Der Wechsel zwischen den Diensten', text: 'Wie Anfragen weiterwandern, wenn ein Fahrplandienst ausfällt.', href: 'https://github.com/TanvirHasanHridoy/NapTrip/blob/main/src/services/net/providerPool.ts' },
    ],
    tour: ['Weckt rechtzeitig', 'Verfolgt die Fahrt', 'Ankünfte in Echtzeit', 'Nadel überall setzen', 'Nutzt, was gespeichert ist'],
  },
}
