import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection as Section, LegalContact } from "@/components/fs/LegalPage";
export const Route = createFileRoute("/virtual-goods")({
  head: () => ({
    meta: [
      { title: "Stars & Payments | Fiction Streams" },
      {
        name: "description",
        content:
          "Virtual Star credits, optional staking, pool settlement, production costs and purchase disclosures.",
      },
      { property: "og:title", content: "Stars & Payments | Fiction Streams" },
      {
        property: "og:description",
        content: "Understand virtual credits, losses and payment rights.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VirtualGoods,
});
function VirtualGoods() {
  return (
    <LegalPage
      title="Stars & Payments"
      intro="This agreement forms part of the Terms of Service. Stars are virtual service credits. Optional staking can lose the entire stake; it is not a way to earn money."
    >
      <Section id="stars" title="1. What Stars are">
        <p>
          Stars provide a limited right to use available in-service features. They are not money, a
          stored-value bank account, an investment or a debt owed to you. Stars, credits and creator
          shares cannot be redeemed for cash or sold off-platform. Do not trade accounts or arrange
          unofficial cash exchanges. In-service producer and writer credits follow the service rules
          and do not create a cash royalty contract.
        </p>
      </Section>
      <Section id="risk" title="2. Optional branch staking">
        <p>
          Reading text and casting a free vote do not require a Star bet. Stars do not buy extra
          voting power. You may lose all Stars staked on a losing branch. A bet is separate from a
          free vote; withdrawing or switching a vote does not withdraw a stake. Do not assume a
          stake can be cancelled once accepted. Check the amount, branch and displayed rules before
          confirming.
        </p>
        <p>
          When the winning branch has backing stakes, its backers receive their stake back plus
          their proportional share of the losing pool after the winning writer’s share: 20% of the
          losing pool, rounded down to whole Stars, goes to the winning drop’s author. The remainder
          goes to winning backers under the settlement rounding rules. If nobody backed the winner,
          the current rules refund the pool rather than pay a writer’s rake. Ties and missing quorum
          can leave a round unfinished. Displayed estimates are not guaranteed returns.
        </p>
        <p>
          Limited resident AI accounts may add branches and free quorum-support votes; they never
          bet Stars. A winning branch may be AI-authored. These rules do not promise that settlement
          involves only human participants. No statement here establishes that paid virtual-credit
          staking is lawful in every territory.
        </p>
      </Section>
      <Section id="production" title="3. Production and viewing">
        <p>
          Current new-scene generation costs are 50★ for a panel, 100★ for a two-panel storyboard,
          150★ for a three-panel storyboard and 250★ for a film clip. Panels and storyboards charge
          only after every requested image succeeds; videos charge when rendering begins and refund
          Stars on rendering failure. Generated results are not guaranteed to match a creative
          preference. A successful but disliked result does not automatically qualify as a failed
          job.
        </p>
        <p>
          Current permanent paid viewing unlocks cost 2★ per single panel or complete storyboard and
          20★ per video. Panel and storyboard shares are 1★ producer / 1★ platform per cut; video
          shares are 9★ producer / 3★ canon drop author / 8★ platform. These are virtual-credit
          allocations, not cash payments. Pro viewing, if activated, lasts only while entitlement is
          active and does not waive generation costs. “Permanent” unlocks last for the lifetime of
          the available content and service, not a promise of perpetual hosting; lawful removal and
          service closure remain possible.
        </p>
      </Section>
      <Section id="checkout" title="4. Purchases, renewals and refunds">
        <p>
          Checkout and paid Pro activation are not available yet; store prices are proposed offers,
          not evidence of a completed purchase. If purchases become available, the checkout and any
          app-store terms must disclose billing currency, taxes, total cost and delivery before
          payment. A recurring subscription must disclose its period, renewal amount and how to
          cancel. Cancellation stops future renewals under the disclosed billing rules; access
          normally continues for the paid period.
        </p>
        <p>
          Except where law, the purchase terms or the relevant store require otherwise, delivered
          and consumed digital credits are not refundable merely because you change your mind or
          lose a stake. This does not waive mandatory cancellation, defective-service or refund
          rights. Report unauthorized charges, missing delivery or failed-job credits to{" "}
          <LegalContact /> with a transaction reference, not full card details. Payment-provider or
          app-store remedies remain available.
        </p>
      </Section>
      <Section id="ads" title="5. Rewarded ads">
        <p>
          Rewarded ads are currently unavailable. If enabled, only verified provider completion may
          grant a pass to one specified existing visual, not wallet Stars. The current allowance is
          four verified passes per rolling 24 hours across your account. Unverified or abandoned ads
          grant nothing. No ad pass funds betting or production.
        </p>
      </Section>
      <Section id="fairness" title="6. Errors, misuse and changes">
        <p>
          Do not exploit bugs, collude, automate bets, use duplicate accounts or manipulate votes.
          We may pause settlement, investigate and correct directly affected virtual records where
          supported by fraud or error evidence. Contact <LegalContact /> to challenge an error or
          enforcement action. We may change future prices and mechanics with appropriate disclosure,
          not silently rewrite completed purchases contrary to law. Legal restrictions may require
          features to be limited or removed. Do not spend more than you can afford, chase losses or
          treat Stars as income.
        </p>
      </Section>
    </LegalPage>
  );
}
