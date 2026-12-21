// Sala de batalla naval (docs/NAVAL.md §Sala de batalla): cuándo se abre y qué pone cada
// barco de la partida en ella. Las reglas de la pelea están en js/engine/sala-naval.js.

export const SALA_KM = 500;             // a esta distancia, una flota enemiga que ves ya se puede combatir
export const SALA_DESCANSO_H = 12;      // horas hasta que esas flotas puedan volver a pelear en la sala
export const SALA_AVISO_H = 24;         // si dejas la batalla a tus oficiales, no te lo vuelve a preguntar hasta entonces
export const SALA_ESCOLTAS = 7;         // barcos que caben por bando, además del principal, los submarinos y el de suministros
export const SALA_SUBS = 2;
export const SALA_DESGASTE = 0.05;      // vida que pierde un escuadrón por cada salida de ataque (el doble si lo frenan cazas)

// peso: misiles que suma a cada andanada · def: cuánto defiende al grupo · oido: cuánto oye
// a un submarino · z: tamaño con el que se dibuja · aa: antiaéreos de los que no llevan celdas
export const BARCO_EN_SALA = {
  destructor: { peso: 1.5, def: 1, oido: 1, z: 150, aa: 6 },
  fragata: { peso: 1.2, def: 0.8, oido: 1.1, z: 128, aa: 5 },
  corbeta: { peso: 0.9, def: 0.5, oido: 1.2, z: 108, aa: 3 },
};
export const SIN_ANTIBUQUE = 0.6;       // un barco sin misiles contra barcos dispara lo que tiene, y es menos

// Nombres de barcos que han existido (o están previstos) de cada clase
export const NOMBRES = {
  "occ-1-corbeta": ["USS Cyclone", "USS Tempest", "USS Hurricane", "USS Monsoon", "USS Typhoon", "USS Sirocco", "USS Squall", "USS Zephyr"],
  "occ-2-corbeta": ["USS Independence", "USS Coronado", "USS Jackson", "USS Montgomery", "USS Omaha", "USS Manchester", "USS Tulsa", "USS Charleston"],
  "occ-3-corbeta": ["HSwMS Visby", "HSwMS Helsingborg", "HSwMS Härnösand", "HSwMS Nyköping", "HSwMS Karlstad"],
  "occ-1-fragata": ["USS Knox", "USS Roark", "USS Gray", "USS Hepburn", "USS Connole", "USS Rathburne", "USS Lockwood", "USS Stein"],
  "occ-2-fragata": ["USS Oliver Hazard Perry", "USS McInerney", "USS Wadsworth", "USS Duncan", "USS Clark", "USS Samuel B. Roberts", "USS Stark", "USS Ingraham"],
  "occ-3-fragata": ["USS Constellation", "USS Congress", "USS Chesapeake", "USS Lafayette", "USS Hamilton", "USS Galvez"],
  "occ-1-destructor": ["USS Spruance", "USS Kinkaid", "USS Hewitt", "USS Elliot", "USS Fife", "USS Fletcher", "USS Cushing", "USS O'Bannon"],
  "occ-2-destructor": ["USS Arleigh Burke", "USS Cole", "USS Mason", "USS Laboon", "USS Porter", "USS Ross", "USS Carney", "USS Stout", "USS Mahan", "USS Decatur", "USS Gravely", "USS Bulkeley"],
  "occ-3-destructor": ["USS Zumwalt", "USS Michael Monsoor", "USS Lyndon B. Johnson"],
  "occ-1-portaviones": ["USS Kitty Hawk", "USS Constellation", "USS America"],
  "occ-2-portaviones": ["USS Nimitz", "USS Theodore Roosevelt", "USS Abraham Lincoln", "USS Carl Vinson", "USS Harry S. Truman", "USS Ronald Reagan"],
  "occ-3-portaviones": ["USS Gerald R. Ford", "USS John F. Kennedy", "USS Enterprise", "USS Doris Miller"],
  "occ-1-submarino": ["USS Los Angeles", "USS Baton Rouge", "USS Philadelphia", "USS Memphis"],
  "occ-2-submarino": ["USS Virginia", "USS Texas", "USS Hawaii", "USS North Carolina", "USS Missouri"],
  "occ-3-submarino": ["USS Columbia", "USS Wisconsin"],
  "occ-2-suministro": ["USNS Supply", "USNS Arctic", "USNS Rainier", "USNS Bridge"],
  "ori-1-corbeta": ["Pauk"], "ori-2-corbeta": ["Gepard", "Tatarstan", "Daguestán"],
  "ori-3-corbeta": ["Steregushchiy", "Soobrazitelny", "Boyky", "Stoyky", "Gromky"],
  "ori-1-fragata": ["Bditelny", "Ladny", "Zadorny", "Pytlivy", "Rezvy", "Druzhny"],
  "ori-2-fragata": ["Almirante Gorshkov", "Almirante Kasatonov", "Almirante Golovko", "Almirante Isakov"],
  "ori-1-destructor": ["Obraztsovy", "Smetlivy", "Krasny Krym", "Stroyny", "Sposobny", "Odarenny"],
  "ori-2-destructor": ["Udaloy", "Almirante Levchenko", "Almirante Kulakov", "Almirante Vinogradov", "Almirante Tributs", "Mariscal Shaposhnikov", "Almirante Panteleyev", "Severomorsk"],
  "ori-3-destructor": ["Lider"],
  "ori-1-portaviones": ["Kiev", "Minsk", "Novorossiysk", "Bakú"],
  "ori-2-portaviones": ["Almirante Kuznetsov", "Varyag"],
  "ori-3-portaviones": ["Shtorm"],
  "ori-1-submarino": ["Kilo", "Magnitogorsk", "Lipetsk"], "ori-2-submarino": ["Akula", "Pantera", "Vepr", "Tigr", "Leopard"],
  "ori-3-submarino": ["Severodvinsk", "Kazán", "Novosibirsk", "Krasnoyarsk"],
  "ori-2-suministro": ["Berezina"],
  "eur-1-corbeta": ["D'Estienne d'Orves", "Amyot d'Inville", "Drogou", "Commandant Birot", "Commandant Ducuing"],
  "eur-2-corbeta": ["Braunschweig", "Magdeburg", "Erfurt", "Oldenburg", "Ludwigshafen am Rhein"],
  "eur-3-corbeta": ["Tamandaré", "Jerônimo de Albuquerque", "Cunha Moreira", "Mariz e Barros"],
  "eur-1-fragata": ["Greenhalgh", "Dodsworth", "Bosísio", "Rademaker"],
  "eur-2-fragata": ["Aquitaine", "Provence", "Languedoc", "Auvergne", "Bretagne", "Normandie", "Alsace", "Lorraine"],
  "eur-3-fragata": ["Amiral Ronarc'h", "Amiral Louzeau", "Amiral Castex", "Amiral Nomy", "Amiral Cabanier"],
  "eur-1-destructor": ["HMS Birmingham", "HMS Newcastle", "HMS Glasgow", "HMS Cardiff", "HMS Exeter", "HMS Southampton", "HMS Nottingham", "HMS Liverpool"],
  "eur-2-destructor": ["HMS Daring", "HMS Dauntless", "HMS Diamond", "HMS Dragon", "HMS Defender", "HMS Duncan"],
  "eur-3-destructor": ["HMCS Fraser", "HMCS Saint-Laurent", "HMCS Mackenzie"],
  "eur-1-portaviones": ["São Paulo", "Clemenceau"],
  "eur-2-portaviones": ["Charles de Gaulle"], "eur-3-portaviones": ["France Libre"],
  "eur-1-submarino": ["Rubis", "Saphir", "Casabianca", "Émeraude", "Améthyste", "Perle"],
  "eur-2-submarino": ["Riachuelo", "Humaitá", "Tonelero", "Almirante Karam"],
  "eur-3-submarino": ["Suffren", "Duguay-Trouin", "Tourville", "De Grasse", "Rubis", "Casabianca"],
  "eur-2-suministro": ["Berlin", "Frankfurt am Main", "Bonn"],
};
