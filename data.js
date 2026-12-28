// Farben wie Hantelscheiben: r=25 kg, b=20 kg, y=15 kg, g=10 kg, w=5 kg
// Übung: "Name|Sätze|Wiederholungen|b" (b = Langhantel, zeigt die Scheiben an)
const DAYS = {
  push: ['Push', 'r', ['Bankdrücken|4|6–8|b', 'Schrägbankdrücken Kurzhantel|3|8–10', 'Schulterdrücken Kurzhantel|3|8–10', 'Seitheben|4|12–15', 'Trizepsdrücken am Kabel|3|10–12', 'Überkopf-Trizepsstrecken|3|10–12']],
  pull: ['Pull', 'b', ['Klimmzüge|4|6–10', 'Langhantelrudern|4|6–8|b', 'Latzug eng|3|10–12', 'Face Pulls|3|12–15', 'SZ-Curls|3|8–10', 'Hammercurls|3|10–12']],
  legs: ['Beine', 'y', ['Kniebeuge|4|6–8|b', 'Rumänisches Kreuzheben|3|8–10|b', 'Beinpresse|3|10–12', 'Beinbeuger|3|10–12', 'Beinstrecker|3|12–15', 'Wadenheben|4|12–15']],
  upper: ['Oberkörper', 'r', ['Bankdrücken|4|6–8|b', 'Langhantelrudern|4|6–8|b', 'Schulterdrücken Kurzhantel|3|8–10', 'Latzug|3|8–12', 'Seitheben|3|12–15', 'SZ-Curls|3|8–12', 'Trizepsdrücken am Kabel|3|10–12']],
  lower: ['Unterkörper', 'b', ['Kniebeuge|4|6–8|b', 'Rumänisches Kreuzheben|3|8–10|b', 'Beinpresse|3|10–12', 'Beinbeuger|3|10–12', 'Wadenheben|4|12–15', 'Beinheben hängend|3|10–15']],
  fullA: ['Ganzkörper A', 'r', ['Kniebeuge|3|5–8|b', 'Bankdrücken|3|5–8|b', 'Langhantelrudern|3|6–8|b', 'Seitheben|3|12–15', 'SZ-Curls|2|10–12']],
  fullB: ['Ganzkörper B', 'b', ['Kreuzheben|3|4–6|b', 'Schulterdrücken Langhantel|3|6–8|b', 'Klimmzüge|3|6–10', 'Beinpresse|3|10–12', 'Trizepsdrücken am Kabel|2|10–12']],
  fullC: ['Ganzkörper C', 'y', ['Frontkniebeuge|3|6–8|b', 'Schrägbankdrücken Kurzhantel|3|8–10', 'Latzug|3|8–12', 'Beinbeuger|3|10–12', 'Face Pulls|3|12–15']],
  chestback: ['Brust & Rücken', 'r', ['Bankdrücken|4|6–8|b', 'Klimmzüge|4|6–10', 'Schrägbankdrücken Kurzhantel|3|8–10', 'Langhantelrudern|4|6–8|b', 'Fliegende am Kabel|3|12–15', 'Überzüge am Kabel|3|10–12']],
  shoulderarms: ['Schultern & Arme', 'b', ['Schulterdrücken Langhantel|4|6–8|b', 'Seitheben|4|12–15', 'Reverse Flys|3|12–15', 'SZ-Curls|3|8–10', 'Trizepsdrücken am Kabel|3|10–12', 'Hammercurls|3|10–12', 'Überkopf-Trizepsstrecken|3|10–12']],
  chest: ['Brust', 'r', ['Bankdrücken|4|6–8|b', 'Schrägbankdrücken Kurzhantel|4|8–10', 'Dips|3|8–12', 'Fliegende am Kabel|3|12–15']],
  back: ['Rücken', 'b', ['Kreuzheben|3|4–6|b', 'Klimmzüge|4|6–10', 'Langhantelrudern|3|8–10|b', 'Latzug eng|3|10–12', 'Face Pulls|3|12–15']],
  shoulders: ['Schultern', 'g', ['Schulterdrücken Langhantel|4|6–8|b', 'Seitheben|4|12–15', 'Reverse Flys|3|12–15', 'Shrugs|3|10–12']],
  hiitA: ['HIIT Einstieg', 'y', ['Hampelmann|1|', 'Kniebeuge ohne Gewicht|1|', 'Mountain Climbers|1|', 'Schattenboxen|1|', 'Plank|1|'], { kind: 'hiit', work: 30, rest: 30, rounds: 3 }],
  hiitB: ['HIIT Ganzkörper', 'r', ['Burpees|1|', 'Squat Jumps|1|', 'Mountain Climbers|1|', 'Skater Jumps|1|', 'Kniehebelauf|1|', 'Plank|1|'], { kind: 'hiit', work: 40, rest: 20, rounds: 3 }],
  tabata: ['Tabata', 'b', ['Burpees|1|', 'Squat Jumps|1|', 'Mountain Climbers|1|', 'Kniehebelauf|1|'], { kind: 'hiit', work: 20, rest: 10, rounds: 4 }],
  hiitKurz: ['HIIT kurz', 'g', ['Hampelmann|1|', 'Kniebeuge ohne Gewicht|1|', 'Liegestütze|1|', 'Kniehebelauf|1|', 'Plank|1|'], { kind: 'hiit', work: 30, rest: 15, rounds: 2 }],
  hiitLeise: ['HIIT ohne Springen', 'b', ['Kniebeuge ohne Gewicht|1|', 'Schattenboxen|1|', 'Reverse Lunges|1|', 'Mountain Climbers|1|', 'Glute Bridge|1|', 'Plank|1|'], { kind: 'hiit', work: 40, rest: 20, rounds: 3 }],
  hiitBauch: ['HIIT Bauch', 'y', ['Mountain Climbers|1|', 'Crunches|1|', 'Bicycle Crunches|1|', 'Dead Bug|1|', 'Plank Jacks|1|', 'Plank|1|'], { kind: 'hiit', work: 30, rest: 15, rounds: 3 }],
  hiitBeine: ['HIIT Beine & Po', 'r', ['Kniebeuge ohne Gewicht|1|', 'Reverse Lunges|1|', 'Skater Jumps|1|', 'Glute Bridge|1|', 'Squat Jumps|1|'], { kind: 'hiit', work: 40, rest: 20, rounds: 3 }],
  hiitBox: ['HIIT Boxen', 'g', ['Schattenboxen|1|', 'Hampelmann|1|', 'Schattenboxen|1|', 'Kniehebelauf|1|', 'Schattenboxen|1|', 'Burpees|1|'], { kind: 'hiit', work: 45, rest: 15, rounds: 3 }],
  hiitLauf: ['HIIT Ausdauer', 'y', ['Hampelmann|1|', 'Kniehebelauf|1|', 'Skater Jumps|1|', 'Mountain Climbers|1|', 'Seilspringen|1|'], { kind: 'hiit', work: 45, rest: 15, rounds: 4 }],
  hiitGym: ['HIIT mit Geräten', 'b', ['Battle Ropes|1|', 'Box Jumps|1|', 'Kettlebell Swings|1|', 'Liegestütze|1|', 'Seilspringen|1|'], { kind: 'hiit', work: 40, rest: 20, rounds: 3 }],
  mobAll: ['Mobilität Ganzkörper', 'g', ['Katze-Kuh|1|', 'Weltbeste Dehnung|1|', 'Brustwirbelsäule drehen|1|', 'Tiefe Hocke halten|1|', 'Hüftbeuger dehnen|1|', 'Beinrückseite dehnen|1|', 'Brust dehnen|1|', 'Kindhaltung|1|'], { kind: 'mobil', work: 45, rest: 10, rounds: 2 }],
  mobHip: ['Mobilität Hüfte & Beine', 'y', ['Hüftbeuger dehnen|1|', 'Taube|1|', 'Schmetterling|1|', 'Tiefe Hocke halten|1|', 'Beinrückseite dehnen|1|', 'Waden dehnen|1|'], { kind: 'mobil', work: 60, rest: 10, rounds: 1 }],
  mobUp: ['Mobilität Schultern & Rücken', 'b', ['Katze-Kuh|1|', 'Brustwirbelsäule drehen|1|', 'Schultern mit Stab|1|', 'Brust dehnen|1|', 'Kobra|1|', 'Faszienrolle Rücken|1|'], { kind: 'mobil', work: 45, rest: 10, rounds: 2 }],
  mobFrueh: ['Mobilität am Morgen', 'r', ['Katze-Kuh|1|', 'Herabschauender Hund|1|', 'Kobra|1|', 'Vorbeuge|1|', 'Tiefe Hocke halten|1|'], { kind: 'mobil', work: 45, rest: 10, rounds: 1 }],
  mobSitz: ['Mobilität nach dem Sitzen', 'g', ['Hüftbeuger dehnen|1|', 'Brust dehnen|1|', 'Brustwirbelsäule drehen|1|', 'Schultern mit Stab|1|', 'Waden dehnen|1|'], { kind: 'mobil', work: 45, rest: 10, rounds: 2 }],
  mobNach: ['Mobilität nach dem Training', 'b', ['Hüftbeuger dehnen|1|', 'Beinrückseite dehnen|1|', 'Waden dehnen|1|', 'Brust dehnen|1|', 'Kindhaltung|1|'], { kind: 'mobil', work: 45, rest: 10, rounds: 1 }],
  mobAbend: ['Mobilität am Abend', 'r', ['Schmetterling|1|', 'Taube|1|', 'Beinrückseite dehnen|1|', 'Kindhaltung|1|'], { kind: 'mobil', work: 60, rest: 10, rounds: 2 }],
  home: ['Zuhause ohne Geräte', 'g', ['Kniebeuge ohne Gewicht|4|15–25', 'Liegestütze|4|10–20', 'Reverse Lunges|3|8–12', 'Glute Bridge|3|15–20', 'Crunches|3|15–20', 'Plank|3|40 s']],
  arms: ['Arme', 'w', ['SZ-Curls|4|8–10', 'Enges Bankdrücken|4|8–10|b', 'Hammercurls|3|10–12', 'Trizepsdrücken am Kabel|3|10–12', 'Konzentrationscurls|2|12–15']]
};
// Auswahl für zu Hause ohne Geräte, dort tippt man an, worauf man Lust hat
const HEIM = [
  ['Oberkörper', ['Liegestütze', 'Liegestütze auf Knien', 'Diamant-Liegestütze', 'Liegestütze mit erhöhten Füßen', 'Pike Push-ups', 'Bankdips', 'Armkreisen', 'Schattenboxen']],
  ['Beine & Po', ['Kniebeuge ohne Gewicht', 'Reverse Lunges', 'Sumo Squats ohne Gewicht', 'Seitliche Ausfallschritte', 'Glute Bridge', 'Hip Thrust einbeinig', 'Donkey Kicks', 'Wandsitzen', 'Wadenheben ohne Gewicht', 'Pistol Squats']],
  ['Bauch & Rücken', ['Crunches', 'Sit-ups', 'Bicycle Crunches', 'Beinheben liegend', 'Beinschere', 'Russian Twist ohne Gewicht', 'Plank', 'Seitstütz', 'Shoulder Taps', 'Dead Bug', 'Hollow Hold', 'Bird Dog', 'Superman', 'Reverse Plank']],
  ['Ganzkörper', ['Hampelmann', 'Kniehebelauf', 'Burpees', 'Mountain Climbers', 'Squat Jumps', 'Ausfallsprünge', 'Skater Jumps', 'Plank Jacks', 'Raupengang', 'Knie zum Ellenbogen']]
];
// Auswahl „Ohne Plan loslegen“: Training und Übung auf dem Bild
const QUICK = {
  hiit: [['hiitA', 'Hampelmann'], ['hiitB', 'Skater Jumps'], ['hiitKurz', 'Kniebeuge ohne Gewicht'], ['tabata', 'Squat Jumps'], ['hiitLeise', 'Glute Bridge'], ['hiitBauch', 'Bicycle Crunches'], ['hiitBeine', 'Reverse Lunges'], ['hiitBox', 'Schattenboxen'], ['hiitLauf', 'Seilspringen'], ['hiitGym', 'Battle Ropes']],
  kraft: [['fullA', 'Kniebeuge'], ['home', 'Liegestütze'], ['push', 'Bankdrücken'], ['pull', 'Klimmzüge'], ['legs', 'Beinpresse'], ['upper', 'Schulterdrücken Kurzhantel'], ['lower', 'Rumänisches Kreuzheben'], ['arms', 'SZ-Curls']],
  mobil: [['mobAll', 'Weltbeste Dehnung'], ['mobHip', 'Hüftbeuger dehnen'], ['mobUp', 'Faszienrolle Rücken'], ['mobFrueh', 'Kobra'], ['mobSitz', 'Brustwirbelsäule drehen'], ['mobNach', 'Beinrückseite dehnen'], ['mobAbend', 'Schmetterling']]
};
// Woche: Montag bis Sonntag, '' = Pause
const SPLITS = [
  ['Push Pull Beine, 6 Tage', 'Jeder Muskel kommt zweimal pro Woche dran.', ['push', 'pull', 'legs', 'push', 'pull', 'legs', '']],
  ['Arnold-Split, 6 Tage', 'Jeder Muskel kommt zweimal pro Woche dran.', ['chestback', 'shoulderarms', 'legs', 'chestback', 'shoulderarms', 'legs', '']],
  ['Push Pull Beine, 3 Tage', 'Jeder Muskel einmal pro Woche, dazwischen Pause.', ['push', '', 'pull', '', 'legs', '', '']],
  ['Oberkörper Unterkörper, 4 Tage', 'Jeder Muskel zweimal pro Woche, auch in der Diät gut machbar.', ['upper', 'lower', '', 'upper', 'lower', '', '']],
  ['Kraft-Mix, 5 Tage', 'Jeder Muskel kommt zweimal pro Woche dran.', ['push', 'pull', 'legs', '', 'upper', 'lower', '']],
  ['Fit und stark, 6 Tage', 'Dreimal Kraft, zweimal HIIT, einmal Mobilität.', ['fullA', 'hiitB', 'mobAll', 'fullB', 'hiitA', 'fullC', '']],
  ['Fit und stark, 4 Tage', 'Zweimal Kraft, einmal HIIT, einmal Mobilität.', ['fullA', 'hiitA', '', 'fullB', '', 'mobAll', '']],
  ['Fit in den Alltag, 3 Tage', 'Kraft, HIIT und Mobilität je einmal.', ['fullA', '', 'hiitA', '', 'mobAll', '', '']],
  ['Ganzkörper, 2 Tage', 'Der einfachste Einstieg.', ['fullA', '', '', 'fullB', '', '', '']],
  ['5er-Split, 5 Tage', 'Jeden Tag eine andere Muskelgruppe.', ['chest', 'back', 'legs', 'shoulders', 'arms', '', '']],
  ['Ganzkörper, 3 Tage', 'Wenig Zeit, große Übungen.', ['fullA', '', 'fullB', '', 'fullC', '', '']]
];
// Richtwerte pro 100 g: Name, kcal, Eiweiß, Kohlenhydrate, Fett, übliche Portion in g
const FOODS = [
  ['Hähnchenbrust, roh', 110, 23, 0, 1.5, 200], ['Rinderhack, mager', 130, 21, 0, 5, 150], ['Putenbrust-Aufschnitt', 105, 22, 1, 1.5, 50],
  ['Lachs', 200, 20, 0, 13, 125], ['Thunfisch im eigenen Saft', 108, 25, 0, 1, 130], ['Ei', 137, 12, 1, 9.5, 60], ['Tofu natur', 132, 14, 1, 8, 150],
  ['Magerquark', 67, 12, 4, 0.2, 250], ['Skyr natur', 63, 11, 4, 0.2, 200], ['Hüttenkäse', 99, 12, 3, 4.3, 200], ['Naturjoghurt 3,5 %', 65, 3.8, 5, 3.5, 150],
  ['Milch 1,5 %', 47, 3.4, 4.9, 1.5, 200], ['Gouda', 356, 24, 0, 29, 30], ['Mozzarella', 250, 18, 1, 19, 125], ['Whey-Pulver', 390, 76, 8, 6, 30], ['Proteinriegel', 370, 33, 33, 12, 50],
  ['Haferflocken', 372, 13.5, 58.7, 7, 60], ['Reis, roh', 350, 7, 78, 0.6, 80], ['Reis, gekocht', 130, 2.7, 28, 0.3, 200], ['Nudeln, roh', 355, 12.5, 71, 1.5, 100],
  ['Kartoffeln, gekocht', 70, 2, 15, 0.1, 250], ['Süßkartoffel', 86, 1.6, 20, 0.1, 200], ['Vollkornbrot', 215, 7, 39, 1.2, 50], ['Brötchen', 270, 9, 54, 1.5, 60], ['Reiswaffeln', 385, 8, 81, 3, 20],
  ['Linsen, trocken', 325, 24, 41, 1.6, 80], ['Kidneybohnen, Dose', 100, 7, 14, 0.6, 125],
  ['Banane', 93, 1, 20, 0.3, 120], ['Apfel', 54, 0.3, 12, 0.2, 150], ['Beeren, gemischt', 45, 1, 7, 0.4, 150], ['Avocado', 160, 2, 2, 15, 80],
  ['Brokkoli', 34, 3, 3, 0.4, 200], ['Paprika, rot', 37, 1.2, 6.4, 0.5, 150], ['Gurke', 12, 0.6, 1.8, 0.2, 200], ['Tomaten', 18, 0.9, 2.6, 0.2, 150],
  ['Olivenöl', 884, 0, 0, 100, 10], ['Butter', 741, 0.7, 0.6, 83, 10], ['Erdnussmus', 620, 26, 12, 50, 20], ['Mandeln', 600, 21, 5, 52, 30], ['Honig', 304, 0.4, 75, 0, 20], ['Zartbitterschokolade 85 %', 590, 10, 22, 46, 20],
  // Fleisch, Wurst, Fisch
  ['Hähnchenbrust, gebraten', 165, 31, 0, 4, 150], ['Hähnchenschenkel mit Haut', 215, 24, 0, 13, 150], ['Putenbrust, roh', 107, 24, 0, 1, 200], ['Rindersteak, mager', 125, 22, 0, 4, 200], ['Rumpsteak mit Fettrand', 190, 21, 0, 12, 200], ['Hackfleisch, gemischt', 240, 18, 0, 19, 150], ['Rinderhack, normal', 215, 19, 0, 15.5, 150],
  ['Schweinefilet', 106, 22, 0, 2, 150], ['Schweineschnitzel, natur', 108, 22, 0, 2, 150], ['Schnitzel, paniert', 235, 17, 16, 11.5, 180], ['Kochschinken', 110, 20, 1, 3, 30], ['Rohschinken', 215, 27, 1, 11.5, 30], ['Salami', 380, 20, 1, 33, 25], ['Bacon, roh', 300, 15, 1, 26, 30], ['Bratwurst', 290, 13, 1, 26, 120], ['Wiener Würstchen', 275, 13, 1, 24.5, 100], ['Leberwurst', 320, 14, 2, 28.5, 25], ['Beef Jerky', 280, 48, 12, 4, 25],
  ['Thunfisch in Öl, abgetropft', 190, 26, 0, 9.5, 130], ['Kabeljau', 78, 18, 0, 0.7, 150], ['Seelachs', 80, 18, 0, 0.9, 150], ['Räucherlachs', 180, 22, 0.5, 10, 50], ['Forelle', 115, 20, 0, 4, 150], ['Garnelen', 85, 19, 0.5, 0.8, 125], ['Fischstäbchen', 200, 13, 18, 8, 150],
  // Ei, Milch, Käse
  ['Eiklar', 48, 11, 0.7, 0.2, 100], ['Rührei mit Butter', 170, 12, 1, 13, 150], ['Milch 3,5 %', 65, 3.4, 4.8, 3.6, 200], ['Milch 0,1 %', 35, 3.5, 5, 0.1, 200], ['Hafermilch', 45, 0.8, 7, 1.4, 200], ['Mandelmilch, ungesüßt', 14, 0.5, 0.2, 1.2, 200], ['Sojamilch, ungesüßt', 33, 3.3, 0.4, 1.9, 200], ['Buttermilch', 37, 3.4, 4, 0.5, 250],
  ['Naturjoghurt 1,5 %', 48, 4, 5.3, 1.5, 150], ['Griechischer Joghurt 10 %', 125, 6, 4, 10, 150], ['Fruchtjoghurt', 95, 3.5, 14, 2.7, 150], ['Speisequark 20 %', 100, 11, 3.5, 4.5, 250], ['Proteinpudding', 75, 10, 6, 1.5, 200], ['Kräuterquark', 105, 8, 4, 6, 50], ['Sahne 30 %', 290, 2.4, 3.3, 30, 30], ['Schmand', 240, 2.7, 3.5, 24, 30], ['Crème fraîche', 295, 2.3, 2.5, 30.5, 30],
  ['Frischkäse', 250, 6, 3.5, 23.5, 30], ['Frischkäse, fettarm', 100, 11, 4.5, 4, 30], ['Feta', 265, 16, 1, 22, 50], ['Hirtenkäse, leicht', 165, 18, 1, 10, 50], ['Emmentaler', 380, 28, 0, 30, 30], ['Parmesan', 395, 33, 0, 29, 15], ['Camembert', 285, 21, 0.5, 22, 30], ['Mozzarella light', 165, 19, 1.5, 9, 125], ['Harzer Käse', 125, 29, 0.5, 0.7, 50], ['Käse in Scheiben, leicht', 260, 30, 0, 16, 25],
  // Getreide, Brot, Beilagen
  ['Nudeln, gekocht', 150, 5.5, 30, 0.7, 250], ['Vollkornnudeln, roh', 345, 13.5, 62, 2.5, 100], ['Vollkornreis, roh', 350, 7.5, 73, 2.5, 80], ['Couscous, roh', 355, 12.5, 71, 1.7, 80], ['Bulgur, roh', 345, 11.5, 68, 1.6, 80], ['Quinoa, roh', 365, 14, 61, 6, 70], ['Gnocchi', 165, 4.5, 34, 0.6, 250], ['Spätzle, frisch', 185, 7, 33, 2.5, 200], ['Kartoffeln, roh', 74, 2, 15.6, 0.1, 250], ['Pommes, Backofen', 200, 3, 30, 7, 150], ['Pommes, frittiert', 290, 3.5, 36, 14, 150], ['Kartoffelpüree', 85, 2, 13, 2.8, 200], ['Bratkartoffeln', 130, 2.5, 18, 5, 250], ['Knödel', 105, 2.5, 22, 0.5, 200],
  ['Toastbrot', 260, 8, 48, 3.5, 25], ['Vollkorntoast', 245, 9, 41, 3.5, 25], ['Mischbrot', 225, 6.5, 45, 1.1, 50], ['Eiweißbrot', 260, 22, 8, 13, 50], ['Vollkornbrötchen', 230, 8.5, 41, 2, 65], ['Laugenbrezel', 285, 8.5, 53, 4, 85], ['Baguette', 260, 8.5, 53, 1.3, 60], ['Knäckebrot', 335, 10, 63, 1.8, 12], ['Wrap, Weizen', 305, 8, 50, 7, 62], ['Bagel', 265, 10, 50, 1.8, 85], ['Croissant', 410, 8, 44, 22, 60], ['Fladenbrot', 255, 8.5, 50, 1.5, 100],
  ['Müsli, Früchte', 350, 9, 62, 6, 60], ['Knuspermüsli', 445, 9, 62, 17, 60], ['Cornflakes', 375, 7, 84, 0.9, 40], ['Weizenmehl', 340, 10, 72, 1, 100], ['Grießbrei', 100, 3.5, 15, 2.8, 250], ['Milchreis', 110, 3.3, 18, 2.6, 200],
  // Hülsenfrüchte, pflanzliches Eiweiß
  ['Linsen, gekocht', 115, 9, 17, 0.5, 200], ['Kichererbsen, Dose', 120, 7, 17, 2.3, 125], ['Weiße Bohnen, Dose', 90, 6.5, 13, 0.5, 125], ['Edamame', 125, 11.5, 7, 5, 100], ['Räuchertofu', 170, 18, 1.5, 10, 100], ['Sojaschnetzel, trocken', 340, 50, 20, 2.5, 40], ['Seitan', 135, 25, 5, 1.5, 100], ['Hummus', 270, 7, 12, 20, 50], ['Falafel', 270, 9, 24, 13.5, 100], ['Veggie-Hack', 150, 17, 6, 5, 150],
  // Gemüse
  ['Karotten', 39, 0.8, 7, 0.2, 100], ['Zucchini', 20, 1.6, 2.2, 0.3, 200], ['Blumenkohl', 26, 2.4, 2.4, 0.3, 200], ['Spinat', 22, 2.8, 0.8, 0.4, 150], ['Rahmspinat', 55, 2.5, 3.5, 3, 200], ['Champignons', 21, 3.5, 0.6, 0.3, 150], ['Zwiebeln', 31, 1.2, 5, 0.3, 50], ['Blattsalat', 14, 1.3, 1.2, 0.2, 80], ['Aubergine', 21, 1.1, 2.6, 0.2, 200], ['Grüne Bohnen', 33, 2.2, 4, 0.2, 150], ['Erbsen', 80, 6, 11, 0.7, 150], ['Mais, Dose', 85, 2.8, 14.5, 1.3, 140], ['Rosenkohl', 41, 4, 3.6, 0.5, 200], ['Weißkohl', 27, 1.3, 4.2, 0.2, 150], ['Rotkohl', 27, 1.5, 3.8, 0.2, 150], ['Sauerkraut', 19, 1.5, 0.9, 0.3, 150], ['Spargel', 19, 2, 2, 0.2, 250], ['Kürbis, Hokkaido', 60, 1.7, 11.5, 0.5, 200], ['Rote Bete', 45, 1.6, 8.5, 0.1, 100], ['Gewürzgurken', 25, 0.6, 4.5, 0.2, 50], ['Oliven, grün', 145, 1, 1, 15, 30], ['Passierte Tomaten', 32, 1.5, 5, 0.3, 200], ['Tiefkühlgemüse, gemischt', 45, 2.8, 5.5, 0.5, 200],
  // Obst
  ['Orange', 45, 0.9, 8.5, 0.2, 150], ['Mandarine', 48, 0.7, 10, 0.2, 70], ['Birne', 55, 0.5, 12.4, 0.3, 160], ['Weintrauben', 70, 0.7, 15.5, 0.3, 125], ['Erdbeeren', 32, 0.8, 5.5, 0.4, 200], ['Himbeeren', 36, 1.3, 4.8, 0.4, 125], ['Heidelbeeren', 45, 0.7, 8.5, 0.5, 125], ['Kiwi', 55, 1, 10, 0.6, 75], ['Ananas', 55, 0.5, 12.4, 0.2, 150], ['Mango', 60, 0.7, 13, 0.4, 150], ['Wassermelone', 35, 0.6, 8, 0.2, 300], ['Pfirsich', 42, 0.8, 9, 0.1, 125], ['Pflaumen', 48, 0.6, 10, 0.2, 100], ['Kirschen', 62, 0.9, 13.3, 0.3, 125], ['Grapefruit', 40, 0.6, 7.5, 0.1, 200], ['Datteln, getrocknet', 285, 2, 66, 0.5, 25], ['Rosinen', 300, 2.5, 69, 0.5, 25], ['Apfelmus, ungesüßt', 48, 0.3, 10.5, 0.2, 100],
  // Nüsse, Öle, Aufstriche, Soßen
  ['Walnüsse', 680, 15, 8, 64, 30], ['Cashews', 580, 18, 28, 43, 30], ['Haselnüsse', 645, 14, 8, 61, 30], ['Erdnüsse, geröstet', 600, 25, 11, 49, 30], ['Pistazien', 590, 21, 17, 47, 30], ['Nussmix', 615, 19, 13, 52, 30], ['Chiasamen', 440, 18, 5, 32, 15], ['Leinsamen', 500, 22, 3, 37, 15], ['Kürbiskerne', 580, 30, 6, 47, 20], ['Sonnenblumenkerne', 600, 22, 12, 50, 20], ['Mandelmus', 630, 21, 8, 56, 20],
  ['Rapsöl', 884, 0, 0, 100, 10], ['Kokosöl', 890, 0, 0, 100, 10], ['Margarine', 640, 0.2, 0.4, 71, 10], ['Mayonnaise', 720, 1, 2, 79, 15], ['Salatmayonnaise, leicht', 260, 0.7, 9, 24.5, 20], ['Ketchup', 105, 1.2, 24, 0.2, 20], ['Ketchup, zuckerreduziert', 45, 1.5, 8, 0.2, 20], ['Senf', 90, 6, 5, 4.5, 10], ['BBQ-Soße', 150, 1, 35, 0.3, 25], ['Sojasoße', 60, 8, 6, 0, 10], ['Pesto, grün', 460, 5, 6, 46, 30], ['Tomatensoße, Glas', 50, 1.6, 7, 1.5, 150], ['Kokosmilch', 180, 1.7, 3, 18, 100], ['Joghurtdressing', 200, 1.5, 9, 17.5, 30], ['Zucker', 400, 0, 100, 0, 5], ['Marmelade', 245, 0.4, 60, 0.1, 20], ['Nuss-Nougat-Creme', 540, 6, 57.5, 31, 20],
  // Snacks und Süßes
  ['Vollmilchschokolade', 535, 7, 57, 30.5, 25], ['Zartbitterschokolade 70 %', 575, 8, 34, 42, 25], ['Kartoffelchips', 535, 6, 52, 33, 30], ['Salzstangen', 380, 10, 73, 4.5, 30], ['Popcorn, süß', 420, 6, 75, 9, 30], ['Gummibärchen', 343, 7, 77, 0.5, 30], ['Butterkekse', 440, 8, 74, 12, 25], ['Schokoriegel', 485, 4.5, 63, 23.5, 50], ['Müsliriegel', 410, 6.5, 65, 13, 25], ['Vanilleeis', 200, 3.5, 23, 10.5, 100], ['Proteineis', 125, 9, 14, 3.5, 100], ['Käsekuchen', 270, 7.5, 28, 14, 120], ['Rührkuchen', 390, 6, 48, 19, 80], ['Donut', 420, 6, 47, 23, 60], ['Pfannkuchen', 200, 7, 25, 8, 150],
  // Gerichte (stark vom Rezept abhängig)
  ['Pizza Margherita', 240, 10, 32, 8, 350], ['Pizza Salami', 260, 11, 29, 11, 350], ['Döner im Brot', 215, 11.5, 21, 9.5, 380], ['Dürüm Döner', 220, 11, 22, 10, 400], ['Hamburger', 250, 13, 28, 9.5, 110], ['Cheeseburger', 260, 13.5, 26, 11.5, 120], ['Currywurst mit Soße', 220, 9, 9, 16.5, 200], ['Lasagne', 140, 7.5, 12, 7, 400], ['Spaghetti Bolognese', 135, 7, 16, 4.5, 400], ['Spaghetti Carbonara', 210, 8.5, 22, 9.5, 350], ['Chili con Carne', 105, 8, 8, 4, 400], ['Gemüsesuppe', 35, 1.3, 5, 0.9, 350], ['Linseneintopf', 80, 5, 10, 1.8, 400], ['Sushi, gemischt', 150, 6, 25, 2.8, 250], ['Gebratene Nudeln, Asia', 165, 6, 22, 5.5, 400], ['Chicken Nuggets', 255, 15, 17, 14, 120], ['Kartoffelsalat mit Mayo', 145, 2, 14, 9, 200], ['Nudelsalat', 200, 5, 20, 11, 200],
  // Getränke (100 g entsprechen etwa 100 ml)
  ['Cola', 42, 0, 10.6, 0, 330], ['Cola Zero', 0.3, 0, 0, 0, 330], ['Limonade', 40, 0, 9.8, 0, 330], ['Orangensaft', 43, 0.7, 9, 0.2, 200], ['Apfelsaft', 46, 0.1, 11, 0.1, 200], ['Apfelschorle', 25, 0, 6, 0, 500], ['Eistee', 28, 0, 6.8, 0, 500], ['Energydrink', 46, 0, 11, 0, 250], ['Energydrink, zuckerfrei', 3, 0, 0, 0, 250], ['Kaffee, schwarz', 2, 0.2, 0.3, 0, 200], ['Cappuccino', 35, 2, 3, 1.8, 180], ['Latte macchiato', 48, 2.7, 3.9, 2.5, 300], ['Kakao', 80, 3.4, 10.5, 2.7, 250], ['Bier, Pils', 42, 0.5, 3, 0, 500], ['Bier, alkoholfrei', 26, 0.4, 5.5, 0, 500], ['Weizenbier', 45, 0.5, 3.5, 0, 500], ['Rotwein', 85, 0.1, 2.5, 0, 200], ['Weißwein', 80, 0.1, 2.5, 0, 200],
  // Supplements
  ['Whey Isolat', 370, 87, 2, 1.5, 30], ['Casein-Pulver', 365, 80, 5, 2, 30], ['Veganes Proteinpulver', 385, 73, 8, 6, 30], ['Weight Gainer', 385, 25, 65, 3, 100], ['Maltodextrin', 380, 0, 95, 0, 40]
];

// Der Blitz aus dem App-Icon
const BOLT = `<svg class="bolt" viewBox="104 44 304 424" aria-hidden="true"><defs><linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d6ff3f"/><stop offset="1" stop-color="#2fdc7a"/></linearGradient></defs><path d="M302 66L126 292H238L204 446L386 212H270Z" fill="url(#bl)" stroke="url(#bl)" stroke-width="22" stroke-linejoin="round"/></svg>`;
// Kaffeetasse für den Pausentag
const CUP = `<svg class="cup" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="cu" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#2b3a30"/><stop offset=".55" stop-color="#18231c"/><stop offset="1" stop-color="#0e1511"/></linearGradient></defs>
<g class="steam" fill="none" stroke="#8d867a" stroke-width="7" stroke-linecap="round"><path d="M66 62c-9-10 9-18 0-30"/><path d="M92 56c-10-12 10-21 0-36"/><path d="M118 62c-9-10 9-18 0-30"/></g>
<ellipse cx="93" cy="177" rx="80" ry="11" fill="#a79f91"/><ellipse cx="93" cy="172" rx="80" ry="11" fill="#fffdf8"/><ellipse cx="93" cy="170" rx="50" ry="6" fill="#d8d1c4"/>
<path d="M140 98c34-9 46 11 36 29-8 15-26 21-44 20" fill="none" stroke="#18231c" stroke-width="13" stroke-linecap="round"/>
<path d="M38 82h110c0 46-8 74-28 87a8 8 0 0 1-5 1H71a8 8 0 0 1-5-1C46 156 38 128 38 82Z" fill="url(#cu)"/>
<ellipse cx="93" cy="82" rx="55" ry="13" fill="#2f4035"/><ellipse cx="93" cy="83" rx="48" ry="9.5" fill="#6b3f22"/><path d="M58 82c10-7 36-9 52-6" fill="none" stroke="#a86d42" stroke-width="3.5" stroke-linecap="round"/>
<path d="M50 104c2 18 6 32 13 43" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".22"/>
<path d="M102 103l-25 31h15l-5 21 26-32H97z" fill="#b9f34a" stroke="#b9f34a" stroke-width="3" stroke-linejoin="round"/></svg>`;
