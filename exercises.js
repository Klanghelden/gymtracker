// Haltungen für die Übungsbilder, gezeichnet auf 64 x 64.
// h Kopf, n Schulter, p Hüfte, a Arme und l Beine als Punktfolgen ab Schulter bzw. Hüfte, g Gerät, c Kabel oder Pfeil,
// w Gewichte (p Scheibe, d Kurzhantel von der Seite, D von vorn, B Langhantel von vorn), v = Ansicht von vorn (rechte Seite wird gespiegelt), s = -1 Bauchlage mit Kopf links
const UP = 'M54 20V9M50.5 12.5L54 9L57.5 12.5', POSE = {
  flat: { h: [12, 36], n: [20, 38], p: [37, 38], a: [[20, 29, 20, 20]], l: [[47, 40, 47, 54, 51, 54]], g: 'M9 45H39M14 45V57M34 45V57', w: [['p', 20, 17]] },
  inc: { h: [16, 24], n: [22, 30], p: [34, 43], a: [[23, 21, 24, 12]], l: [[45, 41, 47, 55, 51, 55]], g: 'M12 28L31 50H43M36 50V58', w: [['p', 24, 11]] },
  dec: { h: [12, 46], n: [20, 43], p: [36, 36], a: [[20, 33, 20, 23]], l: [[46, 37, 50, 48]], g: 'M8 54L42 40M16 51V59M37 43V59', w: [['p', 20, 20]] },
  mpress: { h: [22, 14], n: [22, 23], p: [22, 40], a: [[30, 28, 40, 25]], l: [[34, 41, 35, 55, 39, 55]], g: 'M14 18V47H30M22 47V58M43 15V36' },
  cfly: { v: 1, h: [32, 11], n: [32, 20], p: [32, 36], a: [[45, 25, 36, 31]], l: [[37, 47, 38, 58]], g: 'M59 5V59M5 5V59', c: 'M36 31L59 9M28 31L5 9' },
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
  none: { g: 'M20 32H44M14 20V44M20 16V48M44 16V48M50 20V44' }
};
const GROUPS = ['Brust', 'Rücken', 'Schultern', 'Bizeps', 'Trizeps', 'Beine', 'Po', 'Waden', 'Bauch', 'Unterarme'];
// Muskel: Gruppe und Name
const MUSCLE = { br: [0, 'Brust'], ru: [1, 'Oberer Rücken und Latissimus'], ls: [1, 'Unterer Rücken'], na: [1, 'Nacken'], sc: [2, 'Schultern'], bi: [3, 'Bizeps'], tr: [4, 'Trizeps'], qu: [5, 'Beine vorn'], ha: [5, 'Beine hinten'], ad: [5, 'Innenschenkel'], po: [6, 'Po'], wa: [7, 'Waden'], ba: [8, 'Bauch'], ua: [9, 'Unterarme'] };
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
Dead Hang|ua|pull|3|45 s`.split('\n').map(l => { const [n, m, p, s, r, b] = l.split('|'), [k, w] = p.split(':'); return { n, m, k, w, s: +s, r, b: !!b }; });
const EXBY = Object.fromEntries(EXERCISES.map(e => [e.n, e]));

const exIcon = name => {
  const e = EXBY[name] || { k: 'none' }, o = POSE[e.k], m = e.m, f = v => Math.round(v * 10) / 10;
  const mir = q => q.map((v, i) => i % 2 ? v : 64 - v), line = (q, c) => `<path class="${c}" d="M${q.map((v, i) => i % 2 ? f(v) : (i ? 'L' : '') + f(v) + ' ').join('')}"/>`;
  let out = '';
  if (o.g) out += `<path class="g" d="${o.g}"/>`;
  if (o.c) out += `<path class="c" d="${o.c}"/>`;
  if (o.n) {
    const { n, p, h } = o, L = Math.hypot(n[0] - p[0], n[1] - p[1]), u = [(n[0] - p[0]) / L, (n[1] - p[1]) / L], z = o.s || 1, fr = [-u[1] * z, u[0] * z];
    let arms = o.a.map(q => [...(o.v ? [n[0] + 7, n[1] + 1] : n), ...q]), legs = o.l.map(q => [...(o.v ? [p[0] + 3.5, p[1]] : p), ...q]);
    if (o.v) { arms = [...arms, ...(o.one ? [[n[0] - 7, n[1] + 1, 20, 30, 21, 40]] : arms.map(mir))]; legs = [...legs, ...legs.map(mir)]; }
    const at = (t, off = 0) => [n[0] + (p[0] - n[0]) * t + fr[0] * off, n[1] + (p[1] - n[1]) * t + fr[1] * off], dot = (x, y, r) => `<circle class="m" cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
    const seg = (q, a, b) => line([q[0] + (q[2] - q[0]) * a, q[1] + (q[3] - q[1]) * a, q[0] + (q[2] - q[0]) * b, q[1] + (q[3] - q[1]) * b], 'm');
    legs.forEach(q => out += line(q, 'l'));
    out += o.v ? `<path class="t" d="M${n[0] - 6} ${n[1] + 1}H${n[0] + 6}L${p[0] + 3.5} ${p[1]}H${p[0] - 3.5}Z"/>` : line([...n, ...p], 'b');
    const v = o.v;
    if (m === 'br') out += v ? dot(28, n[1] + 4, 3.4) + dot(36, n[1] + 4, 3.4) : line([...at(.08, 1.8), ...at(.42, 1.8)], 'm');
    if (m === 'ru') out += v ? line([25.5, n[1] + 3, 29, n[1] + 11], 'm') + line([38.5, n[1] + 3, 35, n[1] + 11], 'm') : line([...at(.1, -1.8), ...at(.55, -1.8)], 'm');
    if (m === 'ls') out += line([...at(.5, -1.8), ...at(.92, -1.8)], 'm');
    if (m === 'ba') out += v ? line([32, n[1] + 8, 32, p[1] - 1], 'm') : line([...at(.42, 1.8), ...at(.9, 1.8)], 'm');
    if (m === 'na') out += line([27, n[1], 32, n[1] - 2.5, 37, n[1]], 'm');
    if (m === 'po') out += v ? dot(32, p[1] - .5, 4.2) : dot(p[0] - fr[0] * 1.5, p[1] - fr[1] * 1.5, 4.6);
    out += `<circle class="h" cx="${h[0]}" cy="${h[1]}" r="5"/>`;
    if (['qu', 'ha', 'ad'].includes(m)) (v ? legs : legs.slice(0, 1)).forEach(q => out += seg(q, .2, .85));
    if (m === 'wa') out += seg(legs[0].slice(2), .1, .65);
    arms.forEach(q => out += line(q, 'a'));
    if (m === 'sc') arms.slice(0, v ? 2 : 1).forEach(q => out += dot(q[0], q[1], 4));
    if (m === 'bi' || m === 'tr') arms.slice(0, v ? 2 : 1).forEach(q => out += seg(q, .22, .9));
    if (m === 'ua') arms.slice(0, v ? 2 : 1).forEach(q => out += seg(q.slice(2), .1, .8));
  }
  const W = e.w === '-' ? [] : e.w === 'B' ? [['B', 42]] : (o.w || []).map(x => e.w === 'd' && x[0] === 'p' ? ['d', x[1], x[2]] : x);
  W.forEach(([t, x, y]) => out += t === 'p' ? `<circle class="p" cx="${x}" cy="${y}" r="8"/><circle class="q" cx="${x}" cy="${y}" r="2"/>` : t === 'd' ? `<circle class="p" cx="${x}" cy="${y}" r="4.5"/><circle class="q" cx="${x}" cy="${y}" r="1.2"/>` : t === 'D' ? `<path class="g" d="M${x - 4} ${y}H${x + 4}"/><path class="k" d="M${x - 4.5} ${y - 3}V${y + 3}M${x + 4.5} ${y - 3}V${y + 3}"/>` : `<path class="g" d="M4 ${x}H60"/><path class="k" d="M10 ${x - 7}V${x + 7}M54 ${x - 7}V${x + 7}M6 ${x - 4}V${x + 4}M58 ${x - 4}V${x + 4}"/>`);
  return `<svg class="exi" viewBox="0 0 64 64" aria-hidden="true">${out}</svg>`;
};
