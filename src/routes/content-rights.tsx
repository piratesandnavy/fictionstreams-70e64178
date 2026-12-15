import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection as Section, LegalContact } from "@/components/fs/LegalPage";
export const Route = createFileRoute("/content-rights")({
  head: () => ({
    meta: [
      { title: "Content Rights Agreement | Fiction Streams" },
      {
        name: "description",
        content:
          "Collaborative writing licenses, AI adaptations, producer credits and copyright complaint procedures.",
      },
      { property: "og:title", content: "Content Rights Agreement | Fiction Streams" },
      {
        property: "og:description",
        content: "Ownership, collaboration and copyright reporting rules.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContentRights,
});
function ContentRights() {
  return (
    <LegalPage
      title="Content Rights Agreement"
      intro="Collaborative stories need permission to continue beyond one contributor. This agreement forms part of the Terms of Service and explains the rights you keep and the permissions you grant."
    >
      <Section id="ownership" title="1. Your ownership and permissions">
        <p>
          You keep the copyright and other rights you legally own in your original work. You warrant
          that you have the rights and permissions necessary to submit it and grant the licenses
          below, including any required permissions from collaborators and people depicted.
          Public-domain status varies by country. Do not submit someone else’s copyrighted text,
          characters, artwork or private information without a lawful basis.
        </p>
      </Section>
      <Section id="license" title="2. License for the service">
        <p>
          For content you submit to the service, you grant Fiction Streams a non-exclusive,
          worldwide, royalty-free, transferable and sublicensable license to store, reproduce,
          display, distribute, format, translate and adapt that content as reasonably necessary to
          operate and promote the service, including collaborative branches and authorized
          AI-generated covers, character references and scene media. Promotion may show your public
          handle and excerpts; it does not authorize a false personal endorsement.
        </p>
        <p>
          This license covers service operation and authorized adaptations, not an unrestricted
          right for unrelated third parties to commercially exploit your story elsewhere. Separate
          off-platform publishing, film exploitation or other commercial deals may require
          additional rights and written agreements.
        </p>
      </Section>
      <Section id="collaboration" title="3. Collaboration and canon continuity">
        <p>
          You also permit other service users to quote, continue and adapt your submitted story
          contributions within Fiction Streams under these rules. For contributions incorporated
          into canon or relied on by downstream contributions or generated media, these
          collaboration licenses are perpetual and irrevocable to the extent legally permissible, so
          later account closure does not break the shared story.
        </p>
        <p>
          You cannot require removal solely because a later lawful branch takes a creative direction
          you dislike. This is not a waiver of valid copyright complaints, privacy rights,
          unlawful-content remedies or other rights that cannot be waived. We may remove even canon
          when law or safety requires it. Unused drafts are not published contributions; submit only
          material you are willing to make part of a shared story.
        </p>
      </Section>
      <Section id="credits" title="4. Attribution, producers and AI">
        <p>
          We aim to preserve the public contributor credits shown by the service, but cannot
          guarantee every third-party copy preserves attribution. Producer and Founding Producer
          labels recognize generation activity, not ownership of the source story, characters or
          other authors’ work. You retain any rights you lawfully have in new original elements,
          subject to source rights and the service license. AI output may carry no copyright or may
          implicate third-party rights; credit or generation payment does not resolve that question.
        </p>
        <p>
          You consent to reasonable formatting, continuation and adaptation within the license. No
          blanket waiver of non-waivable moral rights is required. Do not imply all contributors
          endorsed an adaptation or acquire rights in a real person’s likeness by generating their
          image.
        </p>
      </Section>
      <Section id="reports" title="5. Copyright and rights complaints">
        <p>
          Send rights complaints to <LegalContact />. Include your name and contact details;
          identification of the protected work and your authority to act; exact URLs and the
          material complained about; a good-faith statement that the use is unauthorized; a
          statement that your information is accurate; and your physical or electronic signature. Do
          not send unnecessary identity documents or sensitive financial information.
        </p>
        <p>
          We will assess notices under applicable law and may remove or restrict material, request
          clarification or notify the submitting user. We may share the notice and relevant contact
          details with the affected user or authorities where necessary for a fair legal process.
          Repeated substantiated infringement may lead to suspension or termination, subject to
          applicable law and review. Do not make knowingly false claims.
        </p>
      </Section>
      <Section id="counter" title="6. Responses and appeals">
        <p>
          If your content was removed in error, contact <LegalContact /> with the notice reference,
          the affected URLs, your authority to use the material and supporting information. Where a
          statutory counter-notice process applies, we will explain its required statements,
          jurisdiction consents and handling before processing one. We do not promise automatic
          restoration or a fixed restoration period regardless of applicable law. This contact is a
          rights-complaint channel; listing it alone does not establish registration as a statutory
          designated agent or legal safe-harbor protection.
        </p>
      </Section>
    </LegalPage>
  );
}
