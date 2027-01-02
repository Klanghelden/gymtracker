// Haltungen für die Übungsbilder, gezeichnet auf 64 x 64.
// h Kopf, n Schulter, p Hüfte, a Arme und l Beine als Punktfolgen ab Schulter bzw. Hüfte, g Gerät, c Kabel oder Pfeil,
// w Gewichte (p Scheibe, d Kurzhantel von der Seite, D von vorn, B Langhantel von vorn), v = Ansicht von vorn (rechte Seite wird gespiegelt), s = -1 Bauchlage mit Kopf links
const UP = 'M54 20V9M50.5 12.5L54 9L57.5 12.5', POSE = {
  flat: { h: [12, 36], n: [20, 38], p: [37, 38], a: [[20, 29, 20, 20]], l: [[47, 40, 47, 54, 51, 54]], g: 'M9 45H39M14 45V57M34 45V57', w: [['p', 20, 17]] },
  inc: { h: [16, 24], n: [22, 30], p: [34, 43], a: [[23, 21, 24, 12]], l: [[45, 41, 47, 55, 51, 55]], g: 'M12 28L31 50H43M36 50V58', w: [['p', 24, 11]] },
  dec: { h: [12, 46], n: [20, 43], p: [36, 36], a: [[20, 33, 20, 23]], l: [[46, 37, 50, 48]], g: 'M8 54L42 40M16 51V59M37 43V59', w: [['p', 20, 20]] },
  mpress: { h: [22, 14], n: [22, 23], p: [22, 40], a: [[30, 28, 40, 25]], l: [[34, 41, 35, 55, 39, 55]], g: 'M14 18V47H30M22 47V58M43 15V36' },
  cfly: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[45, 25, 36, 31]], l: [[37, 47, 38, 58]], g: 'M59 5V59M5 5V59', c: 'M36 31L59 9M28 31L5 9' },
  crfly: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[44, 20, 54, 21]], l: [[37, 47, 38, 58]], g: 'M60 5V59M4 5V59', c: 'M54 21L4 12M10 21L60 12' },
  dfly: { v: 1, h: [32, 13], n: [32, 22], p: [32, 38], a: [[45, 22, 53, 14]], l: [[38, 48, 38, 58]], w: [['D', 53, 13], ['D', 11, 13]] },
  deck: { v: 1, h: [32, 11], n: [32, 20], p: [32, 37], a: [[43, 23, 42, 12]], l: [[42, 44, 42, 57]], g: 'M47 8V26M17 8V26M24 45H40' },
  push: { h: [51, 28], n: [44, 32], p: [27, 39], a: [[46, 41, 44, 51]], l: [[16, 45, 7, 52]], g: 'M4 56H60' },
  dip: { h: [32, 10], n: [31, 19], p: [30, 36], a: [[22, 23, 28, 32]], l: [[34, 47, 24, 52]], g: 'M14 34H46M18 34V59M42 34V59' },
  over: { h: [18, 36], n: [26, 38], p: [43, 38], a: [[18, 30, 9, 26]], l: [[52, 41, 52, 54, 56, 54]], g: 'M15 45H46M20 45V57M42 45V57', w: [['d', 8, 25]] },
  straight: { h: [27, 12], n: [26, 21], p: [21, 37], a: [[35, 25, 44, 29]], l: [[25, 48, 21, 58, 26, 58]], g: 'M58 5V59', c: 'M44 29L58 9' },
  pull: { v: 1, h: [32, 15], n: [32, 24], p: [32, 40], a: [[45, 19, 44, 7]], l: [[37, 50, 34, 60]], g: 'M6 7H58' },
  down: { v: 1, h: [32, 20], n: [32, 29], p: [32, 44], a: [[46, 28, 46, 15]], l: [[42, 47, 42, 59]], g: 'M10 14H54M24 51H40', c: 'M32 2V14' },
  downn: { v: 1, h: [32, 20], n: [32, 29], p: [32, 44], a: [[44, 33, 38, 17]], l: [[42, 47, 42, 59]], g: 'M25 14H39M24 51H40', c: 'M32 2V14' },
  row: { h: [46, 18], n: [39, 23], p: [22, 32], a: [[32, 33, 37, 41]], l: [[29, 44, 23, 57, 28, 57]], w: [['p', 37, 42]] },
  crow: { h: [25, 15], n: [24, 24], p: [22, 41], a: [[17, 33, 29, 34]], l: [[34, 36, 45, 44, 48, 40]], g: 'M12 47H30M50 34V50M59 24V58M50 50H59', c: 'M29 34H59' },
  drow: { h: [48, 23], n: [41, 27], p: [23, 32], a: [[47, 37, 50, 45], [36, 36, 36, 46]], l: [[26, 45, 22, 58, 26, 58]], g: 'M42 48H60M47 48V58M57 48V58', w: [['d', 36, 47]] },
  srow: { h: [45, 14], n: [39, 21], p: [27, 34], a: [[39, 31, 39, 41]], l: [[22, 46, 14, 55]], g: 'M46 24L30 42M38 34V58M30 58H46', w: [['d', 39, 42]] },
  dead: { h: [40, 16], n: [34, 22], p: [22, 34], a: [[34, 32, 34, 43]], l: [[33, 43, 27, 57, 32, 57]], g: 'M6 60H58', w: [['p', 35, 48]] },
  hinge: { h: [47, 21], n: [39, 25], p: [22, 29], a: [[39, 35, 38, 45]], l: [[27, 43, 25, 58, 30, 58]], w: [['p', 38, 46]] },
  morning: { h: [47, 21], n: [39, 25], p: [22, 29], a: [[38, 34, 33, 25]], l: [[27, 43, 25, 58, 30, 58]], w: [['p', 34, 19]] },
  sumo: { v: 1, h: [32, 13], n: [32, 22], p: [32, 38], a: [[37, 33, 36, 45]], l: [[47, 45, 45, 58]], w: [['B', 46]] },
  hyper: { h: [50, 23], n: [43, 27], p: [27, 34], a: [[40, 36, 46, 34]], l: [[18, 44, 9, 53]], g: 'M23 42L34 37M29 40V58M8 58H42M5 49L12 57' },
  ohp: { v: 1, h: [32, 20], n: [32, 29], p: [32, 43], a: [[45, 24, 44, 11]], l: [[37, 51, 38, 60]], w: [['B', 10]] },
  dohp: { v: 1, h: [32, 20], n: [32, 29], p: [32, 43], a: [[46, 25, 44, 12]], l: [[37, 51, 38, 60]], w: [['D', 45, 10], ['D', 19, 10]] },
  mohp: { v: 1, h: [32, 20], n: [32, 29], p: [32, 44], a: [[46, 25, 45, 13]], l: [[42, 48, 42, 59]], g: 'M57 5V59M7 5V59M57 13H42M7 13H22M24 51H40' },
  sdohp: { v: 1, h: [32, 20], n: [32, 29], p: [32, 44], a: [[46, 25, 44, 12]], l: [[42, 48, 42, 59]], g: 'M24 51H40', w: [['D', 45, 10], ['D', 19, 10]] },
  lat: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[44, 20, 54, 18]], l: [[37, 47, 38, 58]], w: [['D', 55, 18], ['D', 9, 18]] },
  clat: { v: 1, one: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[44, 20, 54, 18]], l: [[37, 47, 38, 58]], g: 'M6 30V59H16', c: 'M54 18L8 55' },
  front: { h: [27, 9], n: [27, 18], p: [27, 35], a: [[37, 19, 47, 17]], l: [[28, 46, 27, 58, 31, 58]], w: [['d', 48, 17]] },
  rear: { h: [47, 25], n: [40, 28], p: [23, 32], a: [[36, 19, 33, 10]], l: [[29, 44, 24, 57, 29, 57]], w: [['d', 32, 9]] },
  rdeck: { v: 1, h: [32, 11], n: [32, 20], p: [32, 37], a: [[44, 21, 54, 21]], l: [[42, 44, 42, 57]], g: 'M56 13V29M8 13V29M24 45H40' },
  face: { h: [23, 11], n: [23, 20], p: [23, 36], a: [[14, 16, 29, 11]], l: [[25, 47, 22, 58, 27, 58]], g: 'M58 5V59', c: 'M30 11H58' },
  shrug: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[42, 31, 42, 41]], l: [[37, 47, 38, 58]], w: [['D', 43, 43], ['D', 21, 43]], c: UP },
  upr: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[47, 19, 38, 27]], l: [[37, 47, 38, 58]], w: [['B', 28]] },
  curl: { h: [27, 9], n: [27, 18], p: [27, 35], a: [[28, 29, 38, 24]], l: [[28, 46, 27, 58, 31, 58]], w: [['p', 40, 23]] },
  ccurl: { h: [23, 9], n: [23, 18], p: [23, 35], a: [[24, 29, 34, 24]], l: [[24, 46, 23, 58, 27, 58]], g: 'M58 5V59', c: 'M35 24L58 55' },
  preach: { h: [24, 16], n: [25, 25], p: [20, 41], a: [[37, 33, 43, 24]], l: [[32, 43, 31, 57, 35, 57]], g: 'M30 33L42 40M37 38V58M12 47H26M19 47V58', w: [['d', 44, 22]] },
  conc: { h: [35, 16], n: [30, 23], p: [20, 38], a: [[34, 34, 42, 27]], l: [[35, 40, 35, 56, 39, 56]], g: 'M10 45H27M14 45V58M24 45V58', w: [['d', 43, 26]] },
  icurl: { h: [17, 16], n: [21, 24], p: [29, 39], a: [[22, 35, 32, 31]], l: [[41, 39, 42, 56, 46, 56]], g: 'M11 20L26 47H38M31 47V58', w: [['d', 34, 30]] },
  press: { h: [25, 9], n: [25, 18], p: [24, 35], a: [[24, 29, 34, 35]], l: [[26, 46, 24, 58, 28, 58]], g: 'M56 5V59M42 6H56', c: 'M35 35L43 7' },
  ohext: { h: [29, 19], n: [28, 28], p: [28, 43], a: [[34, 18, 23, 9]], l: [[29, 51, 28, 60, 32, 60]], w: [['d', 21, 8]] },
  cohext: { h: [36, 16], n: [31, 23], p: [22, 37], a: [[42, 21, 50, 14]], l: [[30, 47, 27, 58, 32, 58]], g: 'M6 5V59', c: 'M50 14L6 11' },
  skull: { h: [14, 36], n: [22, 38], p: [39, 38], a: [[20, 28, 10, 25]], l: [[49, 40, 49, 54, 53, 54]], g: 'M11 45H41M16 45V57M36 45V57', w: [['p', 9, 24]] },
  kick: { h: [47, 20], n: [40, 25], p: [23, 32], a: [[30, 21, 19, 19]], l: [[29, 44, 24, 57, 29, 57]], w: [['d', 17, 19]] },
  wrist: { h: [22, 15], n: [22, 24], p: [19, 40], a: [[26, 35, 38, 36]], l: [[33, 42, 33, 56, 37, 56]], g: 'M9 46H26M13 46V58M23 46V58', w: [['d', 41, 34]] },
  squat: { h: [37, 14], n: [31, 21], p: [20, 37], a: [[34, 31, 27, 23]], l: [[36, 39, 28, 56, 33, 56]], w: [['p', 28, 18]] },
  fsquat: { h: [31, 12], n: [29, 21], p: [21, 38], a: [[40, 23, 36, 17]], l: [[37, 39, 29, 56, 34, 56]], w: [['p', 38, 18]] },
  goblet: { h: [31, 12], n: [29, 21], p: [21, 38], a: [[33, 32, 39, 25]], l: [[37, 39, 29, 56, 34, 56]], w: [['d', 41, 24]] },
  hack: { h: [19, 13], n: [23, 21], p: [28, 38], a: [[29, 28, 25, 20]], l: [[43, 38, 42, 54, 47, 53]], g: 'M12 15L24 48M34 60L56 53M12 60H34' },
  lpress: { h: [10, 29], n: [15, 36], p: [26, 48], a: [[21, 44, 29, 41]], l: [[34, 34, 46, 28]], g: 'M6 40L20 56H36M42 17L53 38M48 27L58 21' },
  lext: { h: [20, 13], n: [20, 22], p: [20, 39], a: [[21, 31, 26, 38]], l: [[34, 39, 47, 33]], g: 'M12 17V45H32M22 45V58', w: [['d', 47, 28]] },
  lcurl: { s: -1, h: [9, 33], n: [16, 36], p: [33, 36], a: [[14, 45, 8, 48]], l: [[46, 37, 48, 24]], g: 'M10 42H46M16 42V57M40 42V57', w: [['d', 52, 23]] },
  scurl: { h: [20, 13], n: [20, 22], p: [20, 39], a: [[21, 31, 26, 38]], l: [[35, 39, 31, 51]], g: 'M12 17V45H30M20 45V58', w: [['d', 27, 54]] },
  lunge: { h: [30, 9], n: [30, 18], p: [29, 34], a: [[31, 26, 31, 35]], l: [[41, 41, 40, 56, 44, 56], [26, 48, 14, 54]], w: [['d', 31, 37]] },
  bulg: { h: [31, 9], n: [31, 18], p: [30, 34], a: [[32, 26, 32, 35]], l: [[42, 42, 40, 57, 44, 57], [26, 47, 13, 43]], g: 'M4 47H18M7 47V59M15 47V59', w: [['d', 32, 37]] },
  step: { h: [31, 7], n: [30, 16], p: [28, 32], a: [[31, 24, 31, 32]], l: [[41, 34, 41, 46, 46, 46], [27, 45, 23, 58, 27, 58]], g: 'M33 50H56V59H33Z', w: [['d', 31, 34]] },
  thrust: { h: [9, 27], n: [17, 30], p: [34, 32], a: [[25, 36, 32, 28]], l: [[47, 33, 47, 56, 51, 56]], g: 'M6 38H21M9 38V57M18 38V57', w: [['p', 34, 23]] },
  gkick: { h: [34, 10], n: [31, 19], p: [27, 35], a: [[38, 26, 47, 24]], l: [[29, 47, 28, 58, 32, 58], [18, 42, 7, 45]], g: 'M50 12V59', c: 'M7 45L50 57' },
  abd: { v: 1, h: [32, 11], n: [32, 20], p: [32, 37], a: [[41, 29, 38, 37]], l: [[48, 41, 49, 56]], g: 'M54 34V48M10 34V48M22 45H42' },
  add: { v: 1, h: [32, 11], n: [32, 20], p: [32, 37], a: [[41, 29, 40, 37]], l: [[45, 43, 45, 57]], g: 'M39 40V52M25 40V52' },
  calf: { h: [28, 6], n: [28, 15], p: [28, 32], a: [[29, 24, 29, 32]], l: [[29, 43, 27, 53, 32, 56]], g: 'M28 60H44', w: [['d', 29, 34]], c: UP },
  scalf: { h: [21, 14], n: [21, 23], p: [19, 40], a: [[27, 31, 33, 32]], l: [[34, 40, 34, 52, 39, 55]], g: 'M9 46H26M17 46V58M35 60H48', w: [['p', 36, 31]] },
  crunch: { h: [16, 33], n: [21, 40], p: [35, 47], a: [[27, 32, 18, 29]], l: [[45, 35, 51, 49]], g: 'M6 54H58' },
  ccrunch: { h: [40, 25], n: [33, 26], p: [21, 40], a: [[40, 34, 44, 24]], l: [[29, 53, 14, 55]], g: 'M58 5V59M50 6H58M8 60H40', c: 'M44 24L51 7' },
  hang: { h: [26, 15], n: [27, 23], p: [27, 39], a: [[32, 14, 31, 5]], l: [[39, 36, 51, 34]], g: 'M14 5H46' },
  plank: { h: [52, 32], n: [45, 36], p: [28, 41], a: [[45, 48, 55, 49]], l: [[17, 46, 7, 50]], g: 'M4 54H60' },
  side: { h: [51, 24], n: [44, 28], p: [28, 38], a: [[46, 39, 47, 49], [42, 19, 41, 9]], l: [[17, 45, 7, 50]], g: 'M4 54H60' },
  climb: { h: [51, 26], n: [44, 30], p: [27, 35], a: [[45, 40, 44, 51]], l: [[16, 43, 7, 52], [38, 42, 28, 49]], g: 'M4 56H60' },
  twist: { h: [19, 18], n: [22, 27], p: [30, 42], a: [[32, 31, 41, 31]], l: [[43, 33, 53, 41]], g: 'M6 50H58', w: [['d', 43, 31]] },
  wheel: { h: [44, 31], n: [37, 34], p: [22, 37], a: [[46, 40, 54, 48]], l: [[18, 51, 5, 53]], g: 'M4 57H60', w: [['d', 55, 50]] },
  nordic: { h: [49, 25], n: [42, 30], p: [28, 41], a: [[45, 40, 51, 36]], l: [[17, 53, 5, 55]], g: 'M4 59H60M4 48H11' },
  bridge: { h: [10, 49], n: [17, 52], p: [33, 42], a: [[24, 56, 32, 56]], l: [[45, 36, 47, 56, 51, 56]], g: 'M4 60H60' },
  carry: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[42, 31, 42, 41]], l: [[37, 47, 38, 58]], w: [['D', 43, 43], ['D', 21, 43]] },
  floor: { h: [12, 46], n: [20, 48], p: [37, 48], a: [[20, 39, 20, 30]], l: [[46, 36, 52, 52]], g: 'M4 55H60', w: [['p', 20, 27]] },
  inv: { h: [13, 29], n: [20, 33], p: [35, 41], a: [[16, 24, 21, 15]], l: [[46, 46, 56, 53]], g: 'M4 60H60M30 60V11', w: [['p', 21, 14]] },
  superm: { h: [50, 35], n: [42, 40], p: [26, 44], a: [[50, 37, 58, 32]], l: [[16, 43, 6, 38]], g: 'M4 51H60' },
  land: { h: [23, 11], n: [23, 20], p: [22, 36], a: [[30, 25, 37, 14]], l: [[24, 47, 22, 58, 27, 58]], g: 'M37 12L59 58M52 59H62' },
  pike: { h: [44, 46], n: [40, 38], p: [28, 20], a: [[48, 44, 47, 55]], l: [[19, 37, 12, 53]], g: 'M4 59H60' },
  extrot: { v: 1, one: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[40, 30, 52, 28]], l: [[37, 47, 38, 58]], g: 'M60 5V59', c: 'M52 28H60' },
  bdip: { h: [28, 13], n: [28, 22], p: [30, 39], a: [[19, 27, 21, 36]], l: [[43, 42, 54, 55]], g: 'M6 39H24M9 39V59M21 39V59' },
  wall: { h: [20, 13], n: [18, 22], p: [18, 39], a: [[21, 31, 29, 35]], l: [[34, 39, 34, 56, 38, 56]], g: 'M11 5V60H58' },
  pistol: { h: [34, 13], n: [28, 21], p: [21, 37], a: [[38, 23, 48, 21]], l: [[37, 37, 29, 56, 34, 56], [38, 36, 54, 36]] },
  slrdl: { h: [49, 23], n: [41, 26], p: [25, 30], a: [[41, 35, 41, 44]], l: [[29, 43, 27, 58, 32, 58], [14, 28, 4, 26]], w: [['d', 41, 46]] },
  donkey: { h: [51, 28], n: [44, 32], p: [25, 34], a: [[45, 42, 44, 53]], l: [[13, 31, 11, 18], [24, 50, 12, 53]], g: 'M4 58H60' },
  bird: { h: [50, 27], n: [43, 32], p: [25, 34], a: [[52, 30, 60, 27], [44, 42, 43, 53]], l: [[14, 33, 4, 32], [24, 50, 12, 53]], g: 'M4 58H60' },
  through: { h: [47, 21], n: [39, 25], p: [22, 29], a: [[36, 34, 29, 41]], l: [[27, 43, 25, 58, 30, 58]], g: 'M5 5V59', c: 'M29 41L5 54' },
  legr: { h: [10, 47], n: [18, 50], p: [35, 51], a: [[25, 54, 33, 55]], l: [[41, 37, 45, 23]], g: 'M4 58H60' },
  bug: { h: [10, 47], n: [18, 50], p: [35, 50], a: [[18, 40, 18, 30], [11, 41, 5, 34]], l: [[38, 36, 50, 35], [47, 46, 58, 47]], g: 'M4 58H60' },
  hollow: { h: [13, 41], n: [20, 46], p: [33, 51], a: [[12, 38, 5, 31]], l: [[45, 46, 56, 41]], g: 'M4 58H60' },
  bicycle: { h: [16, 35], n: [21, 42], p: [35, 49], a: [[28, 35, 18, 32]], l: [[41, 36, 52, 40], [48, 46, 59, 43]], g: 'M4 57H60' },
  situp: { h: [29, 17], n: [27, 26], p: [21, 44], a: [[34, 32, 40, 30]], l: [[35, 34, 43, 51]], g: 'M6 57H58' },
  pallof: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[42, 29, 34, 27]], l: [[38, 47, 40, 58]], g: 'M60 5V59', c: 'M34 27H60' },
  chop: { v: 1, h: [30, 13], n: [31, 22], p: [32, 37], a: [[47, 19, 53, 11], [38, 21, 51, 12]], l: [[39, 47, 42, 58]], g: 'M60 5V59', c: 'M52 11L60 7' },
  chair: { h: [27, 11], n: [26, 20], p: [26, 37], a: [[26, 30, 36, 30]], l: [[38, 35, 40, 48]], g: 'M19 6V59M19 34H40M12 59H40' },
  clean: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[45, 27, 39, 20]], l: [[39, 47, 40, 58]], w: [['B', 20]] },
  plie: { v: 1, h: [32, 13], n: [32, 22], p: [32, 38], a: [[38, 32, 33, 43]], l: [[47, 43, 45, 58]], w: [['D', 32, 45]] },
  jump: { h: [34, 9], n: [30, 17], p: [23, 30], a: [[37, 23, 46, 18]], l: [[36, 31, 30, 43]], g: 'M37 49H59V60H37Z' },
  run: { h: [34, 9], n: [32, 18], p: [30, 34], a: [[23, 25, 30, 31], [40, 25, 46, 18]], l: [[42, 40, 38, 52], [24, 46, 12, 46]], g: 'M6 60H54L59 27H52' },
  runo: { h: [34, 9], n: [32, 18], p: [30, 34], a: [[23, 25, 30, 31], [40, 25, 46, 18]], l: [[42, 40, 38, 52], [24, 46, 12, 46]], g: 'M4 60H60' },
  walk: { h: [29, 9], n: [28, 18], p: [27, 34], a: [[23, 26, 28, 33], [35, 26, 43, 25]], l: [[35, 44, 36, 56], [23, 46, 14, 54]], g: 'M5 61L52 57L57 27H50' },
  bike: { h: [37, 13], n: [32, 21], p: [20, 35], a: [[39, 29, 48, 28]], l: [[35, 38, 31, 51], [32, 34, 36, 46]], g: 'M20 40V60M10 60H56M48 28L52 60M20 50H50M14 40H25' },
  rope: { v: 1, h: [32, 10], n: [32, 19], p: [32, 35], a: [[41, 28, 48, 34]], l: [[35, 45, 35, 55]], c: 'M48 34C64 48 50 62 32 62S0 48 16 34' },
  jack: { v: 1, h: [32, 13], n: [32, 22], p: [32, 37], a: [[44, 17, 49, 7]], l: [[41, 46, 47, 57]], g: 'M6 61H58' },
  knees: { h: [31, 9], n: [30, 18], p: [28, 34], a: [[22, 26, 30, 30], [38, 26, 42, 17]], l: [[42, 32, 41, 46], [27, 46, 24, 58, 29, 58]], g: 'M8 61H56' },
  sqjump: { h: [32, 9], n: [31, 18], p: [28, 33], a: [[24, 26, 17, 32]], l: [[33, 43, 27, 53]], g: 'M14 61H48', c: 'M52 44V28M48.5 31.5L52 28L55.5 31.5' },
  skater: { v: 1, h: [27, 15], n: [28, 24], p: [31, 38], a: [[40, 31, 47, 26], [19, 34, 29, 40]], l: [[44, 45, 55, 53], [24, 47, 26, 58]], g: 'M6 61H58' },
  pjack: { h: [52, 32], n: [45, 36], p: [28, 40], a: [[46, 44, 44, 53]], l: [[17, 46, 8, 52], [18, 41, 10, 44]], g: 'M4 57H60' },
  box: { h: [28, 11], n: [26, 20], p: [23, 36], a: [[38, 20, 50, 18], [33, 27, 35, 18]], l: [[32, 45, 32, 57, 37, 57], [18, 46, 11, 56]], g: 'M6 61H58', x: '<circle cx="52" cy="18" r="3.6" fill="#d9534a" stroke="#0007" stroke-width=".7"/><circle cx="37" cy="17" r="3.3" fill="#b23f38" stroke="#0007" stroke-width=".7"/>' },
  ropes: { h: [32, 15], n: [28, 23], p: [20, 37], a: [[34, 32, 42, 26], [36, 30, 42, 35]], l: [[33, 41, 28, 56, 33, 56]], c: 'M42 26C46 16 49 40 53 28S58 34 62 32M42 35C46 45 49 28 53 42S58 38 62 42' },
  cat: { h: [51, 35], n: [44, 33], p: [25, 35], a: [[45, 43, 44, 53]], l: [[25, 53, 13, 55]], g: 'M4 59H60', c: 'M26 24Q34 16 43 23' },
  child: { h: [46, 50], n: [38, 47], p: [20, 45], a: [[48, 54, 59, 55]], l: [[31, 54, 14, 55]], g: 'M4 59H62' },
  cobra: { h: [45, 25], n: [41, 34], p: [28, 49], a: [[45, 44, 45, 54]], l: [[16, 53, 5, 54]], g: 'M2 58H60' },
  hipflex: { h: [29, 13], n: [28, 22], p: [27, 37], a: [[33, 31, 40, 37]], l: [[41, 41, 41, 56, 46, 56], [23, 53, 9, 55]], g: 'M4 60H58' },
  world: { h: [44, 28], n: [37, 31], p: [22, 37], a: [[39, 41, 38, 53], [38, 19, 39, 9]], l: [[41, 43, 42, 55, 47, 55], [13, 46, 4, 54]], g: 'M2 60H60' },
  deepsq: { v: 1, h: [32, 20], n: [32, 29], p: [32, 46], a: [[41, 41, 33, 37]], l: [[46, 42, 44, 57]], g: 'M8 61H56' },
  fold: { h: [43, 40], n: [37, 34], p: [27, 23], a: [[38, 43, 36, 53]], l: [[27, 40, 26, 57, 31, 57]], g: 'M8 61H56' },
  door: { h: [31, 11], n: [30, 20], p: [28, 36], a: [[22, 18, 22, 8]], l: [[36, 46, 38, 57, 43, 57], [24, 47, 16, 56]], g: 'M20 3V61M8 61H56' },
  stick: { v: 1, h: [32, 18], n: [32, 27], p: [32, 42], a: [[45, 21, 52, 11]], l: [[37, 51, 38, 60]], g: 'M6 11H58' },
  pigeon: { h: [33, 18], n: [31, 27], p: [27, 43], a: [[36, 37, 43, 50]], l: [[43, 48, 33, 54], [15, 50, 3, 54]], g: 'M2 59H60' },
  bfly: { v: 1, h: [32, 14], n: [32, 23], p: [32, 42], a: [[41, 36, 36, 50]], l: [[50, 50, 36, 55]], g: 'M6 60H58' },
  trot: { h: [48, 34], n: [41, 36], p: [25, 35], a: [[40, 46, 40, 54], [43, 24, 43, 13]], l: [[25, 53, 13, 55]], g: 'M4 59H60' },
  hamst: { h: [10, 47], n: [18, 50], p: [35, 51], a: [[27, 42, 36, 35]], l: [[39, 35, 41, 20], [47, 52, 59, 53]], g: 'M4 58H62' },
  calfst: { h: [35, 13], n: [32, 22], p: [27, 37], a: [[42, 23, 52, 21]], l: [[37, 46, 37, 57, 42, 57], [19, 47, 11, 56]], g: 'M56 4V61H4' },
  roll: { h: [13, 40], n: [20, 44], p: [34, 47], a: [[24, 35, 15, 34]], l: [[44, 38, 47, 56, 52, 56]], g: 'M4 60H60', w: [['d', 23, 53]] },
  tramp: { v: 1, h: [32, 7], n: [32, 16], p: [32, 30], a: [[45, 16, 44, 7]], l: [[42, 36, 39, 46]], x0: '<path d="M13 55L10 63M51 55L54 63M24 57.500V63M40 57.500V63" fill="none" stroke="#77746f" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="32" cy="54.500" rx="25" ry="5" fill="#26282b" stroke="#b9f34a" stroke-width="2.200"/><ellipse cx="32" cy="54.500" rx="17" ry="2.800" fill="#3b3e42"/>' },
  tree: { v: 1, h: [32, 18], n: [32, 27], p: [32, 41], a: [[41, 18, 34, 7]], l: [[46, 45, 36, 51], [28, 51, 28, 60]] },
  soccer: { h: [27, 10], n: [26, 19], p: [26, 35], a: [[17, 25, 10, 21], [35, 25, 42, 30]], l: [[38, 41, 48, 49], [22, 46, 17, 57, 22, 57]], g: 'M6 61H58', x: '<circle cx="56" cy="53" r="4.6" fill="#fff" stroke="#0007" stroke-width=".7"/><path d="M56 50.8l2.1 1.5-.8 2.5h-2.6l-.8-2.5z" fill="#222"/>' },
  rugby: { h: [36, 10], n: [33, 19], p: [28, 34], a: [[29, 28, 39, 28], [41, 26, 48, 20]], l: [[41, 39, 38, 52], [21, 45, 9, 47]], g: 'M6 61H58', x: '<ellipse cx="40" cy="26" rx="5.6" ry="3.7" transform="rotate(-28 40 26)" fill="#a45a2e" stroke="#5d2f14" stroke-width=".8"/><path d="M37.6 27.2l4.6-2.5" stroke="#fff" stroke-width=".9"/>' },
  tennis: { h: [27, 12], n: [26, 21], p: [23, 36], a: [[36, 26, 44, 21], [17, 28, 12, 22]], l: [[34, 43, 35, 56, 40, 56], [17, 46, 9, 55]], g: 'M4 61H60', x: '<path d="M44 21L51 12" fill="none" stroke="#d9d5cc" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="51" cy="12" rx="4.4" ry="6" transform="rotate(38 51 12)" fill="#ffffff30" stroke="#d9534a" stroke-width="1.5"/><circle cx="60" cy="20" r="2" fill="#d8ee3a" stroke="#0007" stroke-width=".7"/>' },
  basket: { h: [28, 16], n: [28, 25], p: [27, 40], a: [[37, 18, 38, 8]], l: [[32, 50, 28, 60]], g: 'M60 61V6M60 14H49', x: '<circle cx="39" cy="4.8" r="4.4" fill="#e07b2c" stroke="#0007" stroke-width=".7"/><path d="M34.8 4.8H43.2M39 .6V9" fill="none" stroke="#7a3c10" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 14L50 21H55L57 14" fill="none" stroke="#fff" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>' },
  handball: { h: [31, 11], n: [29, 20], p: [28, 35], a: [[19, 17, 15, 8], [39, 22, 47, 18]], l: [[39, 42, 36, 55], [21, 46, 12, 54]], g: 'M6 61H58', x: '<circle cx="13" cy="5.4" r="3.8" fill="#4aa3c9" stroke="#0007" stroke-width=".7"/>' },
  volley: { v: 1, h: [32, 21], n: [32, 30], p: [32, 44], a: [[42, 22, 36, 13]], l: [[37, 52, 37, 61]], g: 'M4 34H14M50 34H60M4 40H14M50 40H60M4 30V61M60 30V61', x: '<circle cx="32" cy="7" r="5.2" fill="#f4e04d" stroke="#0007" stroke-width=".7"/><path d="M27.5 5Q32 8 36.6 5M32 12Q30 8 27.5 9" fill="none" stroke="#2d5fa8" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>' },
  badm: { h: [25, 16], n: [25, 25], p: [22, 39], a: [[33, 18, 38, 10], [17, 31, 12, 26]], l: [[31, 47, 31, 57, 36, 57], [15, 48, 8, 56]], g: 'M4 61H60', x: '<path d="M38 10L45 5" fill="none" stroke="#d9d5cc" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="45" cy="5" rx="3.8" ry="4.8" transform="rotate(55 45 5)" fill="#ffffff30" stroke="#d9534a" stroke-width="1.5"/><path d="M55 10l5-3.4 1 5.6z" fill="#fff"/><circle cx="55.4" cy="10.3" r="1.5" fill="#d9534a"/>' },
  squash: { h: [32, 16], n: [28, 23], p: [20, 36], a: [[36, 31, 43, 36], [22, 30, 15, 27]], l: [[33, 42, 31, 56, 36, 56], [13, 46, 5, 55]], g: 'M60 4V61H4', x: '<path d="M43 36L50 40" fill="none" stroke="#d9d5cc" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="50" cy="40" rx="4" ry="5.4" transform="rotate(115 50 40)" fill="#ffffff30" stroke="#d9534a" stroke-width="1.5"/><circle cx="55" cy="27" r="1.8" fill="#6fa8dc" stroke="#0007" stroke-width=".7"/>' },
  padel: { h: [28, 12], n: [26, 21], p: [23, 36], a: [[36, 25, 44, 21], [17, 28, 13, 21]], l: [[34, 43, 34, 56, 39, 56], [17, 46, 9, 55]], g: 'M4 61H60', x: '<path d="M44 21L47 17" fill="none" stroke="#222" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="50" cy="12.5" rx="4.8" ry="5.8" transform="rotate(35 50 12.5)" fill="#2f8f8a" stroke="#174f4c" stroke-width="1"/><circle cx="48.6" cy="12" r=".6" fill="#0e3634"/><circle cx="51" cy="10.8" r=".6" fill="#0e3634"/><circle cx="50" cy="13.6" r=".6" fill="#0e3634"/><circle cx="52" cy="13" r=".6" fill="#0e3634"/><circle cx="59.5" cy="24" r="2" fill="#d8ee3a" stroke="#0007" stroke-width=".7"/>' },
  pingpong: { h: [24, 14], n: [22, 23], p: [18, 38], a: [[29, 30, 37, 26], [16, 32, 22, 36]], l: [[26, 47, 24, 58, 29, 58]], g: 'M34 42H62M40 42V60M58 42V60M48 42V37', x: '<path d="M37 26L39 24" fill="none" stroke="#c98a4b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="41" cy="21.6" r="3.4" fill="#d9534a" stroke="#0007" stroke-width=".7"/><circle cx="51" cy="28" r="1.5" fill="#fff" stroke="#0007" stroke-width=".7"/>' },
  swim: { h: [45, 30], n: [37, 34], p: [21, 38], a: [[45, 23, 55, 29], [30, 42, 24, 44]], l: [[12, 38, 3, 35]], x: '<path d="M2 45q5 -4 10 0t10 0t10 0t10 0t10 0t10 0" fill="none" stroke="#4aa3d9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 51q5 -4 10 0t10 0t10 0t10 0t10 0t10 0" fill="none" stroke="#4aa3d9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 57q5 -4 10 0t10 0t10 0t10 0t10 0t10 0" fill="none" stroke="#4aa3d9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' },
  ride: { h: [40, 13], n: [34, 20], p: [22, 32], a: [[41, 28, 47, 33]], l: [[36, 36, 32, 49], [31, 30, 34, 41]], g: 'M23 37L32 48H15L23 37L44 36L32 48M44 33L50 48', c: 'M6 48a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M41 48a9 9 0 1 0 18 0a9 9 0 1 0 -18 0' },
  hike: { h: [31, 10], n: [29, 19], p: [27, 34], a: [[33, 28, 42, 27]], l: [[36, 42, 36, 53], [22, 45, 13, 56]], g: 'M4 61L60 54M42 24L47 56', x: '<rect x="15.5" y="17" width="9" height="15" rx="3.4" transform="rotate(8 20 24)" fill="#2f8f5b" stroke="#15502f" stroke-width=".9"/>' },
  climbw: { v: 1, back: 1, h: [31, 18], n: [31, 27], p: [32, 42], a: [[43, 22, 47, 10], [20, 31, 14, 22]], l: [[45, 45, 45, 56], [23, 52, 20, 61]], x0: '<path d="M4 2H60V62H4Z" fill="#8b8378" opacity=".35"/><path d="M44 7q3 -3 6 0t-1 4h-4z" fill="#f2b90f"/><path d="M11 20q3 -3 6 0t-1 4h-4z" fill="#d9534a"/><path d="M43 58q3 -3 6 0t-1 4h-4z" fill="#4aa3d9"/><path d="M17 60q3 -3 6 0t-1 4h-4z" fill="#f2b90f"/><path d="M26 6q3 -3 6 0t-1 4h-4z" fill="#2f8f5b"/><path d="M51 33q3 -3 6 0t-1 4h-4z" fill="#d9534a"/><path d="M8 42q3 -3 6 0t-1 4h-4z" fill="#2f8f5b"/>' },
  kick2: { h: [17, 14], n: [21, 22], p: [26, 36], a: [[29, 28, 25, 19], [14, 29, 20, 22]], l: [[39, 29, 53, 20], [24, 47, 21, 58, 26, 58]], g: 'M6 61H50' },
  dance: { v: 1, h: [32, 13], n: [32, 22], p: [31, 37], a: [[44, 17, 41, 7], [20, 28, 26, 37]], l: [[40, 45, 36, 56], [24, 47, 21, 58]], c: 'M53 12V24M53 12L58 10V21M9 14V24M9 14L14 12' },
  ski: { h: [35, 16], n: [30, 24], p: [20, 36], a: [[33, 33, 42, 33]], l: [[34, 41, 27, 53, 32, 53]], x: '<path d="M10 55L50 59Q56 59.5 58 55" fill="none" stroke="#d9534a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 31L30 52" fill="none" stroke="#d9d5cc" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' },
  golf: { h: [33, 14], n: [29, 22], p: [24, 37], a: [[34, 32, 37, 40]], l: [[30, 47, 27, 58, 32, 58]], g: 'M6 61H60', x: '<path d="M37 38L49 58L53 58" fill="none" stroke="#d9d5cc" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="57.5" cy="58.6" r="1.6" fill="#fff" stroke="#0007" stroke-width=".7"/>' },
  hockey: { h: [35, 15], n: [30, 22], p: [21, 35], a: [[36, 32, 40, 40]], l: [[33, 42, 29, 56, 34, 56], [14, 45, 6, 54]], g: 'M4 61H60', x: '<path d="M38 35L50 58Q54 60 57 56" fill="none" stroke="#c98a4b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="58" r="1.9" fill="#fff" stroke="#0007" stroke-width=".7"/>' },
  skate: { h: [35, 12], n: [30, 20], p: [22, 33], a: [[25, 29, 17, 32], [39, 27, 46, 22]], l: [[33, 41, 30, 53, 35, 53], [15, 43, 5, 48]], g: 'M4 62H60', x: '<circle cx="28" cy="58.4" r="1.4" fill="#d9534a" stroke="#0007" stroke-width=".7"/><circle cx="31.4" cy="58.4" r="1.4" fill="#d9534a" stroke="#0007" stroke-width=".7"/><circle cx="34.8" cy="58.4" r="1.4" fill="#d9534a" stroke="#0007" stroke-width=".7"/>' },
  yoga: { v: 1, h: [30, 12], n: [30, 21], p: [30, 36], a: [[43, 21, 55, 21]], l: [[44, 44, 45, 57], [18, 47, 7, 57]], g: 'M2 61H60' },
  kpush: { h: [51, 30], n: [44, 34], p: [29, 43], a: [[46, 43, 44, 53]], l: [[19, 53, 8, 47]], g: 'M4 57H60' },
  taps: { h: [51, 28], n: [44, 32], p: [27, 39], a: [[51, 40, 46, 34], [46, 41, 44, 51]], l: [[16, 45, 7, 52]], g: 'M4 56H60' },
  armk: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[45, 20, 55, 19]], l: [[37, 47, 38, 58]], c: 'M59 11Q63 19 59 27M57 24L59 27L62 25.5M5 11Q1 19 5 27M7 24L5 27L2 25.5' },
  slunge: { v: 1, h: [38, 18], n: [38, 27], p: [40, 42], a: [[44, 35, 38, 33], [32, 35, 37, 33]], l: [[50, 46, 49, 58], [26, 50, 14, 58]], g: 'M4 62H60' },
  scher: { h: [10, 47], n: [18, 50], p: [35, 51], a: [[25, 54, 33, 55]], l: [[47, 44, 59, 37], [49, 51, 62, 51]], g: 'M4 58H62' },
  kelb: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[46, 15, 37, 10], [27, 28, 27, 14]], l: [[33, 33, 35, 45], [27, 47, 26, 58]], g: 'M8 62H56' },
  rplank: { h: [12, 28], n: [20, 32], p: [36, 40], a: [[18, 42, 18, 52]], l: [[47, 45, 58, 51]], g: 'M4 56H62' },
  none: { g: 'M20 32H44M14 20V44M20 16V48M44 16V48M50 20V44' }
};
const GROUPS = ['Brust', 'Rücken', 'Schultern', 'Bizeps', 'Trizeps', 'Beine', 'Po', 'Waden', 'Bauch', 'Unterarme', 'Ganzkörper & HIIT', 'Ausdauer', 'Mobilität'];
// Muskel: Gruppe und Name
const MUSCLE = { br: [0, 'Brust'], ru: [1, 'Oberer Rücken und Latissimus'], ls: [1, 'Unterer Rücken'], na: [1, 'Nacken'], sc: [2, 'Schultern'], bi: [3, 'Bizeps'], tr: [4, 'Trizeps'], qu: [5, 'Beine vorn'], ha: [5, 'Beine hinten'], ad: [5, 'Innenschenkel'], po: [6, 'Po'], wa: [7, 'Waden'], ba: [8, 'Bauch'], ua: [9, 'Unterarme'], gz: [10, 'Ganzkörper'], au: [11, 'Ausdauer'], mo: [12, 'Mobilität'] };
// Name | Muskel | Haltung | Sätze | Wiederholungen | b = Langhantel. Haltung:d zeichnet Kurzhanteln, Haltung:- kein Gewicht
const EXERCISES = `Bankdrücken|br|flat|4|6–8|b
Bankdrücken Kurzhantel|br|flat:d|3|8–10
Schrägbankdrücken Langhantel|br|inc|4|6–8|b
Schrägbankdrücken Kurzhantel|br|inc:d|3|8–10
Negativbankdrücken|br|dec|3|6–8|b
Bankdrücken Multipresse|br|flat|3|8–10
Schrägbankdrücken Multipresse|br|inc|3|8–10
Brustpresse|br|mpress|3|8–12
Schrägbrustpresse Maschine|br|mpress|3|8–12
Butterfly|br|deck|3|10–15
Fliegende Kurzhantel|br|dfly|3|10–12
Fliegende am Kabel|br|cfly|3|12–15
Fliegende am Kabel von unten|br|cfly|3|12–15
Dips|br|dip|3|8–12
Liegestütze|br|push|3|10–20
Überzüge Kurzhantel|br|over|3|10–12
Klimmzüge|ru|pull|4|6–10
Klimmzüge Untergriff|ru|pull|3|6–10
Klimmzüge mit Unterstützung|ru|pull|3|8–12
Latzug|ru|down|3|8–12
Latzug eng|ru|downn|3|10–12
Latzug Untergriff|ru|downn|3|8–12
Latzug einarmig|ru|downn|3|10–12
Überzüge am Kabel|ru|straight|3|10–12
Langhantelrudern|ru|row|4|6–8|b
Langhantelrudern Untergriff|ru|row|4|6–8|b
Pendlay Rows|ru|row|4|5–6|b
T-Bar-Rudern|ru|row|3|8–10
Kurzhantelrudern|ru|drow|3|8–12
Kabelrudern|ru|crow|3|8–12
Kabelrudern breit|ru|crow|3|8–12
Rudermaschine|ru|crow|3|8–12
Rudern brustgestützt|ru|srow|3|8–12
Kreuzheben|ls|dead|3|4–6|b
Rack Pulls|ls|dead|3|5–8|b
Rückenstrecker|ls|hyper:-|3|10–15
Good Mornings|ls|morning|3|8–10|b
Shrugs|na|shrug|3|10–12
Shrugs Langhantel|na|shrug:B|3|8–12|b
Schulterdrücken Langhantel|sc|ohp|4|6–8|b
Schulterdrücken Kurzhantel|sc|dohp|3|8–10
Schulterpresse Maschine|sc|mohp|3|8–12
Arnold Press|sc|dohp|3|8–12
Push Press|sc|ohp|4|4–6|b
Seitheben|sc|lat|4|12–15
Seitheben am Kabel|sc|clat|3|12–15
Seitheben Maschine|sc|lat|3|12–15
Frontheben|sc|front|3|10–15
Reverse Flys|sc|rear|3|12–15
Reverse Butterfly|sc|rdeck|3|12–15
Face Pulls|sc|face|3|12–15
Aufrechtes Rudern|sc|upr|3|10–12
SZ-Curls|bi|curl|3|8–10
Langhantelcurls|bi|curl|3|8–10|b
Kurzhantelcurls|bi|curl:d|3|8–12
Hammercurls|bi|curl:d|3|10–12
Schrägbankcurls|bi|icurl|3|10–12
Kabelcurls|bi|ccurl|3|10–15
Bayesian Curls|bi|ccurl|3|10–15
Scottcurls|bi|preach|3|8–12
Scottcurls Maschine|bi|preach|3|10–12
Konzentrationscurls|bi|conc|2|12–15
Spidercurls|bi|preach|3|10–12
Enges Bankdrücken|tr|flat|4|8–10|b
Trizepsdrücken am Kabel|tr|press|3|10–12
Trizepsdrücken am Seil|tr|press|3|10–15
Trizepsdrücken einarmig|tr|press|3|12–15
Überkopf-Trizepsstrecken|tr|cohext|3|10–12
Überkopf-Trizepsstrecken Kurzhantel|tr|ohext|3|10–12
Stirndrücken|tr|skull|3|8–12
Trizeps-Kickbacks|tr|kick|3|12–15
Trizeps-Dips|tr|dip|3|8–12
Dips Maschine|tr|dip|3|10–12
Diamant-Liegestütze|tr|push|3|8–15
Kniebeuge|qu|squat|4|6–8|b
Frontkniebeuge|qu|fsquat|3|6–8|b
Goblet Squats|qu|goblet|3|10–15
Kniebeuge Multipresse|qu|squat|3|8–10
Hackenschmidt-Kniebeuge|qu|hack|3|8–10
Pendulum Squat|qu|hack|3|8–10
Beinpresse|qu|lpress|3|10–12
Beinpresse einbeinig|qu|lpress|3|10–12
Beinstrecker|qu|lext|3|12–15
Ausfallschritte|qu|lunge|3|10–12
Ausfallschritte gehend|qu|lunge|3|12–20
Bulgarian Split Squats|qu|bulg|3|8–12
Step-ups|qu|step|3|10–12
Sissy Squats|qu|squat:-|3|10–15
Rumänisches Kreuzheben|ha|hinge|3|8–10|b
Rumänisches Kreuzheben Kurzhantel|ha|hinge:d|3|8–12
Gestrecktes Kreuzheben|ha|hinge|3|8–10|b
Beinbeuger|ha|lcurl|3|10–12
Beinbeuger liegend|ha|lcurl|3|10–12
Beinbeuger sitzend|ha|scurl|3|10–12
Nordic Curls|ha|nordic|3|5–8
Adduktoren|ad|add|3|12–15
Sumo-Kreuzheben|po|sumo|3|4–6|b
Hip Thrust|po|thrust|4|8–12|b
Hip Thrust Maschine|po|thrust|3|8–12
Glute Bridge|po|bridge|3|12–20
Abduktoren|po|abd|3|12–20
Kickbacks am Kabel|po|gkick|3|12–15
Reverse Lunges|po|lunge|3|8–12
Hyperextensions für den Po|po|hyper:-|3|12–15
Kettlebell Swings|po|hinge:d|3|15–20
Wadenheben|wa|calf|4|12–15
Wadenheben sitzend|wa|scalf|4|12–15
Wadenheben an der Beinpresse|wa|lpress|4|12–15
Wadenheben einbeinig|wa|calf|3|12–15
Crunches|ba|crunch|3|15–20
Cable Crunch|ba|ccrunch|3|10–15
Bauchmaschine|ba|crunch|3|10–15
Beinheben hängend|ba|hang|3|10–15
Knieheben hängend|ba|hang|3|12–15
Plank|ba|plank|3|60 s
Seitstütz|ba|side|3|45 s
Russian Twist|ba|twist|3|20
Ab Wheel|ba|wheel|3|8–12
Mountain Climbers|ba|climb|3|30 s
Handgelenkcurls|ua|wrist|3|15–20
Reverse Curls|ua|curl|3|10–12
Farmer's Walk|ua|carry|3|40 m
Dead Hang|ua|pull|3|45 s
Floor Press|br|floor|3|6–10|b
Negativbankdrücken Kurzhantel|br|dec:d|3|8–12
Liegestütze mit erhöhten Füßen|br|push|3|8–15
Klimmzüge Hammergriff|ru|pull|3|6–10
Klimmzüge mit Zusatzgewicht|ru|pull|4|4–8
Inverted Rows|ru|inv|3|8–15|b
Kabelrudern einarmig|ru|crow|3|10–12
Seal Rows|ru|srow|3|8–12
Trap-Bar-Kreuzheben|ls|dead|3|5–8
Superman|ls|superm|3|12–15
Schulterdrücken Kurzhantel sitzend|sc|sdohp|3|8–10
Landmine Press|sc|land|3|8–12
Pike Push-ups|sc|pike|3|6–12
Außenrotation am Kabel|sc|extrot|3|12–15
Reverse Flys am Kabel|sc|crfly|3|12–15
Zottman Curls|bi|curl:d|3|8–12
Hammercurls am Seil|bi|ccurl|3|10–12
Schrägbankcurls am Kabel|bi|ccurl|3|10–12
Bankdips|tr|bdip|3|10–15
JM Press|tr|skull|3|6–10|b
French Press SZ|tr|skull|3|8–12
Kniebeuge ohne Gewicht|qu|squat:-|3|15–25
Box Squats|qu|squat|4|5–8|b
Belt Squat|qu|goblet:-|3|10–12
Pistol Squats|qu|pistol|3|5–8
Wandsitzen|qu|wall|3|45 s
Einbeiniges rumänisches Kreuzheben|ha|slrdl|3|8–12
Sumo Squats|ad|plie|3|10–15
Copenhagen Plank|ad|side|3|20 s
Hip Thrust einbeinig|po|bridge|3|8–12
Donkey Kicks|po|donkey|3|15–20
Cable Pull Through|po|through|3|12–15
Wadenheben Multipresse|wa|calf|4|10–15
Sit-ups|ba|situp|3|15–25
Beinheben liegend|ba|legr|3|12–20
Knieheben im Stütz|ba|chair|3|12–15
Bicycle Crunches|ba|bicycle|3|20
Dead Bug|ba|bug|3|10–12
Hollow Hold|ba|hollow|3|30 s
Bird Dog|ba|bird|3|10–12
Pallof Press|ba|pallof|3|10–12
Holzhacker am Kabel|ba|chop|3|10–12
Umsetzen|gz|clean|4|3–5|b
Thruster|gz|ohp|3|8–10|b
Burpees|gz|push|3|10–15
Box Jumps|gz|jump|3|6–10
Laufband|au|run|1|20 min
Gehen mit Steigung|au|walk|1|30 min
Fahrrad|au|bike|1|30 min
Rudergerät|au|crow|1|15 min
Stairmaster|au|step:-|1|20 min
Seilspringen|au|rope|5|2 min
Hampelmann|gz|jack|3|40 s
Kniehebelauf|gz|knees|3|30 s
Squat Jumps|gz|sqjump|3|10–15
Ausfallsprünge|gz|lunge:-|3|12–16
Skater Jumps|gz|skater|3|30 s
Plank Jacks|gz|pjack|3|30 s
Schattenboxen|gz|box|3|60 s
Battle Ropes|gz|ropes|4|30 s
Sprints|gz|runo|6|20 s
Katze-Kuh|mo|cat|2|45 s
Kindhaltung|mo|child|2|45 s
Kobra|mo|cobra|2|30 s
Herabschauender Hund|mo|pike|2|45 s
Hüftbeuger dehnen|mo|hipflex|2|45 s
Weltbeste Dehnung|mo|world|2|45 s
Tiefe Hocke halten|mo|deepsq|2|45 s
Vorbeuge|mo|fold|2|45 s
Taube|mo|pigeon|2|45 s
Schmetterling|mo|bfly|2|45 s
Beinrückseite dehnen|mo|hamst|2|45 s
Waden dehnen|mo|calfst|2|45 s
Brust dehnen|mo|door|2|45 s
Schultern mit Stab|mo|stick|2|45 s
Brustwirbelsäule drehen|mo|trot|2|45 s
Faszienrolle Rücken|mo|roll|2|60 s
Baum|mo|tree|2|30 s
Liegestütze auf Knien|br|kpush|3|8–15
Shoulder Taps|ba|taps|3|20
Armkreisen|sc|armk|3|30 s
Sumo Squats ohne Gewicht|ad|plie:-|3|15–20
Seitliche Ausfallschritte|ad|slunge|3|12–16
Wadenheben ohne Gewicht|wa|calf:-|3|15–25
Russian Twist ohne Gewicht|ba|twist:-|3|20–30
Beinschere|ba|scher|3|30 s
Raupengang|gz|pike|3|6–10
Knie zum Ellenbogen|ba|kelb|3|20–30
Reverse Plank|po|rplank|3|30 s`.split('\n').map(l => { const [n, m, p, s, r, b] = l.split('|'), [k, w] = p.split(':'); return { n, m, k, w, s: +s, r, b: !!b }; });
// Sportart | Haltung | MET (Energieverbrauch, Richtwert) | übliche Minuten
const SPORTS = `HIIT-Kurs|sqjump|8|45
Jumping Fitness|tramp|7|45
Fußball|soccer|7|90
Rugby|rugby|8|80
Tennis|tennis|7|60
Basketball|basket|6.5|60
Handball|handball|8|60
Volleyball|volley|4|60
Badminton|badm|5.5|60
Squash|squash|7.3|45
Padel|padel|6|60
Tischtennis|pingpong|4|60
Laufen|runo|9|40
Radfahren|ride|7.5|60
Schwimmen|swim|6|45
Wandern|hike|5.5|120
Klettern|climbw|6|90
Boxen|box|7.8|60
Kampfsport|kick2|7.5|60
Yoga|yoga|2.5|60
Tanzen|dance|5|60
Hockey|hockey|7.8|60
Inlineskaten|skate|7|60
Rudern|crow|7|45
Skifahren|ski|5.3|180
Golf|golf|4.8|180`.split('\n').map(l => { const [n, k, met, min] = l.split('|'); return { n, k, met: +met, min: +min }; });
const SPORTBY = Object.fromEntries(SPORTS.map(e => [e.n, e]));
const EXBY = Object.fromEntries(EXERCISES.map(e => [e.n, e]));

// ---------- Figur ----------
// Zeichnet aus den Gelenkpunkten einen Menschen: Kopf mit Haaren, Trägershirt, Shorts, Schuhe. Der Zielmuskel ist farbig.
// Figur: m männlich, w weiblich (schmalere Schultern und Taille, breitere Hüfte, Pferdeschwanz, Top und Leggings), d divers (Körper dazwischen, halblanges Haar)
const FEM = { k: 'm', get on() { return this.k === 'w'; }, get d() { return this.k === 'd'; }, get cls() { return { w: 'frau', d: 'divers' }[this.k] || ''; } };
const FIG = (() => {
  const f = v => Math.round(v * 10) / 10, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  // Weiche geschlossene Linie durch alle Punkte
  const blob = P => { const n = P.length, q = i => P[(i + n) % n]; return `M${f(P[0][0])} ${f(P[0][1])}` + P.map((_, i) => { const a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }).join('') + 'Z'; };
  const disc = (x, y, r, z = 1) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 ${z > 0 ? 1 : 0} ${2 * r} 0a${r} ${r} 0 1 ${z > 0 ? 1 : 0} ${-2 * r} 0Z`;
  // Achsen eines Körperteils von a nach b: Punkt bei Anteil t mit Abstand o nach vorn
  const ax = (a, b, z) => { const L = len(a, b), F = [-(a[1] - b[1]) / L * z, (a[0] - b[0]) / L * z]; return (t, o) => [a[0] + (b[0] - a[0]) * t + F[0] * o, a[1] + (b[1] - a[1]) * t + F[1] * o]; };
  const part = (a, b, z, rows, k = 1) => { const at = ax(a, b, z); return blob([...rows.map(r => at(r[0], r[1] * k)), ...[...rows].reverse().map(r => at(r[0], -r[2] * k))]); };
  // Arm- oder Beinstück: am Gelenk laufen die Kanten gerade aus, damit es keinen Knick gibt. ga/ge: Gelenk am Anfang/Ende
  const glied = (a, b, z, rows, k = 1, ga = 1, ge = 1) => {
    const at = ax(a, b, z), n = rows.length, Q = [...rows.map(r => at(r[0], r[1] * k)), ...[...rows].reverse().map(r => at(r[0], -r[2] * k))], N = 2 * n, q = i => Q[(i + N) % N];
    const E = i => (i === 0 || i === N - 1) ? ga : (i === n - 1 || i === n) ? ge : 0, vor = i => i === 0 || i === n;
    const tan = i => E(i) ? (vor(i) ? [q(i + 1)[0] - q(i)[0], q(i + 1)[1] - q(i)[1]] : [q(i)[0] - q(i - 1)[0], q(i)[1] - q(i - 1)[1]]).map(v => v / 3) : [(q(i + 1)[0] - q(i - 1)[0]) / 6, (q(i + 1)[1] - q(i - 1)[1]) / 6];
    return `M${f(Q[0][0])} ${f(Q[0][1])}` + Q.map((p, i) => { const c = q(i + 1), j = (i + 1) % N; if (i === n - 1 && ge || i === N - 1 && ga) return `L${f(c[0])} ${f(c[1])}`; const u = tan(i), v = tan(j); return `C${f(p[0] + u[0])} ${f(p[1] + u[1])} ${f(c[0] - v[0])} ${f(c[1] - v[1])} ${f(c[0])} ${f(c[1])}`; }).join('') + 'Z';
  };
  // Breite des weiblichen Körpers im Vergleich zum männlichen, je nach Höhe: [Anteil vom Hals zur Hüfte, Faktor]
  const lin = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * (t - a) / (b - a); } return K.at(-1)[1]; };
  const KV = [[0, .9], [.14, .84], [.34, .88], [.55, .8], [.72, .88], [.95, 1.1], [1.15, 1.08]], KF = [[0, .85], [.12, .95], [.3, 1.12], [.44, 1], [.6, .74], [.8, .84], [1, .95]], KB = [[0, .85], [.3, .84], [.6, .82], [.8, 1], [1, 1.14], [1.16, 1.08]];
  const fx = (w, d = (1 + w) / 2) => FEM.on ? w : FEM.d ? d : 1, kv = t => fx(lin(KV, t)), ks = (t, x) => fx(lin(x < 0 ? KB : KF, t)), kA = () => FEM.on ? .8 : FEM.d ? .87 : .94, kS = () => fx(.88);
  const zopf = (a, d, l) => { const n = [-d[1], d[0]], q = (t, w) => [a[0] + d[0] * l * t + n[0] * w, a[1] + d[1] * l * t + n[1] * w]; return P('ha', blob([q(-.05, .8), q(.3, 1.7), q(.7, 1.5), q(1, .2), q(.75, -1.2), q(.3, -1.5), q(-.05, -.8)])); };
  const UA = [[-.06, 2, 2], [.12, 3.1, 3.1], [.42, 3.1, 3], [.8, 2.2, 2.3], [1, 1.95, 1.95]], FA = [[0, 1.95, 1.95], [.28, 2.4, 2.3], [.7, 1.7, 1.6], [1, 1.3, 1.3]];
  const TH = [[-.06, 2.9, 3.1], [.1, 3.6, 3.9], [.4, 3.6, 3.7], [.8, 2.75, 2.75], [1, 2.45, 2.45]], SH = [[0, 2.45, 2.45], [.3, 2.25, 3.1], [.7, 1.7, 2.1], [1, 1.5, 1.6]];
  // Von vorn sind die Beine schmaler und auf beiden Seiten ähnlich
  const THv = [[-.06, 2.6, 2.6], [.12, 3.2, 3], [.42, 3.1, 2.9], [.8, 2.45, 2.35], [1, 2.2, 2.2]], SHv = [[0, 2.2, 2.2], [.3, 2.45, 2.25], [.7, 1.75, 1.7], [1, 1.4, 1.4]];
  const P = (c, d) => `<path class="${c}" d="${d}"/>`, pts = q => q.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []);
  const arm = (q, z, far) => { const [a, b, c] = pts(q), L = len(b, c), k = kA(); return P(far ? 'sk far' : 'sk', glied(a, b, z, UA, k, 0) + disc(...b, 1.95 * k, z) + glied(b, c, z, FA, k) + disc(c[0] + (c[0] - b[0]) / L * .9, c[1] + (c[1] - b[1]) / L * .9, 1.9 * fx(.87), z)); };
  const leg = (q, z, far, v, hip = '') => {
    const [a, b, c, d] = pts(q); let shoe;
    if (v) shoe = blob([[c[0] - 1.7, c[1] - .8], [c[0] + 1.7, c[1] - .8], [c[0] + 2.1 + z * .8, c[1] + 2.4], [c[0] - 2.1 + z * .8, c[1] + 2.4]]);
    else {
      const at = ax(b, c, z), t = d || at(1, 4), L = len(t, c), X = [(t[0] - c[0]) / L, (t[1] - c[1]) / L], Y = [-X[1] * z, X[0] * z];
      shoe = blob([[-1.9, -1.6], [1.5, -1.7], [3.3, -.4], [5.6, .5], [5.7, 2], [1.5, 2.1], [-2.3, 2.1], [-2.5, .3]].map(([x, y]) => [c[0] + X[0] * x + Y[0] * y, c[1] + X[1] * x + Y[1] * y]));
    }
    if (FEM.on) { // Leggings bis über die Wade
      const TW = v ? [[-.06, 2.8, 2.8], [.12, 3.4, 3.2], [.4, 3.1, 2.9], [.8, 2.15, 2.05], [1, 1.85, 1.85]] : [[-.06, 3, 3.4], [.1, 3.8, 4.3], [.4, 3.5, 3.7], [.8, 2.4, 2.45], [1, 2.05, 2.05]], kn = v ? 1.85 : 2.05;
      return P(far ? 'sk far' : 'sk', part(b, c, z, [[.7, 1.2, 1.3], [.85, 1.3, 1.4], [1, 1.25, 1.35]])) + P(far ? 'so far' : 'so', shoe) + P(far ? 'sr far' : 'sr', hip + glied(a, b, z, TW, 1, 0) + disc(...b, kn, z) + glied(b, c, z, v ? [[0, 1.85, 1.85], [.3, 2.15, 2.1], [.6, 1.7, 1.7], [.82, 1.35, 1.35]] : [[0, 2.05, 2.05], [.3, 1.95, 2.85], [.6, 1.65, 2.1], [.82, 1.45, 1.55]]));
    }
    return P(far ? 'sk far' : 'sk', glied(a, b, z, v ? THv : TH, 1, 0) + disc(...b, v ? 2.2 : 2.45, z) + glied(b, c, z, v ? SHv : SH)) + P(far ? 'so far' : 'so', shoe) + P(far ? 'sr far' : 'sr', hip + glied(a, b, z, v ? [[-.08, 2.8, 2.7], [.12, 3.4, 3.1], [.35, 3.5, 3.2], [.6, 3.5, 3.2]] : [[-.08, 3, 3.3], [.1, 3.8, 4.1], [.35, 3.9, 4.1], [.6, 3.8, 3.9]], 1, 0));
  };
  const face = (h, n, z) => {
    const L = len(h, n), U = [(h[0] - n[0]) / L, (h[1] - n[1]) / L], F = [-U[1] * z, U[0] * z], m = ([x, y]) => [h[0] + F[0] * x + U[0] * y, h[1] + F[1] * x + U[1] * y];
    let tail = '';
    if (FEM.on) { const back = [-F[0], -F[1]], lie = Math.max(0, back[1]), d = [0, 1].map(i => back[i] * .55 + U[i] * .95 * (2 * lie - 1) + (i ? .35 * (1 - lie) : 0)), l = Math.hypot(...d) || 1; tail = zopf(m([-3.9, 2.4]), d.map(v => v / l), 9.5); }
    if (FEM.d) tail = P('ha', blob([[1.5, 5], [-2.4, 5.4], [-5, 2.8], [-5.6, -.6], [-5.4, -4], [-3.8, -5], [-2, -3.2], [-1, 0]].map(m)));
    return tail + P('sk', blob([[-2.4, -3], [-4, -.3], [-3.8, 2.4], [-1.5, 4.4], [1.5, 4.4], [3.4, 2.9], [3.7, .9], [4.8, -.7], [3.7, -1.4], [3.7, -2.9], [2.4, -4.3], [0, -3.7]].map(m))) + P('ha', blob([[-2.8, -2.5], [-4.6, 0], [-4.4, 3], [-1.8, 5.4], [1.9, 5.5], [4.1, 3.6], [2.6, 3], [.4, 2.6], [-.2, .9], [-1.3, .5], [-1.6, -1.5]].map(m))) + P('ha', disc(...m([2.6, .5]), .55)) + P('ln', `M${m([-.4, .2]).map(f).join(' ')}L${m([-.7, -1.2]).map(f).join(' ')}`);
  };
  const front = (h, back) => { const w = FEM.on, m = ([x, y]) => [h[0] + x, h[1] + y], S = a => blob([...a, ...[...a].reverse().map(([x, y]) => [-x, y])].map(m)); return (FEM.d && !back ? P('ha', S([[2, -5.2], [4.8, -2.4], [5.4, 1.4], [5.2, 4.4], [3.4, 5]])) : '') + (w && !back ? P('ha', blob([[2.4, -3], [4.6, -1], [5.1, 3], [5.4, 6.5], [4.2, 9.6], [3.1, 6.5], [2.6, 3]].map(m))) : '') + P('sk', disc(h[0] - 3.9, h[1] + .4, 1) + disc(h[0] + 3.9, h[1] + .4, 1) + S([[1.6, -4.6], [3.7, -2.2], [3.7, 1], [2.7, 3.6], [1, 4.7]])) + (back ? P('ha', S(FEM.d ? [[1.9, -5.4], [4.7, -2.4], [5.2, 1.4], [4.9, 4.4], [2.6, 5]] : [[1.8, -5.3], [4.2, -2.4], [3.9, .8], [2.6, 2.7]])) + (w ? zopf([h[0], h[1] - .5], [0, 1], 10.5) : '') : P('ha', S(w ? [[1.9, -5.5], [4.3, -2.8], [4.2, 1], [3.3, -.6], [1.6, -2.9]] : FEM.d ? [[1.9, -5.5], [4.4, -2.8], [4.5, .6], [3.4, -1.2], [1.2, -2.2]] : [[1.9, -5.4], [4.2, -2.8], [3.9, -.5], [3.1, -2], [1.2, -2.6]])) + P('ha', disc(h[0] - 1.5, h[1] + .1, .55) + disc(h[0] + 1.5, h[1] + .1, .55)) + P('ln', `M${h[0] - 1.1} ${h[1] + 2.4}Q${h[0]} ${h[1] + 3.1} ${h[0] + 1.1} ${h[1] + 2.4}`)); };
  return { f, blob, disc, ax, part, P, pts, arm, leg, face, front, UA, len, kv, ks, kA, kS, fx };
})();
const ICONS = {};
// Übungen mit echter 3D-Figur: Name der Dateien in film/ (Standbild .webp, Clip -h.mp4 für hellen und -d.mp4 für dunklen Grund).
const FILM = { 'Bankdrücken': 'bankdruecken', 'Bankdrücken Kurzhantel': 'bankdruecken-kh', 'Schrägbankdrücken Langhantel': 'schraegbank-lh', 'Schrägbankdrücken Kurzhantel': 'schraegbank-kh', 'Negativbankdrücken': 'negativ-lh', 'Bankdrücken Multipresse': 'bankdruecken-multi', 'Schrägbankdrücken Multipresse': 'schraegbank-multi', 'Brustpresse': 'brustpresse', 'Schrägbrustpresse Maschine': 'brustpresse-schraeg', 'Butterfly': 'butterfly', 'Fliegende Kurzhantel': 'fliegende-kh', 'Fliegende am Kabel': 'fliegende-kabel', 'Fliegende am Kabel von unten': 'fliegende-kabel-unten', 'Dips': 'dips', 'Liegestütze': 'liegestuetze', 'Überzüge Kurzhantel': 'ueberzuege-kh', 'Klimmzüge': 'klimmzuege', 'Klimmzüge Untergriff': 'klimmzuege-untergriff', 'Klimmzüge mit Unterstützung': 'klimmzuege-hilfe', 'Latzug': 'latzug', 'Latzug eng': 'latzug-eng', 'Latzug Untergriff': 'latzug-untergriff', 'Latzug einarmig': 'latzug-einarmig', 'Überzüge am Kabel': 'ueberzuege-kabel', 'Langhantelrudern': 'langhantelrudern', 'Langhantelrudern Untergriff': 'langhantelrudern-unter', 'Pendlay Rows': 'pendlay', 'T-Bar-Rudern': 'tbar', 'Kurzhantelrudern': 'kurzhantelrudern', 'Kabelrudern': 'kabelrudern', 'Kabelrudern breit': 'kabelrudern-breit', 'Rudermaschine': 'rudermaschine', 'Rudern brustgestützt': 'rudern-brust-2', 'Kreuzheben': 'kreuzheben', 'Rack Pulls': 'rack-pulls', 'Rückenstrecker': 'rueckenstrecker', 'Good Mornings': 'good-mornings', 'Shrugs': 'shrugs', 'Shrugs Langhantel': 'shrugs-lh', 'Schulterdrücken Langhantel': 'schulterdruecken-lh', 'Schulterdrücken Kurzhantel': 'schulterdruecken-kh', 'Schulterpresse Maschine': 'schulterpresse', 'Arnold Press': 'arnold-press', 'Push Press': 'push-press', 'Seitheben': 'seitheben', 'Seitheben am Kabel': 'seitheben-kabel', 'Seitheben Maschine': 'seitheben-maschine', 'Frontheben': 'frontheben', 'Reverse Flys': 'reverse-flys', 'Reverse Butterfly': 'reverse-butterfly', 'Face Pulls': 'face-pulls', 'Aufrechtes Rudern': 'aufrechtes-rudern', 'SZ-Curls': 'sz-curls', 'Langhantelcurls': 'langhantelcurls', 'Kurzhantelcurls': 'kurzhantelcurls', 'Hammercurls': 'hammercurls', 'Schrägbankcurls': 'schraegbankcurls', 'Kabelcurls': 'kabelcurls', 'Bayesian Curls': 'bayesian-curls', 'Scottcurls': 'scottcurls-2', 'Scottcurls Maschine': 'scottcurls-maschine-2', 'Konzentrationscurls': 'konzentrationscurls', 'Spidercurls': 'spidercurls-2', 'Enges Bankdrücken': 'enges-bankdruecken', 'Trizepsdrücken am Kabel': 'trizepsdruecken', 'Trizepsdrücken am Seil': 'trizepsdruecken-seil', 'Trizepsdrücken einarmig': 'trizepsdruecken-einarmig', 'Überkopf-Trizepsstrecken': 'ueberkopf-kabel', 'Überkopf-Trizepsstrecken Kurzhantel': 'ueberkopf-kh', 'Stirndrücken': 'stirndruecken', 'Trizeps-Kickbacks': 'trizeps-kickbacks', 'Trizeps-Dips': 'trizeps-dips', 'Dips Maschine': 'dips-maschine', 'Diamant-Liegestütze': 'diamant-liegestuetze', 'Kniebeuge': 'kniebeuge', 'Frontkniebeuge': 'frontkniebeuge', 'Goblet Squats': 'goblet-squats', 'Kniebeuge Multipresse': 'kniebeuge-multi', 'Hackenschmidt-Kniebeuge': 'hackenschmidt', 'Pendulum Squat': 'hackenschmidt', 'Beinpresse': 'beinpresse', 'Beinpresse einbeinig': 'beinpresse-einbeinig', 'Beinstrecker': 'beinstrecker', 'Ausfallschritte': 'ausfallschritte', 'Ausfallschritte gehend': 'ausfallschritte', 'Bulgarian Split Squats': 'bulgarian', 'Step-ups': 'step-ups', 'Sissy Squats': 'sissy-squats', 'Rumänisches Kreuzheben': 'rdl', 'Rumänisches Kreuzheben Kurzhantel': 'rdl-kh', 'Gestrecktes Kreuzheben': 'gestrecktes-kh', 'Beinbeuger': 'beinbeuger-liegend', 'Beinbeuger liegend': 'beinbeuger-liegend', 'Beinbeuger sitzend': 'beinbeuger-sitzend', 'Nordic Curls': 'nordic-curls', 'Adduktoren': 'adduktoren', 'Sumo-Kreuzheben': 'sumo-kreuzheben', 'Hip Thrust': 'hip-thrust', 'Hip Thrust Maschine': 'hip-thrust-maschine', 'Glute Bridge': 'glute-bridge', 'Abduktoren': 'abduktoren', 'Kickbacks am Kabel': 'kickbacks-kabel', 'Reverse Lunges': 'reverse-lunges', 'Hyperextensions für den Po': 'hyperextensions', 'Kettlebell Swings': 'kettlebell-swings', 'Wadenheben': 'wadenheben', 'Wadenheben sitzend': 'wadenheben-sitzend', 'Wadenheben an der Beinpresse': 'wadenheben-presse', 'Wadenheben einbeinig': 'wadenheben-einbeinig', 'Crunches': 'crunches', 'Cable Crunch': 'cable-crunch', 'Bauchmaschine': 'bauchmaschine', 'Beinheben hängend': 'beinheben-haengend', 'Knieheben hängend': 'knieheben-haengend', 'Plank': 'plank', 'Seitstütz': 'seitstuetz', 'Russian Twist': 'russian-twist', 'Ab Wheel': 'ab-wheel', 'Mountain Climbers': 'mountain-climbers', 'Handgelenkcurls': 'handgelenkcurls', 'Reverse Curls': 'reverse-curls', "Farmer's Walk": 'farmers-walk', 'Dead Hang': 'dead-hang', 'Floor Press': 'floor-press', 'Negativbankdrücken Kurzhantel': 'negativ-kh', 'Liegestütze mit erhöhten Füßen': 'liegestuetze-erhoeht', 'Klimmzüge Hammergriff': 'klimmzuege-hammer', 'Klimmzüge mit Zusatzgewicht': 'klimmzuege-zusatz', 'Inverted Rows': 'inverted-rows', 'Kabelrudern einarmig': 'kabelrudern-einarmig', 'Seal Rows': 'seal-rows', 'Trap-Bar-Kreuzheben': 'trapbar', 'Superman': 'superman', 'Schulterdrücken Kurzhantel sitzend': 'schulterdruecken-sitzend', 'Landmine Press': 'landmine-press', 'Pike Push-ups': 'pike-pushups', 'Außenrotation am Kabel': 'aussenrotation', 'Reverse Flys am Kabel': 'reverse-flys-kabel', 'Zottman Curls': 'zottman-curls', 'Hammercurls am Seil': 'hammercurls-seil', 'Schrägbankcurls am Kabel': 'schraegbankcurls-kabel', 'Bankdips': 'bankdips', 'JM Press': 'jm-press', 'French Press SZ': 'stirndruecken', 'Kniebeuge ohne Gewicht': 'kniebeuge-ohne', 'Box Squats': 'box-squats', 'Belt Squat': 'belt-squat', 'Pistol Squats': 'pistol-squats', 'Wandsitzen': 'wandsitzen', 'Einbeiniges rumänisches Kreuzheben': 'rdl-einbeinig', 'Sumo Squats': 'sumo-squats', 'Copenhagen Plank': 'copenhagen', 'Hip Thrust einbeinig': 'hip-thrust-einbeinig', 'Donkey Kicks': 'donkey-kicks', 'Cable Pull Through': 'pull-through', 'Wadenheben Multipresse': 'wadenheben-multi', 'Sit-ups': 'sit-ups', 'Beinheben liegend': 'beinheben-liegend', 'Knieheben im Stütz': 'knieheben-stuetz', 'Bicycle Crunches': 'bicycle-crunches', 'Dead Bug': 'dead-bug', 'Hollow Hold': 'hollow-hold', 'Bird Dog': 'bird-dog', 'Pallof Press': 'pallof-press', 'Holzhacker am Kabel': 'holzhacker', 'Liegestütze auf Knien': 'liegestuetze-knie', 'Shoulder Taps': 'shoulder-taps', 'Armkreisen': 'armkreisen', 'Sumo Squats ohne Gewicht': 'sumo-squats-ohne', 'Seitliche Ausfallschritte': 'seitl-ausfall', 'Wadenheben ohne Gewicht': 'wadenheben-ohne', 'Russian Twist ohne Gewicht': 'russian-twist-ohne', 'Beinschere': 'beinschere', 'Knie zum Ellenbogen': 'knie-ellenbogen', 'Reverse Plank': 'reverse-plank', 'Umsetzen': 'umsetzen-3', 'Thruster': 'thruster-3', 'Burpees': 'burpees-4', 'Box Jumps': 'box-jumps-3', 'Hampelmann': 'hampelmann-4', 'Kniehebelauf': 'kniehebelauf-4', 'Squat Jumps': 'squat-jumps-4', 'Ausfallsprünge': 'ausfallspruenge-3', 'Skater Jumps': 'skater-jumps-3', 'Plank Jacks': 'plank-jacks-3', 'Schattenboxen': 'schattenboxen-3', 'Battle Ropes': 'battle-ropes-3', 'Sprints': 'sprints-4', 'Raupengang': 'raupengang-3', 'Laufband': 'laufband-3', 'Gehen mit Steigung': 'gehen-steigung-3', 'Fahrrad': 'fahrrad-3', 'Rudergerät': 'rudergeraet-3', 'Stairmaster': 'stairmaster-3', 'Seilspringen': 'seilspringen-3', 'Katze-Kuh': 'katze-kuh-3', 'Kindhaltung': 'kindhaltung-3', 'Kobra': 'kobra-3', 'Herabschauender Hund': 'herabschauender-hund-3', 'Hüftbeuger dehnen': 'hueftbeuger-4', 'Weltbeste Dehnung': 'weltbeste-4', 'Tiefe Hocke halten': 'tiefe-hocke-3', 'Vorbeuge': 'vorbeuge-3', 'Taube': 'taube-4', 'Schmetterling': 'schmetterling-3', 'Beinrückseite dehnen': 'beinrueckseite-4', 'Waden dehnen': 'waden-dehnen-3', 'Brust dehnen': 'brust-dehnen-3', 'Schultern mit Stab': 'schultern-stab-4', 'Brustwirbelsäule drehen': 'bws-drehen-4', 'Faszienrolle Rücken': 'faszienrolle-3', 'Baum': 'baum-3', 'Fußball': 'fussball-3', 'Rugby': 'rugby-3', 'Basketball': 'basketball-3', 'Handball': 'handball-3', 'Volleyball': 'volleyball-3', 'Tennis': 'tennis-3', 'Badminton': 'badminton-3', 'Squash': 'squash-3', 'Padel': 'padel-3', 'Tischtennis': 'tischtennis-3', 'Laufen': 'laufen-3', 'Radfahren': 'radfahren-3', 'Schwimmen': 'schwimmen-4', 'Rudern': 'rudern-3', 'Wandern': 'wandern-3', 'Skifahren': 'skifahren-3', 'Inlineskaten': 'inlineskaten-3', 'Klettern': 'klettern-3', 'Boxen': 'boxen-3', 'Kampfsport': 'kampfsport-3', 'Yoga': 'yoga-3', 'Tanzen': 'tanzen-3', 'Hockey': 'hockey-3', 'Golf': 'golf-3', 'HIIT-Kurs': 'hiit-kurs-4', 'Jumping Fitness': 'jumping-4' };
const KURS = { 'Liegestütze': 'liegestuetze-kurs-3', 'Diamant-Liegestütze': 'diamant-liegestuetze-kurs-3', 'Glute Bridge': 'glute-bridge-kurs-4', 'Reverse Lunges': 'reverse-lunges-kurs-3', 'Kettlebell Swings': 'kettlebell-swings-kurs-3', 'Crunches': 'crunches-kurs-3', 'Plank': 'plank-kurs-3', 'Seitstütz': 'seitstuetz-kurs-3', 'Mountain Climbers': 'mountain-climbers-kurs-4', 'Liegestütze mit erhöhten Füßen': 'liegestuetze-erhoeht-kurs-3', 'Superman': 'superman-kurs-3', 'Pike Push-ups': 'pike-pushups-kurs-3', 'Bankdips': 'bankdips-kurs-3', 'Kniebeuge ohne Gewicht': 'kniebeuge-ohne-kurs-3', 'Pistol Squats': 'pistol-squats-kurs-3', 'Wandsitzen': 'wandsitzen-kurs-3', 'Hip Thrust einbeinig': 'hip-thrust-einbeinig-kurs-3', 'Donkey Kicks': 'donkey-kicks-kurs-3', 'Sit-ups': 'sit-ups-kurs-3', 'Beinheben liegend': 'beinheben-liegend-kurs-3', 'Bicycle Crunches': 'bicycle-crunches-kurs-3', 'Dead Bug': 'dead-bug-kurs-4', 'Hollow Hold': 'hollow-hold-kurs-3', 'Bird Dog': 'bird-dog-kurs-3', 'Liegestütze auf Knien': 'liegestuetze-knie-kurs-3', 'Shoulder Taps': 'shoulder-taps-kurs-3', 'Armkreisen': 'armkreisen-kurs-3', 'Sumo Squats ohne Gewicht': 'sumo-squats-ohne-kurs-3', 'Seitliche Ausfallschritte': 'seitl-ausfall-kurs-3', 'Wadenheben ohne Gewicht': 'wadenheben-ohne-kurs-3', 'Russian Twist ohne Gewicht': 'russian-twist-ohne-kurs-3', 'Beinschere': 'beinschere-kurs-3', 'Knie zum Ellenbogen': 'knie-ellenbogen-kurs-3', 'Reverse Plank': 'reverse-plank-kurs-4' };   // dieselbe Übung ohne rote Muskeln, läuft in Kursen
const ALT = { 'Liegestütze': 'liegestuetze', 'Diamant-Liegestütze': 'diamant-liegestuetze', 'Glute Bridge': 'glute-bridge', 'Reverse Lunges': 'reverse-lunges', 'Kettlebell Swings': 'kettlebell-swings', 'Crunches': 'crunches', 'Plank': 'plank', 'Seitstütz': 'seitstuetz', 'Mountain Climbers': 'mountain-climbers', 'Liegestütze mit erhöhten Füßen': 'liegestuetze-erhoeht', 'Superman': 'superman', 'Pike Push-ups': 'pike-pushups', 'Bankdips': 'bankdips', 'Kniebeuge ohne Gewicht': 'kniebeuge-ohne', 'Pistol Squats': 'pistol-squats', 'Wandsitzen': 'wandsitzen', 'Hip Thrust einbeinig': 'hip-thrust-einbeinig', 'Donkey Kicks': 'donkey-kicks', 'Sit-ups': 'sit-ups', 'Beinheben liegend': 'beinheben-liegend', 'Bicycle Crunches': 'bicycle-crunches', 'Dead Bug': 'dead-bug', 'Hollow Hold': 'hollow-hold', 'Bird Dog': 'bird-dog', 'Liegestütze auf Knien': 'liegestuetze-knie', 'Shoulder Taps': 'shoulder-taps', 'Armkreisen': 'armkreisen', 'Sumo Squats ohne Gewicht': 'sumo-squats-ohne', 'Seitliche Ausfallschritte': 'seitl-ausfall', 'Wadenheben ohne Gewicht': 'wadenheben-ohne', 'Russian Twist ohne Gewicht': 'russian-twist-ohne', 'Beinschere': 'beinschere', 'Knie zum Ellenbogen': 'knie-ellenbogen', 'Reverse Plank': 'reverse-plank', 'Umsetzen': 'umsetzen', 'Thruster': 'thruster', 'Burpees': 'burpees', 'Box Jumps': 'box-jumps', 'Hampelmann': 'hampelmann', 'Kniehebelauf': 'kniehebelauf', 'Squat Jumps': 'squat-jumps', 'Ausfallsprünge': 'ausfallspruenge', 'Skater Jumps': 'skater-jumps', 'Plank Jacks': 'plank-jacks', 'Schattenboxen': 'schattenboxen', 'Battle Ropes': 'battle-ropes', 'Sprints': 'sprints', 'Raupengang': 'raupengang', 'Laufband': 'laufband', 'Gehen mit Steigung': 'gehen-steigung', 'Fahrrad': 'fahrrad', 'Rudergerät': 'rudergeraet', 'Stairmaster': 'stairmaster', 'Seilspringen': 'seilspringen', 'Katze-Kuh': 'katze-kuh', 'Kindhaltung': 'kindhaltung', 'Kobra': 'kobra', 'Herabschauender Hund': 'herabschauender-hund', 'Hüftbeuger dehnen': 'hueftbeuger', 'Weltbeste Dehnung': 'weltbeste', 'Tiefe Hocke halten': 'tiefe-hocke', 'Vorbeuge': 'vorbeuge', 'Taube': 'taube', 'Schmetterling': 'schmetterling', 'Beinrückseite dehnen': 'beinrueckseite', 'Waden dehnen': 'waden-dehnen', 'Brust dehnen': 'brust-dehnen', 'Schultern mit Stab': 'schultern-stab', 'Brustwirbelsäule drehen': 'bws-drehen', 'Faszienrolle Rücken': 'faszienrolle', 'Baum': 'baum', 'Fußball': '', 'Rugby': '', 'Basketball': '', 'Handball': '', 'Volleyball': '', 'Tennis': '', 'Badminton': '', 'Squash': '', 'Padel': '', 'Tischtennis': '', 'Laufen': '', 'Radfahren': '', 'Schwimmen': '', 'Rudern': '', 'Wandern': '', 'Skifahren': '', 'Inlineskaten': '', 'Klettern': '', 'Boxen': '', 'Kampfsport': '', 'Yoga': '', 'Tanzen': '', 'Hockey': '', 'Golf': '', 'HIIT-Kurs': '', 'Jumping Fitness': '' };   // Frau und Divers: bisheriger Clip, solange der neue noch fehlt (leer: noch keiner)
// Wo die Figur im Standbild steht, in Prozent: links, oben, breit, hoch. Damit stehen auf den Kacheln alle gleich hoch und sind ähnlich groß.
const RAND = {"ab-wheel":[3,43,95,27],abduktoren:[13,3,73,95],adduktoren:[26,3,38,94],armkreisen:[4,3,93,95],"armkreisen-kurs-3":[8,3,86,95],"arnold-press":[34,3,30,95],"aufrechtes-rudern":[23,3,54,95],ausfallschritte:[26,25,52,72],ausfallspruenge:[25,28,50,66],"ausfallspruenge-3":[20,28,60,70],aussenrotation:[16,3,68,95],"badminton-3":[23,16,42,82],bankdips:[3,5,93,90],"bankdips-kurs-3":[3,8,94,84],bankdruecken:[4,3,93,95],"bankdruecken-kh":[10,3,83,95],"bankdruecken-multi":[16,3,69,95],"basketball-3":[16,3,67,95],"battle-ropes":[8,3,87,95],"battle-ropes-3":[3,5,95,90],bauchmaschine:[16,3,68,95],baum:[34,3,34,95],"baum-3":[30,3,39,95],"bayesian-curls":[12,3,76,95],"beinbeuger-liegend":[21,14,76,72],"beinbeuger-sitzend":[3,6,71,89],"beinheben-haengend":[17,3,66,95],"beinheben-liegend":[3,15,95,71],"beinheben-liegend-kurs-3":[3,15,95,70],beinpresse:[4,15,93,82],"beinpresse-einbeinig":[4,15,93,82],beinrueckseite:[3,17,95,67],"beinrueckseite-4":[3,12,95,77],beinschere:[3,24,95,54],"beinschere-kurs-3":[3,24,95,54],beinstrecker:[10,3,80,95],"belt-squat":[25,23,50,74],"bicycle-crunches":[3,23,95,54],"bicycle-crunches-kurs-3":[3,24,95,53],"bird-dog":[4,29,94,43],"bird-dog-kurs-3":[4,30,94,43],"box-jumps":[40,20,45,78],"box-jumps-3":[16,21,69,76],"box-squats":[16,32,69,66],"boxen-3":[16,3,68,95],"brust-dehnen":[28,3,44,94],"brust-dehnen-3":[22,3,57,94],brustpresse:[24,3,53,95],"brustpresse-schraeg":[23,3,55,95],bulgarian:[8,25,84,72],burpees:[19,62,63,36],"burpees-4":[19,66,62,32],butterfly:[24,3,50,95],"bws-drehen":[3,6,95,88],"bws-drehen-4":[3,4,95,92],"cable-crunch":[11,3,79,95],copenhagen:[3,14,95,72],crunches:[3,30,95,40],"crunches-kurs-3":[3,30,95,40],"dead-bug":[3,26,95,52],"dead-bug-kurs-4":[7,28,91,49],"dead-hang":[21,3,58,95],"diamant-liegestuetze":[3,22,95,56],"diamant-liegestuetze-kurs-3":[3,25,95,50],dips:[28,3,45,95],"dips-maschine":[20,3,61,95],"donkey-kicks":[3,14,89,72],"donkey-kicks-kurs-3":[3,14,89,72],"enges-bankdruecken":[5,3,90,95],"face-pulls":[14,3,72,95],fahrrad:[12,3,76,95],"fahrrad-3":[8,3,85,95],"farmers-walk":[34,4,36,90],faszienrolle:[3,32,95,38],"faszienrolle-3":[3,32,95,38],"fliegende-kabel":[4,3,92,95],"fliegende-kabel-unten":[4,3,92,95],"fliegende-kh":[19,6,78,89],"floor-press":[3,12,95,75],frontheben:[26,3,51,95],frontkniebeuge:[15,31,71,66],"fussball-3":[25,3,49,94],"gehen-steigung":[9,4,83,94],"gehen-steigung-3":[9,4,83,94],"gestrecktes-kh":[26,36,51,61],"glute-bridge":[3,28,95,45],"glute-bridge-kurs-4":[3,28,95,44],"goblet-squats":[32,32,36,66],"golf-3":[24,12,52,86],"good-mornings":[27,22,56,76],hackenschmidt:[9,12,82,86],hammercurls:[31,3,36,95],"hammercurls-seil":[19,3,63,95],hampelmann:[30,3,44,94],"hampelmann-4":[26,3,48,94],"handball-3":[9,3,63,95],handgelenkcurls:[3,9,92,82],"herabschauender-hund":[3,19,95,62],"herabschauender-hund-3":[3,20,95,61],"hiit-kurs-4":[20,3,59,94],"hip-thrust":[3,10,95,80],"hip-thrust-einbeinig":[3,17,95,66],"hip-thrust-einbeinig-kurs-3":[3,17,94,66],"hip-thrust-maschine":[3,14,94,75],"hockey-3":[9,3,82,95],"hollow-hold":[3,29,94,43],"hollow-hold-kurs-3":[3,29,94,42],holzhacker:[12,3,77,95],hueftbeuger:[3,8,95,89],"hueftbeuger-4":[3,10,95,86],hyperextensions:[3,3,90,95],"inlineskaten-3":[15,5,71,93],"inverted-rows":[3,15,95,70],"jm-press":[5,3,91,95],"jumping-4":[18,3,63,95],kabelcurls:[19,3,63,95],kabelrudern:[8,3,85,95],"kabelrudern-breit":[8,3,85,95],"kabelrudern-einarmig":[8,3,84,95],"kampfsport-3":[14,4,73,93],"katze-kuh":[3,27,95,52],"katze-kuh-3":[3,27,95,48],"kettlebell-swings":[28,3,51,94],"kettlebell-swings-kurs-3":[18,3,64,94],"kickbacks-kabel":[10,3,80,95],kindhaltung:[3,36,95,38],"kindhaltung-3":[3,36,95,38],"klettern-3":[24,3,53,94],klimmzuege:[23,3,54,95],"klimmzuege-hammer":[23,3,55,95],"klimmzuege-hilfe":[23,3,54,95],"klimmzuege-untergriff":[23,3,54,95],"klimmzuege-zusatz":[26,3,48,95],"knie-ellenbogen":[28,3,43,95],"knie-ellenbogen-kurs-3":[26,3,46,94],kniebeuge:[17,33,70,64],"kniebeuge-multi":[20,3,60,95],"kniebeuge-ohne":[25,35,50,63],"kniebeuge-ohne-kurs-3":[23,36,54,62],kniehebelauf:[37,4,34,93],"kniehebelauf-4":[27,4,46,94],"knieheben-haengend":[22,3,55,94],"knieheben-stuetz":[23,3,53,95],kobra:[3,27,95,47],"kobra-3":[3,28,95,43],konzentrationscurls:[11,3,78,95],kreuzheben:[26,35,47,62],kurzhantelcurls:[29,3,40,95],kurzhantelrudern:[7,3,86,95],"landmine-press":[14,3,72,95],langhantelcurls:[11,3,74,95],langhantelrudern:[8,3,74,95],"langhantelrudern-unter":[9,3,70,95],latzug:[28,3,43,95],"latzug-einarmig":[30,3,39,95],"latzug-eng":[30,3,39,95],"latzug-untergriff":[30,3,39,95],laufband:[9,3,82,94],"laufband-3":[8,3,85,95],"laufen-3":[20,3,60,94],liegestuetze:[3,22,95,56],"liegestuetze-erhoeht":[3,25,95,50],"liegestuetze-erhoeht-kurs-3":[3,25,94,50],"liegestuetze-knie":[3,18,94,64],"liegestuetze-knie-kurs-3":[3,22,94,58],"liegestuetze-kurs-3":[3,25,95,50],"mountain-climbers":[3,23,95,54],"mountain-climbers-kurs-4":[3,27,95,47],"negativ-kh":[8,4,89,92],"negativ-lh":[3,8,95,84],"nordic-curls":[3,46,95,43],"padel-3":[25,8,56,90],"pallof-press":[14,3,74,95],pendlay:[8,3,82,86],"pike-pushups":[3,13,95,74],"pike-pushups-kurs-3":[3,14,95,72],"pistol-squats":[18,44,65,54],"pistol-squats-kurs-3":[20,40,61,57],plank:[3,33,95,34],"plank-jacks":[3,17,95,68],"plank-jacks-3":[3,17,95,69],"plank-kurs-3":[3,35,95,30],"pull-through":[14,3,67,94],"push-press":[18,3,59,95],"rack-pulls":[25,18,50,80],"radfahren-3":[4,3,92,94],raupengang:[8,51,84,46],"raupengang-3":[8,56,85,42],rdl:[24,31,53,67],"rdl-einbeinig":[8,34,84,60],"rdl-kh":[28,31,45,67],"reverse-butterfly":[17,3,66,95],"reverse-curls":[14,3,74,95],"reverse-flys":[3,5,95,91],"reverse-flys-kabel":[6,3,88,95],"reverse-lunges":[22,24,51,69],"reverse-lunges-kurs-3":[19,25,62,73],"reverse-plank":[3,23,95,55],"reverse-plank-kurs-4":[3,23,95,54],rudergeraet:[3,15,95,71],"rudergeraet-3":[3,16,95,68],rudermaschine:[14,3,73,95],"rudern-3":[3,19,95,62],"rudern-brust-2":[3,7,95,86],rueckenstrecker:[6,3,81,95],"rugby-3":[18,3,64,94],"russian-twist":[3,6,95,90],"russian-twist-ohne":[3,6,95,90],"russian-twist-ohne-kurs-3":[3,7,95,87],schattenboxen:[27,3,45,94],"schattenboxen-3":[24,4,52,94],schmetterling:[8,3,84,95],"schmetterling-3":[8,3,85,94],"schraegbank-kh":[19,3,66,95],"schraegbank-lh":[12,3,77,95],"schraegbank-multi":[18,3,65,95],schraegbankcurls:[16,3,68,95],"schraegbankcurls-kabel":[14,3,73,95],"schulterdruecken-kh":[36,3,30,95],"schulterdruecken-lh":[18,3,59,95],"schulterdruecken-sitzend":[25,3,54,95],"schultern-stab":[15,6,50,92],"schultern-stab-4":[15,11,58,86],schulterpresse:[17,3,66,95],"schwimmen-4":[3,31,95,38],"scottcurls-2":[10,3,68,95],"scottcurls-maschine-2":[5,3,91,95],"seal-rows":[3,20,94,61],seilspringen:[26,7,42,87],"seilspringen-3":[26,9,47,88],seitheben:[7,3,87,95],"seitheben-kabel":[11,3,78,95],"seitheben-maschine":[20,3,61,95],"seitl-ausfall":[27,29,54,68],"seitl-ausfall-kurs-3":[20,29,60,68],seitstuetz:[3,13,95,74],"seitstuetz-kurs-3":[3,14,95,74],"shoulder-taps":[3,20,95,61],"shoulder-taps-kurs-3":[3,23,95,54],shrugs:[34,3,32,95],"shrugs-lh":[14,3,72,95],"sissy-squats":[26,18,48,78],"sit-ups":[3,19,95,63],"sit-ups-kurs-3":[3,22,95,58],"skater-jumps":[50,22,40,72],"skater-jumps-3":[17,23,69,74],"skifahren-3":[3,14,94,75],"spidercurls-2":[3,13,91,75],sprints:[24,3,55,92],"sprints-4":[18,3,65,94],"squash-3":[8,28,76,70],"squat-jumps":[32,3,24,87],"squat-jumps-4":[29,3,34,95],stairmaster:[18,3,62,94],"stairmaster-3":[9,3,82,94],"step-ups":[41,3,26,95],stirndruecken:[12,3,86,94],"sumo-kreuzheben":[14,31,71,67],"sumo-squats":[20,22,59,75],"sumo-squats-ohne":[20,22,59,75],"sumo-squats-ohne-kurs-3":[17,22,66,75],superman:[3,28,94,43],"superman-kurs-3":[3,29,93,43],"sz-curls":[20,3,56,95],"tanzen-3":[27,3,44,95],taube:[3,14,95,73],"taube-4":[3,18,95,65],tbar:[8,3,82,95],"tennis-3":[25,20,56,78],thruster:[19,3,58,95],"thruster-3":[21,3,54,95],"tiefe-hocke":[30,42,36,55],"tiefe-hocke-3":[25,43,50,55],"tischtennis-3":[6,8,91,88],trapbar:[17,33,68,64],"trizeps-dips":[25,3,50,95],"trizeps-kickbacks":[10,3,81,95],trizepsdruecken:[20,3,59,95],"trizepsdruecken-einarmig":[20,3,61,95],"trizepsdruecken-seil":[20,3,59,95],"ueberkopf-kabel":[4,3,92,95],"ueberkopf-kh":[47,3,16,95],"ueberzuege-kabel":[17,3,67,95],"ueberzuege-kh":[10,3,79,95],umsetzen:[16,3,68,91],"umsetzen-3":[12,4,76,94],"volleyball-3":[32,24,35,73],vorbeuge:[24,42,35,56],"vorbeuge-3":[27,38,46,60],"waden-dehnen":[16,3,67,95],"waden-dehnen-3":[15,3,70,94],wadenheben:[30,3,44,95],"wadenheben-einbeinig":[28,3,40,95],"wadenheben-multi":[23,3,55,95],"wadenheben-ohne":[36,3,32,95],"wadenheben-ohne-kurs-3":[25,3,51,94],"wadenheben-presse":[5,3,90,94],"wadenheben-sitzend":[12,3,76,95],"wandern-3":[26,4,49,94],wandsitzen:[24,3,53,95],"wandsitzen-kurs-3":[18,3,64,95],weltbeste:[3,12,95,76],"weltbeste-4":[3,6,95,87],"yoga-3":[4,26,92,72],"zottman-curls":[29,3,40,95]};
const clip = n => FEM.k !== 'm' && n in ALT ? ALT[n] : FILM[n];
const film = (n, kurs) => clip(n) ? ({ w: 'w/', d: 'd/' }[FEM.k] || '') + (kurs && (FEM.k === 'm' || !(n in ALT)) && KURS[n] || clip(n)) : '';   // die Frau liegt unter gleichem Namen in film/w, Divers in film/d
const randOf = name => { const r = RAND[film(name, 1).replace(/^[wd]\//, '')]; return r ? ` style="--x:${r[0]};--y:${r[1]};--w:${r[2]};--h:${r[3]}"` : ''; };
const exIcon = name => film(name) ? `<img class="exi" src="film/${film(name, 1)}.webp" width="400" height="400" alt="" loading="lazy" data-n="${name}"${randOf(name)}>` : exZeichen(name);
const exZeichen = name => ICONS[FEM.k + name] ||= (e => `<svg class="exi ${FEM.cls}" viewBox="0 0 64 64" aria-hidden="true">${figure(POSE[e.k], e)}</svg>`)(EXBY[name] || SPORTBY[name] || { k: 'none' });
// Zeichnet eine Haltung, für die Standbilder hier und für die Bewegungen in moves.js
function figure(o, e) {
  const { blob, disc, ax, part, P, pts, arm, leg, face, front, kv, ks, kA, kS, fx } = FIG, sw = FEM.on ? 6 : FEM.d ? 6.5 : 7, sk = fx(.8), ka = kA(), kt = fx(.95), kw = kS(), hb = FEM.on ? 3.3 : FEM.d ? 3.05 : 2.9, m = e.m, v = o.v, z = o.s || 1;
  const mir = q => q.map((x, i) => i % 2 ? x : 64 - x), shift = (q, x, y) => q.map((c, i) => c + (i % 2 ? y : x));
  const W = e.w === '-' ? [] : e.w === 'B' ? [['B', 42]] : (o.w || []).map(x => e.w === 'd' && x[0] === 'p' ? ['d', x[1], x[2]] : x);
  let out = o.x0 || '';
  // Scheiben stehen hinter der Person, damit man sie ganz sieht
  W.forEach(([t, x, y]) => { if (t === 'p') out += `<circle class="p" cx="${x}" cy="${y}" r="8.4"/><circle class="p2" cx="${x}" cy="${y}" r="5.2"/>`; if (t === 'B') out += `<path class="g" d="M3 ${x}H61"/><path class="k" d="M10 ${x - 7}V${x + 7}M54 ${x - 7}V${x + 7}M6 ${x - 4}V${x + 4}M58 ${x - 4}V${x + 4}"/>`; });
  if (o.g) out += P('g', o.g);
  if (o.c) out += P('c', o.c);
  if (o.n) {
    const { n, p, h } = o, M = d => P('mu', d);
    if (v) {
      const back = o.back || m === 'ru' || m === 'na', X = n[0], y = n[1], w = p[1] - y, sy = pt => blob([...pt, ...[...pt].reverse().map(([x, t]) => [-x, t])].map(([x, t]) => [X + x * kv(t / w), y + t]));
      const A = o.a.length > 1 ? [[X + sw, y + 1.5, ...o.a[0]], [X - sw, y + 1.5, ...o.a[1]]] : [[X + sw, y + 1.5, ...o.a[0]], o.one ? [X - sw, y + 1.5, X - 10, y + 11, X - 9.5, y + 20] : mir([X + sw, y + 1.5, ...o.a[0]])];
      const G = [[p[0] + hb, p[1], ...o.l[0]], o.l[1] ? [p[0] - hb, p[1], ...o.l[1]] : mir([p[0] + hb, p[1], ...o.l[0]])], zs = [-1, 1], up = A.map(q => q[3] < q[1]);
      const arms = A.map((q, i) => arm(q, zs[i])).join('');
      G.forEach((q, i) => out += leg(q, zs[i], 0, 1));
      if (up[0]) out += arms;
      out += P('sk', part([X, y + 3], [h[0], h[1]], 1, [[0, 2.6, 2.6], [.3, 2.2, 2.2], [1, 2, 2]], sk) + sy([[2.4, -1.6], [5.6, -.2], [7.6, 1.2], [6, 5]]));
      out += P('sr hip', sy([[4.9, w * .72], [5.3, w * .9], [5.9, w + 1.6], [3.8, w + 3.6], [.6, w + 3]])) + P('ts', sy([[2.6, .6], [4.6, -.4], [5.4, 2.6], [6.7, 5.4], [5.8, w * .5], [5.2, w * .72], [5.4, w * .9]].concat([[2, w * .93]])));
      const duo = pt => M(blob(pt.map(([x, t]) => [X + x * kv(t / w), y + t]))) + M(blob(pt.map(([x, t]) => [X - x * kv(t / w), y + t])));
      if (m === 'br') out += duo([[.5, 2.4], [3.4, 1.8], [6, 3], [5.8, 5.6], [3.2, 7], [.6, 6]]);
      if (m === 'ru') out += duo([[.7, 3.4], [4, 2.6], [6.6, 5], [5.6, w * .5], [3.6, w * .68], [.8, w * .6]]);
      if (m === 'ls') out += duo([[.5, w * .5], [2.6, w * .55], [2.6, w * .85], [.5, w * .88]]);
      if (m === 'na') out += duo([[.2, -2.6], [2.2, -2.2], [6, .3], [3, 3.2], [.2, 5.5]]);
      if (m === 'ba') out += [0, 1, 2].map(i => duo([[.4, w * .42 + i * 2.9], [2.7, w * .42 + i * 2.9], [2.7, w * .42 + 2.3 + i * 2.9], [.4, w * .42 + 2.3 + i * 2.9]])).join('');
      if (m === 'po') out += duo([[.4, w - 1.6], [3.1, w - 2.2], [5.2, w + .4], [4.1, w + 3], [.8, w + 2.4]]);
      G.forEach((q, i) => { const [a, b, c] = pts(q); if (m === 'qu' || m === 'gz') out += M(part(a, b, zs[i], [[.12, 2.3, 2.3], [.45, 2.7, 2.6], [.86, 1.6, 1.6]], kt)); if (m === 'ad') out += M(part(a, b, zs[i], [[.1, 2.8, -.2], [.4, 2.9, 0], [.8, 2, -.6]], kt)); });
      out += front(h, back);
      if (!up[0]) out += arms;
      A.forEach((q, i) => { const [a, b, c] = pts(q); if (m === 'sc' || m === 'gz') out += M(part(a, b, zs[i], [[-.14, 1.8, 1.8], [.06, 3, 3], [.32, 2.6, 2.6], [.5, .8, .8]], ka)); if (m === 'bi' || m === 'tr') out += M(part(a, b, zs[i], [[.2, 1.6, 1.6], [.5, 2.3, 2.3], [.85, 1.3, 1.3]], ka)); if (m === 'ua') out += M(part(b, c, zs[i], [[.05, 1.3, 1.3], [.3, 1.9, 1.9], [.8, 1, 1]], ka)); });
    } else {
      const A = o.a.map(q => [...n, ...q]), G = o.l.map(q => [...p, ...q]), sp = ax(n, p, z), at = (t, x) => sp(t, x - (o.q || 0) * Math.max(0, 4 * t * (1 - t))), T = a => blob(a.map(([t, x]) => at(t, x * ks(t, x))));
      out += arm(A[1] ? [n[0] + 1, n[1], ...A[1].slice(2)] : shift(A[0], 2, -.8), z, 1) + leg(G[1] || shift(G[0], 2.4, -.8), z, 1);
      out += P('sk', part(at(.06, -.3), h, z, [[0, 3, 3], [.35, 2.2, 2.2], [1, 2, 2]], sk));
      out += face(h, n, z) + P('ts', T([[-.09, 1], [.04, 3.2], [.25, 4.7], [.48, 4], [.75, 3.5], [1, 3.4], [1.06, 0], [1, -3.8], [.8, -3.4], [.6, -3], [.36, -3.9], [.12, -3.9], [-.06, -2.2]]));
      out += leg(G[0], z, 0, 0, T([[.84, 3.4], [1.05, 3.4], [1.16, 0], [1.1, -3.8], [.96, -4.3], [.82, -3.5]]));
      if (m === 'br' || e.k === 'push' && m === 'gz') out += M(T([[.06, 2.4], [.12, 4], [.27, 4.8], [.44, 4], [.42, 1.2], [.2, .4]]));
      if (m === 'ru') out += M(T([[.08, -3.6], [.34, -4], [.62, -2.9], [.7, -.8], [.42, .5], [.16, -.6]]));
      if (m === 'ls') out += M(T([[.5, -3.1], [.75, -3.3], [.95, -4], [.96, -1.6], [.72, -.7], [.5, -1]]));
      if (m === 'na') out += M(T([[-.2, -1], [0, 0], [.2, -3.6], [0, -3.4]]));
      if (m === 'ba') out += M(T([[.44, 4], [.7, 3.4], [.96, 3.4], [.94, 1.4], [.7, .9], [.46, 1.4]]));
      if (m === 'po') out += M(T([[.86, -3.5], [1, -4.4], [1.14, -3.6], [1.2, -1.6], [1.04, -.4], [.88, -1.2]]));
      const [a, b, c] = pts(G[0]);
      if (m === 'qu' || m === 'gz' || m === 'au') out += M(part(a, b, z, [[.12, 3.4, -.3], [.45, 3.7, .4], [.7, 3.1, .2], [.93, 1.9, -.6]], kt));
      if (m === 'ha') out += M(part(a, b, z, [[.14, 0, 3.8], [.45, .3, 3.8], [.7, 0, 3.1], [.95, -.7, 2]], kt));
      if (m === 'ad') out += M(part(a, b, z, [[.14, 1.8, 2], [.45, 1.8, 2], [.88, .8, 1]], kt));
      if (m === 'wa') out += M(part(b, c, z, [[.05, -.6, 2.2], [.3, .3, 3.4], [.55, -.2, 2.7], [.75, -.8, 1.7]], kw));
      out += arm(A[0], z);
      const [s, el, ha] = pts(A[0]);
      if (m === 'sc') out += M(part(s, el, z, [[-.16, 1.8, 1.8], [.06, 3.2, 3.2], [.36, 2.7, 2.7], [.55, .7, .7]], ka));
      if (m === 'bi') out += M(part(s, el, z, [[.24, 2.6, -.2], [.5, 3, .3], [.75, 2.2, 0], [.94, 1.3, -.4]], ka));
      if (m === 'tr') out += M(part(s, el, z, [[.18, -.2, 2.7], [.45, .3, 3], [.75, 0, 2.4], [.95, -.5, 1.5]], ka));
      if (m === 'ua') out += M(part(el, ha, z, [[.03, 1.3, 1.3], [.3, 2, 1.9], [.8, 1, 1]], ka));
    }
  }
  W.forEach(([t, x, y]) => { if (t === 'p') out += `<circle class="q" cx="${x}" cy="${y}" r="1.7"/>`; if (t === 'd') out += `<circle class="p" cx="${x}" cy="${y}" r="4.2"/><circle class="q" cx="${x}" cy="${y}" r="1.3"/>`; if (t === 'D') out += `<path class="g" d="M${x - 4} ${y}H${x + 4}"/><path class="k" d="M${x - 4.5} ${y - 3}V${y + 3}M${x + 4.5} ${y - 3}V${y + 3}"/>`; });
  if (o.x) out += o.x;
  return out;
}
// Zweiter Name, unter dem viele die Übung kennen: wird bei der Suche gefunden und in der Anleitung gezeigt
const AUCH = { 'Scottcurls': 'Preacher Curls', 'Scottcurls Maschine': 'Preacher Curls Maschine' };
