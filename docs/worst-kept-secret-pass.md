# The Worst-Kept Secret: the pass through the whole show

Jack, 2026-12-30: "after all this finnish i want you to have a helper go through the entire show and look for anything". The running list: every fault found, where, and
whether it is fixed. **How it was looked at:** stills from the stalls every 16 to 22 seconds of the whole evening and through every change of set (about 400), with some from the
back and close to; every body's place ten times a second; every moving piece and every one of the crew against the screen; the sound against the clock in all 13 songs, the login,
the Entr'acte, the epilogue and the bows; the buttons pressed as he would. Nobody has watched it move, and nobody has heard it.

A time is the scene's own second; "change" is the change of set after that scene.

## Fixed

| Where | What was wrong | Now |
|---|---|---|
| Changes after Act One 2 and 5, 13 to 17 s | One of the crew walked across in front of the show's screen | The crew's plan keeps everybody behind it (`tools/worst-kept-secret-crew.js`), and the crew's check fails if anybody is not |
| Change after Act One 1, 0 s | One of the crew stood in the middle of the lit square, out of nowhere | The hedge with shoes jumped 0.8 m back at the start of its way off, so nobody could be there in time. It no longer jumps; the check wants nobody on before a change begins |
| Every change, 0 s | Crew waiting in the wings appeared in full daylight at the stage's edges | Not there until the light has gone down |
| Changes after Act One 2, 3 and 5 | Chairs and the staging brushed 3 cm through the screen on their way past | The right-hand lane is 6 cm further upstage; the last table's too, as far as the shop lets it |
| Every outdoor scene, and behind the indoor ones | The top strip of the sky was a different blue from the painted sky, by day and by night | The same colour (`toneMapped: false` on the border) |
| Act One 6 and 7, 3 | The town hall's window showed a sunset under a night sky with the moon up | It goes to night with the sky |
| Act One 6, from 57 s | The map on its easel was in the dark | The kitchen corner keeps a light |
| Act One 3, 6, 7 | A globe lamp hung in front of the end of the TOWN HALL sign (it was not the flags) | Moved 44 cm along the beam |
| Act Two 3, the club | The tents either side were bright pink | The side light is violet: they read as a fete at night |
| Act Two 3, the club | The mirror ball's dots landed on the side walls and the pit | Kept to the stage (`uBallA`, `uBallB`) |
| Act Two 3, the club | The dancers' faces were in the dark | A low front light on them |
| Act Two 3, before and after the club | The washing line's pipe showed in the sky | Hung a metre higher |
| Act Two 6, the blackout, 276 s | The windows of the whole town stayed lit in the dark | Dark with everything else |
| Act Two 6, the blackout | About 20 seconds of black and silence | With an audience in, they clap through it. It is still 20 seconds (below) |
| Before the show | Mabel's head hid part of the caption on the big screen | The caption stands either side of her |
| Change after Act Two 1 | The TOP SECRET stamp was cut off by the line under it, and a box cut two lines of the minutes in half | Moved apart |
| Change after Act Two 4 (the duck) | The log's times ran into its lines; the moon crossed the clock | Moved apart |
| Epilogue, 8 s on | WELCOME BACK ran into the line above | Moved apart |
| Every song with a followspot | **The followspots were aimed a metre over everybody's head, all evening**: they lit the wall behind the singer (the company gives the place of the chest; the light took it for the floor) | On the singer, and narrower (2.4 m across), so the neighbours get less of it |
| Her computer | With the light on her at last, Mabel's coat was a pale blank | Turned down to a third |
| Epilogue | The town behind her was black shapes for 87 seconds | A low light from the front: each of them can be told |
| The foyer, before the show | The green lights over the seats went through the back wall and lay on the foyer's floor | Seen only from inside the hall |
| The street | The marquee, posters, letter boards and lamp banners said The Understudy while this show was on | They say The Worst-Kept Secret, ON THE STAGE NOW, and go back when it is taken off (`stShowing`). The timetable's own lists are not touched |
| Any plant seen from behind (outdoor pieces) | Leaves turned black | Lit from both sides (`kit.js`) |

Found on the way, not this show's: the Van Wezel's front said The Understudy played tonight on New Year's Eve, when it is dark (now NO SHOW TODAY); Carol Morsani Hall's marquee had no name on it (the signs' picture
was full: `front of house: atlas full` in the console); the Trapdoor's check failed before the day's first session.

## Looked at and right

- The hall's own curtain is never in. The screen is in before anything moves in every change, with the right picture, also after a jump into the middle of one.
- The sound: the right recording every time, within 0.05 s of the clock (0.14 s for a moment as song 1 starts), never two at once, nothing left after Pause, Stop, or taking the show off;
  silent away from the hall while the show runs on, and in step again when he comes back.
- The login's moments sit on the recording's own attacks (all within 0.13 s, by measurement, not by ear).
- The plain page, the button at the top, Play, Pause, Stop, a scene, a song, the scrub bar, Skip the intermission, Seats, The Understudy back, this show on again, 1,600 people in with Audience.
- The house music: full before the show, gone 4 seconds after Play, silent in the interval, back within 5 seconds of the bows' end.
- The end screens run through (they only look stuck if the show is paused there).
- Nobody jumps on the stage or appears out of nowhere in a scene.
- The torn flags in the interval: they vanish behind the screen, seen only from the wings.

## The people (after the cast's own round, #228)

**"They shake back and forthe really fast": gone.** Measured in the page 50 times a second, everybody, songs 1, 3, 6, 8 and 10, the blocking from before #228 against now (a turn is there and back again, over 2 cm):

| Song | Before: fastest turn of the hips; people over 4.5 a second | Now |
|---|---|---|
| 1 | 10 a second; 19 people, about a minute each | 3 a second; nobody |
| 3 | the hips were right; Mabel's hand 7.5 a second for a minute | 2.5; nobody |
| 6 | 11 a second; 12 people | 4 a second; nobody |
| 8 | 9.5 a second; 9 people | 3.5; nobody |
| 10 | 8.5 a second; Dot | 2; nobody |

Fixed since:

- **Bodies snapped from one pose to another in a single frame**, 623 times in the evening: hips 20 to 30 cm on every sitting down and standing up, hands half a metre when one gesture began before the last had settled, a walk
  that doubled back turning round in one frame. Everything somebody is doing is now mixed with whatever they have not finished leaving. 119 are left, most of them Mabel's forward roll and people running.
- **Nobody sings or speaks with their back to the house.** Whoever the blocking has turned upstage opens out to a profile while they have the line (`toHouse` in company.js): Colin for 53 s of song 5, Crisp for 33 s of song 4,
  Mabel for 25 s of song 7, and the rest. Colin on the step in Act Two 2 keeps his back to the door: that is the joke.
- The trench coats have creases now: drawn in at the belt, round the sleeves, deeper folds below, a darker hem.
- People waiting in the wings glowed a little and could be seen from the stalls in the shop's scenes. Only a camera backstage gets that light now.

Open:

- Len waits about 14 minutes in the wing after Act Two 1; there was no way down for him. What is in a hand goes with whoever leaves and is gone. The stairs use the level walk. The deck crew in the wings are black shapes.
- Colin's knitted hat shows under his postman's cap: it is part of the figure's head. The people outside the shop window in song 5 are behind its net curtain; more than twice the light on them made no
  difference, so that was taken out again. No bicycles at the end of song 1.

## Open: for Jack

- **The talk has no voices.** New lines with times exist on his computer, with a spoken preview for each scene. Each preview is exactly as long as its scene, and the show already has the place for it: one
  line a scene in `assets/worst-kept-secret-show.json`, `"voice": { "file", "at": 0, "seconds" }`, and the files beside his other recordings. No song moves.
- The finale's blackout, about 20 seconds: the lift needs 9 of them and the cast change in it.
- This show is not on the timetable, nor in the money. The Understudy's posters inside the foyer and its shop there stay.
- Up to 32 crew in the changes to the town hall; the last of them are still walking off up to 3 seconds into the next scene.
- By day the front row of stalls hides the bouncy church and the bandstand. The hall's own lighting pipes hang in front of the brick windows over the stage.
- Followspots cast no shadow. From the side seats the ropes of the hall's fly rail can be seen past the scenery.

## Frame time

Headless on his laptop with another helper's browser running, from the stalls while playing: 20 to 26 ms in most scenes, 27 to 30 ms in Act Two 4, 5, 6 and the bows, 33 ms in the change after Act Two 4.
The login, with almost nothing on the stage, is 22 ms, so most of it is the page and not the show. The code and desk screen: 22 ms.
