import type { ReactNode } from 'react'
import Shell from '../components/layout/Shell'
import { PRIVACY_EMAIL, RESPONSIBLE } from '../data/profile'
import { useHref, useLang } from '../i18n'

/**
 * Impressum and privacy notice. The privacy notice describes exactly what this
 * code base and its hosting do: update both languages whenever something new is
 * stored on the device or sent somewhere.
 */
export default function Legal({ kind }: { kind: 'impressum' | 'privacy' }) {
  const de = useLang() === 'de'
  const Text = kind === 'impressum' ? (de ? ImpressumDe : ImpressumEn) : de ? PrivacyDe : PrivacyEn
  return (
    <Shell>
      <article className="page-x pb-24 pt-32">
        <Text />
      </article>
    </Shell>
  )
}

const Title = ({ children }: { children: ReactNode }) => <h1 className="display-lg">{children}</h1>
const Mail = ({ to }: { to: string }) => <a href={`mailto:${to}`}>{to}</a>
const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)
const Address = ({ country }: { country: string }) => (
  <address className="not-italic">
    {RESPONSIBLE.name}
    <br />
    {RESPONSIBLE.street}
    <br />
    {RESPONSIBLE.city}
    <br />
    {country}
  </address>
)

function ImpressumEn() {
  const href = useHref()
  return (
    <>
      <Title>Impressum</Title>
      <div className="prose mt-10">
        <p>Legal notice under section 5 of the German Digital Services Act (DDG).</p>
        <h2>Who is responsible</h2>
        <Address country="Germany" />
        <h2>Contact</h2>
        <p>
          Email: <Mail to={RESPONSIBLE.email} />
          <br />
          Or use the <a href={href('home', '#contact')}>contact form</a>.
        </p>
        <h2>Privacy</h2>
        <p>
          What happens to your data is described in the <a href={href('privacy')}>privacy notice</a>.
        </p>
      </div>
    </>
  )
}

function ImpressumDe() {
  const href = useHref()
  return (
    <>
      <Title>Impressum</Title>
      <div className="prose mt-10">
        <p>Angaben gemäß § 5 DDG.</p>
        <h2>Verantwortlich</h2>
        <Address country="Deutschland" />
        <h2>Kontakt</h2>
        <p>
          E-Mail: <Mail to={RESPONSIBLE.email} />
          <br />
          Oder über das <a href={href('home', '#contact')}>Kontaktformular</a>.
        </p>
        <h2>Datenschutz</h2>
        <p>
          Was mit Ihren Daten geschieht, steht in der <a href={href('privacy')}>Datenschutzerklärung</a>.
        </p>
      </div>
    </>
  )
}

function PrivacyEn() {
  return (
    <>
      <Title>Privacy notice</Title>
      <div className="prose mt-10">
        <p>
          This website sets no cookies, shows no ads and doesn’t follow you to other websites. Fonts, images and 3D
          graphics come from the website itself. Last changed on 29 December 2026.
        </p>
        <h2>Who is responsible</h2>
        <Address country="Germany" />
        <p>
          Questions about your data: <Mail to={PRIVACY_EMAIL} />
        </p>
        <h2>When you open a page</h2>
        <p>
          The website is hosted by Vercel Inc. in the USA. To deliver a page, Vercel processes technical data such as
          your IP address, the page you asked for, the time and your browser type. Without this the website could not be
          shown or protected against attacks. The legal basis is our legitimate interest in running it safely (Art. 6(1)(f)
          GDPR). More in <Out href="https://vercel.com/legal/privacy-policy">Vercel’s privacy policy</Out>.
        </p>
        <h2>Counting visits</h2>
        <p>
          Vercel Web Analytics counts which pages are opened, from which website and country, and with what kind of
          browser and device. It uses no cookies and stores nothing on your device. To tell visits apart, Vercel turns
          details of the request into a code that is thrown away after a day, so you can’t be recognised later. We use the
          totals to see which pages are read. The legal basis is our legitimate interest in knowing that (Art. 6(1)(f) GDPR).
        </p>
        <h2>When you write a message</h2>
        <p>
          The contact form first checks for spam. Once you start filling it in, Vercel BotID looks at technical
          details of your browser and connection to tell people from programs. When you send, your name, email address,
          topic, message and IP address go to our server at Vercel, which limits how many messages one address can send. The
          IP address is kept only in memory for this. The legal basis is our legitimate interest in an inbox without spam
          (Art. 6(1)(f) GDPR).
        </p>
        <p>
          Your name, email address, topic and message are then delivered by email through Formspree or Resend, two services in
          the USA. They are used only to answer you, and deleted when they are no longer needed for that.
          The legal basis is Art. 6(1)(b) GDPR if your message is about a job or a contract, and otherwise Art. 6(1)(f) GDPR.
          More in the privacy policies of <Out href="https://formspree.io/legal/privacy-policy/">Formspree</Out> and{' '}
          <Out href="https://resend.com/legal/privacy-policy">Resend</Out>. If you prefer not to use them, write an email
          instead.
        </p>
        <h2>What is stored on your device</h2>
        <p>
          If you use the switch for light or dark, or the one for motion, your browser remembers that choice so it still
          applies on the next page. It holds nothing but “light”, “dark”, “on” or “off”, is never sent to us, and is gone when
          you delete the data of this website in your browser. If your choice matches your device’s own setting, nothing is stored.
        </p>
        <h2>The job match</h2>
        <p>A job ad you paste there is compared inside your browser. The text is not sent and not saved.</p>
        <h2>Links to other websites</h2>
        <p>
          Links to GitHub, LinkedIn and the projects open other websites with their own privacy notices. They receive data
          only once you open them.
        </p>
        <h2>Data in the USA</h2>
        <p>
          Vercel, Formspree and Resend process data in the USA. How they protect data from the EU is described in the policies
          linked above.
        </p>
        <h2>Your rights</h2>
        <p>
          You can ask which data about you we hold, and have it corrected, deleted, restricted or handed over to you. You
          can object to processing that rests on legitimate interests. You can also complain to a data protection
          authority. For Saxony that is the{' '}
          <Out href="https://www.datenschutz.sachsen.de">Saxon Data Protection and Transparency Commissioner</Out>.
        </p>
        <p className="small">“We” in this notice means the person named above.</p>
      </div>
    </>
  )
}

function PrivacyDe() {
  return (
    <>
      <Title>Datenschutzerklärung</Title>
      <div className="prose mt-10">
        <p>
          Diese Website setzt keine Cookies, zeigt keine Werbung und verfolgt Sie nicht auf andere Websites. Schriften,
          Bilder und 3D-Grafik kommen von der Website selbst. Zuletzt geändert am 29. Dezember 2026.
        </p>
        <h2>Verantwortlich</h2>
        <Address country="Deutschland" />
        <p>
          Fragen zu Ihren Daten: <Mail to={PRIVACY_EMAIL} />
        </p>
        <h2>Wenn Sie eine Seite öffnen</h2>
        <p>
          Die Website liegt bei Vercel Inc. in den USA. Um eine Seite auszuliefern, verarbeitet Vercel technische Daten wie
          Ihre IP-Adresse, die aufgerufene Seite, die Uhrzeit und den Browsertyp. Ohne sie ließe sich die Website weder
          anzeigen noch vor Angriffen schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren Betrieb
          (Art. 6 Abs. 1 lit. f DSGVO). Mehr dazu in der{' '}
          <Out href="https://vercel.com/legal/privacy-policy">Datenschutzerklärung von Vercel</Out> (Englisch).
        </p>
        <h2>Zählung der Besuche</h2>
        <p>
          Vercel Web Analytics zählt, welche Seiten geöffnet werden, von welcher Website und aus welchem Land der Besuch
          kommt und welche Art von Browser und Gerät benutzt wird. Es setzt keine Cookies und speichert nichts auf Ihrem
          Gerät. Um Besuche zu unterscheiden, macht Vercel aus Angaben der Anfrage einen Code, der nach einem Tag verworfen
          wird. Später sind Sie daran nicht wiederzuerkennen. Die Summen zeigen uns, welche Seiten gelesen werden.
          Rechtsgrundlage ist unser berechtigtes Interesse daran (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        <h2>Wenn Sie eine Nachricht schreiben</h2>
        <p>
          Das Kontaktformular prüft zuerst auf Spam. Sobald Sie anfangen, es auszufüllen, wertet Vercel BotID technische
          Angaben zu Browser und Verbindung aus, um Menschen von Programmen zu unterscheiden. Beim Absenden gehen Name,
          E-Mail-Adresse, Thema, Nachricht und IP-Adresse an unseren Server bei Vercel, der die Zahl der Nachrichten pro Adresse
          begrenzt. Die IP-Adresse bleibt dafür nur im Arbeitsspeicher. Rechtsgrundlage ist unser berechtigtes Interesse an
          einem Postfach ohne Spam (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        <p>
          Name, E-Mail-Adresse, Thema und Nachricht werden dann über Formspree oder Resend, zwei Dienste in den USA, per E-Mail
          zugestellt. Sie werden nur zur Beantwortung verwendet und
          gelöscht, sobald sie dafür nicht mehr gebraucht werden. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, wenn es um
          eine Stelle oder einen Vertrag geht, sonst Art. 6 Abs. 1 lit. f DSGVO. Mehr dazu in den
          Datenschutzerklärungen von <Out href="https://formspree.io/legal/privacy-policy/">Formspree</Out> und{' '}
          <Out href="https://resend.com/legal/privacy-policy">Resend</Out> (Englisch). Wenn Sie diese Dienste nicht nutzen
          möchten, schreiben Sie stattdessen eine E-Mail.
        </p>
        <h2>Was auf Ihrem Gerät gespeichert wird</h2>
        <p>
          Wenn Sie den Schalter für Hell und Dunkel oder den für Bewegung benutzen, merkt sich Ihr Browser diese Auswahl,
          damit sie auch auf der nächsten Seite gilt. Gespeichert wird nur „light“, „dark“, „on“ oder „off“. Das wird nie an
          uns gesendet und verschwindet, wenn Sie die Daten dieser Website im Browser löschen. Entspricht Ihre Auswahl der
          Einstellung Ihres Geräts, wird nichts gespeichert.
        </p>
        <h2>Der Abgleich mit einer Stellenanzeige</h2>
        <p>
          Eine dort eingefügte Anzeige wird in Ihrem Browser verglichen. Der Text wird nicht gesendet und nicht gespeichert.
        </p>
        <h2>Links zu anderen Websites</h2>
        <p>
          Links zu GitHub, LinkedIn und den Projekten führen zu anderen Websites mit eigenen Datenschutzhinweisen. Diese
          erhalten erst Daten, wenn Sie den Link öffnen.
        </p>
        <h2>Daten in den USA</h2>
        <p>
          Vercel, Formspree und Resend verarbeiten Daten in den USA. Wie sie Daten aus der EU schützen, steht in den oben
          verlinkten Erklärungen.
        </p>
        <h2>Ihre Rechte</h2>
        <p>
          Sie können erfahren, welche Daten wir über Sie haben, und sie berichtigen, löschen, einschränken oder sich
          aushändigen lassen. Einer Verarbeitung, die auf berechtigten Interessen beruht, können Sie widersprechen. Außerdem
          können Sie sich bei einer Datenschutzbehörde beschweren. Für Sachsen ist das die{' '}
          <Out href="https://www.datenschutz.sachsen.de">Sächsische Datenschutz- und Transparenzbeauftragte</Out>.
        </p>
        <p className="small">Mit „wir“ ist hier die oben genannte Person gemeint.</p>
      </div>
    </>
  )
}
