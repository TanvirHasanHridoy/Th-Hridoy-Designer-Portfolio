import type { Notes } from './types'
import { COOLDOWN, HYDRATE, LAYERS } from './snippets'

const Code = ({ children }: { children: string }) => (
  <pre tabIndex={0} lang="en">
    <code>{children}</code>
  </pre>
)

export const notes: Notes = {
  'making-of': {
    title: 'Wie diese Website funktioniert',
    summary: 'Eine Seite voller 3D, die man lesen kann, bevor das 3D da ist, und auch ganz ohne.',
    date: '2026-12-29',
    minutes: 4,
    source: { label: 'Quellcode dieser Website', href: 'https://github.com/TanvirHasanHridoy/Th-Hridoy-Designer-Portfolio' },
    body: (
      <>
        <p>
          Diese Website zeigt drei Projekte als 3D-Objekte, die man drehen und öffnen kann. Dafür braucht es viel Code:
          Allein die 3D-Bibliothek ist weit größer als alles andere auf der Seite. So bleibt sie Ihnen aus dem Weg.
        </p>
        <h2>Der Text kommt zuerst</h2>
        <p>
          Beim Bauen der Website wird jede Seite als fertige HTML-Datei geschrieben, einmal auf Englisch und einmal auf
          Deutsch. Der Browser kann sie sofort anzeigen, und sie bleibt auch ohne JavaScript lesbar. React übernimmt
          danach die fertige Seite, statt sie neu aufzubauen.
        </p>
        <p>
          Der 3D-Code wird erst angefordert, wenn die Seite geladen ist und der Browser gerade nichts zu tun hat. Bis dahin
          steht an jeder Stelle ein Bild des Objekts. Kann ein Browser kein 3D, bleiben die Bilder einfach stehen.
        </p>
        <h2>Links mit einem 3D-Objekt darin</h2>
        <p>
          Die drei farbigen Kacheln oben sind gewöhnliche Links. Sie funktionieren mit Maus, Finger, Tastatur und
          Screenreader. Die Objekte darin werden aber auf einer großen Zeichenfläche gemalt, die das ganze Fenster
          bedeckt. Sie mussten also zwischen die Teile eines Links:
        </p>
        <Code>{LAYERS}</Code>
        <p>
          Die Seite ordnet die Kacheln an und misst sie. Die Zeichenfläche liest diese Maße in jedem Bild und stellt jedes
          Objekt in seine Kachel, auch beim Scrollen. Über das Layout entscheidet nie das 3D.
        </p>
        <h2>Objekte aus Code</h2>
        <p>
          Es gibt keine 3D-Modelldateien und keine Texturbilder. Das JobFlow-Fenster, das Sudoku-Gitter und der Nachtzug
          bestehen aus einfachen Formen, und alles, was darauf steht, wird auf kleine Zeichenflächen gemalt. Das Sudoku auf
          dem Gitter ist ein echtes Rätsel mit genau einer Lösung.
        </p>
        <h2>Ein Knopf zum Anhalten</h2>
        <p>
          Nicht jeder mag es, wenn sich etwas von selbst bewegt. Die Geräteeinstellung für reduzierte Bewegung gilt von
          Anfang an, und in der Kopfzeile gibt es einen Knopf, der Bewegung anhält oder zulässt. Auch dann bewegt sich ein
          Objekt noch, wenn man eine seiner Funktionen abspielt, denn dann war es gewollt.
        </p>
        <h2>Womit sie gebaut ist</h2>
        <p>
          React und TypeScript, gebaut mit Vite. Three.js mit React Three Fiber zeichnet die Szenen, Rapier rechnet die
          Physik im Labor, GSAP dreht den Ring der Projekte, und Tailwind CSS übernimmt den größten Teil der Gestaltung. Die
          HTML-Dateien schreibt ein kurzes eigenes Skript.
        </p>
      </>
    ),
  },

  'alarm-that-rings': {
    title: 'Ein Wecker, der auch klingelt, wenn Android die App schließt',
    summary: 'Warum die erste Version von NapTrip stumm bleiben konnte, und welche drei Auslöser es jetzt gibt.',
    date: '2026-12-29',
    minutes: 3,
    source: { label: 'NapTrip auf GitHub', href: 'https://github.com/TanvirHasanHridoy/NapTrip' },
    body: (
      <>
        <p>
          NapTrip weckt vor der Haltestelle. Man startet eine Fahrt, sperrt das Handy und schläft ein. Genau in dieser Lage
          schließt Android gern Apps, um Akku zu sparen.
        </p>
        <h2>Der Fehler</h2>
        <p>
          Die Fahrt stand nur im Arbeitsspeicher. Beendete Android den Prozess der App, konnten weiterhin Standortmeldungen
          eintreffen und die App neu starten. Diese neue Kopie wusste aber nichts von einer Fahrt und tat deshalb nichts.
          Der Wecker klingelte nie, und nirgends erschien ein Fehler.
        </p>
        <h2>Die Fahrt merken</h2>
        <p>
          Jetzt wird die Fahrt beim Start und bei jeder wichtigen Änderung auf dem Handy gespeichert. Jeder Code, den das
          System von sich aus starten kann, stellt sie zuerst wieder her:
        </p>
        <Code>{HYDRATE}</Code>
        <h2>Nicht auf einen Auslöser verlassen</h2>
        <p>Drei Dinge können den Wecker jetzt auslösen, und sie versagen aus verschiedenen Gründen:</p>
        <ul>
          <li>Die eigene Ortung der App, die Entfernung, Halte und Minuten kennt.</li>
          <li>
            Ein Geofence, also ein Bereich, den Android selbst überwacht. Er kann auch dann auslösen, wenn die Meldungen an
            die App gebremst werden.
          </li>
          <li>
            Bei einem bestimmten Zug zusätzlich ein Systemwecker kurz vor der tatsächlichen Ankunft. Er braucht kein GPS,
            das hilft im Tunnel.
          </li>
        </ul>
        <h2>Vor dem Schlafen prüfen</h2>
        <p>
          Manche Probleme löst kein Code, man kann sie nur rechtzeitig bemerken: ein fehlendes Recht, strenges Akkusparen,
          die Lautstärke auf null. Deshalb zeigt NapTrip vor dem Start eine Prüfliste, mit einem Knopf neben jedem Problem.
        </p>
        <h2>Was noch offen ist</h2>
        <p>
          Die Wecklogik wurde mit ihren Szenarien am Computer durchgespielt, die Teile des Handys waren dabei durch
          Platzhalter ersetzt. Als Nächstes kommen echte Handys. Bis dahin bleibt NapTrip ein Prototyp. Wer in Android
          „Beenden erzwingen“ wählt, den kann keine App mehr wecken.
        </p>
      </>
    ),
  },

  'when-the-api-is-down': {
    title: 'Wenn der Fahrplandienst ausfällt',
    summary: 'Wie NapTrip zu einem anderen Dienst wechselt, ohne dass man jedes Mal warten muss.',
    date: '2026-12-29',
    minutes: 3,
    source: {
      label: 'providerPool.ts auf GitHub',
      href: 'https://github.com/TanvirHasanHridoy/NapTrip/blob/main/src/services/net/providerPool.ts',
    },
    body: (
      <>
        <p>
          NapTrip holt seine Ankünfte in Echtzeit von einem kostenlosen, ehrenamtlich betriebenen Dienst für Berlin und
          Brandenburg. Am 9. Dezember 2026 nahm dieser Dienst zwar noch Verbindungen an, aber jede Datenabfrage lief in
          eine Zeitüberschreitung.
        </p>
        <h2>Ein zweiter Dienst mit derselben Sprache</h2>
        <p>
          Für die Berliner BVG gibt es einen Schwesterdienst mit demselben Format und denselben Haltestellennummern in
          Berlin. Antwortet der erste nicht, geht die Anfrage an den zweiten. Außerhalb Berlins weiß der zweite weniger,
          dann verlässt sich NapTrip allein auf GPS.
        </p>
        <h2>Einmal scheitern, nicht jedes Mal</h2>
        <p>
          Der Wechsel allein reicht nicht. Wartet jede Anfrage erst acht Sekunden auf einen ausgefallenen Dienst, wirkt die
          App kaputt. Deshalb wird ein gestörter Dienst eine Weile übersprungen:
        </p>
        <Code>{COOLDOWN}</Code>
        <p>
          Eine Zeitüberschreitung zählt sofort, denn sie hat schon die volle Wartezeit gekostet. Eine Fehlermeldung kommt
          schnell, davon sind zwei hintereinander erlaubt. Dieses Muster heißt Circuit Breaker, also Sicherung. Während des
          Ausfalls dauerte die erste Anfrage die vollen acht Sekunden, die folgenden etwa 120 bis 180 Millisekunden.
        </p>
        <h2>Ein guter Gast sein</h2>
        <p>
          Kostenlose Dienste haben Grenzen. NapTrip schickt jedem höchstens 60 Anfragen pro Minute, hebt Antworten eine
          Weile auf, statt neu zu fragen, und fragt nicht weiter, wenn die App im Hintergrund ist. Ist das Handy selbst
          offline, wird nichts gesendet und kein Dienst dafür verantwortlich gemacht.
        </p>
        <h2>Sagen, was man weiß</h2>
        <p>
          Früher zeigte die App „On time“, also pünktlich, an, wenn es gar keine Echtzeitdaten gab. Jetzt steht dort „Scheduled“, also
          laut Fahrplan, und bei Echtzeitdaten, die älter als zwei Minuten sind, auch ihr Alter.
        </p>
      </>
    ),
  },
}
