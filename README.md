# Tactok

**Hard chess tactics in a vertical feed. Swipe, solve, repeat until you see the patterns instantly.**

> **Status: planning.** There is no runnable app yet. The [roadmap](#roadmap) shows what comes next.

Tactok combines the scrolling feel of a short-video app with a training plan based on
repetition: you solve one fixed set of puzzles, then solve the same set again in half
the time, up to seven times.

## Planned features

- **Vertical feed:** one puzzle per screen, swipe up for the next one
- **Training cycles:** 28 → 14 → 7 → 4 → 2 → 1 days, with rest days in between
- **Hard puzzles only:** filtered by rating and quality, in ascending difficulty
- **Streak:** daily motivation that does not punish scheduled rest days
- **Offline first:** a starter set ships with the app, more packs can be downloaded
- **Private:** no account, no tracking, all progress stays on your device

## How the training works

| Cycle | Target | Focus |
| :---: | :----: | ----- |
| 1 | 28 days | Calculate carefully |
| 2 | 14 days | Same set, faster |
| 3 | 7 days | Same set, faster |
| 4 | 4 days | Same set, faster |
| 5 | 2 days | Same set, faster |
| 6 | 1 day | Spot patterns at speed |
| 7 | 1 day | Only if cycle 6 took longer than a day |

Take at least one full day off between cycles. Every correct move of yours scores one point.

## Tech stack

| Area | Choice |
| ---- | ------ |
| App | React Native, Expo, TypeScript |
| Navigation | Expo Router |
| Gestures and animation | Gesture Handler, Reanimated |
| Chess rules | chess.js |
| Local storage | expo-sqlite |
| Puzzle packs | Static JSON on GitHub Pages |

## Roadmap

- [ ] Phase 0: project setup
- [ ] Phase 1: chessboard
- [ ] Phase 2: solving a puzzle
- [ ] Phase 3: the feed
- [ ] Phase 4: saving progress and cycles
- [ ] Phase 5: streak and statistics
- [ ] Phase 6: puzzle packs and offline downloads
- [ ] Phase 7: polish
- [ ] Phase 8: first release

Details are in the [project plan](docs/PLAN.md) (German).

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for branch names,
commit messages and the pull request process.

## Credits

- Puzzles will come from the [Lichess open database](https://database.lichess.org/), released under CC0.
- The training schedule is inspired by *The Woodpecker Method* by Axel Smith and Hans Tikkanen.
  Tactok is an independent project, is not affiliated with the authors or publisher, and
  contains no text or exercises from the book.

## License

[MIT](LICENSE)
