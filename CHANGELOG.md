# Changelog

What each release of Storyteller brought. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
`"version"` in `plugin.json`. Each release names the Omabook it needs.

Every change that someone using the plugin would notice gets a line under
*Unreleased* in the commit that makes it, with its issue number. A release
moves those lines under its version.

## [Unreleased]

### Fixed

- An everyday word that is also a name somewhere in the library ("the Hand",
  an author called Hand) no longer throws away a new story's cast, world,
  plan or chapter when it is only part of a longer name or stands in the
  text (#15). The model is told before it answers not to name anything with
  such words. A new name that is exactly one is still refused, as are full
  names, other names of books, characters and authors, and your own
  forbidden names.

## [1.8] - 2026-12-01

Needs Omabook 0.1.7.1 or newer; choosing whose manner needs 0.6.0, the
translated forms and the skill groups need 0.8.0, and a branch drawn in the
chronology needs 0.4.1.

### Added

- "Write a new story" asks **In the manner of**: books, an author, a mix, or a
  random pick from the books you have begun; the style skill is made and ticked
  with the same form (#13). A mix is blended, or takes each part (sentences,
  dialogue, point of view, voice, pace, ways of telling) from a source of its
  own. A random pick is shown first, with Pick again, or kept a surprise until
  the story's last page. From the command line: `startFromForm` with `manner`,
  `pickManner` and a seed, and `styleSkill` with `parts` or `random`. It needs
  an Omabook with style profiles (0.6.0); elsewhere the field is not there.

### Fixed

- A book Storyteller wrote can no longer be named as the source of a style
  skill, nor counted among an author's (#13).

## [1.7] - 2026-11-29

Needs Omabook 0.1.7.1 or newer; the translated forms and the skill groups need
0.8.0, writing in the manner of books or an author needs 0.6.0, and a branch
drawn in the chronology needs 0.4.1.

### Added

- "Write a new story" and the branch form speak Dutch, German, French and
  Spanish, built-in skills included, on an Omabook that says its language
  (0.8.0); elsewhere they stay English (#11).

### Changed

- "Write a new story" says what the wish and the tone may be under their
  fields, where it stays readable while you type, and shows the skills in
  groups by kind on Omabook 0.8.0 or newer (#10).

## [1.6] - 2026-11-28

Needs Omabook 0.1.7.1 or newer; writing in the manner of books or an author needs 0.6.0, and a branch
drawn in the chronology needs 0.4.1.

### Added

- Write in the manner of books or an author: "Storyteller: write in the manner
  of books or an author" (on the shelf), or `styleSkill`, makes a style skill
  from Omabook's style profiles, as far as you have read: sentences,
  paragraphs, dialogue, person and tense, voice, tone, pace, tension and where
  the turns fall. It carries technique only: it is written in the plugin's own
  words, and any line holding a name or phrase of the books is left out. It
  needs Omabook 0.6.0 or newer, which has style profiles; on an older one the
  command isn't there (#7).
- A branch of a story splits off its timeline: branching asks where, offering
  what happens in each chapter you have been in, and with Omabook 0.4.1 or
  newer the chronology draws the branch leaving the story at that event, with
  what happens after it on the branch's own timeline. Only stories you branch
  put events there, each shown no earlier than you read it (#5).

## [1.5] - 2026-11-20

### Added

- A harness that checks every change the same way, whoever makes it: the
  plugin's script rules (no async/await, modules or timers; the model only
  through `Ai`), its parts layered in include order, ruff for the Python,
  file-size and complexity budgets, secret scanning (Talisman) and an issue
  number in every commit message. It runs in the agents' edit hooks, on
  commit and in CI, and is left out of an installed plugin (#2).
- A story's world goes with a collection you publish or share, with its
  graph: only what you have been shown of it, never the plan, and each reader
  sees only as far as they have read. The story itself goes as a file only
  when you say so ("Storyteller: what goes when this story is shared"); a
  book by a person never brings a world. In a shared space you write in,
  "Storyteller: write in a world shared with you" starts a story of your own
  in it, which goes into the space with its world. Needs Omabook 0.1.7; an
  older one keeps worlds at home (#1).

## [1.2.1] - 2026-11-15

### Fixed

- "Write a new story" on the shelf stopped with *A choice of "pov" has no
  value*: "Let the story decide" now has a value, and the tests put the form
  through Omabook's own check.

## [1.2] - 2026-11-15

Needs Omabook 0.1.4.

### Added

- "Write a new story" is the first thing on the shelf, with a form for the
  wish, the skills, point of view, tone, chapters and words per chapter, and
  where the story lives.
- A story in the world of another, with that story's plot still to come; a
  sequel follows a story that has ended, a branch leaves one at a chapter.
- Removing a story says what goes and asks first; a shared world can stay.
- A length of its own for each story.

## [1.1] - 2026-11-15

Needs Omabook 0.1.2. The first release.

### Added

- Skills: style, structure, genre and craft guidance chosen per story (16
  built in; add your own, or install one from GitHub).
- A planning and writing pipeline built on research into story craft
  (docs/craft.md), with an editor's pass on every chapter.
- A new story is in the library at once, with a page that says how far the
  writing has got.

[Unreleased]: https://github.com/jellespijker/omabook-storyteller/compare/v1.8...HEAD
[1.8]: https://github.com/jellespijker/omabook-storyteller/compare/v1.7...v1.8
[1.7]: https://github.com/jellespijker/omabook-storyteller/compare/v1.6...v1.7
[1.6]: https://github.com/jellespijker/omabook-storyteller/compare/v1.5...v1.6
[1.5]: https://github.com/jellespijker/omabook-storyteller/compare/v1.2.1...v1.5
[1.2.1]: https://github.com/jellespijker/omabook-storyteller/compare/v1.2...v1.2.1
[1.2]: https://github.com/jellespijker/omabook-storyteller/compare/v1.1...v1.2
[1.1]: https://github.com/jellespijker/omabook-storyteller/releases/tag/v1.1
