// Stałe dane: tabela zamknięć, zawodnicy-boty (z Zawodnicy.txt), kraje i flagi.

// Tabela zamknięć 170–41 przepisana z Checkouts_dart.jpg
const CO_TABLE = (() => {
  const src = `170 T20 T20 BULL|167 T20 T19 BULL|164 T20 T18 BULL|161 T20 T17 BULL|160 T20 T20 D20|158 T20 T20 D19|157 T20 T19 D20|156 T20 T20 D18|155 T20 T19 D19|154 T20 T18 D20|153 T20 T19 D18|152 T20 T20 D16|151 T20 T17 D20|150 T20 T18 D18|149 T20 T19 D16|148 T20 T20 D14|147 T20 T17 D18|146 T20 T18 D16|145 T20 T19 D14|144 T20 T20 D12|143 T20 T17 D16|142 T20 T14 D20|141 T20 T19 D12|140 T20 T20 D10|139 T20 T13 D20|138 T20 T18 D12|137 T20 T15 D16|136 T20 T20 D8|135 25 T20 BULL|134 T20 T14 D16|133 T20 T19 D8|132 25 T19 BULL|131 T20 T13 D16|130 T20 T20 D5|129 T19 T12 D18|128 T18 T14 D16|127 T20 T17 D8|126 T19 T19 D6|125 T18 T13 D16|124 T20 T16 D8|123 T19 T16 D9|122 T18 T20 D4|121 T20 T11 D14|120 T20 20 D20|119 T19 T12 D13|118 T20 18 D20|117 T20 17 D20|116 T19 19 D20|115 T19 18 D20|114 T20 14 D20|113 T19 16 D20|112 T20 20 D16|111 T19 14 D20|110 T20 10 D20|109 T20 9 D20|108 T20 16 D16|107 T20 15 D16|106 T20 6 D20|105 T19 16 D16|104 T16 16 D20|103 T19 6 D20|102 T20 10 D16|101 T20 9 D16|100 T20 D20|99 T19 10 D16|98 T20 D19|97 T19 D20|96 T20 D18|95 T19 D19|94 T18 D20|93 T19 D18|92 T20 D16|91 T17 D20|90 T20 D15|89 T19 D16|88 T20 D14|87 T17 D18|86 T18 D16|85 T15 D20|84 T20 D12|83 T17 D16|82 T14 D20|81 T19 D12|80 T20 D10|79 T19 D11|78 T18 D12|77 T19 D10|76 T16 D14|75 T17 D12|74 T14 D16|73 T19 D8|72 T16 D12|71 T13 D16|70 T18 D8|69 T19 D6|68 T16 D10|67 T9 D20|66 T10 D18|65 T11 D16|64 T16 D8|63 T17 D6|62 T10 D16|61 T15 D8|60 20 D20|59 19 D20|58 18 D20|57 17 D20|56 16 D20|55 15 D20|54 14 D20|53 13 D20|52 12 D20|51 11 D20|50 10 D20|49 9 D20|48 8 D20|47 15 D16|46 6 D20|45 13 D16|44 12 D16|43 11 D16|42 10 D16|41 9 D16`;
  const t = {};
  src.split('|').forEach(row => { const p = row.split(' '); t[+p[0]] = p.slice(1); });
  return t;
})();

const BOGEY = new Set([169, 168, 166, 165, 163, 162, 159]);
const canFinish = r => r >= 2 && r <= 170 && !BOGEY.has(r);

// Podpowiedź zamknięcia: tablica pól, np. ["T20","T19","D12"]; null gdy się nie da
function coHint(r) {
  if (!canFinish(r)) return null;
  if (CO_TABLE[r]) return CO_TABLE[r];
  if (r <= 40) return r % 2 === 0 ? ['D' + r / 2] : ['1', 'D' + (r - 1) / 2];
  return null;
}

// Najmniejsza liczba lotek potrzebna do zamknięcia r (1, 2 albo 3)
function minDarts(r) {
  const one = x => x === 50 || (x > 0 && x <= 40 && x % 2 === 0);
  if (one(r)) return 1;
  const any = [25, 50]; for (let n = 1; n <= 20; n++) any.push(n, 2 * n, 3 * n);
  return any.some(s => one(r - s)) ? 2 : 3;
}

// Zawodnicy-boty (z Zawodnicy.txt). Przy zmianie pliku zaktualizować tę listę.
const PRO_PLAYERS = [
  ['Luke', 'Littler', 'ENG'], ['Gian', 'van Veen', 'NED'], ['Gerwyn', 'Price', 'WAL'],
  ['Luke', 'Humphries', 'ENG'], ['Jonny', 'Clayton', 'WAL'], ['Gary', 'Anderson', 'SCO'],
  ['James', 'Wade', 'ENG'], ['Michael', 'van Gerwen', 'NED'], ['Nathan', 'Aspinall', 'ENG'],
  ['Stephen', 'Bunting', 'ENG'], ['Josh', 'Rock', 'NIR'], ['Ryan', 'Searle', 'ENG'],
  ['Krzysztof', 'Ratajski', 'POL'], ['Peter', 'Wright', 'SCO'], ['Justin', 'Hood', 'ENG'],
  ['Sebastian', 'Białecki', 'POL'], ['Ricky', 'Evans', 'ENG'], ['Phil', 'Taylor', 'ENG'],
  ['William', "O'Connor", 'IRL'], ['Michael', 'Smith', 'ENG']
];

const BOT_AVG = [32, 43, 59, 79, 102];

const COUNTRIES = {
  ENG: 'England', WAL: 'Wales', SCO: 'Scotland', NIR: 'Northern Ireland', IRL: 'Ireland',
  NED: 'Netherlands', POL: 'Poland', GER: 'Germany', BEL: 'Belgium'
};

const FLAG_SVG = {
  ENG: '<rect width="30" height="20" fill="#fff"/><rect x="12.5" width="5" height="20" fill="#ce1124"/><rect y="7.5" width="30" height="5" fill="#ce1124"/>',
  SCO: '<rect width="30" height="20" fill="#0065bd"/><path d="M0,0L30,20M30,0L0,20" stroke="#fff" stroke-width="3.5"/>',
  WAL: '<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#00b140"/><path d="M7,13 Q9,7 14,8 L17,4.5 L18.5,8 Q23,8 24,11.5 L21,11.5 Q20,14 16,14 L13,16.5 L12,14 Q9,15 7,13Z" fill="#c8102e"/>',
  NIR: '<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#cf142b"/><rect y="8" width="30" height="4" fill="#cf142b"/><polygon points="15,5 16.8,8 20,8 18.2,10 20,12 16.8,12 15,15 13.2,12 10,12 11.8,10 10,8 13.2,8" fill="#fff"/><circle cx="15" cy="10" r="1.6" fill="#cf142b"/><rect x="13.6" y="3" width="2.8" height="1.6" fill="#f7c600"/>',
  IRL: '<rect width="10" height="20" fill="#169b62"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ff883e"/>',
  NED: '<rect width="30" height="7" fill="#ae1c28"/><rect y="6.6" width="30" height="7" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#21468b"/>',
  POL: '<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#dc143c"/>',
  GER: '<rect width="30" height="7" fill="#000"/><rect y="6.6" width="30" height="7" fill="#dd0000"/><rect y="13.3" width="30" height="6.7" fill="#ffce00"/>',
  BEL: '<rect width="10" height="20" fill="#000"/><rect x="10" width="10" height="20" fill="#fdda24"/><rect x="20" width="10" height="20" fill="#ef3340"/>'
};

const flag = c => FLAG_SVG[c] ? `<svg class="flag" viewBox="0 0 30 20">${FLAG_SVG[c]}</svg>` : '';

if (typeof module !== 'undefined') module.exports = { CO_TABLE, BOGEY, canFinish, coHint, minDarts, PRO_PLAYERS, BOT_AVG, COUNTRIES };
