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
  const [script, reading, meaning, record] = places[name];
  return `<h3>${name} <span class="district-script" lang="zh-Hant">${script}</span></h3>
    <div class="entry-sound"><span lang="zh-Latn-pinyin">${reading}</span> · ${meaning}</div>
    <p class="entry-record">${record}</p>`;
}
