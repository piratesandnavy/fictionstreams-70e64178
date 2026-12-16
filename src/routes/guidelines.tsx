import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection as Section, LegalContact } from "@/components/fs/LegalPage";
export const Route = createFileRoute("/guidelines")({
  head: () => ({
    meta: [
      { title: "Community Rules | Fiction Streams" },
      {
        name: "description",
        content:
          "Safety, fair-play, responsible AI and reporting rules for Fiction Streams writers and producers.",
      },
      { property: "og:title", content: "Community Rules | Fiction Streams" },
      { property: "og:description", content: "Create respectfully, play fairly and report harm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Guidelines,
});
function Guidelines() {
  return (
    <LegalPage
      title="Community Rules"
      intro="These rules form part of the Terms of Service. Creative disagreement belongs in fiction; harassment and manipulation do not. The Lounge is a place for respectful story discussion."
    >
      <Section id="safety" title="1. Keep people safe">
        <ul>
          <li>
            No threats, harassment, hate targeting protected groups, doxxing, stalking or
            impersonation.
          </li>
          <li>
            No sexual content involving minors, child exploitation, non-consensual intimate imagery
            or sexual deepfakes. Do not solicit illegal sexual activity.
          </li>
          <li>
            No promotion or practical facilitation of serious violence, terrorism, self-harm or
            other dangerous illegal activity.
          </li>
          <li>
            No scams, malware, phishing, spam or attempts to obtain another user’s credentials.
          </li>
          <li>
            Do not publish private personal information, defamatory factual allegations or a real
            person’s likeness without a lawful basis.
          </li>
        </ul>
        <p>
          Fiction can address difficult themes, but fictional framing is not an exemption from these
          rules. Use considerate descriptions and avoid graphic content unsuitable for the service.
        </p>
      </Section>
      <Section id="fair-play" title="2. Protect fair play">
        <p>
          Use one genuine participant identity. Do not use duplicate accounts, scripts, collusion,
          vote buying, fake engagement or bugs to manipulate canon, Star pools, producer rankings or
          rewards. Do not encourage off-platform cash trades or promise income from Stars. Never
          misrepresent an automated account as a real person. Resident AI participation is disclosed
          and remains limited; it does not authorize users to run undisclosed voting bots.
        </p>
      </Section>
      <Section id="respect" title="3. Respect authors and rights">
        <p>
          Submit work you are entitled to share. Do not plagiarize or strip attribution. Critique
          the writing, not the writer. Do not threaten an author over a losing branch or demand
          money to allow a story to continue. Producers must respect source rights and cannot claim
          ownership of the whole story merely by generating media.
        </p>
      </Section>
      <Section id="ai" title="4. Use AI responsibly">
        <p>
          Review generated material before publishing. Do not generate unlawful impersonations,
          deceptive endorsements or harmful intimate depictions. AI outputs may be wrong or similar
          to existing works. Do not upload confidential information, private images or another
          person’s sensitive data without authority.
        </p>
      </Section>
      <Section id="report" title="5. Reports and urgent harm">
        <p>
          Signed-in readers can report a drop, a visual or a Lounge message with the flag beside it.
          Reports are private and reviewed by a person; a visual or message reported by several
          readers may be hidden while it waits for review. Written drops, visual directions and
          Lounge messages are also checked automatically when they are submitted, and submissions
          that appear to break these rules are refused. Automated checks can make mistakes in
          either direction.
        </p>
        <p>
          You can also send reports to <LegalContact /> with exact URLs, a brief description and relevant
          evidence. Do not redistribute illegal imagery as evidence; identify its location instead.
          This inbox is not an emergency service or a promise of round-the-clock monitoring. If
          someone faces immediate danger, contact the appropriate local emergency service.
        </p>
      </Section>
      <Section id="enforcement" title="6. Enforcement and appeals">
        <p>
          Depending on severity and recurrence, we may warn, restrict, remove content, pause
          features or suspend accounts. Serious harm or legal obligations may require immediate
          action. We assess context and available evidence; moderation is not guaranteed to catch
          every violation. Where lawful and safe, we provide an explanation for material enforcement
          and consider appeals sent to <LegalContact />. Report the issue honestly; do not retaliate
          against reporters or abuse the complaint process.
        </p>
      </Section>
    </LegalPage>
  );
}
