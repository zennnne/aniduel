# Taste Card research

The numbers and rules Taste Card (spec #106, ticket #107) needs, measured on real AniList lists, and what each tested list's card would say.

Status: measured on 2026-12-12 with `scripts/taste-card/` (Python, research only; the TypeScript load function is the source, as #106 says). The owner asked for the work to be finished and merged; every number below is set and can be changed by the owner. Decisions that change #106 are listed in §12 and written into #106.

## 1. The lists

- **Owner** (`zennnne`): 1,005 entries, 781 counted titles in 590 Franchises.
- **F1-F10**: 10 people the owner follows, a seeded random pick among the 66 followed lists with 50+ anime (AniList's `following` query). 97 to 652 counted titles.
- **R1-R24**: near-random public lists: a random 3-letter user-name search, one user picked from the results. R1-R14 needed 50+ anime, R15-R24 300+ (the first 14 were mostly thin: 6 had no usable scores). 0 to 633 counted titles.
- Read with `fetch.py` into `list_<key>.json` next to it, gitignored like the other research caches. Names stay in the caches (`users.json`); this doc uses the labels only.
- **Counted title**: watched (any status but Planning), scored, with an AniList `meanScore`. **Franchise**: SEQUEL/PREQUEL chains among the counted titles; each of a Franchise's n titles weighs 1/n.

**The list read (for #108).** One flat `MediaListCollection` query with every field the spec names (`meanScore popularity genres format source`, tags with rank, category, `isAdult` and spoiler flags, relations, `staff(sort:[RELEVANCE], perPage:25)`) **holds at 500 entries per chunk**: the owner's 1,005 entries came back in 3 chunks in about 7 s, the largest list (2,468 entries) in 5 chunks in 12 s, no errors. No smaller chunks needed.

## 2. Expectation

Franchise-weighted straight line of the user's score (0-100) on AniList's `meanScore`, per list. It works on strict and generous lists alike: slopes 0.6 to 2.0, R² 0.08 to 0.68.

| List | Counted | Slope | R² | Mean score minus AniList |
|---|---|---|---|---|
| owner (strict) | 781 | 1.74 | 0.42 | -15.6 |
| F10 (strictest) | 360 | 1.58 | 0.33 | -19.5 |
| R18 (generous) | 530 | 0.94 | 0.27 | +16.0 |
| R13 (generous, 4 distinct scores) | 240 | 0.62 | 0.23 | +14.9 |
| R24 (low fit) | 503 | 0.65 | 0.08 | +0.3 |

Odd lists, and the rule they set:

- **R5 scored all 77 titles 10, R7 used two values.** The line is flat and every Gap is noise. **A list needs at least 3 distinct scores**, or it gets the too-few-scored failure (no card).
- R13 uses 4 distinct scores (5-point stars, about); it still works.
- R6 (73 titles) has R² 0.01: its scores don't follow AniList at all, so Gaps are almost its raw scores. Fine; the score-more line shows anyway.
- With a slope near 2 (R23), Expectation can leave 0-100 for titles far from the user's usual range. Harmless for Gaps; don't show Expectation as a number.

## 3. The chance test (one rule for tags, crew and Best fit)

A group's (a tag's, a person's, a format's) value is the Franchise-weighted mean Gap of its titles. Its **z** divides that by its standard error, with the Franchise as the unit: the sd of the user's Franchise mean Gaps, times sqrt(sum of the Franchise weights squared) / (sum of weights). Checked against Gaps shuffled across Franchises (20 shuffles per list, `noise_tags.py`), on the 20 lists with 150+ counted titles:

| Min Franchises | \|z\| | Groups passing per list (median) | Passing by chance (mean) | Share that is chance |
|---|---|---|---|---|
| 4 | 2.5 | 5 | 1.94 | 21% |
| 6 | 2.5 | 4 | 1.44 | 17% |
| **8** | **2.5** | **3** | **1.09** | **14%** |
| 10 | 2.5 | 3 | 0.90 | 12% |
| 8 | 3.0 | 2 | 0.25 | 6% |
| 10 | 3.0 | 2 | 0.19 | 5% |

## 4. Taste beyond expectation

- **Tag rank 60**, not a spoiler (kept from #106).
- **At least 8 Franchises and \|z\| >= 2.5.** At 4 (the prototype's first try) the owner got flukes like Rescue (4 Franchises) and Exiled (5); 8 removes them. 10, which the prototype then tried, gains little (12% chance hits against 14%) and leaves 2 more lists with no box. z 3.0 would cut chance hits to 6% but leave 14 of 29 cards with no Taste box instead of 8.
- **Rank the passing ones by mean Gap**, up to 3 per side. Ranking by z (as #106 says) puts the broadest tags first: the owner's above side became Slice of Life, Female Protagonist, Cute Girls Doing Cute Things. Ranking by mean among those that passed gives Denpa, Yuri, Animals. Rare tags can't win, because of the 8-Franchise floor.
- **Blocklist** (never on a card, either side): every `isAdult` tag and the Sexual Content category; sensitive tags Rape, Sexual Abuse, Child Abuse, Domestic Abuse, Suicide, Self-Harm, Incest, Torture, Drugs, Prostitution, Nudity, Ero Guro, Slavery, Terrorism, Genocide, Cannibalism; Technical tags that aren't about the story (Advertisement, No Dialogue, Graduation Project, Mixed Media, Vertical Video, Puppetry, Stop Motion, Flash, Rotoscoping, Achromatic, Full CGI, CGI, POV, Non-fiction, Anthology, 4-koma); the genre Hentai; and the Cast-Main Cast tags about who is on screen (Female Protagonist, Male Protagonist, Primarily Female/Male/Teen/Adult/Child Cast), which otherwise filled the box on most big lists. No blocked tag reaches any tested card. A title with the Hentai genre is never named on a card either (Signature, Guilty pleasures, Least liked hit); one tested Signature was.
- **Always-below tags** (left off the below side only; the above side still shows them): Female Harem, Medieval, Anti-Hero, Magic, Death Game, Shounen, Isekai, Cohabitation, Maids, Steampunk. Rule: mean Gap negative on 65%+ of the lists that have the tag on 8+ Franchises and z <= -2 on 25%+, or negative on 85%+ (`always_below.py`). Action (60% negative) and Super Power (70%, z <= -2 on 20%) stay. Shounen still shows above for the one shounen fan (R21).
- Result: the box shows on 20 of 27 cards; no tag is on more than 2 cards' above side or 3 cards' below side (Demons, Ecchi).

## 5. Favourite crew

- Roles: **Director** (Top Directors' Director rule), **Music**, and **Series Composition** (writer), each with the OP/ED exclusion. Writers gave one card a crew it would otherwise lack (R24) and one more name on another.
- **At least 4 Franchises and z >= 2.5**, top 3, one role per person (the stronger). Chance hits (`noise_crew.py`): 11% at z 2.5, 31% at z 2.0, 3% at z 3.0 (10 names in total on 20 lists).
- Result: crew on 10 of 27 cards. Repeats: Naoko Yamada on 3, Hisaishi, Miyazaki, Ikuhara on 2. It's the box most often left off, as the spec expected.

## 6. Versus the hype

- **Ratio** = the slope of the user's score on log10(popularity) divided by the slope of their Expectation on it (Expectation's slope = the Expectation slope times AniList's own slope), Franchise-weighted. 1 = popularity moves the user exactly as it moves AniList; 0 = not at all; below 0 = they score the popular ones lower.
- **Needs 100 Franchises.** On the owner's list cut to 150 counted titles the label was right 6 times in 10, at 80 titles 0 in 10 (§10). Lists below that get no hype box (6 of 27).
- **Labels** (one more than #106: ratio near 1 was "Middle of the road" for 14 of 27 cards):
  - below -0.3: **Against the grain**
  - -0.3 to 0.5: **Hype-proof** (owner -0.2)
  - 0.5 to 0.85: **Middle of the road**
  - 0.85 to 1.15: **Follows the crowd** ("Your scores rise with a show's popularity, as AniList's do"), new
  - 1.15 and up: **Rides the hype**
  - Spread on the 21 cards with the box: 7 Hype-proof (mostly the owner and people they follow), 4 Middle, 7 Follows the crowd, 3 Rides the hype, 0 Against the grain (one short list was).
- **Meter**: position = (1.5 - ratio) / 2, clamped to 0 (Follows the crowd) .. 1 (Own taste).
- **Least liked hit**: lowest Gap among titles with **popularity >= 150,000**. Every card with the box has one; no title is on more than 2 cards (Death Note, Elfen Lied, BANANA FISH, I Want to Eat Your Pancreas).

## 7. Style

- **Signature**: largest Gap among titles in the user's own **top quarter** of scores. No title on more than 2 cards.
- **Scoring** (Franchise-weighted mean score minus AniList's mean on the same titles): **<= -12** Strict, well below the crowd (3 cards); **-12 to -5** A bit stricter (5); **-5 to +3** In line (8); **+3 to +10** A bit kinder (9); **>= +10** Generous, well above (2). Measured against AniList's mean, as #106 decided: the random lists spread from -8.6 to +16.
- **Decides fast**: drops of shows longer than 4 episodes; **needs 5 drops**; the episode by which 75% of them happened (episode 0 counts as 1). Bands: 1-3 **Decides fast** "Drops by episode N" (5 cards); 4-6 **Gives it time** "Drops around episode N" (6); **7 and later: Holds on long** "Drops after episode N" (7), new, because "Rarely drops a show" was false for a list with 118 drops by episode 8; fewer than 5 drops **Sees it through** "Rarely drops a show"; no drops **Sees it through** "Finished everything" (9 together).
- **Guilty pleasures**: AniList `meanScore` under 70 and in the user's **own top quarter** (not top 10%: that left 13 of 29 lists with none, the owner included), largest Gap first, **at most 3**, one per Franchise, never the Signature itself (it was the top Guilty pleasure on 10 cards). The generous scorer (R18) has a pool of 29 and shows 3. 21 of 27 cards have one; "None: you skip what the crowd skips" on 6.
- **Best fit**: format (TV, short, movie, OVA, web) and source (for those formats) groups, **8 Franchises, z >= 2.5**, best one or two. Only 3 of 27 cards get it (Movies twice, Originals twice), which is what the spec wanted from a line shown only when it stands out.

## 8. Title

"The" + lead word + noun, as #106 says, with these changes:

- **Lead word**: from the hype label (Hype-proof → Hype-Proof, Against the grain → Against-the-Grain, Rides the hype → Crowd-Riding); for Middle of the road, Follows the crowd or no box: from Scoring's two outer bands (Hard-to-Please, Big-Hearted); then Decides fast (Quick-Draw for episodes 1-3, Never-Quit for Sees it through); else Steady.
- **Noun**: the clearest (largest z, not largest Gap: crew Gaps of +15 to +25 would always beat tags at +5 to +9) of Favourite crew (Auteur Chaser, Soundtrack Devotee, Story Loyalist by the most common role), the top Taste-above tag with a family, and Best fit. When none passed, the Title may lean on the tag families at a looser bar (z >= 1.5, 8 Franchises), never shown as a chip; this cut "Watcher" from 12 cards to 2.
- **Families** (new ones marked *): Comfy Soul, Hopeless Romantic, *Oddity Collector* (Denpa, Surreal Comedy, Avant Garde, Meta, Episodic), Mind-Game Addict (+ Detective, Crime), *Deep Thinker* (Philosophy, Economics, Politics), *History Buff* (Historical, Foreign, War, Samurai, Military), *Found-Family Softie* (Found Family, Family Life, Orphan, Teacher, Coming of Age), Tearjerker Seeker, Laugh Hunter, Battle Junkie (+ Super Power, Ninja, Swordplay), *Saturday-Morning Kid* (Kids, Kaiju, Henshin, Superhero), Mecha Pilot (Mecha, Robots), *Future Dreamer* (Sci-Fi, Space, Cyberpunk, AI, Post-Apocalyptic, Dystopian), Underdog Cheerer, World Wanderer, Dread Seeker, Stage Lover, *Grown-Up Viewer* (Seinen, Work). Full lists and half-sentences in `card.py` (`FAMILIES`).
- **Spread on 27 cards**: 23 different Titles, none on more than 2 cards. Lead: Hype-Proof 7, Never-Quit 6, Steady 5, Quick-Draw 4, Crowd-Riding 3, Big-Hearted 2. Noun: Comfy Soul 5, Oddity Collector 4, Auteur Chaser 2, Big-Screen Buff 2, Deep Thinker 2, Watcher 2, the rest 1 each. Taste Explorer (no family) 1.
- The owner's Title is now **The Hype-Proof Big-Screen Buff** (Movies is the clearest result, z above both directors). "Auteur Chaser" would need crew to win ties; the owner can choose that rule instead.

## 9. Taste Match

- Part 1: Franchise-weighted correlation of the two users' Gaps on shared titles (needs 5 shared Franchises). Part 2: correlation of the two users' mean Gaps over genres and tags both have on 4+ Franchises (needs 10 in common). **Weight of part 1 = shared Franchises / (shared + 30).** All 351 pairs among the 27 cards got a %.
- **To %**: straight lines through (r, %) = (-0.3, 5) (-0.1, 30) (0, 45) (0.15, 62) (0.3, 78) (0.6, 93) (1, 100). On the 351 pairs: 10th percentile 18%, median 48%, 90th 73%, best 92% (owner and F10). Pairs of the owner and followed lists: median 63%; pairs of random lists: median 43%.
- **Checks**: the owner against a copy with every score +1.5 gives 100%; ×0.6 + 3 gives 100%; ±1 point of random noise gives 97%.
- **Disagree most**: the shared title with the largest difference of Gaps (owner vs F9: Devilman Crybaby, which F9 liked).

## 10. The 20-title cut and the about-150 line

The owner's list cut to n counted titles, 10 random cuts each (`cutdown.py`); "agrees" = shares at least one chip or name with the full card:

| Counted | Taste box shown | Above agrees | Chips wrong side or noise | Crew | Hype label right | Scoring right | Title right |
|---|---|---|---|---|---|---|---|
| 20 | 0 | 0 | 0/0 | 0 | 0 | 8 | 0 |
| 50 | 1 | 0 | 0/1 | 0 | 0 | 9 | 0 |
| 80 | 4 | 0 | 1/5 | 0 | 0 | 9 | 0 |
| 150 | 9 | 2 | 2/24 | 0 | 6 | 10 | 0 |
| 300 | 10 | 5 | 3/56 | 1 | 10 | 10 | 1 |
| 500 | 10 | 8 | 0/60 | 5 | 9 | 10 | 3 |

- **20 stays** the minimum for a card: Scoring is right 8 times in 10 at 20 titles, and Top 3, Signature, Scoring, Decides fast and Guilty pleasures work from there. Every box is left off, which the layout already handles. A followed list (F1) cut the same way gives the same picture.
- **150 stays** the score-more line: below it the boxes are mostly empty or wrong; at 150 the Taste box shows on 9 cuts in 10 with 1 chip in 12 wrong, and the hype label is right 6 in 10. 7 of 27 tested cards show the line.

## 11. Every tested card

F = followed by the owner, R = near-random. Chips, names and titles are AniList's public data; nobody's card is published.

- **owner** (781 counted): **The Hype-Proof Big-Screen Buff** (Hype doesn't sway your scores; movies bring out your best scores.). Taste: above Denpa, Yuri, Animals; below Monster Boy, Dungeon, Body Horror. Crew: Kunihiko Ikuhara (director), Naoko Yamada (director). Hype: Hype-proof, least liked hit Devilman Crybaby. Signature: SSSS.GRIDMAN; Scoring: Strict, well below the crowd; Decides fast: Drops by episode 3. Guilty: Sagrada Reset, Air. Best fit: Movies & Originals.
- **F1** (652 counted): **The Quick-Draw Auteur Chaser** (You know in a few episodes; the directors you trust do.). Taste: above -; below Boys' Love, Ensemble Cast. Crew: Joe Hisaishi (music), Hayao Miyazaki (director). Hype: Follows the crowd, least liked hit BANANA FISH. Signature: JoJo's Bizarre Adventure (TV); Scoring: A bit stricter than the crowd; Decides fast: Drops by episode 2. Guilty: Agent Aika, Big Order, AIKa: Special TRIAL.
- **F2** (278 counted): **The Never-Quit Mecha Pilot** (You see almost everything through; big robots win you over.). Taste: above -; below Monster Girl, Kuudere. Hype: Middle of the road, least liked hit Elfen Lied. Signature: Toradora!; Scoring: In line with the crowd; Sees it through: Finished everything. Guilty: Akatsuki no Requiem, DON'T TOY WITH ME, MISS NAGATORO.
- **F3** (599 counted): **The Hype-Proof Big-Screen Buff** (Hype doesn't sway your scores; movies bring out your best scores.). Taste: above Psychological; below Age Regression, Ecchi, Mecha. Crew: Joe Hisaishi (music), Hayao Miyazaki (director), Masaaki Yuasa (director). Hype: Hype-proof, least liked hit Your lie in April. Signature: Detarame na Sekai no Melodrama; Scoring: Strict, well below the crowd; Gives it time: Drops around episode 4. Guilty: FLCL Alternative, SHe, 00:08. Best fit: Movies.
- **F4** (97 counted): **The Never-Quit Comfy Soul** (You see almost everything through; the cosy, gentle ones win you over.). Taste: above -; below Horror. Signature: Citrus; Scoring: A bit kinder than the crowd; Sees it through: Rarely drops a show. Guilty: Kanamewo, Ao-chan Can't Study!, One Piece: Defeat the Pirate Ganzack!. _score-more line_.
- **F5** (565 counted): **The Hype-Proof Comfy Soul** (Hype doesn't sway your scores; the cosy, gentle ones win you over.). Taste: above Writing, Outdoor Activities, Cute Girls Doing Cute Things; below Martial Arts, Super Power, Demons. Hype: Hype-proof, least liked hit Dr. STONE: STONE WARS. Signature: Tamayura: Hitotose; Scoring: A bit stricter than the crowd; Gives it time: Drops around episode 5. Guilty: ZatsuTabi -That's Journey-, The Day I Became a God, Wash It All Away.
- **F6** (149 counted): **The Never-Quit Oddity Collector** (You see almost everything through; the strange ones win you over.). Taste: above -; below Revenge. Hype: Follows the crowd, least liked hit Fullmetal Alchemist: Brotherhood. Signature: Darker than Black: Beneath Cherry Blossoms in Full Bloom; Scoring: A bit kinder than the crowd; Sees it through: Rarely drops a show. Guilty: HANEBADO!, Black★Rock Shooter. _score-more line_.
- **F7** (560 counted): **The Hype-Proof Oddity Collector** (Hype doesn't sway your scores; the strange ones win you over.). Taste: above Lost Civilization, Surreal Comedy, Episodic; below Cultivation, Battle Royale, Crime. Crew: Satoru Kousaki (music), Akiyuki Shinbou (director), Fuyashi Tou (writer). Hype: Hype-proof, least liked hit The Promised Neverland. Signature: Aharen-san wa Hakarenai; Scoring: In line with the crowd; Gives it time: Drops around episode 4. Guilty: SHIROBAKO: Gekichuugeki Animation, Turkey! Time to Strike, Momokuri.
- **F8** (393 counted): **The Hype-Proof Comfy Soul** (Hype doesn't sway your scores; the cosy, gentle ones win you over.). Taste: above Coastal, Iyashikei, Seinen; below Curses, Kemonomimi, Demons. Hype: Hype-proof, least liked hit Arifureta: From Commonplace to World's Strongest. Signature: Slow Loop; Scoring: In line with the crowd; Holds on long: Drops after episode 7. Guilty: One Room SECOND SEASON, Corpse Party, Flower and Asura.
- **F9** (488 counted): **The Hype-Proof Hopeless Romantic** (Hype doesn't sway your scores; love stories land with you.). Taste: above Yuri, LGBTQ+ Themes; below Ecchi, Body Horror, Amnesia. Crew: Naoko Yamada (director), Kunihiko Ikuhara (director), Isao Takahata (director). Hype: Hype-proof, least liked hit I Want to Eat Your Pancreas. Signature: Revue Starlight; Scoring: A bit stricter than the crowd; Sees it through: Finished everything. Guilty: Yurikuma Arashi, Baja's Studio. Best fit: Originals.
- **F10** (360 counted): **The Hype-Proof Oddity Collector** (Hype doesn't sway your scores; the strange ones win you over.). Taste: above Cyberpunk, Denpa, LGBTQ+ Themes; below Monster Girl, Demons, Swordplay. Crew: Kensuke Ushio (music), Naoko Yamada (director), Shingo Natsume (director). Hype: Hype-proof, least liked hit I Want to Eat Your Pancreas. Signature: SSSS.GRIDMAN; Scoring: Strict, well below the crowd; Gives it time: Drops around episode 5. Guilty: Boogiepop and Others.
- **R1** (49 counted): **The Quick-Draw Watcher** (You know in a few episodes.). Signature: BLUE LOCK; Scoring: A bit stricter than the crowd; Decides fast: Drops by episode 1. Guilty: none. _score-more line_.
- **R2** (199 counted): **The Steady History Buff** (The past pulls you in.). Taste: above -; below Thriller, Mystery. Hype: Middle of the road, least liked hit Tokyo Ghoul √A. Signature: Yu-Gi-Oh!; Scoring: A bit stricter than the crowd; Holds on long: Drops after episode 17. Guilty: none.
- **R3**: no card (no counted titles).
- **R4**: no card (no counted titles).
- **R5**: no card (77 counted titles, only 1 distinct score(s)).
- **R6** (73 counted): **The Never-Quit Watcher** (You see almost everything through.). Signature: Meiji Tokyo Renka; Scoring: A bit kinder than the crowd; Sees it through: Finished everything. Guilty: none. _score-more line_.
- **R7**: no card (57 counted titles, only 2 distinct score(s)).
- **R8** (80 counted): **The Quick-Draw Deep Thinker** (You know in a few episodes; the shows with big ideas score big.). Signature: BAKI; Scoring: In line with the crowd; Decides fast: Drops by episode 1. Guilty: Blade Runner: Black Out 2022. _score-more line_.
- **R9**: no card (no counted titles).
- **R10**: no card (no counted titles).
- **R11** (192 counted): **The Never-Quit Found-Family Softie** (You see almost everything through; stories about family hit home.). Hype: Follows the crowd, least liked hit Death Note. Signature: The Future Diary: Redial; Scoring: A bit kinder than the crowd; Sees it through: Finished everything. Guilty: DARLING in the FRANXX, Cross Road.
- **R12**: no card (11 counted titles).
- **R13** (240 counted): **The Big-Hearted Comfy Soul** (You give shows the benefit of the doubt; the cosy, gentle ones win you over.). Taste: above Animals; below Ecchi, Surreal Comedy. Hype: Middle of the road, least liked hit Death Note. Signature: Sword Art Online II; Scoring: Generous, well above the crowd; Sees it through: Rarely drops a show. Guilty: My Deer Friend Nokotan.
- **R14** (78 counted): **The Steady Comfy Soul** (The cosy, gentle ones win you over.). Signature: Love After World Domination; Scoring: In line with the crowd; Holds on long: Drops after episode 10. Guilty: Pop Team Epic. _score-more line_.
- **R15**: no card (4 counted titles).
- **R16** (466 counted): **The Steady Deep Thinker** (The shows with big ideas score big.). Taste: above -; below Chuunibyou, Kemonomimi. Hype: Follows the crowd, least liked hit The Rising of the Shield Hero. Signature: Tsuredure Children; Scoring: In line with the crowd; Holds on long: Drops around episode 7. Guilty: none.
- **R17** (217 counted): **The Quick-Draw Saturday-Morning Kid** (You know in a few episodes; the shows made for kids still land with you.). Taste: above Kids; below -. Hype: Follows the crowd, least liked hit SK8 the Infinity. Signature: Battle B-Daman; Scoring: A bit kinder than the crowd; Decides fast: Drops by episode 2. Guilty: Digimon Adventure:, Inazuma Eleven: The Seal of Orion, Accel World.
- **R18** (530 counted): **The Big-Hearted Grown-Up Viewer** (You give shows the benefit of the doubt; stories about adult life land with you.). Taste: above Work; below Psychosexual, Fugitive, Thriller. Hype: Middle of the road, least liked hit Attack on Titan Season 2. Signature: Tawawa on Monday; Scoring: Generous, well above the crowd; Holds on long: Drops after episode 7. Guilty: Angel's 3Piece!, And you thought there is never a girl online?, Brynhildr in the Darkness.
- **R19** (245 counted): **The Crowd-Riding Taste Explorer** (You enjoy what everyone's watching; you like what you like.). Hype: Rides the hype, least liked hit Wise Man’s Grandchild. Signature: Oreimo 2 (ONA); Scoring: A bit kinder than the crowd; Gives it time: Drops around episode 4. Guilty: Tokyo Ghoul √A, Infinite Stratos 2, God Eater.
- **R20** (382 counted): **The Steady Soundtrack Devotee** (The music leads you.). Crew: Masato Kouda (music). Hype: Follows the crowd, least liked hit Spirited Away. Signature: Fate/Zero; Scoring: In line with the crowd; Holds on long: Drops after episode 10. Guilty: Danganronpa 3: The End of Hope’s Peak High School - Future Arc, Hentai Prince & the Stony Cat, Lord Marksman and Vanadis.
- **R21** (633 counted): **The Crowd-Riding Battle Junkie** (You enjoy what everyone's watching; a good fight wins you over.). Taste: above Ninja, Super Power, Shounen; below LGBTQ+ Themes, Shoujo, Cute Girls Doing Cute Things. Crew: Toshio Masuda (music), Hayato Date (director), Yasuharu Takanashi (music). Hype: Rides the hype, least liked hit Into the Forest of Fireflies' Light. Signature: 11eyes; Scoring: A bit kinder than the crowd; Sees it through: Rarely drops a show. Guilty: My First Girlfriend is a Gal, Suppose a Kid from the Last Dungeon Boonies moved to a starter town?, My First Girlfriend is a Gal OVA.
- **R22** (342 counted): **The Steady Auteur Chaser** (The directors you trust do.). Taste: above Super Power; below Animals. Crew: Kenji Nagasaki (director). Hype: Follows the crowd, least liked hit Welcome to Demon School! Iruma-kun. Signature: My Hero Academia Season 4; Scoring: A bit kinder than the crowd; Gives it time: Drops around episode 6. Guilty: none.
- **R23** (98 counted): **The Never-Quit Oddity Collector** (You see almost everything through; the strange ones win you over.). Taste: above -; below Romance, Heterosexual. Signature: Devilman: The Demon Bird; Scoring: A bit kinder than the crowd; Sees it through: Finished everything. Guilty: none. _score-more line_.
- **R24** (503 counted): **The Crowd-Riding Story Loyalist** (You enjoy what everyone's watching; the writers you trust do.). Taste: above -; below Idol, Robots, Witch. Crew: Makoto Uezu (writer). Hype: Rides the hype, least liked hit Paprika. Signature: School Days (TV); Scoring: In line with the crowd; Holds on long: Drops after episode 7. Guilty: Bludgeoning Angel Dokuro-chan, Black Rock Shooter, Kakushite! Makina-san!.

**Same for most lists?** Nothing. The most common values: Scoring "A bit kinder than the crowd" 9 of 27, Sees it through 9 of 27 (two wordings), Hype-proof and Follows the crowd 7 each, Title noun Comfy Soul 5. No tag, crew name, hit or Signature is on more than 3 cards.

## 12. What changes in #106

Written into #106 the same day:

1. Taste: 8 Franchises, |z| >= 2.5, ranked by mean Gap among those that pass (not by z); Cast-Main Cast "who is on screen" tags blocked; the blocklist and always-below list above.
2. Crew adds Series Composition (Story Loyalist); 4 Franchises, z >= 2.5.
3. Hype: needs 100 Franchises; a fifth label, Follows the crowd; band edges -0.3 / 0.5 / 0.85 / 1.15; hit floor 150,000.
4. Guilty pleasures: own top quarter (not 10%), one per Franchise, never the Signature.
5. Decides fast: needs 5 drops of shows over 4 episodes; a new band, Holds on long, from episode 7.
6. A list needs 3 distinct scores; no adult (Hentai-genre) title is ever named on a card.
7. Title: noun by z; looser bar for the noun only; new families.
8. Taste Match weighting and % mapping as §9.

## Re-running

```
cd scripts/taste-card
python3 -I fetch.py owner zennnne && python3 -I fetch.py following zennnne 10 && python3 -I fetch.py random 14 && python3 -I fetch.py random 10 300 15
python3 -I analyze.py      # every card, and how often each word fires
python3 -I expectation.py; python3 -I noise_tags.py; python3 -I noise_crew.py; python3 -I always_below.py; python3 -I cutdown.py owner; python3 -I match.py
```
Fresh reads pick other near-random users (AniList's search results move), so the counts will differ a little.
