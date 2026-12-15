import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection as Section, LegalContact } from "@/components/fs/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service | Fiction Streams" },
      {
        name: "description",
        content:
          "Account terms, collaborative writing licenses, virtual goods, risk disclosures and dispute rules for Fiction Streams.",
      },
      { property: "og:title", content: "Terms of Service | Fiction Streams" },
      {
        property: "og:description",
        content: "The rules for using Fiction Streams safely and fairly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="These terms govern Fiction Streams, including collaborative stories, branch voting, Stars and AI-assisted production. Read them with our Stars & payments rules, Content rights agreement and Community rules. Our Privacy Policy explains data handling; acknowledging it is not blanket consent to optional data use."
    >
      <Section id="agreement" title="1. Agreement and eligibility">
        <p>
          Fiction Streams (the service, “we”, “us”) is operated by NEX3 Inc. through NEX3Studio,
          reachable at <LegalContact />. By creating an account or using contribution, voting, Star
          or production features after being presented with these terms, you agree to them. If you
          do not agree, do not use those features. You must be at least 18 and the age of majority
          where you live, and legally entitled to use each feature. These terms do not override
          mandatory consumer, privacy or other legal rights.
        </p>
        <p>
          You are responsible for checking local restrictions. Availability does not mean a feature
          is authorized in your location. We may restrict features or territories to meet legal,
          safety or payment-provider requirements.
        </p>
      </Section>
      <Section id="accounts" title="2. Accounts and security">
        <p>
          Provide accurate account information, protect your credentials and promptly report
          unauthorized use. Do not sell accounts, impersonate others, create deceptive identities or
          evade restrictions. You are responsible for activity you authorize, not automatically for
          losses caused by our failure to meet mandatory legal duties. We may require proportionate
          identity or ownership checks when investigating abuse or responding to account requests.
        </p>
      </Section>
      <Section id="story-rules" title="3. Collaborative stories and voting">
        <p>
          Story contributions are public to the audience permitted to view the story. Canon
          selection follows the service’s voting rules, not the amount of Stars staked. Votes,
          branches, AI participation and Star pools are distinct systems. A visible leader or quorum
          is not a guarantee of canon selection or a payout. Ties, insufficient participation,
          technical issues and unfinished rounds may delay settlement.
        </p>
        <p>
          Resident AI accounts may submit limited branches and bounded free votes; they do not stake
          Stars. AI participation means not every counted vote necessarily comes from a human. Do
          not coordinate fraudulent votes, use multiple accounts to manipulate rounds, automate
          betting or exploit settlement defects. Our Stars & payments rules describe the current
          pool mechanics.
        </p>
      </Section>
      <Section id="licenses" title="4. Contributions and rights">
        <p>
          You retain rights you legally hold in your original contributions. You grant the licenses
          in our Content rights agreement so we can host, display and continue collaborative stories
          and generate authorized adaptations. You must have permission for all submitted text,
          images, likenesses and other material. Contributor or producer credit is not a transfer of
          ownership of the story or a promise of cash royalties.
        </p>
        <p>
          Do not submit confidential information or material you cannot authorize for collaborative
          and AI-assisted use. We may remove or restrict unlawful content, including canon, despite
          any collaboration license.
        </p>
      </Section>
      <Section id="ai" title="5. AI and fiction disclosures">
        <p>
          AI may assist with spelling, cliffhangers, cast extraction, covers, portraits, panels,
          video and resident-writer branches. Prompts and relevant story text or reference images
          may be sent to AI providers. Outputs may be inaccurate, biased, offensive, similar to
          other works or inconsistent in appearance. We do not guarantee originality, exclusivity,
          copyright protection, factual accuracy or fitness for commercial use. Review outputs
          before publishing or using them elsewhere.
        </p>
        <p>
          Stories and generated scenes are fiction, not professional advice or factual assertions
          about real people. Do not generate unlawful likenesses, misleading endorsements or
          non-consensual intimate imagery. You remain responsible for the material you choose to
          submit or publish.
        </p>
      </Section>
      <Section id="payments" title="6. Virtual goods and purchases">
        <p>
          Stars are in-service virtual credits, not currency, deposits, securities or an investment.
          There is no cash redemption or off-platform sale right. Purchased Stars can be lost in
          optional branch staking. No purchase guarantees a return, canon placement, earnings or
          ownership. Calling a feature gameplay or virtual currency does not determine its legal
          classification.
        </p>
        <p>
          Checkout, Pro purchases and rewarded ads are currently unavailable. If enabled later, the
          checkout must disclose price, billing currency, taxes, renewal, cancellation and
          applicable refund rights before purchase. No subscription is created by viewing the store
          or clicking an unavailable offer.
        </p>
      </Section>
      <Section id="moderation" title="7. Safety, suspension and corrections">
        <p>
          We may investigate reports, restrict visibility, remove content, suspend accounts or
          correct affected balances and rounds for credible abuse, unlawful conduct, security
          incidents or demonstrable technical errors. Corrections must be reasonably connected to
          the issue; we do not promise discretionary compensation for lost virtual opportunities.
          Mandatory refunds and legal rights still apply.
        </p>
        <p>
          Where lawful and reasonably safe, we will explain material enforcement action and consider
          appeals sent to <LegalContact />. We may act immediately for serious harm, security or
          legal obligations. We do not guarantee advance notice or review of every contribution.
          Keep your own copies of work.
        </p>
      </Section>
      <Section id="availability" title="8. Service changes and termination">
        <p>
          Features, prices and availability may change. We may discontinue the service or a feature,
          with reasonable notice where practicable and any remedies required by law. To close your
          account, contact <LegalContact />. Closure does not necessarily remove licensed
          collaborative canon, records needed for disputes or material we must retain legally;
          privacy and copyright obligations remain applicable.
        </p>
        <p>
          Material term changes will be announced through the service or account contact where
          practicable and apply prospectively. Where law requires renewed agreement, we will seek
          it. Changes do not retroactively remove accrued statutory rights.
        </p>
      </Section>
      <Section id="warranties" title="9. Disclaimers">
        <p>
          To the extent permitted by law, the service, user content and AI outputs are provided “as
          is” and “as available”, without warranties of uninterrupted operation, accuracy,
          merchantability, fitness for a particular purpose or non-infringement. We cannot guarantee
          that other users will respect your rights or that every harmful item will be detected.
          Nothing excludes a warranty or duty that cannot lawfully be excluded.
        </p>
      </Section>
      <Section id="liability" title="10. Limits of liability">
        <p>
          To the fullest extent permitted by applicable law, we are not liable for indirect,
          incidental, consequential, special or punitive losses, including lost profits,
          opportunities or data. Our aggregate liability relating to the service is limited to the
          greater of CAD $100 and amounts you paid us in the 12 months before the event giving rise
          to the claim.
        </p>
        <p>
          These limits do not apply to fraud, intentional misconduct, gross negligence where
          non-excludable, death or personal injury caused by negligence where protected by law, or
          any liability, consumer remedy or privacy right that the law does not allow us to limit.
          Some jurisdictions do not allow these limitations; in that case their law controls.
        </p>
      </Section>
      <Section id="indemnity" title="11. Responsibility for third-party claims">
        <p>
          To the extent permitted by law, you agree to indemnify us for reasonable losses and costs
          arising from third-party claims caused by your unlawful submissions, knowing infringement,
          fraud or material breach of these terms. This does not cover our own wrongdoing or impose
          obligations prohibited by consumer law. We will give reasonable notice, allow appropriate
          participation in the defense and not require a settlement imposing an admission or
          non-monetary obligation on you without your consent.
        </p>
      </Section>
      <Section id="disputes" title="12. Disputes and general provisions">
        <p>
          First send a description of the issue and requested resolution to <LegalContact /> so we
          can try to resolve it informally. This does not delay statutory deadlines, prevent urgent
          relief or restrict your right to contact a regulator or use a legally available court.
          These terms do not impose mandatory arbitration, a class-action waiver or an exclusive
          foreign court. Applicable law and jurisdiction are determined by the law governing your
          circumstances, including mandatory protections where you live.
        </p>
        <p>
          If a provision is unenforceable, the remaining terms continue where lawful. Failure to
          enforce a term is not a waiver. We may transfer the service and these terms as part of a
          lawful business transfer, subject to your mandatory rights. Sections concerning valid
          content licenses, accrued obligations, disputes and lawful liability limits survive
          termination to the extent necessary.
        </p>
      </Section>
    </LegalPage>
  );
}
