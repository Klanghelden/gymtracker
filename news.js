// ---------- Neu in der App ----------
// Bei jedem Update oben ergänzen: Version und höchstens drei kurze Punkte.
// still: 1 = kein Fenster beim Öffnen, steht nur unter „Was ist neu?“. Das ist der Normalfall für kleine Verbesserungen.
// Ohne still erscheint das Fenster, höchstens alle drei Tage und mit höchstens drei Punkten. Nur für Sachen, die sich für alle lohnen.
// Punkt: Bild (Kennung eines Rezepts oder ein Symbol aus NEUBILD), Überschrift, ein Satz, [was sich beim Antippen öffnet]
const NEUES = [
  { v: 74, still: 1, t: [] },
  { v: 73, still: 1, t: [
    ['suche', 'Rezepte suchen', 'Such nach einem Gericht oder einer Zutat, zum Beispiel Hähnchen.', 'ropen'],
    ['stern', 'Gemerkte Rezepte', 'Sie liegen jetzt direkt auf der Essen-Seite.']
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
  suche: ['#1f7a45', 'M10.5 4a6.500 6.500 0 1 1 0 13a6.500 6.500 0 0 1 0-13zM15.500 15.500L20 20'], stern: ['#6a3aa0', 'M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900 6.800 19.700l1-5.900L3.500 9.700l5.900-.800z'],
  feuer: ['#d3142b', 'M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 .9-3.500 2-4.500.2 1.500.9 2.300 1.700 2.500C9.800 9 10.300 5.500 12 3z'],
  scan: ['#1f4fa3', 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M13.5 8v8M16 8v8']
};
