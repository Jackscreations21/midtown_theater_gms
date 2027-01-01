"""The visiting magic show's seconds: python tools/magic-show-show.py  ->  assets/magic-show-show.json
The one table of the evening: every number's length, its cues (short neutral names), who says what and when, which recording or sound plays.
The engine (assets/magic-show/show.js), the sets and the company all read the JSON; to stretch or move something change it here and run this again.
The title is midtown.html's (PRODUCTIONS['fifth-ace'].name) and nowhere else. Out: { title, line, opening, music, scenes: [{ id, act, title, seconds, change, cues: { name: second },
lines: [[from, to, who, text]], clips: [[at, which, from, length, gain]], fx: [[at, what]], beds: [[at, length, what]], screen }], intermission }
A line's {city}, {number}, {object}, {saved} ... are filled in from the night's own choices (show.js, THE NIGHT)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TITLE = re.search(r"PRODUCTIONS\['fifth-ace'\] = \{[^}]*?name: '([^']+)'", open(os.path.join(ROOT, 'midtown.html'), encoding='utf8').read()).group(1)
LINE = 'TAKE A CARD AT THE DOOR. KEEP IT ALL NIGHT.'
O = {'file': 'assets/audio/local/worst-kept-secret/00-login.mp3', 'seconds': 49.38, 'downbeat': .28, 'bar': 16 / 7, 'beats': 4}
C = {'file': 'assets/audio/local/worst-kept-secret/04-ive-got-a-clipboard.mp3', 'seconds': 193.2, 'downbeat': .473, 'bar': 2.087, 'beats': 4}
SCENES = []


def said(at, who, text):                                       # how long a line takes a plain voice, a little over two and a half words a second
    n = len(re.findall(r"[\w{}']+", text)); stops = len(re.findall(r'[.?!]', text))
    return [at, round(at + .35 + n * .36 + stops * .22, 2), who, text]


def scene(id, act, title, seconds, cues, lines=(), clips=(), fx=(), beds=(), screen=(), change=None):
    SCENES.append({'id': id, 'act': act, 'title': title, 'seconds': seconds, 'change': change, 'cues': cues, 'lines': [said(*l) for l in lines],
                   'clips': [list(c) for c in clips], 'fx': sorted([list(f) for f in fx]), 'beds': [list(b) for b in beds], 'screen': [list(s) for s in screen]})


ticks = lambda at, n, step=2.4: [[round(at + i * step, 2), 'tick'] for i in range(n)]

# ---- ACT ONE. screen: [second, picture]: 'out' off and away; the picture is lit 'in' the seconds after it has landed
scene('fa-01', 1, 'Four of a Kind', 52,
      {'lamp1': .28, 'lamp2': 2.57, 'lamp3': 4.85, 'lamp4': 7.14, 'walk': 9.42, 'walkEnd': 13.8, 'silkUp': 13.99, 'silkShut': 16.28, 'swap': 18.57, 'bar2': 20.85, 'bar3': 23.14, 'bar4': 25.42, 'drop': 26.98,
       'reveal': 27.71, 'sig1': 27.71, 'sig2': 32.28, 'sig3': 36.85, 'sig4': 41.42, 'all': 45.99, 'button': 48.28},
      [], [(0, 'open', 0, 49.38, 1)], [(.28, 'lamp'), (2.57, 'lamp'), (4.85, 'lamp'), (7.14, 'lamp'), (27.71, 'cloth'), (27.71, 'spark:2'), (45.99, 'spark:2.2'), (49.4, 'clap:5')], [],
      [(0, 'emblem'), (2.57, 'out')])
# THE INTRODUCTIONS: one after another to the music, 120 beats a minute, a bar 2.0 s from second 0; every hit on a bar line. Nobody speaks until all four do
scene('fa-01b', 1, 'The Four', 153.5,
      {'card': 6, 'through': 12, 'back': 16, 'spin': 20, 'cEnd': 24,
       'silk': 9, 'shadow': 26, 'lift': 28, 'wave': 32, 'lower': 35, 'stays': 36, 'point': 39, 'bowing': 42, 'snap': 46, 'drop': 52, 'sEnd': 55,
       'board': 58, 'blade1': 62, 'blade2': 63, 'blade3': 64, 'blade4': 65, 'blade5': 67, 'blade6': 67.5, 'blade7': 68, 'blade8': 68.5, 'leap': 72, 'rEnd': 76,
       'bare': 82, 'roll': 84, 'raise': 96, 'appear': 100, 'aEnd': 110, 'line': 114, 'say': 118, 'hit': 122, 'cloth': 124, 'welcome': 125},
      [(118, 'cass', 'This is Now You See Me Live.'), (125, 'cass', "Good evening. I'm Cass Tolliver. That's Ren, that's Sibyl, and Augustin does everything too big for a pocket."), (135, 'cass', "You've each a card. Look after it. And mind that box up there: it was here before you were.")],
      [], [[12, 'whoosh'], [16, 'whoosh'], [22, 'clap:3'], [36, 'gasp'], [52, 'cloth'], [52.6, 'gasp'], [53.4, 'clap:4']] + [[t, 'blade'] for t in (62, 63, 64, 65, 67, 67.5, 68, 68.5, 72)] + [[72.3, 'gasp'], [73, 'clap:5'], [97, 'engine:15'], [100, 'cloth'], [100, 'spark:3'], [100.5, 'gasp'], [101.5, 'clap:10'], [122, 'spark:2.4'], [122.4, 'clap:6']], [], [])
# THE CARD HOUSE, to `swagger` from second 0 (112 a minute, a bar 2.143 s): every phrase of eight bars begins with a hit, at 17.143, 34.286 ... and the button at 120
H = 120 / 7
scene('fa-02', 1, 'The House of Cards', 140,
      {'cloth': 8, 'open': round(H, 2), 'shut': round(2 * H, 2), 'burst': round(3 * H, 2), 'rise': round(4 * H, 2), 'burst2': round(5 * H, 2), 'sweep': round(6 * H, 2), 'button': 120, 'end': 125},
      [(2, 'cass', 'Where I come from, people will tell you never to build on cards.')],
      [], [[17.2, 'clap:2'], [51.4, 'boom'], [51.9, 'gasp'], [53, 'clap:7'], [85.7, 'boom'], [86.3, 'gasp'], [89, 'laugh'], [120.2, 'clap:7']], [], [])
# THE TWO BOOTHS, to `trance` from second 0 (100 a minute, a bar 2.4 s): a phrase is 19.2 s. Shut for eight bars, then six, then three and six; the cloth goes at the first phrase
# TEN TONS, to `iron` from second 0 (96 a minute, a bar 2.5 s): the cloth at 20, a hit every 20 after it; it falls at 100, into silence, and the music comes back at 101.25
scene('fa-02b', 1, 'Ten Tons', 173.5,
      {'cloth': 20, 'posts': 24, 'plate': 40, 'rap': 50, 'up': 60, 'lie': 80, 'fall': 100, 'rise': 109, 'top': 120, 'down': 126, 'button': 140, 'end': 143},
      [(3, 'ren', 'Ten tons. Four metres. I did ask for a pillow.')],
      [], [[7.5, 'laugh'], [50, 'knock'], [52.5, 'knock'], [55, 'knock'], [100.9, 'slam'], [101, 'gasp'], [105, 'knock'], [106.5, 'knock'], [117, 'gasp'], [120, 'spark:3'], [120.3, 'gasp'], [121, 'clap:6'], [140.3, 'clap:8'], [149, 'laugh']], [], [])
scene('fa-03', 1, 'A Change of Mind', 119,
      {'cloth': 19.2, 'shut1': 38.4, 'open1': 57.6, 'shut2': 62.4, 'open2': 76.8, 'shut3': 81.6, 'gone': 88.8, 'both': 96, 'button': 100.8, 'end': 103},
      [(2.4, 'silas', 'Pip is thinking one thing. I am thinking another. Shall we swap?')],
      [], [[14.6, 'laugh'], [57.8, 'gasp'], [58.6, 'clap:3'], [77, 'gasp'], [77.8, 'clap:3'], [89, 'gasp'], [96.2, 'gasp'], [97, 'clap:8']], [], [])
# THE BIG ACE, to `brass` from second 0 (120 a minute, a bar 2.0 s): the cloth at 16, the card is touched at 48, goes at 64, comes again at 96, and the piece goes home at 112
scene('fa-03b', 1, 'The Big Ace', 154,
      {'cloth': 16, 'round': 32, 'touch': 48, 'ready': 56, 'tear': 64, 'torn': 72, 'piece': 78, 'give': 84, 'whole': 96, 'fit': 112, 'button': 124, 'end': 127},
      [(3, 'cass', "Pick a card. It's quite all right, I only brought the one.")],
      [], [[8, 'laugh'], [64, 'rip'], [64.8, 'gasp'], [72.4, 'laugh'], [95.5, 'whoosh'], [97, 'gasp'], [98, 'clap:5'], [112.3, 'gasp'], [113, 'clap:7'], [124.3, 'clap:8']], [], [])
# THE LIGHTEST SLEEPER, to `soar` from second 0 (88 a minute, a bar 2.727 s, a phrase 21.818): the silk goes up at the ninth phrase and is pulled at the eleventh
B4 = 30 / 11
scene('fa-04', 1, 'The Lightest Sleeper', 276,
      {'ask': 0, **{k: round(n * B4, 2) for k, n in {'cross': 18, 'lie': 20, 'rise1': 28, 'hoop': 38, 'down1': 54, 'silk': 60, 'rise2': 72, 'pull': 88, 'entrance': 90, 'set': 94}.items()}, 'roll1': round(28 * B4 + 16, 2), 'tableOff': round(72 * B4 + 5, 2), 'gone': round(72 * B4 + 15, 2)},
      [(3, 'augustin', 'I require somebody of no importance.'), (9, 'pip', "I'm on my break."), (58, 'augustin', 'Lighter. Lighter. Think of nothing.'), (65, 'pip', 'Easy.'), (246.5, 'pip', 'Has anyone seen my sandwich?')],
      [], [[11, 'laugh'], [67, 'laugh'], [80, 'gasp'], [134, 'clap:4'], [202, 'gasp'], [240.3, 'cloth'], [241, 'gasp'], [250, 'clap:9']], [(24, 24, 'wind'), (57, 101, 'box')], [])
# THE DARK GLASS, to `mirror` from second 0 (72 a minute, three in a bar, a bar 2.5 s): the cloth at 20, somebody else in the glass at 60, 80, 100 and 120, out of it at 140
scene('fa-04b', 1, 'The Dark Glass', 175,
      {'cloth': 20, 'on': 30, 'swap1': 60, 'swap2': 80, 'swap3': 100, 'swap4': 120, 'leave': 125, 'step': 140, 'button': 160, 'end': 163},
      [(4, 'silas', 'Look into a glass for long enough, and it looks back.'), (150.5, 'silas', 'We take it in turns. I forget whose night it is.')],
      [], [[60.4, 'gasp'], [80.4, 'gasp'], [81.5, 'clap:3'], [100.4, 'gasp'], [120.4, 'gasp'], [127.5, 'gasp'], [140.5, 'gasp'], [141.5, 'clap:6'], [160.3, 'clap:9']], [], [])
# TEN CARDS, to `swagger` from second 0 (a bar 2.143 s, a phrase 17.143): the cloth at the first phrase, a card every two bars, the front open on a bar, the lid at the eighth phrase
B5 = 15 / 7
scene('fa-05', 1, 'A Full House', 163.5,
      dict({'cloth': round(8 * B5, 2), 'in': round(13 * B5, 2), 'wave': round(17 * B5, 2), 'shut': round(20 * B5, 2), 'open': round(44 * B5, 2), 'shut2': round(48 * B5, 2), 'lid': round(64 * B5, 2), 'end': 150},
           **{f'blade{i + 1}': round((24 + 2 * i) * B5, 2) for i in range(10)}, **{f'out{i + 1}': round((50 + i) * B5, 2) for i in range(10)}),
      [(2, 'cass', 'Ren says he can fold himself up smaller than a pack of cards. So I brought some cards.')],
      [], [[43.2, 'lock']] + [[round((24 + 2 * i) * B5, 2), 'blade'] for i in range(10)] + [[95, 'gasp'], [137.2, 'lock'], [138, 'gasp'], [139.5, 'clap:9']], [], [])
# a minute and a half before the eye cloth while the last number is set behind it; 120 beats a minute, a bar 2.0 s
scene('fa-splice', 1, 'The Late Spring', 90,
      {'tree': 12, 'place': 16, 'grow': 20, 'grown': 44, 'turn': 52, 'turned': 55.5, 'pluck': 60, 'aEnd': 70, 'end': 80},
      [(8, 'augustin', 'A pot. A stick. And a very late spring.')],
      [], [[34, 'gasp'], [44.5, 'clap:4'], [52.5, 'gasp'], [54, 'clap:5'], [71, 'clap:3']], [], [])
T = 200
# THE LIFT HOME, to `brink` from second 0 (126 a minute, a bar 1.905 s, a phrase 15.238): the minute begins on a phrase, the cage falls where the loop comes round, the silk on the half phrase after
B6 = 40 / 21
T6 = round(32 * B6, 2)
scene('fa-06', 1, 'A Lift Home', 142,
      {'volunteer': round(6 * B6, 2), 'in': round(14 * B6, 2), 'locks': round(18 * B6, 2), 'curtain': round(28 * B6, 2), 'T0': T6, 'lift': round(36 * B6, 2), 'hang': T6 + 20, 'frantic': round(48 * B6, 2), 'still': round(55 * B6, 2), 'bang': round(56 * B6, 2), 'horn': round(58 * B6, 2), 'reveal': round(60 * B6, 2), 'button': round(68 * B6, 2)},
      [(3, 'ren', "If I get out of this, I'm going to need a lift home."), (14, 'ren', "Steel. Four locks. You've got strong hands. Do them up properly."), (44, 'ren', 'Forty-five seconds. Then the pins pull. They are only pins.'),
       (T6 + 22, 'ren', "I'm fine."), (T6 + 32, 'ren', 'One of these is stiff.'), (round(53 * B6, 2), 'ren', 'Two...'), (round(62.5 * B6, 2), 'ren', 'Anyone need a lift?')],
      [], [[round((18 + 2 * i) * B6, 2), 'lock'] for i in range(4)] + [[round(36 * B6, 2), 'motor:12.4'], [round(56 * B6, 2), 'crash'], [round(56 * B6, 2) + .8, 'gasp'], [round(58 * B6, 2), 'horn'], [round(58 * B6, 2) + 1, 'motorcar:6'], [round(60 * B6, 2) + .1, 'cloth'], [round(60 * B6, 2) + .2, 'spark:3'], [round(60 * B6, 2) + 3, 'clap:14']], [(T6, round(24 * B6, 2), 'clock')], [])

# ---- ACT TWO. fa-07 begins at the first spark; its recording at 6.2
M = 6.2
m = lambda r: round(M + r, 2)
scene('fa-07', 2, "Nobody's There", 264,
      {'sparks': 0, 'jets1': .6, 'jets2': 1.2, 'header': 1.8, 'sparksOut': 5.0, 'dark': 5.2, 'music': M, 'hoop': m(.47), 'verse1': m(8.82), 'build1': m(25.52), 'sheets': m(33.86), 'chorus1': m(52.65), 'break1': m(69.34), 'verse2': m(73.52),
       'build2': m(90.21), 'tubes': m(98.56), 'chorus2': m(115.26), 'break2': m(131.95), 'bridge': m(136.13), 'last1': m(152.82), 'last2': m(169.52), 'gone1': m(169.52), 'gone2': m(173.69), 'gone3': m(177.87), 'gone4': m(182.04), 'hit': m(186.21), 'say': m(189.6), 'cup': m(211.2), 'end': 252},
      [(m(192.2), 'cass', "And that is how it's done.")],
      [(M, 'circus', 0, 193.2, 1)], [[0, 'spark:5'], [5.2, 'lamp'], [m(52.9), 'gasp'], [m(115.5), 'gasp'], [m(186.6), 'gasp'], [m(188.2), 'clap:4'], [m(196), 'clap:12'], [m(226), 'laugh'], [m(232), 'clap:6']], [], [(0, 'interval'), (5.2, 'out')])
# THE TWO ENDS OF PIP, to `sly` from second 0 (104 a minute, a bar 2.308 s, a phrase 18.46): the cloth at the first phrase, apart at the third, round at the fourth, together at the forty-second bar, and out
B8 = 30 / 13
scene('fa-08', 2, 'The Two Ends of Pip', 143,
      {'cloth': round(8 * B8, 2), 'lid': round(12 * B8, 2), 'getin': round(15 * B8, 2), 'shut': round(19 * B8, 2), 'feet': round(20 * B8, 2), 'part': round(24 * B8, 2), 'round': round(32 * B8, 2), 'join': 97, 'open': round(44 * B8, 2), 'button': round(48 * B8, 2), 'end': 115},
      [(5.2, 'silas', 'I can tell you are in two minds about this.'), (9.6, 'pip', 'I am on my break.'), (50, 'pip', 'Are those mine?'), (82, 'pip', 'Where are they going?'), (105, 'silas', 'There. Now you agree with yourself.')],
      [], [[11.2, 'laugh'], [43.6, 'lock'], [46.3, 'gasp'], [52, 'laugh'], [56.5, 'gasp'], [60, 'clap:5'], [84, 'laugh'], [101.6, 'lock'], [103.5, 'clap:4'], [111, 'clap:8']], [], [])
# GONE, to `sky` from second 0 (108 a minute, a bar 2.222 s): the cloth at 17.78, the engine at 53.33, the silk down by 88.89, and nothing at all at 106.67
scene('fa-08b', 2, 'Gone', 166,
      {'cloth': 17.78, 'ask': 22, 'climb': 36, 'engine': 53.33, 'silk': 88.89, 'gone': 106.67, 'button': 124.44, 'end': 127},
      [(2.5, 'augustin', 'Anybody can make one of these appear.'), (23, 'augustin', 'Pip. How do you feel about heights?'), (26.5, 'pip', 'Is this my break?'), (137.5, 'augustin', 'Pip?')],
      [], [[8, 'laugh'], [28.5, 'laugh'], [54, 'clap:3'], [106.8, 'cloth'], [107.6, 'gasp'], [110, 'clap:8'], [124.7, 'clap:8'], [139, 'laugh']], [(50.33, 56.34, 'radial')], [])
# THE SHORT WAY, to `brink` from second 0 (a bar 1.905 s, a phrase 15.238): the cloth at the first phrase, in at the third, lit at the fifth, and the bang at the sixth
scene('fa-09', 2, 'The Short Way Across', 124,
      {'cloth': round(8 * B6, 2), 'show': round(12 * B6, 2), 'climb': round(24 * B6, 2), 'inside': round(28 * B6, 2), 'wave': round(30 * B6, 2), 'tilt': round(33 * B6, 2), 'tilted': round(36 * B6, 2), 'fuse': round(40 * B6, 2), 'bang': round(48 * B6, 2), 'ta': round(50 * B6, 2), 'button': round(56 * B6, 2), 'end': 110},
      [(1.5, 'ren', 'One end goes bang. The other end is where I stop. Nobody mix them up.'), (68.6, 'ren', 'Is it lit?'), (78, 'ren', 'Is it lit now?')],
      [], [[10, 'laugh'], [70, 'laugh'], [80, 'laugh'], [round(48 * B6, 2), 'boom'], [round(48 * B6, 2), 'spark:2'], [round(48 * B6, 2) + .9, 'gasp'], [round(50 * B6, 2), 'clap:10']], [], [])
# NOW, AND OVER THERE, to `soar` from second 0 (a bar 2.727 s, a phrase 21.818): what he says is said before the cloth; shut in at the third phrase, gone at the fourth, the bow at the sixth
scene('fa-10', 2, 'Now, and Over There', 171,
      {'on': 0, 'behind': round(16 * B4, 2), 'in': round(24 * B4, 2), 'T0': round(32 * B4, 2), 'smoke': round(32 * B4 + 1, 2), 'white': round(32 * B4 + 1.8, 2), 'clear': round(32 * B4 + 5.5, 2), 'empty': round(32 * B4 + 7.5, 2), 'spot': round(35 * B4, 2), 'walk': 101, 'bow': round(48 * B4, 2), 'end': round(52 * B4, 2)},
      [(1.5, 'augustin', 'I am told one should never leave a party without saying goodbye.'), (9, 'augustin', 'I disagree.')],
      [], [[10.5, 'laugh'], [95.5, 'bell'], [95.9, 'gasp'], [99, 'clap:14'], [132.5, 'clap:8']], [(87.27, 8, 'rise')], [])
# COURT CARDS, to `court` from second 0 (132 a minute, a bar 1.818 s): the cloth at 14.55, a card comes alive at 43.64, 58.18 and 72.73, and behind the three of them together the fourth of the company at 101.82
scene('fa-10b', 2, 'Court Cards', 139,
      {'cloth': 14.55, 'turn': 21.82, 'knave': 43.64, 'queen': 58.18, 'king': 72.73, 'screen': 87.27, 'ace': 101.82, 'button': 116.36, 'end': 119},
      [(2, 'pip', 'Nobody else is here, so I am doing this one.')],
      [], [[5.5, 'laugh'], [44, 'gasp'], [45, 'clap:3'], [58.5, 'clap:3'], [73, 'clap:4'], [101.82, 'spark:3'], [102.3, 'gasp'], [103.3, 'clap:7'], [116.7, 'clap:9']], [], [])
# THE BOX THAT HAS BEEN THERE ALL NIGHT, to `trance` from second 0 (a bar 2.4 s, a phrase 19.2): the cloth at the third phrase, gone at four and a half, the film from the fifth to the eleventh (six phrases), in at the back as it ends; then the table, then the chest, open at the fourteenth
scene('fa-11', 2, 'The Box That Has Been There All Night', 313,
      {'ask': 4, 'show': 38.4, 'cloth': 57.6, 'lamps': 69.6, 'in': 79.2, 'shut': 81.6, 'flash': 86.4, 'gone': 87.2, 'film': 96, 'filmEnd': 211.2, 'back': 211.2, 'table': 237.6, 'lower': 247.2, 'landed': 261.6, 'open': 268.8, 'held': 273.6, 'give': 278.4, 'button': 297.6, 'end': 301},
      [(1.5, 'silas', 'Three things, please. Small ones. Things you would miss.'), (32.5, 'augustin', 'You shall have them back. Nobody has said when.'), (262.6, 'cass', 'It has been up there all night. You have all been looking at it.')],
      [], [[36, 'laugh'], [81.6, 'lock'], [86.4, 'spark:3'], [86.5, 'boom'], [88, 'gasp'], [211.8, 'gasp'], [213.5, 'clap:16'], [269.8, 'gasp'], [274, 'clap:6'], [297.8, 'clap:8']], [], [(96, 'film'), (211.2, 'out')])
scene('fa-12', 2, 'The Last Card', 308.8,
      {'gather': 0, 'step': 28, 'silkUp': 44, 'shadows': 51, 'sink1': 94, 'sink2': 98, 'sink3': 102, 'sink4': 105.5, 'swapBack': 108, 'alone': 110, 'tug': 124, 'again': 127.5, 'collar': 137, 'snap': 139, 'cards': 156, 'gap': 176, 'reprise': 190, 'repriseHit': 277.65, 'bonnet': 284, 'black': 306},
      [(8, 'cass', "We came in like this. It's only polite."), (143, 'cass', 'Get your cards out.'), (149, 'cass', 'Look at the plain side.'), (179, 'pip', 'I am on my break.')],
      [(51, 'open', 18.57, 9.14, .8), (60.14, 'open', 18.57, 9.14, .8), (139, 'open', 27.71, 21.67, 1), (190, 'circus', 98.56, 94.64, 1)], [[124.8, 'cloth'], [126, 'gasp'], [134, 'laugh'], [139, 'spark:3'], [140, 'gasp'], [142, 'clap:5'], [158, 'gasp'], [164, 'clap:6'], [182, 'laugh'], [277.65, 'spark:2.4'], [279, 'clap:12'], [298, 'laugh']], [], [])
# the bows, the good night, the sparks, the dark, and the lights again: the one end of the evening. 'black' to 'up' is as long as what is done in it takes (the company's row E1)
scene('fa-bows', 2, 'Good Night', 118,
      {'crew': 2, 'under': 10, 'silas': 18, 'ren': 25, 'augustin': 32, 'cass': 39, 'pip': 47, 'all': 56, 'off': 66, 'front': 71, 'bow': 76, 'say': 82, 'night': 86, 'sparks': 88, 'black': 92.4, 'up': 102.9, 'house': 104.4},
      [(82, 'cass', 'This is Now You See Me Live.'), (86, 'augustin', 'Good night.')], [(1, 'open', 27.71, 18.286, 1), (19.286, 'open', 27.71, 18.286, 1), (37.572, 'open', 27.71, 21.67, 1), (88, 'open', 45.99, 3.39, 1)], [[1, 'clap:74'], [76.5, 'clap:4.5'], [88, 'spark:4.4'], [88.6, 'gasp'], [89.5, 'clap:12'], [104, 'gasp'], [105, 'laugh'], [106.5, 'clap:9']], [], [])

for s in SCENES:                                               # (nobody speaks over somebody else, nothing is outside its number)
    last = 0
    for a, b, who, text in s['lines']:
        if a < last: sys.exit(f"{s['id']}: {who} at {a} begins before the line before it is over ({last})")
        last = b
    for k, v in list(s['cues'].items()) + [('line', last)]:
        if not 0 <= v <= s['seconds']: sys.exit(f"{s['id']}: {k} at {v} is outside it")
out = {'title': TITLE, 'line': LINE, 'intermission': {'minutes': 15}, 'music': {'open': O, 'circus': C}, 'scenes': SCENES}
p = os.path.join(ROOT, 'assets', 'magic-show-show.json')
json.dump(out, open(p, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0, separators=(',', ':'))
a = {n: sum(s['seconds'] for s in SCENES if s['act'] == n) for n in (1, 2)}
print(f"{p}: act one {a[1] / 60:.1f} min, act two {a[2] / 60:.1f} min, {sum(len(s['lines']) for s in SCENES)} lines")
