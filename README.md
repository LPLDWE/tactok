<p align="center">
  <img src="src/assets/images/logo.png" alt="Tactok logo: a white knight on a dark chessboard" width="180">
</p>

<h1 align="center">Tactok</h1>

<p align="center">
  <a href="#roadmap"><img src="https://img.shields.io/badge/status-planning-orange" alt="Status: planning"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
  <a href="https://www.conventionalcommits.org/"><img src="https://img.shields.io/badge/commits-conventional-fe5196" alt="Conventional Commits"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs welcome"></a>
</p>

`Tactok` lets you train hard chess tactics in a sideways feed: swipe, solve, and repeat the same set until you see the patterns instantly.

> [!WARNING]
> Tactok is in the planning stage. There is no runnable app yet, and everything below describes what we are building.

# Contents

- [Why?](#why)
- [Installation](#installation)
- [Tech Stack](#tech-stack)
- [Usage](#usage)
  - [Solve a puzzle](#solve-a-puzzle)
  - [Your rating](#your-rating)
  - [Keep your streak](#keep-your-streak)
- [Training Method](#training-method)
- [Puzzles](#puzzles)
  - [Offline Use](#offline-use)
- [Project Structure](#project-structure)
- [Roadmap](#roadmap)
- [Want to Contribute?](#want-to-contribute)
- [Credits](#credits)
- [License](#license)

### Why?

---

We want a tactics app that:

- Feels as easy to pick up as a short-video app.
- Repeats a fixed set of puzzles instead of showing endless new ones.
- Only shows hard puzzles, in ascending difficulty.
- Has a streak that does not punish scheduled rest days.
- Works fully offline.
- Needs no account, has no tracking, and keeps all progress on your device.

### Installation

---

There is no app to install yet. To work on the project, clone it and enable the commit message check:

```bash
git clone https://github.com/LPLDWE/tactok.git
cd tactok
git config core.hooksPath .githooks
```

### Tech Stack

---

| Area | Choice |
| ---- | ------ |
| App | React Native, Expo, TypeScript |
| Navigation | Expo Router |
| Gestures and animation | Gesture Handler, Reanimated |
| Chess rules | chess.js |
| Local storage | expo-sqlite |
| Puzzle packs | Static JSON on GitHub Pages |

### Usage

---

#### Solve a puzzle

1. Swipe sideways to look through the puzzles, and tap one to start it.
2. The opponent plays the first move.
3. Drag a piece, or tap it and then its target square.
4. Swipe to the next puzzle. Solved puzzles do not come back.

If you are stuck, play a move anyway, as you would have to in a real game. That unlocks the solution. Once you have started a puzzle, you can only swipe on after solving it or watching the solution.

#### Your rating

You start at 1500. Each puzzle changes your rating once, by up to 32 points (Elo):

- Solve it without a mistake and it goes up, more for harder puzzles.
- Play a wrong move or look at the solution and it goes down, more for easier puzzles.
- Solve it with a tip and it stays the same.

#### Keep your streak

- Solve at least one puzzle a day to extend your streak.
- On rest days between cycles, up to seven days, your streak is paused.
- If you miss a training day, it goes back to zero.

### Training Method

---

You solve one set of puzzles, then solve the same set again in about half the time:

| Cycle | Target | Focus |
| :---: | :----: | ----- |
| 1 | 28 days | Calculate carefully |
| 2 | 14 days | Same set, faster |
| 3 | 7 days | Same set, faster |
| 4 | 4 days | Same set, faster |
| 5 | 2 days | Same set, faster |
| 6 | 1 day | Spot patterns at speed |
| 7 | 1 day | Only if cycle 6 took longer than a day |

Take at least one full day off between cycles.

### Puzzles

---

Puzzles will come from the [Lichess open database](https://database.lichess.org/), filtered by:

- Rating of 1800 or higher
- Popularity
- Number of times played

#### Offline Use

A starter set ships with the app. More packs can be downloaded once and then work without a connection.

### Project Structure

---

This is the planned layout. Folders marked with `*` already exist.

```text
tactok/
├── .github/      * CI, issue and pull request templates
├── .githooks/    * Commit message check
├── scripts/      * Helper scripts
└── src/          * App code
    ├── assets/     * App icon and logo
    ├── app/        Screens (Expo Router)
    ├── components/ UI building blocks, such as the board
    ├── features/   Feed, training, streak, packs
    ├── lib/        Pure logic without React
    └── db/         SQLite schema and queries
```

### Roadmap

---

- [ ] Phase 0: project setup
- [ ] Phase 1: chessboard
- [ ] Phase 2: solving a puzzle
- [ ] Phase 3: the feed
- [ ] Phase 4: saving progress and cycles
- [ ] Phase 5: streak and statistics
- [ ] Phase 6: puzzle packs and offline downloads
- [ ] Phase 7: polish
- [ ] Phase 8: first release

### Want to Contribute?

---

Check out [`CONTRIBUTING.md`](CONTRIBUTING.md) for branch names, commit messages and the pull request process.

### Credits

---

- Puzzles: [Lichess open database](https://database.lichess.org/), released under CC0.
- Pieces: [Gioco](https://github.com/lichess-org/lila/tree/master/public/piece/gioco) by sadsnake1, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Not covered by the MIT license, non-commercial use only.
- Font: [Outfit](https://fonts.google.com/specimen/Outfit), SIL Open Font License 1.1.
- Training schedule: inspired by *The Woodpecker Method* by Axel Smith and Hans Tikkanen. Tactok is an independent project, is not affiliated with the authors or publisher, and contains no text or exercises from the book.

### License

---

[MIT](LICENSE)
