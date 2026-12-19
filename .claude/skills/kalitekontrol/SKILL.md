---
name: kalitekontrol
description: Quality check of a file or a project as its user meets it - is it useful, are its features enough, is its interface easy - and a short numbered list of the changes really worth making (a structure that hurts and a better one, a feature that similar works have and we lack); it changes no file. Use when the user writes /kalitekontrol <file or project>, or asks "X'in kalite kontrolünü yap".
argument-hint: "<dosya ya da proje, Ör: comp/data-table.js, tabs, 02-comp-examples/dialog.htm, 04-templates/ozden-panel, __projects/ozden-db>"
---

# /kalitekontrol: is it useful, is it enough, is it easy?

Target: $ARGUMENTS. If it is empty, ask which file or project.

**This command changes no file.** It uses the work as its user would, judges it and lists the few changes really worth making. The user picks the numbers ("1, 3 uygula"); doing them is a new job.

**Few and real, not long.** A short list the user acts on is the goal; a padded one wastes their time. No suggestion at all is a valid result.

## Read first (short)

- The target's own `CLAUDE.md` / `readme.md` (a project), its row in `context/repo-map.md` (its history: something that looks wrong may be a decision), its samples in `index/catalog.js` (a component).
- When it is on this computer: "UX patterns" of `/Users/bugraozden/my-computer/prompt/design.md`. The project's own look wins over it.
- One session, no subagents. A big project: its main flows, not every file.

## Use it as its user

1. Name the user and their 1-3 main tasks, one line each. A component has two users: the developer who puts it in a page (its sample, its params) and the person who uses that page. A tool (a script) has one: who runs it.
2. Do each main task for real: open the page (`node test/screenshot.js <page>` with `--click`, `--type`, `--run`, `--width 390`; a long flow in the built-in browser; a project outside this repo: its own screenshot tool), or write the shortest working call in the scratchpad (never in the repo). Note where a first-time user stops: too many steps, an action that can not be found, a label that says nothing, no feedback after a press, a missing empty / loading / error state, a dead end, 390 px, the keyboard.
3. A component or a tool: find where it is really used (`grep -rl "Name(" .`, `__projects/` included) and read the code around it. What its users wrote again and again (the same helper in two places, a reach into its inner objects, a param of theirs it drops) is the best proof of a missing feature or a structure that hurts.
4. Answer the three questions from what was seen:
   - **Kullanışlı mı?** Does it do its main job for that user, in few steps, without a guide?
   - **Özellik olarak yeterli mi?** Think of 2-3 well-known works of the same kind (a table: AG Grid, MUI DataGrid...; an admin panel; a to-do app). A feature is "expected" only when most of them have it and a user of this one would miss it.
   - **Kullanıcı dostu mu?** Is the first screen clear, is it clear what to press, does every action answer, is it readable at 390 px (and in its dark look, when it has one)?

## What gets on the list (all four must hold)

1. **Real:** a user meets it in normal use, and it was seen (a step counted, a screen shot, a call written). A guess or a rare edge case is not listed.
2. **Not already there:** searched first (its params and `style` keys, a sibling component, the samples, the docs). Something that exists but is hard to find is a different suggestion: make it findable.
3. **Not a decision:** not something kept on purpose (`context/repo-map.md`, the parallel designs of `CLAUDE.md`, a look or a design the user chose or liked, an old name kept on purpose).
4. **Worth its cost:** the gain for the user is clearly bigger than the code and the upkeep it adds; the smallest change that solves it.

Two kinds only:
- **A structure that hurts → a better one:** name the concrete pain (a task that takes 6 steps, a param people get wrong, code every page must write again) and the better shape. "Cleaner" or "more modern" is not a pain.
- **A missing feature:** an expected one (question 2), with the works that have it.

**Not listed:** bugs (that is `/hatabul`: a big one seen in passing gets one line under "Bilmen gerekenler"), style, names, comments, refactors, tests, docs for their own sake, speed nobody feels, a full redesign, features for an imagined future, a "nice to have".

At most 7, the biggest gain for the user first. Ways of doing the same thing go under one number (1A, 1B).

## The report (in Turkish)

1. **A table of the three questions:** the dot (🟢 yes / 🟡 mostly, small gaps / 🟠 a real gap / 🔴 no), the question, one line of why. Its first line names the user and the main tasks that were tried.
2. **Pictures:** only for an interface suggestion that a picture shows, cropped to that part (`_screenshots/YYYY-MM-DD-HHMMSS-<target>-kalite.png`), each with its link `[path](path)` and one line that says what to look at.
3. **Bilmen gerekenler:** what was tried and what was not (a big project), a big bug seen in passing (for `/hatabul`).
4. **Öneriler**, numbered, each:
   **N. Title** (küçük / orta / büyük): **Bugün:** what the user meets, and how it was seen. **Öneri:** the change in one or two lines. **Kazanç:** who gains what. A missing feature adds **Benzerlerinde:** the works that have it.
   None worth it: one line, "Eklemeye ya da değiştirmeye değer bir şey bulmadım".
5. The last line: "Uygulamak istediklerinin numaralarını yaz."
