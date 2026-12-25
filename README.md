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
  - [Add your own puzzles](#add-your-own-puzzles)
  - [Your rating](#your-rating)
  - [Keep your streak](#keep-your-streak)
- [Training Method](#training-method)
- [Puzzles](#puzzles)
  - [Offline Use](#offline-use)
- [Read a Puzzle From a Picture](#read-a-puzzle-from-a-picture)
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

Once a version is released, you can install it on Android:

1. Open the [latest release](https://github.com/LPLDWE/tactok/releases/latest) on your phone and download the `.apk` file under *Assets*.
2. Open the file and allow your browser to install apps.

To work on the project, clone it and enable the commit message check:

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
| Analysis | Stockfish 19 Lite (WebAssembly) in a WebView |
| Reading pictures | Own board finder and small neural network, Tesseract (WebAssembly) for text, in a WebView |
| Local storage | expo-sqlite |
| Puzzle downloads | Static JSON on GitHub Pages |

### Usage

---

#### Solve a puzzle

1. Swipe sideways to look through the puzzles, and tap one to start it.
2. The opponent plays the first move.
3. Drag a piece, or tap it and then its target square.
4. Swipe to the next puzzle. Finished puzzles come back in the next cycle.

If you are stuck, play a move anyway, as you would have to in a real game. That unlocks the solution. Once you have started a puzzle, you can only swipe on after solving it or watching the solution.

Under the board, the light bulb gives you a tip and the flag gives up and shows the solution. After the puzzle, a microscope takes the place of the flag. It opens the position on an analysis board, where you can try moves for both sides while Stockfish evaluates them. This works offline too.

#### Add your own puzzles

1. Tap the knight in the frame at the bottom right.
2. Take a photo of a diagram, choose a screenshot, or set up the board yourself. If there are several diagrams in the picture, tap the one you want.
3. Check the position. Squares that were hard to read are marked, and you can lay your picture over the board to compare. Choose who is to move.
4. Tactok asks if Stockfish should solve it.
   - *Yes*: it goes on while there is only one good move, and looks a bit further for a sacrifice or a mate. With the chip next to the controls, you can start it again from any position, and choose how many moves you want to find instead.
   - *No*: play the moves for both sides, or take a photo of the solution. A page with many solutions is fine, Tactok looks for the one that fits the position.
5. Change what is wrong. Another move becomes a variation, and the bin deletes a move with everything after it. At the start, that is the whole solution. While you train, each of your variations counts as right, and the opponent picks one of theirs.

Your puzzles come first in the feed and join the set you are training. You play the first move in them, like in a book. They do not change your rating.

Pictures never leave your device. Your puzzles are only for you, so do not add positions from books to this repository.

#### Your rating

You start at 1500. Each puzzle changes your rating once, by up to 32 points (Elo):

- Solve it without a mistake and it goes up, more for harder puzzles.
- Play a wrong move or look at the solution and it goes down, more for easier puzzles.
- Solve it with a tip and it stays the same.

The crown next to your rating changes as you climb, and a new one gets its own moment on the screen:

| Crown | From |
| ----- | :--: |
| Bronze | Start |
| Silver | 1700 |
| Gold | 1900 |
| Emerald | 2100 |
| Diamond | 2300 |
| Ruby | 2500 |
| Legend | 2700 |

Tap your rating to swipe through all crowns. The ones you have not earned yet are gray, and a crown you earned stays yours if your rating drops. Below them you see how many puzzles you have solved, with repeats from later cycles.

#### Keep your streak

- Solve at least one puzzle a day to extend your streak.
- On rest days between cycles, up to seven days, your streak is paused.
- If you miss a training day, it goes back to zero.

Tap the flame to see your streak, your longest one, and on how many days you solved a puzzle.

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

- Your set is what you finish in cycle 1, up to 250 puzzles in ascending difficulty.
- The feed only shows today's portion: the puzzles left, divided by the days left. You can always solve more.
- If a later cycle takes longer than its target, it goes on until the whole set is done.

### Puzzles

---

Puzzles come from the [Lichess open database](https://database.lichess.org/), filtered by:

- Rating from 2200 to 2799
- Popularity
- Number of times played

All puzzles are in one catalog in the `puzzles/` folder. It is cut into numbered batches of 50, and five batches in a row make a set of 250 in ascending difficulty.

To add more puzzles, download [`lichess_db_puzzle.csv.zst`](https://database.lichess.org/lichess_db_puzzle.csv.zst) outside of the repo and run `npm run puzzles -- <path to the file>`. The first 20 MB of the file are enough to start with. New batches go to the end, and existing ones never change.

#### Offline Use

You always have puzzles with you. The first 50 ship with the app, and Tactok downloads the next 50 as soon as fewer than 50 new ones are left.

- This happens by itself when you open the app and after every puzzle. Without a connection, Tactok tries again later.
- Puzzles you have played stay on your device, so you can always repeat your set.
- Before a longer time without internet, you can download more in the settings.

The `puzzles/` folder is published on GitHub Pages by a workflow. To test with other puzzles, serve a folder on your computer and set `EXPO_PUBLIC_PUZZLES_URL` in `.env.local`.

### Read a Puzzle From a Picture

---

Everything runs offline in two hidden web pages in `src/assets/reader`. Their source is in `scripts/reader`:

1. `board.mjs` looks for the corners where four squares meet, joins them to a grid of 8 x 8 and straightens it. That also works for photos taken at an angle.
2. `network.mjs` is a small neural network that says which piece is on a square and how certain it is.
3. Tesseract reads the text of a solution. It cannot read the small pieces that many books print instead of letters, but it gets the squares. `src/lib/solution.ts` then keeps only moves that are legal in the position.

The network was trained on generated diagrams only, not on pages from books. The diagrams were drawn with the piece sets of the Ubuntu package `pychess` and with free chess fonts, none of which are part of this repository. After a change in `scripts/reader`, run `npm run reader`. To update Tesseract, see the comment in `scripts/build-reader.mjs`.

### Project Structure

---

This is the planned layout. Folders marked with `*` already exist.

```text
tactok/
├── .github/      * CI, issue and pull request templates
├── .githooks/    * Commit message check
├── puzzles/      * Puzzle catalog to download
├── scripts/      * Helper scripts
├── tests/        * Tests, run them with npm test
└── src/          * App code
    ├── assets/     * App icon and logo
    ├── app/        Screens (Expo Router)
    ├── components/ UI building blocks, such as the board
    ├── features/   Feed, training, streak, settings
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
- [ ] Phase 6: offline downloads
- [ ] Phase 7: polish
- [ ] Phase 8: first release

### Want to Contribute?

---

Check out [`CONTRIBUTING.md`](CONTRIBUTING.md) for branch names, commit messages and the pull request process.

### Credits

---

- Puzzles: [Lichess open database](https://database.lichess.org/), released under CC0.
- Pieces: [Gioco](https://github.com/lichess-org/lila/tree/master/public/piece/gioco) by sadsnake1, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Not covered by the MIT license, non-commercial use only.
- Engine: [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19.0.2, based on [Stockfish](https://github.com/official-stockfish/Stockfish), [GPL-3.0](src/assets/stockfish/COPYING.txt). Not covered by the MIT license. It runs unchanged, separate from the app code.
- Text recognition: [Tesseract](https://github.com/tesseract-ocr/tesseract) through [tesseract.js-core](https://github.com/naptha/tesseract.js-core) 6.1.2, with the English model from [tessdata_best](https://github.com/tesseract-ocr/tessdata_best), [Apache-2.0](src/assets/reader/LICENSE.txt).
- Font: [Outfit](https://fonts.google.com/specimen/Outfit), SIL Open Font License 1.1.
- Training schedule: inspired by *The Woodpecker Method* by Axel Smith and Hans Tikkanen. Tactok is an independent project, is not affiliated with the authors or publisher, and contains no text or exercises from the book.

### License

---

[MIT](LICENSE)
