// THE WORST-KEPT SECRET: what stands on the floor in each scene, for finding ways round it: [X, D, width, depth, angle], the design frame's X and angle, D metres upstage.
import * as PLAN from '../../assets/worst-kept-secret/plan.js'; import { POSE as O, ALSO, FOOT } from '../../assets/worst-kept-secret/outdoors-plan.js'; import { POSE as I } from '../../assets/worst-kept-secret/indoors-plan.js';
const at = (p, w, d) => [p[0], -p[1], w, d, p[2] || 0], foot = (k, p = O[k]) => at(p, FOOT[k][0], FOOT[k][1]);
const town = [[-1.6, 5.5, 2.5, 1.35, 0], [0.6, 4.98, 0.5, 0.5, 0], [1.7, 5.32, 0.85, 0.85, -6], [-7.42, 1.56, 1.7, 0.45, 8], [0, 7.3, 19, 0.3, 0]], shopOut = at(PLAN.POSE.shopOut, 4.0, 2.4);
const onShop = (list, p = PLAN.POSE.shopIn) => list.map(([x, z, w, d]) => { const r = p[2] * PLAN.D2R; return [p[0] + x * Math.cos(r) + z * Math.sin(r), -(p[1] - x * Math.sin(r) + z * Math.cos(r)), w, d, p[2]]; });
const shop = p => onShop([[-1.15, 0.78, 1.5, 0.42], [0.8, -0.1, 0.5, 0.5], [0.9, -0.84, 2.1, 0.12], [-1.8, -0.84, 0.4, 0.12]], p), tables = [2, 3, 4].flatMap(n => [at(I['tb' + n], 0.55, 0.55)]), chairs = [2, 3, 4].flatMap(n => ['a', 'b'].map(k => at(I[`ch${n}${k}`], 0.32, 0.32)));
const hall = [...Array(12)].map((_, i) => at(I['hc' + (i + 1)], 0.32, 0.32)), stage = [at(I.rostA, 1.3, 0.8), at(I.rostB, 1.3, 0.8), at(I.trestle, 1.6, 0.6)];
export function obstaclesOf(id) {
  switch (id) {
    case 'wks-a1-s1': return [...town, foot('hedgeA'), foot('hedgeB'), foot('hedgeC'), shopOut];
    case 'wks-a1-s4': return [...town, foot('hedgeC', ALSO.hedgeCbus), shopOut, [-4.9, 3.5, 1.5, 3.4, 52]];
    case 'wks-a1-s2': case 'wks-a1-s5': return [...shop(), ...tables, ...chairs];
    case 'wks-a1-s3': return [...shop(PLAN.POSE.shopSplit), ...hall, ...stage];
    case 'wks-a1-s6': case 'wks-a1-s7': return [...hall, ...stage, at(I.easel, 0.9, 0.5), [5.5, 2.55, 2.6, 0.3, 0], at(I.hc13, 0.34, 0.34)];
    case 'wks-a2-entracte': case 'wks-a2-s1': return [...town.slice(0, 3), town[4], ...['tent', 'cake', 'jam', 'tombola', 'hoopla', 'coconut', 'castle'].map(k => foot(k)), at(O.bandstand, 2.2, 2.2)];
    case 'wks-a2-s2': return shop();
    case 'wks-a2-s3': return [[-2.3, 3.25, 3.6, 1.6, 0], at(I.crispHedge, 1.0, 0.5), foot('tent', ALSO.tentGarden)];
    case 'wks-a2-s4': return [...town.slice(0, 3), town[4], foot('tent'), foot('tombola', ALSO.tombolaNight), foot('coconut', ALSO.coconutNight), foot('trestle'), foot('packed'), foot('castle'), at(O.bandstand, 2.2, 2.2)];
    case 'wks-a2-s5': case 'wks-a2-s6': case 'wks-bows': return [...town, foot('hedgeC', ALSO.hedgeCbus), shopOut, [-4.9, 3.5, 1.5, 3.4, 52]];
    default: return [];
  }
}
