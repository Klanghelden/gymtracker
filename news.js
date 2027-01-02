// ---------- Neu in der App ----------
// Nur für große Updates mit neuen Funktionen, die sich für alle lohnen. Kleine Verbesserungen kommen hier nicht rein.
// Neues oben ergänzen: Version und höchstens drei kurze Punkte. Das Fenster erscheint höchstens alle drei Tage.
// Punkt: Bild (Kennung eines Rezepts oder ein Symbol aus NEUBILD), Überschrift, ein Satz, [was sich beim Antippen öffnet]
const NEUES = [
  { v: 128, t: [
    ['wolke', 'Automatische Sicherung', 'Handy verloren oder neu? Mit deinem Code holst du alles zurück. Nur du kannst es lesen.', 'sheet', 'backup']
  ] },
  { v: 120, t: [
    ['figur', 'Übungen in 3D', 'Jede Kraftübung zeigt dir jetzt eine 3D-Figur, mit dem trainierten Muskel in Rot. Wähle hier deine Figur.', 'sheet', 'sex'],
    ['koerper', 'Kalorien ausrechnen', 'Ein paar Angaben zu dir, und die App empfiehlt dir, wie viel du am Tag essen kannst.', 'sheet', 'rech']
  ] },
  { v: 92, t: [
    ['korb', 'Zusammen einkaufen', 'Lade jemanden zu einer gemeinsamen Einkaufsliste ein. Ihr schreibt beide drauf und seht, von wem was ist.', 'sheet', 'shop']
  ] },
  { v: 85, t: [
    ['korb', 'Einkaufsliste', 'Zutaten aus deinen Rezepten, zusammengerechnet und zum Abhaken. Eigene Sachen kannst du dazuschreiben.', 'sheet', 'shop']
  ] },
  { v: 80, t: [
    ['feuer', 'Anfeuern aufs Handy', 'Du siehst sofort, wer dich anfeuert, auch wenn die App zu ist. Schalte es in der Challenge ein.', 'crewneu']
  ] },
  { v: 79, t: [
    ['koerper', 'Neuer Bereich: Körper', 'Dein Gewicht und deine Körpermaße haben jetzt unten einen eigenen Reiter.']
  ] },
  { v: 72, t: [
    ['feuer', 'Anfeuern kommt sofort an', 'Feuert dich jemand in der Challenge an, siehst du es nach wenigen Sekunden.', 'crewneu']
  ] },
  { v: 71, t: [
    ['hburg', '138 Rezepte', 'Für jede Mahlzeit, mit Filtern wie High Protein, Low Carb oder Vegan.', 'ropen'],
    ['banbr', 'Banana Bread', 'Mit Schokolade, Walnüssen und Cranberrys.', 'rshow', 'banbr'],
    ['scan', 'Bewertung beim Scannen', 'Du siehst sofort den Nutri-Score oder wie viel Eiweiß drinsteckt.']
  ] }
];
const NEUBILD = {
  wolke: ['#2f6fb0', 'M7 18.500a4.500 4.500 0 0 1-.5-8.970a6 6 0 0 1 11.600 1.200A3.900 3.900 0 0 1 17.500 18.500M12 20v-7.500M9 15l3-3l3 3'],
  figur: ['#1d9a92', 'M12 2.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5zM5 10.500h14M9.500 10.500V16l-1 5.500M14.500 10.500V16l1 5.500M9.500 15.500h5'],
  korb: ['#1f7a45', 'M3 4h2.500l2.200 11h10.300l2-8H6.300M9 19.500h.01M16.500 19.500h.01'],
  koerper: ['#6a3aa0', 'M7.5 3.500h9a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4zM7.500 12.500a4.500 4.500 0 0 1 9 0zM12 12.500V10.500'],
  feuer: ['#d3142b', 'M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 .9-3.500 2-4.500.2 1.500.9 2.300 1.700 2.500C9.800 9 10.300 5.500 12 3z'],
  scan: ['#1f4fa3', 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M13.5 8v8M16 8v8']
};
