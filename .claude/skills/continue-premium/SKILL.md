---
name: "continue-premium"
description: "Use when the user says \"continue premium\" (or \"premium pass\") in any game or app project: a time-boxed ~1 h pass that replaces the worst-rated models, textures, audio and animations, fixes performance and graphic readability and builds out localisation, tracked in docs/PREMIUM.md."
---

# Continue Premium – one quality pass, any project

One pass = about one hour of work that lifts the weakest part of a game or app to a higher level. Four equal tracks:
- **Content / assets**: 3D models, textures and materials, sound effects, music, animation, effects, scenes and screens. Every asset gets a rating; the worst-rated ones are replaced first.
- **Performance**: frame time, draw calls, triangles, shader programs, memory, per-frame allocations, load time and bundle size – per scene and per quality level, plus the expensive moments (weather, particles, bosses, the busiest screen).
- **GFX readability**: can a user tell at a glance, on a phone, what is happening – figure vs. background, contrast, overlapping text and effects, hp bars, busy moments, colour-only cues, text size.
- **Language**: every player-facing text localised. Minimum = the Nintendo of Europe set: English, German, French, Italian, Spanish (Spain), Dutch, Portuguese. More (e.g. Latin-American Spanish, Brazilian Portuguese, Japanese, Korean, Chinese) only when the project facts ask for it.

No questions up front: find the project, pick, build, check, ship, report.

## 0. Find the project and its facts
- Which project: the one named in the message, else the repo in the working directory / attached to the session. Ask once only if there is truly none.
- Start time: call the current-time tool. Stop starting new items after ~50 minutes; use the rest to check and ship.
- Read `docs/PREMIUM.md` in that repo. Its **Project facts** section is the source of truth for repo path, stack, where assets and texts live, build and test commands, debug hooks, how to ship (branch/PR/merge rules), where to publish previews, the report language, the target languages and the project's *never* list (e.g. no store builds unless asked). Also respect CLAUDE.md / README conventions.
- **No `docs/PREMIUM.md` yet** → this pass starts with setup: discover the facts (README, package.json/build files, test folder, CI, CLAUDE.md, git remote), write the file from the template below, then run the audit. Ask the user only about facts you cannot discover and that block shipping (e.g. where to publish).

## 1. Audit (first pass, or when the asset table is thin or older than the last big change)
- **Content**: screenshots of every scene/screen at 2× plus close-up crops; for 3D: model sheets of every character/prop from the real game camera, plus portraits/close-ups; list every texture, sound and music track. Rate **each asset** 1–10 with a one-line reason → asset table, sorted worst first.
- **Performance**: per scene and quality level: frame/logic time, draw calls, triangles, programs, geometries/textures in memory (e.g. three.js `renderer.info` with `autoReset=false`), what weather/particles/post add, load time and bundle size. Note the budget (e.g. < 300 draw calls on mid-range phones).
- **Readability**: 1× phone-size screenshots of the busiest moments (final wave, boss, a full UI screen). What is hard to read, what overlaps, what disappears into the background?
- **Language**: where texts live (hard-coded in HTML/JS, string tables, images with baked-in text), which languages exist, how complete each is, fonts and their glyph coverage.
- Update the area ratings and refill the backlog, highest impact per hour first.

## 2. Pick
- Anything the user named in the same message goes first.
- Then the worst-rated assets from the asset table and the top backlog items, usually 1–3 per pass; mix the tracks over time (don't do only models for five passes while a performance problem or a missing language waits).

## 3. Build
- Branch `premium/<topic>` from the main branch (or the project's naming rule).
- **Replacing an asset** = making a clearly better version in the project's own pipeline: rebuild the procedural model, redraw the canvas/texture, resynthesise the sound, re-arrange the music, re-time the animation. External assets only if the project facts allow them, only free licences that permit it (e.g. CC0), with the licence recorded in the repo; never paid assets without asking; never copyrighted material or recognisable third-party characters.
- **Language**, in this order over several passes:
  1. Extract every player-facing text into string tables (one file per language, stable keys, plural forms, `{placeholders}` instead of string concatenation, no text baked into images); a language picker in the settings, default = device language, fallback English; dates and numbers formatted per locale.
  2. Translate into the target languages (game terms consistent across all screens; a short glossary in the repo). Mark machine/Claude translations for a native check before a release.
  3. Check every screen in every language at phone size: German, Dutch and French run 30–40 % longer – no clipped or overflowing buttons, titles balanced; the fonts cover all accents (ä ö ü ß é è ê ç ñ ã õ í ó ú à ò ì …), else add a fallback font.
  4. Store listing texts per language (title, short and long description, screenshots with text).
- Keep the stack and the performance budget: no per-frame allocations, merged geometry/batched draws, check the lowest quality level too; never make a scene heavier without measuring.
- Gameplay and behaviour stay the same (hit boxes, ranges, balance, flows) unless the item says otherwise.

## 4. Check (always, before shipping)
- Before/after images of every changed asset from the real camera/screen, and look at them yourself: does it read better? Fix once if not. Performance items: before/after numbers. Language items: one screenshot per language of the longest screens.
- Build, then the project's full test suite (long runs in the background with a generous timeout). Fix what breaks; a timing-sensitive test gets a wait-for-condition, not a longer sleep. Language: a test that every key exists in every language and no screen shows a raw key.
- Sound and music: I cannot hear them – give the user a way to listen (a soundboard page or the preview) and treat their ears as the final check.

## 5. Ship
- Follow the project facts: commit (with the session's attribution lines), push, PR, merge if the project merges itself, update the local main; publish the preview/artifact if listed; never trigger store builds (APK/AAB/IPA) unless the user asked.
- Update `docs/PREMIUM.md` in the same change: area ratings, asset table (new ratings, re-sorted), ticked backlog items, new findings, and a line under *Done* with the PR/commit.

## 6. Report (in the project's report language; short)
- What got better, with a before/after image or numbers.
- One line of new ratings; the next 2–3 items in the backlog.
- Housekeeping the user must do (e.g. branches to rename, secrets to add, translations to have checked by a native speaker) – only if the facts say so.

## Template for a new `docs/PREMIUM.md`
```
# Premium pass – quality backlog
Goal: lift the weakest content, performance, graphic readability and language coverage, one ~1 h pass at a time.

## Project facts (read by the continue-premium skill)
- Repo / local path:
- Stack:
- Where assets live (models / textures / sound / music):
- Where texts live; target languages (minimum EN DE FR IT ES NL PT):
- Build:
- Tests (+ how to run headless, debug hooks):
- Ship (branch, PR, merge rules):
- Publish (preview / artifact links):
- Never:
- Report language / style:

## Current rating (1–10)
| Area | Rating | Notes |
(UI, lighting/rendering, scenes, characters, props, materials/textures, animation, effects, sound effects, music, cutscenes/screens, performance, GFX readability, language)

## Asset ratings (worst first – a pass replaces from the top)
| Asset | Kind | Rating | Why |

## Backlog (highest impact per hour first)
- [ ] …

## Done
- Pass N (date): … PR #…
```