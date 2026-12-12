# AniDuel!

Build your AniList scores by comparing titles from your own list two at a time, then write the new scores back to AniList.

**Live:** https://zennnne.github.io/aniduel/

## The idea

AniDuel! is made mostly for people who are new to AniList and whose list is still short. It has three parts, and you use them in this order:

1. **Fill your list with [Catch-up](#catch-up).** A new account has almost nothing on it. Catch-up shows you anime or manga you have probably already seen, and you tap the ones you have.
2. **Build your scores once with [Scores or Full Ranking](#how-scores-and-full-ranking-work).** You answer "which one did you like more?" until every title has a score. A list this young is rarely over 100 titles, so this doesn't take long.
3. **Score what comes next with [Keep My Scale](#keep-my-scale).** Now you have a scoring scale of your own. A new title only has to be compared with titles you already scored, and none of those scores change.

After that you go round steps 1 and 3: Catch-up to find more titles you have watched (or something you'd like to watch next), then Keep My Scale to score the new ones. You only go back to step 2 when you want to redo your whole scale.

```
Catch-up ──► Scores / Full Ranking ──► Keep My Scale ◄──► Catch-up
(fill your list)  (once, to build a scale)   (score new titles, and repeat)
```

Already have a long list with scores you like? Skip straight to Keep My Scale. Everything works for anime and manga alike.

![Start: Anime chosen, with Keep My Scale selected as the Sort Goal](docs/screenshots/start.png)
*Start: pick a Media Type and a Sort Goal. Catch-up opens from the mascot on the card.*

## Catch-up

**Catch-up** shows anime you have probably already watched, or manga you have probably already read, and lets you add them to your list quickly. It opens from Start or the menu, on the Media Type you are on.

It is not only for a new account. Use it to:

- fill in a list that is too thin to rank
- bring back titles you watched years ago and forgot to add
- record the ones you started and never finished, as Paused or Dropped
- find something to watch next and mark it Planning

How it works:

- **What it suggests:** 20 titles at a time, picked from the sequels, prequels and community recommendations of what is on your list, plus popular titles from the years and formats you watch or read (for manga, also the countries: manhwa and manhua aren't buried under Japanese hits). With a near-empty list, it first asks roughly when you started watching anime, or reading manga.
- **What you do:** tap each cover to mark it Completed, Dropped, Planning or Paused, then save to get the next batch. Manga also has **Reading**, for a running series you have caught up with. Saves are written to AniList in the background.
- **Titles you leave unmarked** are **Passed** and aren't suggested again for 30 days. Anime and manga keep their own Passed titles.
- **When you are done**, it offers the next step of the loop: [Keep My Scale](#keep-my-scale) if you qualify, with every unscored Completed and Repeating title already picked in the Picker, or your default Sort Goal if not.

![Catch-up: a batch of 20 suggested anime, some marked Completed, Dropped, Planning or Paused](docs/screenshots/catch-up.png)
*Catch-up: tap a cover to mark it; unmarked titles are Passed for 30 days.*

## Sort Goals

You pick a **Sort Goal** when a Ranking starts.

| Sort Goal | Pick it when | Duels stop when |
| --- | --- | --- |
| **Scores** | you just want new scores on AniList | every title's score is settled |
| **Full Ranking** | you also want an exact order of your titles | every title has its own place |
| [**Keep My Scale**](#keep-my-scale) | you like the scores you have and only want to score the titles you pick | every picked title has a score |

Scores and Full Ranking rebuild every score from scratch, and you can switch between the two at any time without losing answers. Keep My Scale can only be chosen when a Ranking starts.

See [GLOSSARY.md](GLOSSARY.md) for the exact meaning of each term.

## How Scores and Full Ranking work

1. **Log in** with AniList. Pick a Media Type (Anime or Manga), which list statuses go into the **Pool**, and a Sort Goal.
2. **Rough Sort**: put each title into one of five **Bands** with a single tap.
   - With **Rough Sort from Scores**, titles that already have an AniList score go into a Band by how far that score sits from your own average, and you only sort the unscored ones by hand.
   - Oversized Bands can be split into three **Sub-bands**.
3. **Board**: see every title in its Band and drag any of them to another Band. Open during Rough Sort and once more as a last check before the first Duel.
4. **Duel**: pick the better of two titles from the same Band, call them equal (they share a **Tier**), or mark one **Forgotten**. Every answer can be undone.
5. **Preview**: see every title's old and new score, move or **Re-rank** titles, and tick which ones to write. Three settings shape the scores:
   - the best and worst score
   - the **Distribution**: Linear, Bell, or Custom (pick the scores at the top 25%, the middle and the top 75% of the Ranking, with straight lines between them)
   - the **Score Step**: fine, or human steps like every 0.5 / every 5
6. **Import**: write the chosen scores back to your AniList list (throttled, resumable, retries on rate limits).

![A Duel between two titles of the Loved Band](docs/screenshots/duel.png)
*A Duel: pick the better title, or call them the same. The sidebar shows each Band's progress and the Ranking so far.*

![Preview: new scores grouped by score level, each cover showing its old score](docs/screenshots/preview.png)
*Preview: every title under its new score, with the old score on its cover, before anything is written.*

Progress is saved in your browser. Use **Backup** / **Restore** to move a Ranking to another browser. If the browser blocks site storage, AniDuel! says so in place of the app; if its storage is full, a banner tells you to save a Backup. The Pool syncs with AniList when you come back, so added or removed titles are picked up.

### Scores or Full Ranking?

You don't have to choose: Start picks one for you, Full Ranking for a list under 100 titles and Scores from 100 titles up.

| | **Scores** | **Full Ranking** |
| --- | --- | --- |
| Titles with the same score | grouped, no order among them | each in its own place, or a Tier if you called them equal |
| Score Step | whole points only (every 1 / every 10) | fine, or human steps like every 0.5 / every 5 |
| Duels needed | about 30–40% fewer | about 1,000 for 200 titles |
| Changing best/worst, the Distribution or Custom's three scores later | costs **Refine Duels** (roughly 50–120) before the affected titles can be imported | free: the order is already complete |

The 10 point, 5 star and 3 smiley formats have only one Score Step, so both Sort Goals give the same scores there and Full Ranking only adds the order. On those formats Start picks Scores at any size.

## Keep My Scale

For when you already have a scoring scale and don't want it changed.

You pick the titles to score in the **Picker**: titles without a score, and titles whose score you no longer trust. Every other title with an AniList score is an **Anchor**, a fixed reference point whose score is never touched. Each picked title goes through Duels against Anchors only and gets the score of the Anchors it sits among. Its old score plays no part.

It is offered on Start when your list has at least 20 titles with a score, on at least 3 different scores.

### The Picker

- A wall of covers: every title on your list except Planning ones, with its score, release year and list status.
- Search, filter by list status, release year, genres and tags, and sort. Titles you picked stay picked when a filter hides them.
- **Add N without a score** picks every unscored title the filters show. **Pick all N shown** picks everything shown.
- The dock at the bottom shows how many titles you picked, how many Anchors and scores that leaves, and about how many Duels it takes. It won't start with fewer than 20 Anchors on 3 scores.
- The dock also asks what to do **when a title lands between two scores**:
  - **Ask me**: you get the **Closer-to prompt**, which of the two scores is it closer to. Fewer Duels, more questions.
  - **More Duels first**: the title meets up to four more Anchors of the two scores (**Deciding Duels**), and the prompt only comes if those don't settle it.

  One of the two is marked as recommended for your list, and your own choice is remembered for next time.
- Titles left unsettled when a Keep My Scale Ranking ends are offered again the next time you open the Picker.

![The Picker: a wall of covers with eight titles picked, filters on the left and the summary in a dock at the bottom](docs/screenshots/picker.png)
*The Picker: picked titles are ringed in blue. A picked title that already has a score reads `9 → ?`, since its score will be replaced.*

### How it differs from Scores and Full Ranking

- No Rough Sort, Board or Bands: Duels start straight away, always a picked title against an Anchor.
- Preview opens as soon as one title is settled, so you can import some scores without finishing the rest.
- The Ranking ends with its Import. Picked titles not yet settled can be picked again next time and start fresh, against Anchors that now include the ones just imported.

The exact rules for placing a title among the Anchors are in [ADR 0009](docs/adr/0009-score-new-titles-against-anchors.md), [ADR 0012](docs/adr/0012-keep-my-scale-a-split-on-a-score-is-not-asked.md) and [ADR 0013](docs/adr/0013-keep-my-scale-deciding-duels-before-the-closer-to-prompt.md).

![A Keep My Scale Duel: a picked title against an Anchor, with the Anchors by score in the sidebar](docs/screenshots/keep-my-scale.png)
*Keep My Scale: each Duel puts a picked title against an Anchor. The sidebar shows the Anchors by score and where the title can still land.*

## AniLyze

**AniLyze** (https://zennnne.github.io/aniduel/anilyze/) is a set of tools that read anyone's AniList list by name and tell them something about their taste. Open it from AniDuel!'s Start screen or menu, or straight from the link.

- **No login needed**, so you can look up a friend. Type a username once on the hub and each tool opens with it. If you are logged in to AniDuel!, your own name is filled in and your own private list still loads.
- **The page URL (`?user=<name>`) is the share link.** Each tool links to the others with the same name.
- **Nothing is saved.** Each tool reads the list fresh every time; a long list shows how many titles it has read so far.

### Top Studios

**Top Studios** (https://zennnne.github.io/aniduel/anilyze/studios/) shows which animation studios a user really likes. It used to live at `/aniduel/studios/`; old links still work and forward here.

- **Read from the list, not filled in by hand.** Each watched title is a **Vote** for its main studios, from your score against your own average. Unscored titles count only when you dropped (against), rewatched (for) or favourited them. Planning titles don't count.
- **Swings beat playing safe.** The **Studio Score** leans toward a studio's best titles, so a studio with some flops and some masterpieces ranks above one that is only ever fine. A small bonus goes to studios behind many works you loved, and each title of a long franchise weighs a little less, so one long series doesn't carry a studio on its own.
- **A few titles aren't enough.** A studio needs 6 titles to be ranked (fewer on a short list). Strong studios below that wait on the **Watchlist**.
- **Labels** say how a studio treats you: 💎 Elite, 🎲 Bold, 🛡️ Reliable or 💤 Meh, from its share of hits and flops, a long show counting for more than a short one. Open a studio to see the titles that lifted it most and the ones that held it back.

The scoring comes from a research prototype tuned with a group of friends ([research spec](docs/research/top-studio-score.md), [ADR 0015](docs/adr/0015-top-studios-a-separate-page-in-the-same-repo.md)).

![Top Studios: a label map of studio bubbles on the left, the ranked list with the top 3 as podium cards on the right](docs/screenshots/top-studios.png)
*Top Studios on the fake AniList: the label map (its four corners are the four Labels) beside the ranked list, with the Watchlist at the end. The "How sure is this?" card says when the result rests on little evidence.*

### Top Directors

**Top Directors** (https://zennnne.github.io/aniduel/anilyze/directors/) does the same for anime directors, with the same layout, Labels and Watchlist.

- **Who counts as a Director:** a Director, Chief Director or Series Director credit on the title, including credits for only some episodes. A credit for directing only the opening or ending doesn't count.
- **Same scoring, scaled down.** A person directs far fewer titles than a studio makes, so the **Director Score** asks for less: a Director needs 4 titles to be ranked (3 on a short list), and the Labels allow a wider margin.
- **Faces, not covers:** the top three show the Director's picture, and each Director links to their AniList page.
- **Slower than Top Studios.** It reads every title's staff credits, so a long list takes several seconds per 500 titles.

The numbers were picked with a favourite-director check on the same group of friends ([research spec](docs/research/top-director-score.md)).

## Development

Requires Node 22+.

```sh
npm install
npm run dev        # http://localhost:5173/aniduel/
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm test` | Run tests once (Vitest) |
| `npm run test:watch` | Tests in watch mode |
| `npm run lint` | oxlint |
| `npm run typecheck` | `tsc -b` |
| `npm run build` | Typecheck and build to `dist/` |
| `npm run preview` | Serve the built `dist/` |
| `npm run eval:catchup` | Holdout eval used to choose the Catch-up suggestion weights |
| `npm run eval:keep-my-scale` | Simulated-user eval of the Keep My Scale placement rules; run it before and after changing one |
| `npm run bench:replay` | What one answer costs as the Duel log grows; run it before and after a change to replay |
| `npm run parity:top-studios` | Checks the Top Studios scoring against the Python prototype on locally cached lists (needs Python; the caches are never committed) |

To see a screen without an AniList login, open `http://localhost:5173/aniduel/?fake-anilist`: the app signed in against a fake AniList with a fixed list (`src/dev/fakeSession.ts`). Dev server only, and every page load starts fresh. AniLyze and its tools take the same switch (`http://localhost:5173/aniduel/anilyze/?fake-anilist`, or a tool straight away with `http://localhost:5173/aniduel/anilyze/directors/?fake-anilist&user=Fake%20Zen`), and the links between the pages keep it.

Login uses AniList's OAuth implicit grant. Two AniList API clients are registered in `src/config.ts`: one for production (`https://zennnne.github.io/aniduel/`) and one for local dev (`http://localhost:5173/aniduel/`). The redirect URL must match exactly, so run the dev server on port 5173.

Every push runs CI (lint, test, build). Pushes to `main` also deploy `dist/` to GitHub Pages.

## Project layout

```
src/
  anilist/      AniList GraphQL gateway and types, and the fake AniList used by tests and `?fake-anilist`
  auth/         OAuth token handling, and the AniList session (token, Viewer, lists)
  pool/         Building the Pool, picking Anchors, and syncing with AniList
  ranking/      Ranking engine (replays the Duel log), Sort Goal, scoring, Sub-band split,
                Rough Sort from Scores, Keep My Scale, Refine Duel estimates, Preview
  catchup/      Catch-up suggestions, batches, Passed titles, starting era, exit offer
  import/       Import plan and state
  writes/       Write queue and rate limiter shared by Import (scores) and Catch-up (list statuses)
  persistence/  Saved progress, the Duel log store, the Ranking lifecycle, Backup files, the check that
                the browser's storage can be used, and what Keep My Scale remembers (unsettled
                titles, the "between two scores" choice)
  dev/          Dev-only fake AniList session (`?fake-anilist`)
  ui/           React screens (Start, Picker, Rough Sort, Board, Band choice, Duel, Split, Preview, Import, Catch-up)
  anilyze/      AniLyze: the hub, the list read and scoring every tool shares, and the shared tool page (`ui/`)
  studios/      Top Studios: its studio reads, its numbers, `loadTopStudios` and its page (`ui/`)
  directors/    Top Directors: its staff-credit reads, its numbers, `loadTopDirectors` and its page (`ui/`)
anilyze/        HTML entries of the hub and each tool, served at /aniduel/anilyze/…
studios/        The old Top Studios path, which only forwards to /aniduel/anilyze/studios/
scripts/        Catch-up holdout eval, Keep My Scale simulated-user eval, replay benchmark,
                Top Studios parity script and the Python prototype it checks against
docs/adr/       Architecture decision records
docs/research/  Research behind the Catch-up suggestions, Keep My Scale scoring, the Studio Score and the Director Score
```

Key design decisions:

- [ADR 0001](docs/adr/0001-duel-log-as-source-of-truth.md): the Duel log is the source of truth; the Ranking is rebuilt by replaying it.
- [ADR 0002](docs/adr/0002-bands-order-only-with-band-score-ranges.md): Bands decide order only; the Distribution decides scores.
- [ADR 0003](docs/adr/0003-calculate-scores-at-score-format-levels.md): scores are calculated at the user's Score Format levels.
- [ADR 0004](docs/adr/0004-no-router-on-github-pages.md): no client-side router; screens are driven by app state.
- [ADR 0005](docs/adr/0005-duel-log-is-never-rewritten.md): the Duel log is never rewritten.
- [ADR 0006](docs/adr/0006-split-oversized-bands-into-sub-bands.md): oversized Bands split into three Sub-bands.
- [ADR 0007](docs/adr/0007-sort-goal-scores-with-settings-in-the-duel-log.md): Sort Goal, Scores or Full Ranking (the default follows the Pool size and the Score Format), with scoring settings in the Duel log.
- [ADR 0008](docs/adr/0008-rough-sort-from-scores-as-one-event.md): Rough Sort from Scores is one event that carries every Band choice.
- [ADR 0009](docs/adr/0009-score-new-titles-against-anchors.md): Keep My Scale, a third Sort Goal that scores titles against fixed Anchors.
- [ADR 0010](docs/adr/0010-score-new-titles-ends-with-its-import.md): a Keep My Scale Ranking ends with its Import.
- [ADR 0011](docs/adr/0011-keep-my-scale-a-hand-picked-pool.md): Keep My Scale as the name of the third Sort Goal, and a Pool picked by hand.
- [ADR 0012](docs/adr/0012-keep-my-scale-a-split-on-a-score-is-not-asked.md): a title split on a score gets that score instead of the Closer-to prompt.
- [ADR 0013](docs/adr/0013-keep-my-scale-deciding-duels-before-the-closer-to-prompt.md): Deciding Duels before the Closer-to prompt, as the user's choice.
- [ADR 0014](docs/adr/0014-custom-distribution-at-three-fixed-points.md): the Custom Distribution, shaped by three Quartile scores at fixed points of the Ranking, not by Band score ranges.
- [ADR 0015](docs/adr/0015-top-studios-a-separate-page-in-the-same-repo.md): Top Studios is a separate page in the same repo, and its scoring is ported from the research prototype (v2.7 at first, v2.8 since 2026-11-04).
- [ADR 0016](docs/adr/0016-anilyze-a-hub-with-its-tools-under-anilyze.md): AniLyze, a hub page with its tools under `/aniduel/anilyze/`; the old Top Studios path forwards for good.
- [ADR 0017](docs/adr/0017-taste-card-png-made-in-the-browser.md): the Taste Card's PNG is made in the browser with html-to-image; AniList's pictures are read with CORS.
