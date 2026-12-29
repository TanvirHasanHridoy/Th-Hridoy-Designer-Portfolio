import type { Notes } from './types'
import { COOLDOWN, HYDRATE, LAYERS } from './snippets'

const Code = ({ children }: { children: string }) => (
  <pre tabIndex={0}>
    <code>{children}</code>
  </pre>
)

export const notes: Notes = {
  'making-of': {
    title: 'How this website works',
    summary: 'A page full of 3D that you can read before the 3D arrives, and without it.',
    date: '2026-12-29',
    minutes: 4,
    source: { label: 'Source code of this site', href: 'https://github.com/TanvirHasanHridoy/Th-Hridoy-Designer-Portfolio' },
    body: (
      <>
        <p>
          This site shows three projects as 3D objects you can turn and open. That needs a lot of code: the 3D library
          alone is far bigger than everything else on the page. Here is how it stays out of your way.
        </p>
        <h2>The text comes first</h2>
        <p>
          Every page is written to an HTML file when the site is built, once in English and once in German. The browser
          can show it right away, and it stays readable with JavaScript switched off. React then takes over the finished
          page instead of building it again.
        </p>
        <p>
          The 3D code is only requested after the page has loaded and the browser has a free moment. Until then, a
          picture of each object stands in its place. If a browser can’t do 3D at all, the pictures simply stay.
        </p>
        <h2>Links with a 3D object inside</h2>
        <p>
          The three coloured tiles at the top are ordinary links. They work with a mouse, a finger, a keyboard and a
          screen reader. The objects in them are drawn on one large canvas that covers the whole window, so I had to get
          them in between the parts of a link:
        </p>
        <Code>{LAYERS}</Code>
        <p>
          The page lays out the tiles and measures them. The canvas reads those measurements in every frame and puts each
          object in its tile, including while you scroll. Nothing about the layout is decided in 3D.
        </p>
        <h2>Objects drawn in code</h2>
        <p>
          There are no 3D model files and no texture images. The JobFlow window, the Sudoku board and the night train are
          built from simple shapes, and everything written on them is painted onto small canvases. The Sudoku on the board
          is a real puzzle with a single solution.
        </p>
        <h2>A stop button</h2>
        <p>
          Not everyone enjoys things moving on their own. The device setting for reduced motion is respected from the
          start, and there is a button in the header to stop or allow motion. While it is stopped, an object still moves
          when you play one of its features, because then you asked for it.
        </p>
        <h2>What it is built with</h2>
        <p>
          React and TypeScript, built with Vite. Three.js with React Three Fiber draws the scenes, Rapier does the
          physics in the Lab, GSAP turns the ring of projects and Tailwind CSS covers most of the styling. A short script
          of my own writes the HTML files.
        </p>
      </>
    ),
  },

  'alarm-that-rings': {
    title: 'An alarm that still rings when Android closes the app',
    summary: 'Why the first version of NapTrip could stay silent, and the three triggers it has now.',
    date: '2026-12-29',
    minutes: 3,
    source: { label: 'NapTrip on GitHub', href: 'https://github.com/TanvirHasanHridoy/NapTrip' },
    body: (
      <>
        <p>
          NapTrip wakes you before your stop. You start a trip, lock the phone and fall asleep. That is exactly the
          situation in which Android likes to close apps to save battery.
        </p>
        <h2>The bug</h2>
        <p>
          The trip existed only in memory. When Android ended the app’s process, location updates could still arrive and
          start a fresh copy of it. But that copy knew nothing about a trip, so it did nothing. The alarm never rang, and
          no error appeared anywhere.
        </p>
        <h2>Remember the trip</h2>
        <p>
          The trip is now written to the phone’s storage when it starts and whenever something important changes. Every
          piece of code that can be started by the system restores it first:
        </p>
        <Code>{HYDRATE}</Code>
        <h2>Don’t rely on one trigger</h2>
        <p>Three things can now set off the alarm, and they fail for different reasons:</p>
        <ul>
          <li>The app’s own location tracking, which knows distance, stops and minutes.</li>
          <li>A geofence that Android watches itself. It can fire even when the app’s updates are slowed down.</li>
          <li>
            If you chose a specific train, a system alarm shortly before its real arrival time. It needs no GPS, which
            helps in tunnels.
          </li>
        </ul>
        <h2>Check before you sleep</h2>
        <p>
          Some problems can’t be solved in code, only noticed in time: a missing permission, aggressive battery saving, the
          volume at zero. So NapTrip shows a checklist before the trip starts, with a button next to each problem.
        </p>
        <h2>What is still open</h2>
        <p>
          The alarm logic has been run through its scenarios on a computer, with the phone’s parts replaced by stand-ins.
          Trying it on real phones comes next. Until that is done, NapTrip stays a prototype. If someone uses Android’s
          “Force stop”, no app can ring.
        </p>
      </>
    ),
  },

  'when-the-api-is-down': {
    title: 'When the timetable service is down',
    summary: 'How NapTrip moves on to another service without making you wait every time.',
    date: '2026-12-29',
    minutes: 3,
    source: {
      label: 'providerPool.ts on GitHub',
      href: 'https://github.com/TanvirHasanHridoy/NapTrip/blob/main/src/services/net/providerPool.ts',
    },
    body: (
      <>
        <p>
          NapTrip gets its live arrivals from a free, community-run service for Berlin and Brandenburg. On 9 December 2026
          that service still accepted connections, but every request for data ran into a timeout.
        </p>
        <h2>A second service that speaks the same language</h2>
        <p>
          There is a sister service for Berlin’s BVG with the same format and the same station numbers in Berlin. If the
          first one doesn’t answer, the request goes to the second. Outside Berlin the second one knows less, and NapTrip
          then relies on GPS alone.
        </p>
        <h2>Fail once, not every time</h2>
        <p>
          Switching over is not enough. If each request first waits eight seconds for a service that is down, the app
          feels broken. So a service that fails is skipped for a while:
        </p>
        <Code>{COOLDOWN}</Code>
        <p>
          A timeout counts at once, because it has already cost you the full wait. An error reply is quick, so two in a
          row are allowed. This pattern is called a circuit breaker. During that outage, the first request took the full
          eight seconds and the following ones about 120 to 180 milliseconds.
        </p>
        <h2>Being a good guest</h2>
        <p>
          Free services have limits. NapTrip sends each one at most 60 requests a minute, keeps answers for a while
          instead of asking again, and stops asking when the app is in the background. If the phone itself is offline,
          nothing is sent and no service is blamed for it.
        </p>
        <h2>Say what you know</h2>
        <p>
          The app used to show “On time” when there was no live data at all. Now it says “Scheduled”, and live
          data that is more than two minutes old shows its age.
        </p>
      </>
    ),
  },
}
