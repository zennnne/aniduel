# AniDuel!

## Checking UI

To see a screen without an AniList login, run `npm run dev` and open `http://localhost:5173/aniduel/?fake-anilist`: Start, signed in against a fake AniList with a fixed list (`src/dev/fakeSession.ts`). Every page load starts fresh. The fake has no Catch-up suggestions (the screen shows its error), and Manga shows the same titles as Anime.

AniLyze works the same way: `http://localhost:5173/aniduel/anilyze/?fake-anilist` opens the hub logged in as the fake's user, `Fake Zen`, with that name filled in, and its cards keep `?fake-anilist`. Top Studios is at `http://localhost:5173/aniduel/anilyze/studios/?fake-anilist`, logged in the same way with that name filled in; add `&user=Fake%20Zen` to load the result at once. The old path `/aniduel/studios/` forwards there with the query kept. The fixed list ranks seven studios with all four labels on a lowered gate (4) and fills the watchlist. Top Directors is at `http://localhost:5173/aniduel/anilyze/directors/?fake-anilist` the same way: the fixed list's staff credits rank five Directors (Elite, Reliable and Meh) on a lowered gate (3) and fill the watchlist; every other Director has a drawn face, the rest show initials. Taste Card is at `http://localhost:5173/aniduel/anilyze/taste/?fake-anilist` the same way: Fake Zen's card with a drawn avatar, their favourites as the Top 3 (the fake has no cover images, so each shows its title on its cover colour), Taste beyond expectation and the Best fit line left off (the fixed list is too short for either to stand out; their chips are covered by `src/taste/tasteBeyond.test.ts`), the Style panel's Signature, Scoring, Decides fast ("Sees it through") and three Guilty pleasures filled in, the Title "The Never-Quit Watcher" from them, and the other boxes still empty frames. Each AniLyze page's header links to the others with the same `?user=`. Any other name is "no such user".

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues (via `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
