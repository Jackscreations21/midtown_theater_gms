// THE FILMS. Every one is made up for this game: titles, taglines, companies. A new one or two come out each Friday, in a fixed order, 78 in 52 weeks, then round again.
// slate(date) → what can be booked for the week that date is in; programme(date, choices) → which film is on which screen, from Friday to Thursday.
import { hash, rng, dateOf, plusDays, daysBetween, clamp } from './util.js';
export const EPOCH = '2026-01-02';                                // a Friday: the week numbers are counted from it
export const GENRES = { adventure: 'Adventure', comedy: 'Comedy', drama: 'Drama', romance: 'Romance', mystery: 'Mystery', space: 'Science fiction', horror: 'Horror', animated: 'Animated', musical: 'Musical', western: 'Western', sea: 'Sea story', documentary: 'Documentary' };
const COMPANIES = ['Paper Kettle Pictures', 'Longwick Films', 'The Blue Ladder Company', 'Ninth Pigeon Productions', 'Harrowgate Lane', 'Two Umbrellas', 'Wintergreen & Sons', 'Oddfellow Features'];
// title | genre | rating | minutes | pull (1 a small film to 5 the biggest) | the line under the title
const T = `The Lamplighter's Arithmetic|mystery|PG-13|118|4|Every light he lit was a number
Biscuits for the Admiral|comedy|PG|97|3|The navy marches on its elevenses
Far Side of the Orchard|drama|PG-13|112|2|Some fences keep the seasons out
Nine Hundred Moons of Odd|space|PG-13|131|5|One of them is looking back
Grizelda and the Upstairs Whale|animated|PG|94|5|It started with a drip
The Tuesday Burglars|comedy|PG-13|101|4|They never work weekends
Saltmarsh Bells|drama|R|124|2|The tide remembers who left
Copperhead Ferry|western|PG-13|109|3|One river. One rope. No witnesses
What the Cellar Hummed|horror|R|96|4|Do not learn the tune
A Waltz for Two Umbrellas|romance|PG|104|3|It only rained on them
The Cartographer's Goose|adventure|PG|116|4|She knows the way. He has the map
Slow Train to Pemberley Gap|western|PG-13|106|2|The robbery is running late
Hollow Star Station|space|PG-13|127|5|The crew is eleven. The table is set for twelve
My Brother the Weathervane|comedy|PG|92|2|He always knew which way it blew
The Understair People|horror|PG-13|99|3|They pay rent. In teeth
Marguerite Forgets|drama|PG-13|108|2|A love story told backwards, twice
Captain Thimble and the Paper Sea|animated|PG|89|4|Fold. Float. Do not get wet
The Glasshouse Inheritance|mystery|PG-13|114|3|Everyone could see who did it
Thirty Tubas|musical|PG|110|4|Nobody asked for one of them
Below the Kelp Line|sea|PG-13|121|4|The light stops first
The Last Yodel of Otto Brandl|musical|PG|103|2|The mountain sang back
Ember Road|adventure|PG-13|128|5|Four hundred miles. One match
Two Left Skates|romance|PG|98|3|They fell at the same time
The Quiet Commotion|comedy|PG-13|95|2|A library. A goat. An hour to go
Night Shift at the Comet Works|space|PG|113|3|Somebody has to polish them
Ivory Creek Holds Its Breath|western|R|117|3|The well went dry the day he came home
The Dollmaker's Third Floor|horror|R|102|4|The lift only stops for her
Pigeons of the Grand Boulevard|documentary|G|84|1|A year on one ledge
Rosalind in the Machine|drama|PG-13|119|3|She fixed clocks. Then she fixed one too many
The Marmalade Conspiracy|mystery|PG|107|4|It was in the toast
Hop, Said the Mountain|animated|G|86|4|So it did
Seven Winters of Anselm Pike|drama|R|138|2|The eighth was his own
Kites over Calloway|romance|PG|105|3|She held the string
Zero Gravity Bakery|animated|PG|91|5|Everything rises
The Harbormaster's Daughter's Dog|sea|PG|100|3|He has the best plan of any of them
Do Not Feed the Tenor|comedy|PG-13|99|3|Opening night. Closing kitchen
Gravel Kings|adventure|PG-13|111|3|The road was closed for a reason
A Lantern for Mrs. Okonjo|drama|PG|115|3|One street stayed up all night
The Teeth of Winter Lake|horror|R|94|3|The ice is not the thing cracking
Orbit of the Paper Queen|space|PG-13|134|4|Her crown is a satellite
Tap Shoes in the Attic|musical|PG|108|4|The ceiling kept perfect time
Dust Prayer|western|R|122|2|He buried three. Four came back
The Fog Collector|mystery|PG-13|110|3|He sold it by the jar
Everybody Loves Gerald's Boat|comedy|PG-13|93|4|Except Gerald
The Long Division of Joy|drama|PG-13|113|1|What is left over is ours
Tidewalker|sea|PG-13|126|5|She was born between waves
Mooncake Express|animated|PG|88|3|Next stop: the other side of the sky
Letters to a Lighthouse|romance|PG|102|3|It answered, once every nine seconds
Seventeen Doors Down|horror|PG-13|97|3|Count them again
The Great Turnip Regatta|comedy|PG|96|3|Row, vegetable, row
Iron Petals|adventure|PG-13|129|4|The garden was the weapon
The Bees of Halloran Street|documentary|G|82|1|Forty thousand neighbours
Beneath the Amber Observatory|mystery|PG-13|120|3|The telescope was pointing down
Cassiopeia's Mechanic|space|PG|116|4|Have wrench, will drift
A Hat for Every Funeral|comedy|PG-13|98|2|She only came for the sandwiches
Riverboat Serenade No. 9|musical|PG-13|118|4|The first eight sank
The Weight of Swallows|drama|R|127|2|They come home heavier
Old Man Meridian|western|PG-13|104|3|Noon found him first
Pudding Rock|animated|G|85|3|It wobbles. It watches. It wants a friend
The Interpreter of Knocks|horror|PG-13|100|3|Three means come in
Champagne for the Plumber|romance|PG-13|106|3|The pipes were only an excuse
The Sable Expedition|adventure|PG-13|132|5|The map ended. They did not
Mr. Finch Is Not at Home|mystery|PG|103|2|Mr. Finch is very much at home
Sixteen Fathoms of Silence|sea|R|123|3|The bell rang from below
The Yes Department|comedy|PG-13|94|3|They cannot say it
Parallel Lemonade|space|PG|101|2|Same stand. Other universe. Better sign
The Ballad of Tin Hat Annie Moss|musical|PG|112|3|Too loud for heaven
Snow on the Piano|romance|PG|107|3|He left the window open for her
Foxglove Terrace|drama|PG-13|111|2|Number six has never sold
The Clockwork Badger of Bremmen|animated|PG|93|4|Wound once. Never stopped
Red Kettle Canyon|western|PG-13|108|3|It boils at sundown
The Hourglass Heist Club|adventure|PG-13|115|4|Membership runs out
What Grew in Room Nine|horror|R|95|3|Housekeeping has stopped asking
A Year of Small Bridges|documentary|G|88|1|Two hundred of them, one man, one broom
Miss Peabody Drives to the Moon|comedy|PG|102|4|She has packed sandwiches
The Velvet Alibi|mystery|R|121|4|She was singing at the time
Cinderblock Rodeo|adventure|PG-13|109|3|Eight seconds. Forty storeys
Good Morning, Leviathan|sea|PG|119|4|It only wanted the time`;
const PEOPLE = 'Odile Farrant,Marcus Ebbs,Tilda Oyelaran,Ruben Castellane,June Halloway-Pratt,Ivo Szendrei,Nadia Pellerin,Theo Quillfeather,Bea Lindholm,Desmond Achterberg,Priya Venn,Caspar Moyle,Lorna Tidewell,Emeka Stroud,Wilhelmina Dace,Arlo Fenwright,Saoirse Pell,Hideo Marrow,Greta Onslow,Felix Barraclough'.split(',');
export const FILMS = T.split('\n').map((l, i) => { const [title, genre, rating, min, pull, line] = l.split('|'), id = 'f' + String(i + 1).padStart(2, '0'), r = rng('film|' + id), who = n => { const L = PEOPLE.slice(), o = []; while (o.length < n) o.push(L.splice(Math.floor(r() * L.length), 1)[0]); return o; }, P = who(4); return { n: i, id, title, genre, rating, min: +min, pull: +pull, line, seed: hash('film|' + id), company: COMPANIES[Math.floor(r() * COMPANIES.length)], director: P[0], cast: P.slice(1), hue: Math.floor(r() * 360) }; });
export const filmOf = id => FILMS.find(f => f.id === id) || null;
// the cinema's week begins on Friday
export const weekOf = key => { const d = dateOf(key).getDay(); return plusDays(key, -((d + 2) % 7)); };
export const weekNo = key => Math.round(daysBetween(EPOCH, weekOf(key)) / 7);
const perWeek = w => ((w % 2) + 2) % 2 ? 1 : 2, before = w => { const p = Math.floor(w / 2); return p * 3 + (((w % 2) + 2) % 2 ? 2 : 0); };   // (two, one, two, one …: 78 films in 52 weeks)
export const newIn = w => Array.from({ length: perWeek(w) }, (_, i) => FILMS[(((before(w) + i) * 31) % 78 + 78) % 78]);                                   // (31 steps round the list: the genres mixed)
export const RUN = 9;                                              // weeks a film can be had after it comes out
// how many want to see it in its n-th week (0 the first): big films open big and fall faster
export const fade = (f, n) => Math.pow([0, 0.80, 0.77, 0.72, 0.67, 0.62][f.pull], n);
export const appeal = (f, n) => [0, 0.34, 0.52, 0.80, 1.22, 1.85][f.pull] * fade(f, n);
// the share of the tickets the distributor takes in the n-th week, per cent: larger for a big film, largest in its first weeks (an estimate; the chains pay close to half over a film's life)
export const shareOf = (f, n) => { const S = f.pull >= 5 ? [62, 60, 56, 52, 47, 42, 38, 35, 35] : f.pull === 4 ? [58, 55, 51, 47, 43, 39, 36, 35, 35] : f.pull === 3 ? [53, 50, 46, 42, 38, 35, 35, 35, 35] : [46, 43, 40, 37, 35, 35, 35, 35, 35]; return S[clamp(n, 0, S.length - 1)]; };
export function slate(key) { const w = weekNo(key), out = []; for (let n = 0; n < RUN; n++) for (const f of newIn(w - n)) out.push({ film: f, week: n, out: plusDays(weekOf(key), -7 * n), appeal: appeal(f, n), share: shareOf(f, n) }); return out.sort((a, b) => b.appeal - a.appeal || a.film.n - b.film.n); }
export const coming = (key, n = 2) => { const w = weekNo(key), out = []; for (let i = 1; i <= n; i++) for (const f of newIn(w + i)) out.push({ film: f, out: plusDays(weekOf(key), 7 * i) }); return out; };
// what the manager books when he has not chosen: the best six by size of screen, the biggest film of all on a second screen while it is new, the last small screen shared by two
export const SCREENS = 6, BIG = [0, 1, 2, 3, 4, 5];                  // screens 1, 2 large; 3, 4 medium; 5, 6 small
export function manager(key) {
  const L = slate(key), out = [], twice = L[0].film.pull >= 4 && L[0].week <= 1; out.push([L[0].film.id]); out.push([L[1].film.id]); let i = 2; if (twice) out.push([L[0].film.id]); while (out.length < 5) out.push([L[i++].film.id]);
  const small = L.slice(i).filter(q => q.film.pull <= 3), a = small[0] || L[i], b = small.find(q => q !== a) || L[i + 1]; out.push([a.film.id, b.film.id]); return out;      // (6: one by day, the other in the evening)
}
// choices: { '2027-01-01': { 1: 'f07', 6: 'f12' } } — the Friday, then the screen's number and the film. Read as somebody else's text: a film that cannot be had that week is not taken
export function programme(key, choices = null) {
  const wk = weekOf(key), S = slate(key), have = new Map(S.map(q => [q.film.id, q])), M = manager(key), C = choices && typeof choices === 'object' && choices[wk] && typeof choices[wk] === 'object' ? choices[wk] : {};
  return M.map((ids, i) => { const c = typeof C[i + 1] === 'string' && have.has(C[i + 1]) ? C[i + 1] : null; return { screen: i + 1, his: !!c, films: (c ? [c] : ids).map(id => ({ ...have.get(id) })) }; });
}
