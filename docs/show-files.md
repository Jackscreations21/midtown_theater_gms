# His show files on the live site, in one press

`assets/show-files.js`. Jack's recordings are on his own computer (`assets/audio/local/`) and are never in the repository, so the live site has nothing to play. The page asks him for the folder.

- **The first time**: a small card at the foot of the picture, *Choose my show folder*. He picks `midtown_theater_gms\assets\audio\local`. The folders above it (`audio`, `assets`, the game's own) and one show's folder inside it work too.
- **Every visit after**: *Load my show files*, one press. The browser keeps the folder's handle (IndexedDB `midtown-show-files`), not the files. A browser only lets a page read a remembered folder again, or open the picker, from a real click: that is why
  there is a button. Where it still allows the folder (after walking across the street, or if he told Chrome to allow it on every visit), the files load with no card.
- The card then says how many files are in, which shows are ready and what is missing, by name, and goes away (off the frame's `dt`). *Not now* closes it. It never blocks the walk.
- **Not on localhost**: the files are served there. `?files=1` shows the card anywhere, for tests.
- Nothing is uploaded or copied: a file is read from his disk when a show plays it. No missing file is ever asked for over the network.
- Every visiting show's player uses it: `assets/visiting-show/player.js` and `assets/wrong-way/show.js` ask `fileOf(path)` and look again on `onFiles`. The panel's *Choose my recordings…* opens the same picker and remembers the same folder. What an earlier visit
  kept in the browser is still used when the folder is not there. In a browser without a folder picker (Firefox, Safari) a plain folder input is used, and the choice lasts for that visit.
- What each show needs is `SHOWS` in the module. A new show with local recordings: add it there.
- Not covered: Beetlejuice (its recording is in the repository), Hamilton's soundtrack (it has its own button), and The Understudy's two closing recordings.
