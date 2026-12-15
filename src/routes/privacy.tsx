import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection as Section, LegalContact } from "@/components/fs/LegalPage";
export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Fiction Streams" },
      {
        name: "description",
        content:
          "How Fiction Streams handles account data, public contributions, private wallet records, AI processing and visitor analytics.",
      },
      { property: "og:title", content: "Privacy Policy | Fiction Streams" },
      {
        property: "og:description",
        content: "Data handling, cookies, analytics and your privacy choices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});
function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="NEX3 Inc., operating Fiction Streams through NEX3Studio, is responsible for the personal information described here. Contact nex3info@gmail.com for privacy questions or requests. This policy describes the current service, not a promise that all information is anonymous."
    >
      <Section id="collection" title="1. Information we handle">
        <ul>
          <li>
            Account email, authentication records, public handle, avatar hue, optional profile photo
            and any profile information you provide. Our authentication service manages password
            credentials; do not send passwords to our contact email.
          </li>
          <li>
            Stories, drops, proposals, prompts, cast references, generated media, Lounge messages
            and reactions. These may contain personal information you choose to include.
          </li>
          <li>
            Voting and staking records, virtual wallet balances and transactions, visual unlocks,
            production credits, bookmarks, highlights, reading progress and follow relationships.
          </li>
          <li>
            Notification preferences, registered push-device tokens or subscriptions and delivery
            records when you enable notifications.
          </li>
          <li>
            Support correspondence, security and diagnostic information needed to operate the
            service, investigate misuse and respond to reports.
          </li>
        </ul>
      </Section>
      <Section id="public" title="2. Public and private information">
        <p>
          Handles, profile details you publish, visible story contributions, Lounge activity and
          producer credits are visible to the story or profile audience. Story participants may be
          shown by public handle, avatar hue and optional profile photo. Public vote tallies are
          aggregated; contributor participation may still be visible. Do not post personal
          information you do not want others to copy. Public author networks show the handles and
          avatar hues of followers and followed authors; these author relationships are not private.
        </p>
        <p>
          Wallet balances, individual stakes, private bookmarks, reading shelves and story follows
          are not intended to be public. We use them for the relevant account features and
          authorized administration. Privacy is not a promise that information is inaccessible to
          the operator, service providers or lawful authorities.
        </p>
      </Section>
      <Section id="purposes" title="3. Why we use information">
        <p>
          We use information to authenticate accounts, operate collaborative stories, settle
          virtual-credit activity, grant media access, provide AI tools, deliver requested
          notifications, troubleshoot problems, prevent abuse, handle complaints and meet legal
          obligations. Depending on applicable law, processing relies on providing the requested
          service, legitimate operational interests, legal duties or consent where required.
          Optional permissions may be withdrawn; this can stop the associated feature.
        </p>
      </Section>
      <Section id="providers" title="4. Providers and recipients">
        <p>
          Lovable Cloud provides hosting, account authentication, stored data and media storage.
          Google receives information needed if you choose Google sign-in. The site loads fonts from
          Google Fonts, which receives ordinary connection information such as your IP address and
          browser request details.
        </p>
        <p>
          AI requests use Lovable’s AI Gateway and the model provider handling the request,
          including OpenAI or Google models currently used for text, images and video. Relevant
          story passages, prompts, character anchors and reference portraits may be processed by
          these providers to produce results. Do not include secrets or sensitive third-party
          information. This policy does not promise that every provider applies the same retention
          or model-training terms.
        </p>
        <p>
          When mobile push is used, Expo and the relevant Apple or Google delivery service receive
          device delivery identifiers and notification payloads. Email delivery providers process
          recipient addresses and email content for authentication or requested service messages.
          Sending a request to our Gmail contact shares it with Google’s email service.
        </p>
        <p>
          We may disclose necessary information to professional advisers, lawful authorities,
          affected parties in a rights dispute, or a successor in a lawful business transfer,
          subject to applicable protections. Checkout and rewarded ads are currently unavailable;
          adding a payment or ad provider will require updated disclosures before relevant
          collection.
        </p>
      </Section>
      <Section id="analytics" title="5. Cookie-free visitor analytics">
        <p>
          Lovable collects visitor analytics on our published site, not the editor preview. It uses
          no cookies, stores nothing on your device, does not keep IP addresses and does not
          identify visitors. It records pages visited, where visitors came from, country, browser,
          operating system and device type, time on page, page speed, errors and clicks on buttons
          and links. Detailed data is kept for 90 days and daily summaries for a year.
        </p>
        <p>
          We record clicks and other actions for every visitor, unless your browser sends a Global
          Privacy Control signal. We count basic visit statistics for every visitor: pages visited,
          time on page, page speed and errors. This uses no cookies and doesn’t identify you.
        </p>
        <p>
          Lovable collects this data for us.{" "}
          <a href="https://lovable.dev/privacy" className="underline underline-offset-4">
            Lovable’s privacy policy
          </a>{" "}
          explains how it handles it.
        </p>
      </Section>
      <Section id="storage" title="6. Cookies and browser storage">
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load
          comes from the same version of the site. It holds no information about you and expires
          within 7 days.
        </p>
        <p>
          Separately, the app saves authentication session information in browser storage to keep
          you signed in. It also stores local writing drafts and some reading or interface
          preferences. These are distinct from Lovable’s cookie-free analytics. Clearing browser
          storage can sign you out or delete local drafts; keep copies before clearing it. Google
          sign-in and external services may have their own storage practices under their policies.
        </p>
      </Section>
      <Section id="retention" title="7. Retention and security">
        <p>
          We retain account and service records for as long as reasonably necessary to provide the
          service, maintain collaborative continuity, resolve disputes, prevent fraud or comply with
          legal obligations. Different records may have different retention periods; there is no
          universal deletion deadline. Public contributions incorporated into collaborative stories
          may remain after account closure, subject to valid privacy and rights requests. Backups
          and required transaction or complaint records may remain for a limited operational or
          legal period.
        </p>
        <p>
          We use access controls and other reasonable safeguards, but no system is completely
          secure. Do not post secrets or reuse a password from another service. Report suspected
          compromise to <LegalContact />.
        </p>
      </Section>
      <Section id="rights" title="8. Your choices and rights">
        <p>
          Depending on your location, you may request access, correction, deletion, a copy of your
          information, restrictions on processing, or withdrawal of consent, and may complain to
          your local privacy authority. Send requests to <LegalContact />. We may verify account
          control and clarify the request using proportionate information; do not send government ID
          unless specifically requested through an appropriate process. We respond within applicable
          legal deadlines. Some information may be retained where lawful; we will explain applicable
          limits.
        </p>
        <p>
          Manage profile information and notification preferences in the available account controls.
          Public copies made by other people may not be removable by us. A content license does not
          override non-waivable privacy rights.
        </p>
      </Section>
      <Section id="international" title="9. International processing and age">
        <p>
          Our providers may process information outside Canada or your country, where local courts
          or authorities may lawfully access it and legal protections may differ. We use protections
          required by applicable law for these transfers. The account and interactive service is
          intended for adults, at least 18 and the age of majority where they live. If you believe a
          child has provided personal information, contact <LegalContact /> so we can assess and
          respond.
        </p>
      </Section>
      <Section id="updates" title="10. Policy changes">
        <p>
          We will update this page when practices change and provide additional notice or request
          consent where required. The update date identifies this version. Contact <LegalContact />{" "}
          for questions about this policy or the service operator.
        </p>
      </Section>
    </LegalPage>
  );
}
