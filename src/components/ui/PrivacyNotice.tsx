import { contactEmail, CONTACT_ENDPOINT } from '../../data/profile'

/**
 * Short, factual privacy notice (EN + DE). Describes only what this code base
 * does — update it when analytics, embeds or a new form provider are added.
 */
export default function PrivacyNotice() {
  const email = contactEmail()
  const hasForm = CONTACT_ENDPOINT.length > 0

  return (
    <details className="mt-10 border-t border-line pt-5">
      <summary className="eyebrow w-fit">privacy · datenschutz</summary>
      <div className="mt-5 grid gap-8 text-[0.9rem] leading-relaxed text-muted md:grid-cols-2">
        <div>
          <p>
            This site sets no cookies, runs no analytics and loads its fonts from its own server.
            One temporary marker (<code>sessionStorage</code>) remembers that the intro has played;
            it is cleared when you close the tab.
          </p>
          <p className="mt-3">
            The hosting provider may process technical data such as your IP address to deliver the
            page.{' '}
            {hasForm
              ? 'If you use the contact form, your name, email address and message are sent to Formspree, a form service in the USA, which forwards them to me by email. They are used only to reply to you. '
              : ''}
            If you write an email, its contents are used only to answer you. GitHub, LinkedIn and
            project links open external sites with their own policies.
          </p>
          <p className="mt-3">
            Questions, access or deletion requests: <a className="underline" href={`mailto:${email}`}>{email}</a>
          </p>
        </div>
        <div lang="de">
          <p>
            Diese Website setzt keine Cookies, nutzt keine Analyse-Tools und lädt Schriften vom
            eigenen Server. Ein temporärer Eintrag (<code>sessionStorage</code>) merkt sich, dass
            das Intro abgespielt wurde; er wird beim Schließen des Tabs gelöscht.
          </p>
          <p className="mt-3">
            Der Hosting-Anbieter kann technische Daten wie die IP-Adresse verarbeiten, um die Seite
            auszuliefern.{' '}
            {hasForm
              ? 'Wenn du das Kontaktformular nutzt, werden Name, E-Mail-Adresse und Nachricht an Formspree übermittelt, einen Formulardienst in den USA, der sie per E-Mail an mich weiterleitet. Sie werden nur zur Beantwortung verwendet. '
              : ''}
            Inhalte von E-Mails werden nur zur Beantwortung verwendet. Links zu GitHub, LinkedIn und
            Projekten führen zu externen Seiten mit eigenen Datenschutzhinweisen.
          </p>
          <p className="mt-3">
            Fragen, Auskunft oder Löschung: <a className="underline" href={`mailto:${email}`}>{email}</a>
          </p>
        </div>
      </div>
    </details>
  )
}
