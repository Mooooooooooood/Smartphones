# Answers for App Store Connect

Drafts. The owner gives the answers, because they are statements to Apple in the owner's name. What is marked *(owner)* can't be
answered from the code.

## App Privacy

| Question | Answer | Why |
|---|---|---|
| Do you or your partners collect data from this app? | **No**: "Data Not Collected" | The app makes no request to another address: `npm run check:ui` records every request on all its screens, and `npm run check:journey` on whole days of play. It has no account, no analytics, no ads and no other company's code that reports anything |
| Tracking, advertising identifier | No | Neither is in the app |
| Privacy policy | [`PRIVACY.md`](PRIVACY.md), in the app at `/privacy` | Needs a public address *(owner)* |

It stays true only as long as nothing is sent. A purchase through Apple needs a fresh look at this page.

## Age rating

| Part of the questionnaire | Answer | Why |
|---|---|---|
| Parental controls, age assurance | No | The game has nothing to lock |
| Web access, chat, user content, advertising | No | None of it exists. The hero's name stays on the device |
| Profanity, horror, alcohol, medical, sexual content, realistic violence, weapons | None | None of it exists |
| Cartoon or fantasy violence | None | A captured piece falls into small squares of its own colour. No weapon, no blood, nobody is hurt. Whoever sees a fight in it answers "Infrequent", which gives 9+ |
| Gambling, simulated gambling, contests | None | Nothing is staked and nothing can be lost. The capsule machine always gives a prize, never the same one twice, and shows no cards, wheels or reels |
| Loot boxes: random items for purchase | No | What comes out of a capsule is random, but no money reaches it: a token comes only from learning and winning, and there is nothing to buy. The odds stand on the machine all the same |

Expected result: 4+. Not in the Kids category: the game is for beginners of any age and makes no promise about children.

## Accessibility labels

Apple allows a label only when people can do everything common in the app that way. Four can be claimed on today's evidence.

| Label | Claim it? | Evidence |
|---|---|---|
| Dark Interface | Yes | The interface is always light text on dark |
| Sufficient Contrast | Yes | `npm run check:ui`: at least 4.5 to 1 for text and 3 to 1 for large text on every screen, by day and by night |
| Differentiate Without Color Alone | Yes | Marks on the board differ in shape, results have a sign and a word |
| Reduced Motion | Yes | With the setting on, everything stands still and nothing is missing; the iPhone test plays that way |
| Larger Text | After a look at a real iPhone | `npm run check:text`, `check:plain` and `check:between`: every screen up to 200 %, in pixel letters and in plain ones, without cut or covered text, in a desktop browser |
| VoiceOver | Not yet | Every square and button has a name, Apple's own audit ran in the Simulator, and `check:voice` plays lessons, a puzzle and a whole match by names alone. Nobody has done that yet with VoiceOver on a phone |
| Voice Control | Not yet | Names are there, nobody has tried it |
| Captions, Audio Descriptions | Don't apply | There is no video and no speech |

## The rest

| Question | Answer |
|---|---|
| Encryption | Only what the system brings. `ITSAppUsesNonExemptEncryption` is set to no, so App Store Connect doesn't ask |
| Content of others | Yes, with the rights to it: puzzle positions from an open collection in the public domain, the typeface Jersey (SIL Open Font License), chess rules from chess.js (BSD License) |
| Sign-in for the review | Not needed. Contact for the reviewer *(owner)* |
| Trader status in the European Union, tax and bank forms, copyright line | *(owner)* |
