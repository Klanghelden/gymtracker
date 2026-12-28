// Bewegte Übungen: Die Figur macht die Übung in einer Schleife vor.
// Seitenansicht (Blick nach rechts): p Hüfte, t Neigung des Oberkörpers in Grad, a/b Hände nah/fern, f/e Füße nah/fern [x, y, Fußwinkel]
// Vorderansicht: p Hüfte, r/l Fußgelenke rechts/links im Bild, ar/al Winkel von Ober- und Unterarm (0 hängt, 180 zeigt nach oben)
// Jeder Schritt: [Millisekunden bis zum nächsten, Werte]. Was fehlt, bleibt wie im Schritt davor.
const MOVES = (() => {
  const G = 57.6, stand = { p: [30, 33], t: 3, hd: 0, a: [33, 35], b: [33, 35], f: [30, G, 0], e: [30, G, 0] };
  const plank = { p: [31, 45.4], t: 69, a: [47, 57.6], b: [47, 57.6], f: [7.5, 54.5, 78], e: [7.5, 54.5, 78] };
  const crouch = { p: [28, 47], t: 62, a: [46, 57.6], b: [46, 57.6], f: [33, G, 0], e: [33, G, 0] };
  const air = { p: [31, 23], t: 2, a: [34, -10], b: [34, -10], f: [30, 47.5, 55], e: [30, 47.5, 55] };
  const guard = { a: [41, 17], b: [43, 19] };
  return {
    'Burpees': { k: [[160, { ...stand, p: [32, 33], f: [32, G, 0], e: [32, G, 0], a: [35, 35], b: [35, 35] }], [420, {}], [400, crouch], [260, plank], [400, {}], [230, crouch], [190, { p: [30, 35], t: 22, a: [46, 21], b: [46, 21], f: [32, 56.6, 12], e: [32, 56.6, 12] }], [120, air], [190, {}], [150, { p: [30.5, 29.5], t: 5, a: [46, 14], b: [46, 14], f: [31, 54.5, 25], e: [31, 54.5, 25] }], [240, { ...stand, p: [30, 37], t: 12, f: [32, G, 0], e: [32, G, 0], a: [37, 38], b: [37, 38] }]] },
    'Liegestütze': { vb: '-2 -2 68 68', k: [[250, plank], [800, {}], [150, { p: [31, 52], t: 85.5, a: [46.5, 57.6], b: [46.5, 57.6] }], [650, {}]] },
    'Mountain Climbers': { vb: '-2 -2 68 68', k: [[330, { ...plank, p: [31, 44], t: 66, f: [7.5, 54.5, 78], e: [36, 54.5, 60] }], [90, { f: [36, 54.5, 60], e: [7.5, 54.5, 78] }], [330, {}], [90, { f: [7.5, 54.5, 78], e: [36, 54.5, 60] }]] },
    'Plank': { vb: '-2 -2 68 68', k: [[1400, { p: [29.5, 50.6], t: 81.5, a: [55, 57.6], b: [55, 57.6], f: [5, 54.5, 78], e: [5, 54.5, 78] }], [1400, { p: [29.5, 49.7], t: 82.5 }]] },
    'Kniebeuge ohne Gewicht': { k: [[250, stand], [950, {}], [250, { p: [20, 46], t: 34, a: [46, 29], b: [46, 29] }], [800, {}]] },
    'Squat Jumps': { k: [[160, { ...stand, p: [21, 45], t: 38, a: [20, 42], b: [20, 42] }], [230, {}], [190, { p: [28, 34], t: 18, a: [44, 24], b: [44, 24], f: [30, 56.6, 12], e: [30, 56.6, 12] }], [130, { ...air, p: [31, 22], f: [30, 46.5, 55], e: [30, 46.5, 55] }], [180, {}], [170, { p: [30, 29.5], t: 5, a: [46, 13], b: [46, 13], f: [30, 54.5, 25], e: [30, 54.5, 25] }], [260, { ...stand, p: [28, 37], t: 14, a: [36, 36], b: [36, 36] }]] },
    'Ausfallsprünge': { k: [[240, { ...stand, p: [30, 41], t: 4, f: [43, G, 0], e: [15, 54.5, 72], a: [23, 38], b: [43, 27] }], [280, {}], [280, { p: [30, 26], f: [33, 48.5, 30], e: [28, 48.5, 40], a: [34, 24], b: [34, 24] }], [240, { p: [30, 41], f: [15, 54.5, 72], e: [43, G, 0], a: [43, 27], b: [23, 38] }], [280, {}], [280, { p: [30, 26], f: [28, 48.5, 40], e: [33, 48.5, 30], a: [34, 24], b: [34, 24] }]] },
    'Kniehebelauf': { k: [[230, { ...stand, p: [30, 32.4], t: 2, f: [41, 43.5, 12], e: [29, G, 5], a: [23, 30], b: [42, 14] }], [230, { p: [30, 29.5], f: [36, 51, 10], e: [32, 52, 25], a: [30, 28], b: [36, 25] }], [230, { p: [30, 32.4], f: [29, G, 5], e: [41, 43.5, 12], a: [42, 14], b: [23, 30] }], [230, { p: [30, 29.5], f: [32, 52, 25], e: [36, 51, 10], a: [36, 25], b: [30, 28] }]] },
    'Sprints': { k: [[170, { ...stand, p: [30, 33.5], t: 14, f: [44, 44.5, 5], e: [18, 54.5, 60], a: [24, 32], b: [47, 17] }], [170, { p: [30, 31], f: [41, 54, -5], e: [16, 42, 95], a: [31, 30], b: [40, 27] }], [170, { p: [30, 33.5], f: [18, 54.5, 60], e: [44, 44.5, 5], a: [47, 17], b: [24, 32] }], [170, { p: [30, 31], f: [16, 42, 95], e: [41, 54, -5], a: [40, 27], b: [31, 30] }]] },
    'Schattenboxen': { k: [[260, { p: [27, 34.6], t: 7, hd: 4, f: [17, 55.4, 28], e: [38, G, 0], ...guard }], [130, {}], [80, { p: [28.5, 34.8], b: [49, 16] }], [160, {}], [200, { p: [27, 34.6], ...guard }], [150, {}], [90, { p: [30.5, 35], t: 12, a: [52, 16.5] }], [210, {}]] },
    'Hampelmann': { v: 1, k: [[110, { p: [32, 33.9], r: [35.6, 57.8], l: [28.4, 57.8], ar: [14, 6], al: [14, 6] }], [200, {}], [200, { p: [32, 30.5], r: [41, 54], l: [23, 54], ar: [85, 90], al: [85, 90] }], [110, { p: [32, 35.6], r: [46, 57.8], l: [18, 57.8], ar: [152, 168], al: [152, 168] }], [200, {}], [200, { p: [32, 30.5], r: [41, 54], l: [23, 54], ar: [85, 90], al: [85, 90] }]] },
    'Skater Jumps': { v: 1, k: [[190, { p: [43, 38], r: [47, 57.8], l: [23, 53], ar: [40, 110], al: [-30, -70], n: [-2.5, 0] }], [230, {}], [230, { p: [32, 30], r: [40, 51.5], l: [24, 51.5], ar: [30, 40], al: [30, 40], n: [0, 0] }], [190, { p: [21, 38], r: [41, 53], l: [17, 57.8], ar: [-30, -70], al: [40, 110], n: [2.5, 0] }], [230, {}], [230, { p: [32, 30], r: [40, 51.5], l: [24, 51.5], ar: [30, 40], al: [30, 40], n: [0, 0] }]] },
    'Plank Jacks': { v: 1, back: 1, top: 1, k: [[160, { p: [32, 35], r: [35, 58.9], l: [29, 58.9], ar: [172, 180], al: [172, 180] }], [280, {}], [160, { r: [47.5, 56.6], l: [16.5, 56.6] }], [280, {}]] },
    'Seilspringen': { v: 1, rope: 1, k: [[250, { p: [32, 34.3], r: [35.4, 57.8], l: [28.6, 57.8], ar: [22, 62], al: [22, 62] }], [250, { p: [32, 29.5], r: [35.4, 53], l: [28.6, 53], ar: [20, 56], al: [20, 56] }]] },
    'Box Jumps': { g: 'M-3 60.8H67M39 49H61V60H39Z', k: [[250, { ...stand, p: [17, 33], f: [17, G, 0], e: [17, G, 0], a: [20, 35], b: [20, 35] }], [450, {}], [130, { p: [8, 45], t: 38, a: [7, 42], b: [7, 42] }], [200, {}], [170, { p: [20, 32], t: 24, a: [32, 32], b: [32, 32], f: [21, 54, 20], e: [21, 54, 20] }], [230, { p: [31, 19], t: 14, f: [35, 36, 10], e: [35, 36, 10], a: [46, 0], b: [46, 0] }], [200, { p: [41, 34.5], t: 34, f: [49, 45.4, 0], e: [49, 45.4, 0], a: [63, 18], b: [63, 18] }], [450, {}], [350, { p: [49, 21], t: 3, a: [52, 23], b: [52, 23] }], [450, {}], [350, { p: [34, 26], t: 12, f: [47, 45.4, 0], e: [19, 47, 20], a: [36, 27], b: [42, 24] }], [300, { p: [22, 33.5], t: 8, f: [32, 48, 10], e: [17, G, 0], a: [24, 35], b: [27, 34] }]] },
    'Reverse Lunges': { k: [[350, { ...stand, p: [36, 33], f: [36, G, 0], e: [36, G, 0], a: [38, 35], b: [38, 35] }], [200, {}], [380, { p: [32, 34.5], t: 5, e: [22, 53, 35], a: [35, 36], b: [35, 36] }], [300, { p: [25, 41.5], t: 7, e: [11, 54.5, 72], a: [30, 42], b: [30, 42] }], [380, {}], [350, { p: [32, 34.5], t: 5, e: [22, 53, 35], a: [35, 36], b: [35, 36] }], [350, { p: [36, 33], t: 3, e: [36, G, 0], a: [38, 35], b: [38, 35] }], [200, {}], [380, { p: [32, 34.5], t: 5, f: [22, 53, 35], a: [35, 36], b: [35, 36] }], [300, { p: [25, 41.5], t: 7, f: [11, 54.5, 72], a: [30, 42], b: [30, 42] }], [380, {}], [350, { p: [32, 34.5], t: 5, f: [22, 53, 35], a: [35, 36], b: [35, 36] }]] },
    'Kettlebell Swings': { kb: 1, k: [[120, { p: [18, 40], t: 62, hd: -14, a: [21, 48], b: [21, 48], f: [27, G, 0], e: [27, G, 0] }], [330, {}], [330, { p: [24, 35], t: 26, hd: -6, a: [38, 40], b: [38, 40] }], [150, { p: [28, 33.4], t: -2, hd: 0, a: [46, 18], b: [46, 18] }], [330, {}], [330, { p: [24, 35], t: 26, hd: -6, a: [38, 40], b: [38, 40] }]] },
    'Crunches': { raw: 'crunch', vb: '-2 -2 68 68', k: [[250, { h: [11, 45.5], n: [20, 48.5], p: [35, 48], a: [[26, 41, 15, 41]] }], [650, {}], [300, { h: [18, 34.5], n: [22.5, 41.5], p: [35, 48], a: [[29, 34, 20, 30]], q: 2 }], [800, {}]] },
    'Bicycle Crunches': { raw: 'bicycle', vb: '-2 -2 68 68', k: [[180, { a: [[28, 35, 18, 32], [31, 38, 20, 33]], l: [[41, 36, 52, 40], [48, 46, 59, 43]] }], [520, {}], [180, { h: [16.5, 34.5], a: [[31, 38, 20, 32], [28, 35, 18, 32]], l: [[48, 46, 59, 43], [41, 36, 52, 40]] }], [520, {}]] },
    'Dead Bug': { raw: 'bug', vb: '-2 -2 68 68', k: [[500, {}], [900, {}], [250, { a: [[18, 40, 18, 30], [18, 40, 18, 30]], l: [[38, 36, 50, 35], [38, 36, 50, 35]] }], [900, {}], [500, { a: [[11, 41, 5, 34], [18, 40, 18, 30]], l: [[47, 46, 58, 47], [38, 36, 50, 35]] }], [900, {}], [250, { a: [[18, 40, 18, 30], [18, 40, 18, 30]], l: [[38, 36, 50, 35], [38, 36, 50, 35]] }], [900, {}]] },
    'Glute Bridge': { raw: 'bridge', vb: '-2 -2 68 68', k: [[250, { p: [34, 52.5], l: [[45, 39, 47, 56, 51, 56]] }], [700, {}], [600, { p: [33, 41.5], l: [[45, 36, 47, 56, 51, 56]] }], [900, {}]] },
    'Battle Ropes': { raw: 'ropes', ropes: 1, k: [[260, { a: [[33, 27, 42, 20], [36, 32, 42, 39]] }], [260, { a: [[33, 32, 41, 39], [36, 28, 43, 20]] }]] },
    // Dehnübungen: ganze Haltungen aus POSE, q rundet den Rücken
    'Katze-Kuh': { raw: 'cat', vb: '-2 -2 68 68', k: [[900, { h: [49.5, 41.5], n: [43, 34], p: [25, 36], q: 5.5 }], [1500, {}], [900, { h: [52.8, 27.5], n: [44.5, 33], p: [25, 34.5], q: -3 }], [1500, {}]] },
    'Kindhaltung': { raw: 'child', vb: '-2 -2 68 68', k: [[500, { h: [54, 38], n: [47, 36], p: [30, 37], a: [[52, 46, 57, 55]] }], [1500, {}], [2200, { h: [46, 50], n: [38, 47], p: [20, 45], a: [[48, 54, 59, 55]] }], [1400, {}]] },
    'Kobra': { raw: 'cobra', vb: '-2 -2 68 68', k: [[500, { h: [51, 46], n: [43, 49], p: [26, 51], a: [[37, 45, 45, 54]] }], [1500, {}], [1900, { h: [45, 25], n: [41, 34], p: [28, 49], a: [[43, 44, 45, 54]] }], [1500, {}]] },
    'Herabschauender Hund': { raw: 'pike', vb: '-2 -2 68 68', k: [[500, { h: [52, 40], n: [45, 36], p: [25, 36], a: [[47, 46, 47, 55]], l: [[26, 53, 12, 53]] }], [1400, {}], [2000, { h: [44, 46], n: [40, 38], p: [28, 20], a: [[48, 44, 47, 55]], l: [[19, 37, 12, 53]] }], [1400, {}]] },
    'Hüftbeuger dehnen': { raw: 'hipflex', k: [[500, { h: [24, 13], n: [23, 22], p: [22, 37], a: [[29, 31, 38, 35]], l: [[37, 40, 41, 56, 46, 56], [22, 53, 9, 55]] }], [1400, {}], [1900, { h: [34, 14.5], n: [32, 23.5], p: [30, 38.5], a: [[37, 32, 43, 39]], l: [[44, 42, 41, 56, 46, 56], [24, 53, 9, 55]] }], [1400, {}]] },
    'Weltbeste Dehnung': { raw: 'world', k: [[600, { a: [[39, 41, 38, 53], [42, 41, 43, 53]], h: [46, 31] }], [700, {}], [700, { a: [[39, 41, 38, 53], [48, 33, 57, 29]], h: [45.5, 29] }], [1800, { a: [[39, 41, 38, 53], [38, 19, 39, 9]], h: [43, 26] }], [700, {}], [700, { a: [[39, 41, 38, 53], [48, 33, 57, 29]], h: [45.5, 29] }]] },
    'Tiefe Hocke halten': { raw: 'deepsq', k: [[400, { h: [32, 9], n: [32, 18], p: [32, 33], a: [[41, 27, 33, 24]], l: [[41, 45, 44, 57]] }], [1400, {}], [900, { h: [32, 20], n: [32, 29], p: [32, 46], a: [[41, 41, 33, 37]], l: [[46, 42, 44, 57]] }], [900, { l: [[48, 43, 44, 57]] }], [900, { l: [[46, 42, 44, 57]] }], [1300, {}]] },
    'Vorbeuge': { raw: 'fold', k: [[500, { h: [29, -2], n: [28, 7], p: [27, 23], a: [[28, 17, 30, 27]] }], [900, {}], [900, { h: [51, 18], n: [42, 19], p: [25, 23], a: [[43, 29, 43, 39]] }], [2000, { h: [43, 40], n: [37, 34], p: [27, 23], a: [[38, 43, 36, 53]] }], [900, {}], [900, { h: [51, 18], n: [42, 19], p: [25, 23], a: [[43, 29, 43, 39]] }]] },
    'Taube': { raw: 'pigeon', k: [[600, {}], [1500, {}], [2000, { h: [44, 26.5], n: [38, 33], p: [27, 44.5], a: [[45, 42, 49, 52]] }], [1500, {}]] },
    'Schmetterling': { raw: 'bfly', k: [[1300, { l: [[49, 46, 36, 55]] }], [900, { l: [[51, 52, 36, 55]] }], [1300, {}]] },
    'Beinrückseite dehnen': { raw: 'hamst', vb: '-2 -2 68 68', k: [[400, { a: [[28, 46, 38, 43]], l: [[48, 41, 60, 31], [47, 52, 59, 53]] }], [1400, {}], [2000, { a: [[26, 42, 34, 35]], l: [[38, 35, 38, 19], [47, 52, 59, 53]] }], [1400, {}]] },
    'Waden dehnen': { raw: 'calfst', k: [[500, { h: [31, 13], n: [28, 22], p: [23, 37], a: [[39, 24, 51, 21]], l: [[33, 46, 37, 57, 42, 57], [17, 47, 11, 56]] }], [1300, {}], [2000, { h: [40, 15], n: [36, 24], p: [30, 38.5], a: [[42, 31, 52, 23]], l: [[41, 47, 37, 57, 42, 57], [21, 47.5, 11, 56]] }], [1300, {}]] },
    'Brust dehnen': { raw: 'door', k: [[500, { h: [28, 11], n: [27, 20], p: [25, 36], a: [[21, 18, 22, 8]], l: [[34, 46, 38, 57, 43, 57], [22, 47, 16, 56]] }], [1300, {}], [2000, { h: [37, 12], n: [35, 21], p: [31, 36.5], a: [[26, 18, 22, 8]], l: [[39, 46, 38, 57, 43, 57], [25, 47, 16, 56]] }], [1300, {}]] },
    'Schultern mit Stab': { raw: 'stick', stick: 1, k: [[400, { a: [[44, 36, 52, 43]] }], [1000, {}], [1000, { a: [[46, 28, 56, 27]] }], [900, { a: [[45, 21, 52, 11]] }], [1000, {}], [1000, { a: [[46, 28, 56, 27]] }]] },
    'Brustwirbelsäule drehen': { raw: 'trot', vb: '-2 -2 68 68', k: [[500, { h: [49.5, 39], a: [[40, 46, 40, 54], [43, 46, 44, 54]] }], [800, {}], [800, { h: [49.5, 36], a: [[40, 46, 40, 54], [52, 39, 61, 35]] }], [1700, { h: [47.5, 32], a: [[40, 46, 40, 54], [43, 24, 43, 13]] }], [800, {}], [800, { h: [49.5, 36], a: [[40, 46, 40, 54], [52, 39, 61, 35]] }]] },
    'Faszienrolle Rücken': { raw: 'roll', vb: '-2 -2 68 68', k: [[1300, { h: [10, 40], n: [17, 44], p: [31, 47], a: [[21, 35, 12, 34]], l: [[42, 38.5, 47, 56, 52, 56]], w: [22, 53] }], [200, {}], [1300, { h: [17, 40], n: [24, 44], p: [38, 47], a: [[28, 35, 19, 34]], l: [[46.5, 37.5, 47, 56, 52, 56]], w: [25.5, 53] }], [200, {}]] },
    'Baum': { raw: 'tree', g: 'M8 63H56', k: [[600, { a: [[41, 36, 34, 33]], l: [[37, 51, 37, 60], [28, 51, 28, 60]] }], [1000, {}], [500, { a: [[41, 36, 34, 33]], l: [[46, 45, 36, 51], [28, 51, 28, 60]] }], [700, {}], [700, { a: [[45, 26, 34, 19]] }], [1900, { a: [[41, 18, 34, 7]] }], [700, {}], [700, { a: [[45, 26, 34, 19]] }], [900, { a: [[41, 36, 34, 33]] }]] }
  };
})();
const MV = (() => {
  const T = 16, U = 9, F = 9.5, TH = 12.6, S = 12.6, H = 9.4, rad = Math.PI / 180;
  // Zwei Glieder fester Länge von a nach b: liefert das Gelenk dazwischen, gebeugt zur Seite s, und das erreichbare Ende
  const ik = (a, b, l1, l2, s) => {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01; const m = Math.min(l1 + l2 - .05, Math.max(Math.abs(l1 - l2) + .5, d)); dx *= m / d; dy *= m / d; d = m;
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), ux = dx / d, uy = dy / d;
    return [a[0] + ux * x + uy * h * s, a[1] + uy * x - ux * h * s, a[0] + dx, a[1] + dy];
  };
  // Weicher Verlauf durch die Schritte: Zwischenschritte werden ohne Abbremsen durchlaufen, nur an Umkehrpunkten und beim Halten steht die Figur
  const tan = (a, b, h, k) => a * b <= 0 ? 0 : 3 * (h + k) / ((2 * k + h) / a + (k + 2 * h) / b);
  const mix = (o, a, b, c, h0, h, h1, q) => {
    if (Array.isArray(a)) return a.map((v, i) => mix(o[i], v, b[i], c[i], h0, h, h1, q));
    const d = (b - a) / h, m0 = tan((a - o) / h0, d, h0, h), m1 = tan(d, (c - b) / h1, h, h1), t = q * q, u = t * q;
    return a * (2 * u - 3 * t + 1) + h * m0 * (u - 2 * t + q) + b * (3 * t - 2 * u) + h * m1 * (u - t);
  };
  Object.values(MOVES).forEach(m => { let c = {}; if (m.raw) { const { h, n, p, a, l } = POSE[m.raw]; c = { h, n, p, a, l, q: 0 }; } m.k = m.k.map(([ms, o]) => [ms, c = { hd: 0, n: [0, 0], ...c, ...o }]); m.len = m.k.reduce((a, k) => a + k[0], 0); });
  function at(m, ms) {
    ms %= m.len; let i = 0; while (ms >= m.k[i][0]) ms -= m.k[i++][0];
    const N = m.k.length, [h, a] = m.k[i], [h0, o] = m.k[(i + N - 1) % N], [h1, b] = m.k[(i + 1) % N], c = m.k[(i + 2) % N][1];
    return Object.fromEntries(Object.keys(a).map(k => [k, mix(o[k], a[k], b[k], c[k], h0, h, h1, ms / h)]));
  }
  function pose(m, ms) {
    const o = at(m, ms), p = o.p, g = m.g || (m.top ? '' : 'M-3 60.8H67');
    if (m.raw) {
      const { v, g: g0 } = POSE[m.raw], r = { ...o, v, g: m.g || g0, w: o.w ? [['d', ...o.w]] : 0 };
      if (m.stick) { const y = o.a[0][3], d = `M6 ${y}H58`; if (y < 20) r.g = d; else { r.g = ''; r.x = FIG.P('g', d); } }
      if (m.ropes) r.c = o.a.map(([, , x, y], i) => { const k = (y - 29.5) * .9, e = i ? 47 : 43; return `M${x} ${y}C${x + 5} ${y - k * .4} ${x + 6} ${e - 8 - k} ${x + 11} ${e - 4 - k * .5}S${x + 17} ${e + 10} 67 ${e + 12}`; }).join('');
      return r;
    }
    if (m.v) {
      const n = [p[0] + o.n[0], p[1] - 15], arm = ([a, b], z) => { const x = n[0] + 7 * z, y = n[1] + 1.5, ex = x + Math.sin(a * rad) * U * z, ey = y + Math.cos(a * rad) * U; return [ex, ey, ex + Math.sin(b * rad) * F * z, ey + Math.cos(b * rad) * F]; };
      const leg = (f, z) => ik([p[0] + 3.6 * z, p[1]], f, 12, 12, z), A = [arm(o.ar, 1), arm(o.al, -1)]; let c = '';
      if (m.rope) { const w = ms % m.len / m.len * 2 * Math.PI, y = 22 - Math.cos(w) * 47, [x1, y1, x2, y2] = [A[0][2], A[0][3], A[1][2], A[1][3]]; c = `M${x1} ${y1}C${x1 + 14} ${y} ${x2 - 14} ${y} ${x2} ${y2}`; }
      return { v: 1, back: m.back, x0: m.top ? '<rect x="8" y="-9" width="48" height="76" rx="4" fill="var(--steel)" opacity=".35"/>' : '', h: [n[0] + o.n[0] * .4, n[1] - 9], n, p, a: A, l: [leg(o.r, 1), leg(o.l, -1)], g, c };
    }
    const t = o.t * rad, k = (o.t + o.hd) * rad, n = [p[0] + T * Math.sin(t), p[1] - T * Math.cos(t)], h = [n[0] + H * Math.sin(k), n[1] - H * Math.cos(k)];
    const leg = f => { const q = ik(p, f, TH, S, 1); return [...q, q[2] + 4 * Math.cos(f[2] * rad), q[3] + 4 * Math.sin(f[2] * rad)]; };
    const A = [ik(n, o.a, U, F, -1), ik(n, o.b, U, F, -1)];
    return { n, p, h, a: A, l: [leg(o.f), leg(o.e)], g, w: m.kb ? [['d', A[0][2] + 1.5, A[0][3] + 2.5]] : 0 };
  }
  const draw = (name, ms) => figure(pose(MOVES[name], ms), {});
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let raf = 0, last = 0;
  // Zeichnet alle sichtbaren bewegten Bilder neu, bis zu 60-mal pro Sekunde, und hält an, wenn keines mehr da ist
  function loop(now) {
    const l = document.querySelectorAll('svg[data-mv]'); if (!l.length || calm.matches) { raf = 0; return; }
    if (now - last > 12) { last = now; l.forEach(s => { s.innerHTML = draw(s.dataset.mv, now); }); }
    raf = requestAnimationFrame(loop);
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(loop); };
  return { draw, run, len: n => MOVES[n].len };
})();
// Bewegtes Bild, wenn es eines gibt, sonst das Standbild
const exMove = name => { if (!MOVES[name]) return exIcon(name); setTimeout(MV.run); return `<svg class="exi mv ${FEM.on ? 'frau' : ''}" data-mv="${name}" viewBox="${MOVES[name].vb || '-7 -15 78 78'}" role="img" aria-label="${name} in Bewegung">${MV.draw(name, 0)}</svg>`; };

// ---------- Kurze Anleitungen ----------
// Übung | Kurzfassung für den Kurs | Schritte, getrennt mit ; | leichtere Variante oder Tipp
const HOW = Object.fromEntries(`Burpees|Hocke, Beine nach hinten, zurück, hochspringen|Stell dich hüftbreit hin.;Geh in die Hocke und setz die Hände vor dir auf den Boden.;Spring mit beiden Füßen nach hinten in die Liegestützposition.;Spring mit den Füßen wieder zu den Händen.;Spring hoch und streck die Arme über den Kopf.|Leichter: Steig mit den Füßen nacheinander nach hinten und vorn und lass den Sprung weg.
Mountain Climbers|Liegestützposition, Knie abwechselnd zur Brust|Geh in die Liegestützposition, Hände unter den Schultern.;Zieh ein Knie Richtung Brust.;Wechsle die Beine zügig, als würdest du bergauf laufen.;Lass die Hüfte dabei unten.|Leichter: Mach die Schritte langsam und ohne Sprung.
Hampelmann|Beine auseinander springen, Arme über den Kopf|Stell dich gerade hin, die Arme hängen an der Seite.;Spring mit den Beinen auseinander und führ die Arme seitlich nach oben.;Spring wieder zusammen und nimm die Arme runter.|Leichter: Steig abwechselnd zur Seite, statt zu springen.
Kniebeuge ohne Gewicht|Po nach hinten unten, Fersen am Boden|Stell dich schulterbreit hin, die Zehen zeigen leicht nach außen.;Schieb den Po nach hinten und geh runter, als würdest du dich setzen.;Streck die Arme nach vorn, der Rücken bleibt gerade.;Drück dich über die ganzen Füße wieder hoch.|Leichter: Setz dich kurz auf einen Stuhl und steh wieder auf.
Squat Jumps|Tief in die Hocke, dann kräftig hochspringen|Geh in die Kniebeuge und nimm die Arme nach hinten.;Spring kräftig nach oben und schwing die Arme mit.;Lande weich auf den Fußballen und geh direkt wieder in die Hocke.|Leichter: Mach schnelle Kniebeugen ohne Sprung.
Ausfallsprünge|Ausfallschritt, im Sprung die Beine wechseln|Mach einen großen Ausfallschritt, beide Knie sind gebeugt.;Spring hoch und wechsle in der Luft die Beine.;Lande weich im Ausfallschritt auf der anderen Seite.|Leichter: Mach die Ausfallschritte im Wechsel ohne Sprung.
Skater Jumps|Seitlich von einem Bein aufs andere springen|Stell dich auf ein Bein, das Knie ist leicht gebeugt.;Spring seitlich auf das andere Bein, wie beim Eisschnelllauf.;Führ das freie Bein nach hinten und schwing die Arme mit.;Lande weich und spring gleich zurück.|Leichter: Mach große Schritte zur Seite, statt zu springen.
Kniehebelauf|Auf der Stelle laufen, Knie bis Hüfthöhe|Lauf auf der Stelle.;Zieh die Knie abwechselnd bis auf Hüfthöhe.;Nimm die Arme mit, der Oberkörper bleibt aufrecht.|Leichter: Marschier auf der Stelle mit hohen Knien.
Plank Jacks|Unterkörper macht den Hampelmann, Arme bleiben|Geh in die Liegestützposition, der Körper ist gerade.;Spring mit den Füßen auseinander.;Spring wieder zusammen, die Hüfte bleibt ruhig.|Du siehst die Figur hier von oben. Leichter: Setz die Füße nacheinander nach außen.
Schattenboxen|Locker stehen, abwechselnd gerade schlagen|Stell dich seitlich versetzt hin, die Knie sind locker.;Halt die Fäuste vor dem Gesicht.;Schlag abwechselnd links und rechts gerade nach vorn.;Dreh die Hüfte beim Schlag mit und zieh die Faust gleich zurück.|Streck den Ellenbogen nie ganz durch.
Plank|Auf die Unterarme, Körper bleibt gerade|Stütz dich auf Unterarme und Zehen, die Ellenbogen sind unter den Schultern.;Halt den Körper vom Kopf bis zu den Fersen gerade.;Spann Bauch und Po an und atme ruhig weiter.|Leichter: Setz die Knie ab.
Liegestütze|Brust Richtung Boden, Körper bleibt gerade|Setz die Hände etwas breiter als die Schultern auf.;Senk die Brust kontrolliert Richtung Boden.;Drück dich wieder hoch, der Körper bleibt die ganze Zeit gerade.|Leichter: Setz die Knie ab oder stütz dich auf eine Bank.
Seilspringen|Kleine Sprünge, das Seil kommt aus dem Handgelenk|Halt die Ellenbogen nah am Körper.;Dreh das Seil aus den Handgelenken.;Spring nur ein paar Zentimeter hoch und lande auf den Fußballen.|Leichter: Spring ohne Seil und dreh nur die Hände mit.
Sprints|So schnell laufen, wie es geht|Lehn dich leicht nach vorn.;Drück dich kräftig vom Boden ab und zieh die Knie nach vorn.;Schwing die Arme mit angewinkelten Ellenbogen mit.|Wärm dich vorher gut auf.
Battle Ropes|Halbe Hocke, Seile abwechselnd auf und ab|Geh leicht in die Knie, der Rücken bleibt gerade.;Halt in jeder Hand ein Seilende.;Schwing die Arme schnell abwechselnd auf und ab.|Leichter: Schwing beide Seile gleichzeitig und langsamer.
Katze-Kuh|Rücken langsam rund, dann ins Hohlkreuz|Geh in den Vierfüßlerstand.;Mach beim Ausatmen den Rücken rund, das Kinn geht zur Brust.;Lass beim Einatmen den Bauch sinken und schau leicht nach vorn.|Beweg dich langsam im Atemtempo.
Kindhaltung|Po auf die Fersen, Arme lang nach vorn|Knie dich hin und setz den Po auf die Fersen.;Beug dich nach vorn und streck die Arme lang aus.;Leg die Stirn ab und atme ruhig.|Leg dir ein Kissen unter, wenn der Po nicht bis zu den Fersen kommt.
Kobra|Bauchlage, Oberkörper sanft anheben|Leg dich auf den Bauch, die Hände liegen unter den Schultern.;Heb den Oberkörper sanft an, die Hüfte bleibt am Boden.;Zieh die Schultern weg von den Ohren.|Geh nur so hoch, wie es sich im Rücken gut anfühlt.
Herabschauender Hund|Po hoch, Rücken lang, Fersen Richtung Boden|Starte im Vierfüßlerstand.;Heb die Knie und schieb den Po nach hinten oben.;Mach den Rücken lang und drück die Fersen Richtung Boden.|Beug die Knie leicht, wenn es hinten in den Beinen zieht.
Hüftbeuger dehnen|Kniestand, Hüfte nach vorn schieben|Knie dich auf ein Bein, der andere Fuß steht vorn.;Spann den Po an und schieb die Hüfte nach vorn.;Halt den Oberkörper aufrecht. Nach der Hälfte die Seite wechseln.|Leg dir ein Kissen unter das Knie.
Weltbeste Dehnung|Großer Ausfallschritt, Arm nach oben drehen|Mach einen großen Ausfallschritt und setz beide Hände innen neben den Fuß.;Dreh den Oberkörper auf und streck einen Arm zur Decke.;Schau der Hand nach, halte kurz und wechsle dann die Seite.|Leichter: Setz das hintere Knie ab.
Tiefe Hocke halten|Tief hocken, Fersen am Boden, Brust auf|Stell dich etwas breiter als schulterbreit hin.;Geh so tief wie möglich in die Hocke.;Drück mit den Ellenbogen die Knie nach außen und mach dich lang.|Leichter: Leg dir etwas unter die Fersen oder halt dich fest.
Vorbeuge|Oberkörper locker nach unten hängen lassen|Stell dich hüftbreit hin.;Beug dich langsam aus der Hüfte nach vorn.;Lass Kopf und Arme locker hängen.|Beug die Knie leicht, das schont den Rücken.
Taube|Ein Bein angewinkelt vorn, das andere lang hinten|Bring aus dem Vierfüßlerstand ein Knie nach vorn zwischen die Hände.;Streck das andere Bein lang nach hinten.;Lass die Hüfte sinken. Nach der Hälfte die Seite wechseln.|Hör auf, wenn es im Knie zieht.
Schmetterling|Fußsohlen zusammen, Knie nach außen sinken lassen|Setz dich hin und leg die Fußsohlen aneinander.;Halt die Füße fest und mach den Rücken lang.;Lass die Knie locker nach außen sinken.|Setz dich auf ein Kissen, wenn der Rücken rund wird.
Beinrückseite dehnen|Rückenlage, gestrecktes Bein zu dir ziehen|Leg dich auf den Rücken, ein Bein bleibt lang am Boden.;Heb das andere Bein gestreckt an und fass es hinten am Oberschenkel.;Zieh es sanft zu dir, bis du ein leichtes Ziehen spürst. Nach der Hälfte die Seite wechseln.|Leichter: Beug das Knie etwas oder leg ein Handtuch um den Fuß.
Waden dehnen|Hinteres Bein gestreckt, Ferse am Boden|Stütz dich an einer Wand ab.;Stell ein Bein gestreckt nach hinten, die Ferse bleibt am Boden.;Lehn dich nach vorn. Nach der Hälfte die Seite wechseln.|Beide Füße zeigen gerade nach vorn.
Brust dehnen|Unterarm an den Türrahmen, Brust nach vorn|Leg den Unterarm auf Schulterhöhe an einen Türrahmen.;Dreh den Oberkörper langsam davon weg.;Halte und wechsle nach der Hälfte die Seite.|Lass die Schulter dabei unten.
Schultern mit Stab|Stab mit gestreckten Armen über den Kopf führen|Fass einen Stab oder ein Handtuch sehr breit.;Führ ihn mit gestreckten Armen langsam über den Kopf nach hinten.;Führ ihn genauso langsam wieder nach vorn.|Greif breiter, wenn es klemmt.
Brustwirbelsäule drehen|Vierfüßlerstand, einen Arm zur Decke drehen|Geh in den Vierfüßlerstand.;Führ einen Arm zur Seite und nach oben und dreh den Oberkörper mit auf.;Schau der Hand nach und dreh langsam wieder zurück. Nach der Hälfte die Seite wechseln.|Beweg nur den Oberkörper, die Hüfte bleibt ruhig.
Faszienrolle Rücken|Langsam über den oberen Rücken rollen|Leg dich mit dem oberen Rücken auf die Rolle, die Füße stehen auf.;Nimm die Hände an den Hinterkopf und heb den Po leicht an.;Roll langsam zwischen Schultern und Rippen vor und zurück.|Roll nicht über den unteren Rücken.
Baum|Auf einem Bein stehen, Arme nach oben|Stell dich auf ein Bein.;Setz den anderen Fuß an Wade oder Oberschenkel, aber nicht ans Knie.;Leg die Hände vor der Brust zusammen und streck sie dann nach oben.;Schau auf einen festen Punkt. Nach der Hälfte die Seite wechseln.|Leichter: Halt dich an einer Wand fest.
Reverse Lunges|Schritt nach hinten, Knie fast bis zum Boden|Stell dich gerade hin, die Füße sind hüftbreit.;Mach einen großen Schritt nach hinten.;Senk das hintere Knie, bis es fast den Boden berührt.;Drück dich über das vordere Bein wieder hoch und wechsle die Seite.|Leichter: Geh nicht so tief oder halt dich an einer Wand fest.
Kettlebell Swings|Hüfte nach hinten, dann kräftig nach vorn strecken|Stell dich schulterbreit hin und halt die Kettlebell mit beiden Händen.;Schieb die Hüfte nach hinten und schwing die Kettlebell zwischen die Beine.;Streck die Hüfte kräftig, die Kettlebell schwingt bis auf Brusthöhe.;Lass sie kontrolliert zurückschwingen, der Rücken bleibt gerade.|Der Schwung kommt aus der Hüfte, nicht aus den Armen.
Crunches|Schultern vom Boden heben, Bauch anspannen|Leg dich auf den Rücken, die Füße stehen auf.;Leg die Hände locker an den Kopf.;Heb die Schultern langsam vom Boden und spann den Bauch an.;Senk sie langsam wieder ab.|Zieh nicht mit den Händen am Kopf.
Bicycle Crunches|Fahrrad fahren, Ellenbogen zum anderen Knie|Leg dich auf den Rücken, die Hände sind am Kopf.;Heb die Schultern und beide Beine leicht an.;Zieh ein Knie heran und dreh den anderen Ellenbogen dorthin.;Wechsle die Seiten wie beim Radfahren.|Leichter: Mach es langsamer und halt die Beine höher.
Dead Bug|Gegenüberliegenden Arm und Bein absenken|Leg dich auf den Rücken, Arme und Knie zeigen nach oben.;Senk einen Arm nach hinten und streck das gegenüberliegende Bein aus.;Komm zurück und wechsle die Seite.|Drück den unteren Rücken die ganze Zeit in den Boden.
Glute Bridge|Po anheben, oben kurz anspannen|Leg dich auf den Rücken und stell die Füße nah am Po auf.;Drück die Hüfte nach oben, bis Schultern, Hüfte und Knie eine Linie bilden.;Spann den Po oben kurz an und geh langsam wieder runter.|Schwerer: Streck dabei ein Bein aus.
Box Jumps|Auf die Box springen, oben aufrichten|Stell dich kurz vor die Box.;Geh leicht in die Hocke und schwing die Arme nach hinten.;Spring hoch und lande weich mit beiden Füßen ganz auf der Box.;Richte dich oben auf und steig einzeln wieder runter.|Leichter: Nimm eine niedrige Box oder steig einfach hinauf.`.split('\n').map(l => { const [n, cue, st, tip] = l.split('|'); return [n, { cue, st: st.split(';'), tip }]; }));
