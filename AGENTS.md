# Architecture rules

- Assemble story participants through a pure helper from the creator, canon/open-proposal authors, and voter identities; return only public handle and avatar hue so private stake details never leave the server.
- Load participants with the story detail query and periodically refresh while visible; private stake realtime events cannot announce every voter to every reader.
- Scope public content reads through visible parent stories and preserve owner reads; follow relationships are owner-only and unclaimed profiles are not public.
- Reader voting reuses the regular proposal carousel, position card, composer, wallet actions, and tally query keys; keep both views on the same voting mechanics.