import { counties } from "./counties.js";
// Names in saved memorials predate this edition of the district gazetteer.
const earlier = new Map([
  ["Reedbank", "Liuwan"], ["North Ford", "Beisui"], ["Pine Gate", "Songguan"],
  ["West Weir", "Shenqiao"], ["County Seat", "Jianze"], ["East Mill", "Luojia"],
  ["South Fen", "Nandang"], ["Clay Bank", "Taxia"], ["Elm Ferry", "Jiudu"],
]);
const oldPlace = new RegExp("\\b(?:" + [...earlier.keys()].join("|") + ")\\b", "g");
export const localNames = text => text.replace(oldPlace, name => earlier.get(name));

export const places = {
  Liuwan: ["柳灣", "Liǔwān", "Willow Bend",
    "The willows mark the former course of the river. The market stands on the silt it left behind."],
  Beisui: ["北燧", "Běisuì", "Northern Beacon",
    "In former times the frontier ran here. A watch is still kept in the tower."],
  Songguan: ["松關", "Sōngguān", "Pine Pass",
    "Travellers coming down from the hills first see the roofs of Jianze between the pillars of the gate."],
  Shenqiao: ["沈橋", "Shěnqiáo", "Shen Bridge",
    "The Shen family paid for the first timber bridge. Their name passed to the stone arch that replaced it."],
  Jianze: ["蒹澤", "Jiānzé", "Reed Marsh · District seat",
    "The magistrate hears petitions at the yamen. All distances in the district are reckoned from its south gate."],
  Luojia: ["羅家", "Luójiā", "The Luo household",
    "The Luo family once owned the mill. The deed granting them the use of the stream is kept at the yamen."],
  Nandang: ["南蕩", "Nándàng", "Southern Lake",
    "In winter the reed cutters go on foot to the outer houses. In summer they go by boat."],
  Taxia: ["塔下", "Tǎxià", "Below the Pagoda",
    "Boatmen steer by the pagoda long before they can see the roofs of the town below."],
  Jiudu: ["舊渡", "Jiùdù", "Old Crossing",
    "The landing has twice been moved downstream. Both times the name went with it."],
};

export const districtIntro = `<div class="district-head">
  <p class="overline">Jianze Xian <span class="district-script" lang="zh-Hant">蒹澤縣</span></p>
  <p>Jianze takes its name from the reed marsh on which the town was built. The nine towns of the district are listed in the order of the tax rolls.</p>
</div>`;

export function placeNote(name) {
  const [script, reading, meaning, record] = places[name] ?? newPlaces[name];
  return `<h3>${name} <span class="district-script" lang="zh-Hant">${script}</span></h3>
    <div class="entry-sound"><span lang="zh-Latn-pinyin">${reading}</span> · ${meaning}</div>
    <p class="entry-record">${record}</p>`;
}

// Local histories for the three later appointments, in tax-roll order.
const localRolls = {
  yanchi: [
    ["西浦","Xīpǔ","West Bank","The salt families have raised the planks of the causeway. The toll collector now sleeps in his boat."],
    ["燈臺","Dēngtái","Beacon Terrace","The beacon keeper sells lamp oil to the night boats. His accounts show no sales since the embargo."],
    ["海口","Hǎikǒu","Sea Gate","The brokers paid a year’s duties in advance for the privilege of unloading here."],
    ["鹵灘","Lǔtān","Brine Flats","The kiln fires have gone out. Workers bring the ashes to the tax office as proof."],
    ["鹽池","Yánchí","Salt Pool","The Salt Office inherited a second clerk when the private licences were recalled."],
    ["石倉","Shícāng","Stone Granary","The stone warehouses are filled to the rafters. Only the key holders know which stacks belong to the court."],
    ["白沙","Báishā","White Sand","The spring tide took the drying racks. The assessed yield remains unchanged."],
    ["橋灣","Qiáowān","Bridge Bay","A levy on every crossing was intended to repair the bridge. The ferrymen now do a brisk trade."],
    ["東埠","Dōngbù","East Jetty","A new customs house occupies the old landing. The porters have sealed its doors from the outside."],
  ],
  yunling: [
    ["霧峰","Wùfēng","Mist Peak","The growers sent a basket of blackened buds instead of the customary first tea."],
    ["竹林","Zhúlín","Bamboo Grove","Families cut bamboo for baskets while they wait for a second flush that may never come."],
    ["白泉","Báiquán","White Spring","The stream froze solid on the night the inspector certified the crop."],
    ["茶坪","Chápíng","Tea Terrace","The drying sheds shelter families who have pledged their plots to the brokers."],
    ["雲嶺","Yúnlǐng","Cloud Ridge","The seal of office crossed the ravine by rope after the last magistrate left."],
    ["石門","Shímén","Stone Gate","The old tea road narrows to a passage through the cliff. Two bearers cannot pass abreast."],
    ["南市","Nánshì","South Market","The auction bell fell silent when the porters seized the weighing house."],
    ["金溪","Jīnxī","Golden Brook","Tea merchants keep the storehouses dry on high stone piers. Their leases are paid in silver."],
    ["河渡","Hédù","River Crossing","The ferry has brought no tea downriver in weeks. A lone clerk still counts the empty rafts."],
  ],
  shouguan: [
    ["西堡","Xībǎo","West Fort","The soldiers sold their winter cloaks to pay for charcoal. A clerk stayed behind to count the missing coats."],
    ["烽臺","Fēngtái","Signal Tower","The beacon has burned for five nights. Its keepers demand their arrears before they will put it out."],
    ["北口","Běikǒu","North Pass","The last convoy turned back here. The mule drivers still claim the full journey."],
    ["馬場","Mǎchǎng","Horse Pasture","Families have opened the army stables to their own horses in payment for requisitioned hay."],
    ["守關","Shǒuguān","Guard Pass","The commander’s pay chest is full of receipts. The gate tolls still arrive in coin."],
    ["東堡","Dōngbǎo","East Fort","An unpaid company has elected a cook as its captain. He has opened the officers’ granary."],
    ["穀糧","Gǔliáng","Grain Stores","Grain bound for the pass is stored here by the merchants who bought the army contracts."],
    ["南門","Nánmén","South Gate","The southern road is narrow enough for a single watchman to check every cart."],
    ["驛站","Yìzhàn","Post Station","No fresh horses have arrived since the snow. Dispatches go on foot."],
  ],
};
const newPlaces = Object.fromEntries(Object.entries(localRolls).flatMap(([key, rows]) =>
  rows.map((row,i) => [counties[key].names[i], row])));
