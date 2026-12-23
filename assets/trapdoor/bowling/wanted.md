# What the bowling module would like from the contract

1. **A staff post that moves by itself.** The pinsetter technician's day depends on which machine stops and when, so he has a function of the clock and not a fixed round. His post in `staffPosts`
   (`id: 'pinsetter-tech'`) carries `pose(t, out)`, the same shape as `visitors.pose`, a `tasks` list, `points` (where he stands behind each machine) and the flag `self`. Until the staff helper draws
   him, the module draws him through `visitors.his()` as one more person beside Jack's friends. When the venue calls `post.pose` itself, set `post.self = false` and he is no longer sent that way.
2. **Uniforms for `his()` people.** He is drawn in ordinary clothes because `visitors.his()` people come out of the visitors' cupboard.
3. **Controls while a game is on.** `player.capture` turns the controls off, so his own machine could not be cleared during his game. The module gives the capture back while he is behind the pins and
   takes it again when he returns; Esc does not end his game during that time.
4. **Scoreboards are 512 × 256**, twice the size the contract advises for many screens: at 256 the ten frames cannot be read from the settee. Twelve of them are 8 MB on the card; they are redrawn on change, at most four a second (all twelve at once when the clock is skipped).
