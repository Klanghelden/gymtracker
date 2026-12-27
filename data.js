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
  arms: ['Arme', 'w', ['SZ-Curls|4|8–10', 'Enges Bankdrücken|4|8–10|b', 'Hammercurls|3|10–12', 'Trizepsdrücken am Kabel|3|10–12', 'Konzentrationscurls|2|12–15']]
};
// Woche: Montag bis Sonntag, '' = Pause
const SPLITS = [
  ['Push Pull Beine, 6 Tage', 'Jeder Muskel zweimal pro Woche, hohes Volumen', ['push', 'pull', 'legs', 'push', 'pull', 'legs', '']],
  ['Arnold-Split, 6 Tage', 'Brust mit Rücken, Schultern mit Armen, dann Beine. Alles zweimal pro Woche', ['chestback', 'shoulderarms', 'legs', 'chestback', 'shoulderarms', 'legs', '']],
  ['Push Pull Beine, 3 Tage', 'Kompakt, mit einem Pausentag dazwischen', ['push', '', 'pull', '', 'legs', '', '']],
  ['Oberkörper Unterkörper, 4 Tage', 'Zweimal pro Woche, gut in der Diät machbar', ['upper', 'lower', '', 'upper', 'lower', '', '']],
  ['PPL plus OK/UK, 5 Tage', 'Mischung aus Volumen und Frequenz', ['push', 'pull', 'legs', '', 'upper', 'lower', '']],
  ['5er-Split', 'Eine Muskelgruppe pro Tag', ['chest', 'back', 'legs', 'shoulders', 'arms', '', '']],
  ['Ganzkörper, 3 Tage', 'Wenig Zeit, große Übungen', ['fullA', '', 'fullB', '', 'fullC', '', '']]
];
const MORE = ['Hackenschmidt-Kniebeuge', 'Bulgarian Split Squats', 'Ausfallschritte', 'Hip Thrust', 'Adduktoren', 'Brustpresse', 'Butterfly', 'Kabelrudern', 'T-Bar-Rudern', 'Kurzhantelrudern', 'Überzüge am Kabel', 'Schulterpresse Maschine', 'Seitheben am Kabel', 'Kabelcurls', 'Schrägbankcurls', 'Stirndrücken', 'Cable Crunch', 'Plank'];
const LIB = [...new Set([...Object.values(DAYS).flatMap(d => d[2].map(x => x.split('|')[0])), ...MORE])].sort((a, b) => a.localeCompare(b, 'de'));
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
  ['Olivenöl', 884, 0, 0, 100, 10], ['Butter', 741, 0.7, 0.6, 83, 10], ['Erdnussmus', 620, 26, 12, 50, 20], ['Mandeln', 600, 21, 5, 52, 30], ['Honig', 304, 0.4, 75, 0, 20], ['Zartbitterschokolade 85 %', 590, 10, 22, 46, 20]
];
