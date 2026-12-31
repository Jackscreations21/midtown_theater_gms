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
# the welcome, and one trick each. The strokes of the broom after 'sweep' are the company's to make (company.strokes()): the sound follows them, not this table
scene('fa-01b', 1, 'The Introductions', 346,
      {'welcome': 1, 'tree': 18, 'place': 26, 'grow': 35, 'grown': 63, 'turn': 71, 'turned': 74.5, 'pluck': 78, 'aEnd': 86,
       'rope': 90, 'tie': 95, 'tied': 105, 'tug': 107, 'cloth1': 112, 'show1': 118, 'cloth2': 126, 'show2': 133, 'cloth3': 139, 'swap': 143.5, 'rEnd': 154,
       'keys': 162, 'blind': 168, 'give': 176, 'pip': 180, 'given': 192, 'sweep': 195, 'turnRound': 206, 'found': 216, 'open': 218, 'sEnd': 230,
       'rules': 232, 'cards': 243, 'stop': 250, 'show': 253, 'pane': 256, 'into': 260, 'throw': 276, 'hit': 276.4, 'wipe': 281, 'round': 287, 'peel': 291, 'yours': 296, 'cEnd': 304, 'sweepUp': 305, 'box': 308, 'set': 326},
      [(1.5, 'cass', "Good evening. That's the hard part done."), (7, 'cass', "I'm Cass. I do cards. Not yet, though."), (13, 'cass', "That's Augustin. He does everything too big for a pocket."), (29, 'augustin', 'A pot. A stick. And a very late spring.'), (66.5, 'augustin', 'White is not my colour.'),
       (87.5, 'cass', 'Ren gets out of things.'), (99, 'ren', 'Tighter. No. Properly.'), (120, 'ren', "That one didn't count."), (147.5, 'ren', "He's very good at knots."),
       (156, 'cass', "Silas already knows what you're going to say about it."), (162.5, 'silas', 'Somebody with keys, please.'), (171, 'silas', "Give them to anyone. Either hand. I can't see a thing."),
       (182, 'cass', "That's Pip. Don't mind Pip."), (186.5, 'pip', 'Am I on?'), (189, 'cass', 'No.'), (216, 'silas', 'This one.'), (224, 'silas', "You'll want these to get home."),
       (232, 'cass', 'Three rules. Keep your card.'), (236, 'cass', 'Watch closely.'), (239, 'cass', "It won't help."), (244, 'cass', 'Now. Cards. Say stop.'), (250, 'v13', 'Stop.'), (267, 'cass', 'This is a window. This is a terrible idea.'), (296, 'cass', 'Yours?'), (297.5, 'v13', 'Mine.'),
       (308, 'cass', 'See that box up there? It was there when you came in.'), (316, 'cass', "Keep an eye on it. We'll want it later.")],
      [], [[26, 'lock'], [64, 'gasp'], [65, 'clap:3'], [71, 'bell'], [73, 'gasp'], [75, 'clap:8'], [114.5, 'laugh'], [128.5, 'laugh'], [143.5, 'cloth'], [144, 'gasp'], [145, 'clap:2'], [150, 'laugh'], [151, 'clap:4'], [190.5, 'laugh'], [219, 'gasp'], [219.6, 'clap:4'],
           [276.4, 'cards'], [278, 'gasp'], [284, 'gasp'], [298.5, 'clap:8']], [(1, 324, 'room'), (35, 28, 'box')],
      [(0, 'out'), (344, 'game')])
scene('fa-02', 1, 'Everyone Pick a Picture', 370,
      {'pick': 6, 'neighbour': 24, 'spell': 38, 'move1': 52, 'off1': 78, 'move2': 100, 'off2': 116, 'move3': 144, 'off3': 164, 'move4': 192, 'hold': 210, 'reveal': 224, 'broom': 250, 'out': 352},
      [(6, 'cass', "Everybody has a card. Nine pictures. Put a finger on one. Any one. I don't mind."), (24, 'cass', "Look at your neighbour's. It's not the same as yours. Good."),
       (38, 'cass', 'Now spell it, one move for each letter. Up, down, left or right. Never slantwise.'), (78, 'cass', "I don't think anyone's on the key."), (94, 'cass', 'Three more moves.'),
       (114, 'cass', 'Not one of you is on the dove. Or the bell.'), (136, 'cass', 'Five moves. Go where you like.'), (162, 'cass', 'Hat. Clock. Gone.'), (180, 'cass', 'Three more, then stop.'),
       (208, 'cass', 'Hold it up. High. Now look around you.'), (250, 'cass', 'A whole magic show to choose from.'), (256, 'cass', 'And you all picked the broom.')],
      [], ticks(52, 6) + ticks(100, 3) + ticks(144, 5) + ticks(192, 3) + [[78, 'bell'], [116, 'bell'], [164, 'bell'], [224, 'bell'], [228, 'gasp'], [259, 'laugh'], [262, 'clap:7']], [(0, 280, 'room')],
      [(0, 'game'), (300, 'emblem'), (352, 'out')])
SCENES[-1]['seconds'] = 370
scene('fa-03', 1, 'What You Nearly Said', 310,
      {'stand': 12, 'one': 48, 'oneGiver': 78, 'two': 112, 'twoFix': 126, 'twoGiver': 150, 'three': 184, 'draw': 192, 'describe': 236, 'turn': 252, 'end': 280},
      [(10, 'silas', "Some of you thought about this tonight. You haven't told me. Please don't start now."), (24, 'silas', 'Stand up, if you like. Think of the one thing you would save.'),
       (48, 'silas', 'Row {row1}. You. Look at me. It is {saved1}.'), (78, 'silas', "{giver1} gave it to you. They'd be glad you said it."), (112, 'silas', "Row {row2}. It's small. It is not {wrong2}."), (124, 'silas', 'No. Forgive me. It is {saved2}.'), (150, 'silas', 'From {giver2}.'),
       (184, 'silas', "Row {row3}. Don't describe it yet. I'll draw. Then you tell them."), (236, 'silas', 'Now. Tell everybody what you were thinking of.'), (246, 'v4', '{drawing}.')],
      [], [[60, 'gasp'], [86, 'clap:5'], [132, 'gasp'], [158, 'clap:5'], [253, 'gasp'], [256, 'clap:8']], [(4, 294, 'low')], [])
scene('fa-04', 1, 'The Lightest Sleeper', 330,
      {'ask': 0, 'cross': 55, 'lie': 60, 'rise1': 100, 'roll1': 116, 'hoop': 140, 'down1': 190, 'silk': 206, 'rise2': 230, 'tableOff': 235, 'gone': 245, 'pull': 280, 'entrance': 286, 'set': 300},
      [(4, 'augustin', 'I require somebody of no importance.'), (12, 'pip', "I'm on my break."), (66, 'augustin', 'Lighter. Lighter. Think of nothing.'), (74, 'pip', 'Easy.'), (142, 'augustin', 'Observe the hoop. It has no opinions.'), (287, 'pip', 'Has anyone seen my sandwich?')],
      [], [[14, 'laugh'], [76, 'laugh'], [104, 'gasp'], [170, 'clap:4'], [236, 'gasp'], [280.3, 'cloth'], [281, 'gasp'], [291, 'clap:9']], [(24, 50, 'wind'), (80, 199.5, 'box')], [])
scene('fa-05', 1, 'Lunch', 400,
      {'choose': 40, 'sign': 70, 'back': 100, 'top': 120, 'bury': 200, 'spread': 230, 'tray': 240, 'count': 245, 'countEnd': 265, 'lunch': 275, 'cut': 310, 'open': 326, 'match': 342, 'out': 384},
      [(6, 'cass', "The camera's here so the back row can be fooled as well as the front."), (38, 'cass', "Any card. Not that one. I'm joking. That one's fine."), (68, 'cass', "Sign it. Big. So there's only one in the world."), (120, 'cass', 'On top.'), (160, 'cass', 'And again. On top.'), (199, 'cass', 'Put it in the middle yourself.'), (228, 'cass', 'Lost. Properly lost.'),
       (266, 'cass', "Fifty-one. That's awkward. I came with fifty-two."), (283, 'cass', 'Pip. Is that an orange?'), (288, 'pip', 'It was.'), (300, 'cass', 'May I?'), (344, 'cass', 'Is that your name?')],
      [], [[45, 'laugh'], [123, 'gasp'], [163, 'clap:4'], [290, 'laugh'], [328, 'gasp'], [347, 'clap:9']], [(16, 340, 'brush')], [(0, 'live'), (366, 'emblem'), (384, 'out')])
scene('fa-splice', 1, 'Splice', 160,
      {'ask': 14, 'cut': 38, 'silence': 40, 'tie': 58, 'trim1': 74, 'trim2': 84, 'trim3': 94, 'pull': 108, 'end': 126},
      [(12, 'cass', 'A bit shorter, please, Pip.'), (48, 'cass', 'I meant the end.'), (110, 'cass', 'There. Nobody saw that.')],
      [], [[38, 'snip'], [50, 'laugh'], [74, 'snip'], [84, 'snip'], [94, 'snip'], [109, 'gasp'], [114, 'clap:7']], [], [])
T = 200
scene('fa-06', 1, 'Ninety Seconds', 335,
      {'volunteer': 50, 'in': 110, 'locks': 125, 'curtain': 185, 'T0': T, 'lift': T + 14, 'hang': T + 30, 'silkUp': T + 48, 'frantic': T + 75, 'still': T + 88, 'bang': T + 90, 'horn': T + 93, 'reveal': T + 95, 'button': 326},
      [(8, 'ren', "If I get out, I'm going to need a lift home."), (54, 'ren', "Steel. Locks. Four of them. You've got strong hands. Do them up properly."), (168, 'ren', "Ninety seconds. Then the pins pull. I've asked them not to. They're pins."),
       (T + 18, 'ren', "I'm fine."), (T + 34, 'ren', "It's fine."), (T + 52, 'ren', 'One of these is stiff.'), (T + 66, 'ren', 'Talk among yourselves.'), (T + 87, 'ren', 'Two...'), (T + 97.5, 'ren', 'Anyone need a lift?')],
      [], [[125, 'lock'], [132, 'lock'], [139, 'lock'], [146, 'lock'], [T + 14, 'motor:16'], [T + 90, 'crash'], [T + 91, 'gasp'], [T + 93, 'horn'], [T + 94, 'motorcar:8'], [T + 95.1, 'cloth'], [T + 95.2, 'spark:3'], [T + 99, 'clap:16']], [(20, 160, 'low'), (T, 90, 'clock')], [])

# ---- ACT TWO. fa-07 begins at the first spark; its recording at 6.2
M = 6.2
m = lambda r: round(M + r, 2)
scene('fa-07', 2, "Nobody's There", 280,
      {'sparks': 0, 'jets1': .6, 'jets2': 1.2, 'header': 1.8, 'sparksOut': 5.0, 'dark': 5.2, 'music': M, 'hoop': m(.47), 'verse1': m(8.82), 'build1': m(25.52), 'sheets': m(33.86), 'chorus1': m(52.65), 'break1': m(69.34), 'verse2': m(73.52),
       'build2': m(90.21), 'tubes': m(98.56), 'chorus2': m(115.26), 'break2': m(131.95), 'bridge': m(136.13), 'last1': m(152.82), 'last2': m(169.52), 'gone1': m(169.52), 'gone2': m(173.69), 'gone3': m(177.87), 'gone4': m(182.04), 'hit': m(186.21), 'say': m(189.6), 'cup': m(211.2), 'end': 252},
      [(m(192.2), 'cass', "And that is how it's done.")],
      [(M, 'circus', 0, 193.2, 1)], [[0, 'spark:5'], [5.2, 'lamp'], [m(52.9), 'gasp'], [m(115.5), 'gasp'], [m(186.6), 'gasp'], [m(188.2), 'clap:4'], [m(196), 'clap:12'], [m(226), 'laugh'], [m(232), 'clap:6']], [], [(0, 'interval'), (5.2, 'out')])
scene('fa-08', 2, 'The Heavy Little Box', 310,
      {'lift1': 22, 'forget': 52, 'stateA': 56, 'try': 60, 'claim': 92, 'fail': 108, 'stateB': 138, 'second': 142, 'air': 172, 'down': 200, 'stateC': 204, 'stuck': 208, 'stateD': 262, 'end': 270},
      [(22, 'silas', 'Lift it. Good. Remember how that felt.'), (50, 'silas', 'Now forget.'), (74, 'silas', "It isn't heavy. You've just stopped believing in your arm."), (92, 'v7', 'Let me try!'), (128, 'silas', 'And you. With one finger, please.'), (178, 'silas', 'Hold it in the air. You may put it down whenever you like.'), (222, 'silas', 'Pick it up again.')],
      [], [[64, 'gasp'], [112, 'laugh'], [146, 'gasp'], [150, 'clap:6'], [212, 'laugh'], [266, 'clap:8']], [(0, 280, 'low')], [])
scene('fa-09', 2, 'Ten Good Reasons', 270,
      dict({'in': 24, 'wave': 46, 'shut': 55, 'open': 135, 'shut2': 160, 'lid': 202, 'end': 225}, **{f'blade{i + 1}': 63 + 6 * i for i in range(10)}, **{f'out{i + 1}': round(170 + 2.5 * i, 2) for i in range(10)}),
      [(8, 'ren', "Ten blades. I've counted the gaps. There are nine.")],
      [(round(202 - 33.39, 2), 'circus', 98.56, 33.39, .9)], [[56, 'lock']] + [[63 + 6 * i, 'blade'] for i in range(10)] + [[137, 'gasp'], [202, 'lock'], [203, 'gasp'], [205, 'clap:10']], [(20, 43, 'low')], [])
scene('fa-10', 2, 'Now, and Over There', 230,
      {'on': 0, 'behind': 40, 'in': 100, 'T0': 120, 'smoke': 121, 'white': 121.8, 'clear': 125.5, 'empty': 127.5, 'spot': 128, 'walk': 134, 'bow': 176, 'end': 200},
      [(66, 'augustin', 'I am told one should never leave a party without saying goodbye.'), (75, 'augustin', 'I disagree.')],
      [], [[128, 'bell'], [128.4, 'gasp'], [132, 'clap:14'], [178, 'clap:8']], [(0, 118, 'low'), (120, 8, 'rise')], [])
scene('fa-11', 2, 'The Box That Has Been There All Night', 360,
      {'ask1': 20, 'got1': 44, 'ask2': 80, 'got2': 104, 'ask3': 140, 'last': 200, 'recap': 206, 'lower': 217, 'key': 221, 'landed': 234, 'open': 245, 'read': 260, 'match1': 264, 'match2': 270, 'match3': 276, 'ps': 286, 'out': 344},
      [(18, 'silas', 'A city. Any city.'), (40, 'v9', '{city}.'), (47, 'silas', 'Change your mind if you like. No? Good.'), (80, 'silas', "A number, one to a thousand. Don't be reasonable."), (102, 'v10', '{number}.'), (140, 'silas', "You're going away tomorrow. You may take one thing."), (197, 'v11', '{object}.'),
       (206, 'silas', '{city}. {number}. And {object}.'), (217, 'silas', 'That box was here before you were. Pip, the key.'), (250, 'silas', 'Read it, please. All of it.'), (262, 'v11', '{city}.'), (268, 'v11', '{number}.'), (274, 'v11', '{object}.'), (286, 'v11', 'P.S. When the four of them have gone, ask Pip.')],
      [], [[217, 'motor:17'], [246, 'lock'], [264, 'gasp'], [270, 'gasp'], [277, 'clap:7'], [294, 'clap:6']], [(0, 330, 'low')], [(0, 'choices'), (344, 'out')])
scene('fa-12', 2, 'The Fifth Ace', 380,
      {'gather': 0, 'step': 74, 'silkUp': 90, 'shadows': 97, 'sink1': 140, 'sink2': 144, 'sink3': 148, 'sink4': 151.5, 'swapBack': 154, 'alone': 156, 'tug': 170, 'collar': 176, 'snap': 178, 'cards': 195, 'gap': 230, 'reprise': 250, 'repriseHit': 337.65, 'bonnet': 344, 'black': 366},
      [(8, 'cass', "We came in like this. It's only polite."), (182, 'cass', 'Get your cards out.'), (188, 'cass', 'Look at the plain side.'), (236, 'pip', 'I am on my break.')],
      [(97, 'open', 18.57, 9.14, .8), (106.14, 'open', 18.57, 9.14, .8), (178, 'open', 27.71, 21.67, 1), (250, 'circus', 98.56, 94.64, 1)], [[170.8, 'cloth'], [172, 'gasp'], [176.4, 'laugh'], [178, 'spark:3'], [179, 'gasp'], [181, 'clap:3'], [197, 'gasp'], [204, 'clap:6'], [240, 'laugh'], [337.65, 'spark:2.4'], [339, 'clap:12'], [358, 'laugh']], [(12, 80, 'low'), (118, 38, 'low'), (200, 48, 'room')], [])
# the bows, the good night, the sparks, the dark, and the lights again: the one end of the evening. 'black' to 'up' is as long as what is done in it takes (the company's row E1)
scene('fa-bows', 2, 'Good Night', 116,
      {'crew': 2, 'under': 10, 'silas': 18, 'ren': 25, 'augustin': 32, 'cass': 39, 'pip': 47, 'all': 56, 'off': 66, 'front': 71, 'bow': 76, 'say': 82, 'night': 86, 'sparks': 88, 'black': 92.4, 'up': 101.8, 'house': 103.3},
      [(82, 'cass', 'This is Now You See Me Live.'), (86, 'augustin', 'Good night.')], [(1, 'open', 27.71, 18.286, 1), (19.286, 'open', 27.71, 18.286, 1), (37.572, 'open', 27.71, 21.67, 1), (88, 'open', 45.99, 3.39, 1)], [[1, 'clap:74'], [76.5, 'clap:4.5'], [88, 'spark:4.4'], [88.6, 'gasp'], [89.5, 'clap:12'], [103, 'gasp'], [104, 'laugh'], [105.5, 'clap:9']], [], [])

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
