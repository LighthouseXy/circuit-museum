const fold = (value) => value.normalize('NFKC').toLowerCase();
export const normalize = (value) => fold(value).replace(/[\s\-‐‑–—]+/gu, '');

const brandAliases = {
  apple: '苹果', samsung: '三星', canon: '佳能', nikon: '尼康', kodaknikon: '柯达 尼康',
  sony: '索尼', sonycomputerentertainment: '索尼', sonyinteractiveentertainment: '索尼',
  nintendo: '任天堂', sega: '世嘉', motorola: '摩托罗拉', motorolasolutions: '摩托罗拉',
  xiaomi: '小米', xiaomimijia: '小米 米家', xiaomiredmi: '小米 红米',
  dji: '大疆', google: '谷歌', amazon: '亚马逊', casio: '卡西欧',
  hewlettpackard: '惠普', hp: '惠普', hppoly: '惠普', raspberrypifoundation: '树莓派',
  microsoft: '微软', microsoftxbox: '微软', lenovo: '联想', acer: '宏碁',
  asus: '华硕', msi: '微星', logitech: '罗技', epson: '爱普生', sandisk: '闪迪',
  kingston: '金士顿', nokia: '诺基亚', ericsson: '爱立信', garmin: '佳明',
  magellan: '麦哲伦', panasonic: '松下', sharp: '夏普', fujifilm: '富士',
  olympus: '奥林巴斯', ricoh: '理光', yamaha: '雅马哈', roland: '罗兰',
  philips: '飞利浦', bosch: '博世', braun: '博朗', ikea: '宜家', omron: '欧姆龙',
  dyson: '戴森', ecovacs: '科沃斯', roborock: '石头', dreame: '追觅', midea: '美的',
  anker: '安克', ankerwork: '安克', skyworth: '创维', iflytek: '科大讯飞',
};

function searchTerms(query) {
  // 中英文相邻时也能分开匹配，例如“任天堂Switch”。
  const text = fold(query).trim();
  if (/^[a-z](?:\s+[a-z])+$/u.test(text)) return [normalize(text)];
  return text
    .split(/\s+|(?<=\p{Script=Han})(?=[a-z0-9])|(?<=[a-z0-9])(?=\p{Script=Han})/u)
    .map(normalize).filter(Boolean);
}

function matchesText(exhibit, terms) {
  if (!terms.length) return true;
  const brandKey = normalize(exhibit.brand).replaceAll('/', '');
  const fields = [exhibit.name, exhibit.brand, brandAliases[brandKey],
    ...(exhibit.aliases || []), ...(exhibit.tags || []), exhibit.presentation?.summary || exhibit.summary]
    .filter(Boolean).map(normalize);
  return terms.every(term => {
    // 独立的数字对应完整数字段，Switch 2 与 2017 年款可分别检索。
    if (/^\d+$/u.test(term)) return fields.some(field => field.match(/\d+/gu)?.includes(term));
    return fields.some(field => field.includes(term));
  });
}

export function matches(exhibit, filters, terms = searchTerms(filters.q || '')) {
  return (!filters.category || exhibit.category === filters.category || exhibit.legacyCategory === filters.category)
    && (!filters.line || exhibit.readingLine === filters.line)
    && (!filters.award || (exhibit.awards || []).some(a => a.programId === filters.award))
    && (!filters.decade || Math.floor(exhibit.year / 10) * 10 === Number(filters.decade))
    && matchesText(exhibit, terms);
}

export function selectExhibits(exhibits, filters) {
  const terms = searchTerms(filters.q || '');
  return exhibits.filter(exhibit => matches(exhibit, filters, terms)).sort((a, b) =>
    (filters.sort === 'newest' ? b.year - a.year : a.year - b.year) || a.name.localeCompare(b.name, 'zh-CN'));
}
