# Status

_Updated 2026-12-31. Keep this under a page. The `finish` skill updates it; Git has the history._

## Now

**Lens redesign** of the frontend. All seven steps are built on `dev`. The owner has accepted steps 1
to 6. Step 7 (method page, `/depenses`, `/performance`, share image, accessibility, documentation) is
committed, not pushed, and **waits for their review**.
Nothing is published: the site gets one release at the end.

- Spec: `docs/superpowers/specs/2026-12-30-lens-redesign-design.md`
- Plan: `docs/superpowers/plans/2026-12-30-lens-redesign.md` (read "Start here" and "Where things stand")

**Next: the owner's review of step 7**, then their decision on the release (`docs/roadmap.md` 4.6).
The frontend needs nothing new from the server.

After the redesign: roadmap items 5.2 (procurement buyer lookup, brief in Part 11), 2.5 and 2.3.

## Done

- **Workflow setup** (2026-12-31): rules, checks and the `finish` skill.
- **"Le trajet" redesign** (2026-12-30): live, 18 questions, dashboard at `/indicateurs`.
- **2.2 Où vont 1 000 €** (2026-12-29): live.
- Earlier items: `docs/roadmap.md` Part 3.

## For the user

- Look at `/methodologie`, `/depenses`, `/performance`, `/inconnue` and the share image
  (`frontend/public/og-image.png`).
- Decide on the six sentences listed in the plan, under "What step 7 left".
- Before the release: try "Près de chez vous" and the lens on your phone. Only Chromium was tested.

## Good to know

- The redesign gives verdicts against a yardstick. The rules are in section 8 of its spec, in
  `PRODUCT.md` and on `/methodologie`; the code is `frontend/src/data/verdict.ts`.
- After the release: remove "Exception, the lens redesign" from `CLAUDE.md`, and say "live" in
  `CLAUDE.md` and `docs/roadmap.md`.
