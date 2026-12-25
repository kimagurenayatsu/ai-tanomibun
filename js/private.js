'use strict';
// 個人情報らしい文字を探す。見落としはあるので、最後は自分のチェックで守る
const SURNAMES = '佐藤 鈴木 高橋 田中 伊藤 渡辺 渡邊 渡邉 山本 中村 小林 加藤 吉田 山田 佐々木 斎藤 斉藤 齋藤 齊藤 松本 井上 木村 清水 山崎 池田 橋本 阿部 石井 小川 前田 岡田 長谷川 藤田 後藤 近藤 村上 遠藤 青木 坂本 福田 太田 西村 藤井 金子 岡本 藤原 三浦 中川 中島 中嶋 松田 竹内 原田 和田 中山 石田 上田 森田 小島 柴田 酒井 工藤 横山 宮本 内田 高木 安藤 谷口 大野 丸山 今井 高田 藤本 武田 村田 杉山 増田 菅原 平野 大塚 小野 菊地 菊池 久保 松井 野口 佐野 松尾 野村 新井 木下 渡部 桜井 櫻井 松岡 菅野 岩崎 杉本 古川 熊谷 本田 五十嵐 荒木 市川 川村 小松 野田 服部 辻 永井 矢野 安田 樋口 中田 吉川 岩田 馬場 西田 川上 東海林 大橋 松下 島田 田村 田口 児玉 関口 水野 小池 荒井 吉村 山下 中野 山中 山内 西川 山口 福島 石川 千葉 宮崎 長野 秋田 上野 川口 小山 大西 福井 富山 岡山 大久保 小沢 小澤 星野 黒田 尾崎 川崎 片山 浜田 濱田 森本 堀 平田 菊川 本間 土屋 浅野 川島 八木 久保田 大島 岡崎 北村 石原 吉岡 内藤 松村 飯田 須藤 松原 栗原 広瀬 廣瀬 横田 堀内 河野 平井 早川 望月 永田 西山 白石 成田 河合 川田 大石 小西 村井 大川 荻野 菅 奥村 石橋 大沢 大澤 松永 田辺 田邊 田代 篠原 青山 辻本 堀江 三宅 松浦 小田 高野 宮田 片岡 高山 上村 植田 三上 井口 榎本 坂井 岡村 山根 岩本 桑原 根本 金井 関根 金田 大森 田島 稲垣 稲葉 飯塚 中尾 塚本 中井 大谷 土井 米田 飯島 小倉 小松原 野崎 吉野 萩原 荻原 沢田 澤田 相馬 石塚 高島 甲斐 徳永 黒木 西尾 浅井 河村 松崎 天野 及川 向井 藤川 大山 児島 下田 小原 永野 梅田 町田 平山 長田 長尾 宮下 宮川 高井 坂口 角田 江口 中西 高松 庄司 戸田 日高 神田 小泉 本多 奥田 安部 柳田 杉浦 岸本 川本 今村 津田 福本 村山 富田 高瀬 秋山 小笠原 大竹 大木 北川 川合 豊田 竹田 竹中 藤岡 藤沢 藤澤 三好 三木 手塚 伊東 真田 若林 猪股 梶原 須田 松野 笠原 氏家 新田 武藤 相沢 相澤 宇野 難波 二宮 平川 堀口 村松 織田 寺田 進藤 鎌田 榊原 黒川 倉田 柏木 長島 谷川 小谷 森下 横井 島村 安達 足立 植木 臼井 落合 門脇 城戸 久米 桐山 国分 越智 笹川 志村 瀬戸 高梨 滝沢 滝澤 竹村 千田 堤 栃木 中原 長沢 西岡 西野 野中 野々村 羽田 畠山 花田 浜口 原口 日野 平松 福原 古田 細川 堀田 牧野 水谷 溝口 三谷 南雲 宮沢 宮澤 武井 目黒 茂木 森川 森山 柳沢 山岸 山村 結城 湯浅 吉本 米山 若松 鷲尾'.split(' ');
// 地名や普通の言葉としてもよく使うもの。「さん」や下の名前が続くときだけ知らせる
const VAGUE = new Set('山口 福島 石川 千葉 宮崎 長野 秋田 上野 川口 小山 福井 富山 岡山 川崎 成田 神田 町田 梅田 高松 豊田 栃木 目黒 日野 羽田 中野 大塚 藤沢 小倉 吉野 青山 高山 平野 大島 岡崎 瀬戸 国分 足立 若松 大山 松山 大木 植木 本多 小松 市川 堀 辻 菅 堤 日高 新田 大川 戸田 熊谷 安部 落合 松原 野中 山中 山根 水谷 谷川 森川 森山 三木 三宅 下田 二宮 高島'.split(' '));
const FIRST = '太郎 花子 一郎 次郎 二郎 三郎 健太 翔太 大輔 健一 裕子 陽子 恵子 幸子 和子 洋子 久美子 由美子 真由美 直美 智子 明美 美咲 美穂 愛美 麻衣 彩香 沙織 香織 陽菜 結衣 美優 莉子 葵 蓮 陽翔 悠真 湊 大翔 拓也 達也 哲也 和也 直樹 秀樹 英樹 正樹 浩二 健二 誠一 雄一 裕太 亮太 駿 健太郎 慎太郎 隆史 博之 弘之 浩之 雅人 直人 由美 真理子 優子 京子 典子 順子 節子 千代子'.split(' ').filter(x => x.length > 1);
const HON = 'さん|様|さま|氏|くん|君|ちゃん|先生|部長|課長|係長|社長|店長|主任|先輩';
const GIVEN_END = '郎朗男夫雄介助樹輝也哉人斗太平子美香奈菜恵絵江代枝花華里理沙紗織乃音希紀貴明彰弘博宏浩和一二三真誠翔蓮陽大輔佑祐悠優結愛莉咲月海空葵凛翼健剛聡智拓卓学隆孝修豊勝実茂進之史志司治';
const N = '[0-9０-９]', D = '[-‐－−ー ]?';
const NAMECH = '一-龠々ァ-ヶーA-Za-zＡ-Ｚａ-ｚ0-9０-９&＆・';
const CORP = '株式会社|有限会社|合同会社|合資会社|㈱|㈲|\\(株\\)|（株）|\\(有\\)|（有）';
const sur = [...SURNAMES].sort((a, b) => b.length - a.length).join('|');

// 「昨日はさくら」のようなひらがなの並びから、助詞の後だけを取り出す
const lastPart = s => { const m = s.match(/^([ぁ-ん]*[はがをにでとのも])([ぁ-ん]{2,})$/); return s.length > 3 && m ? m[2] : s; };
// 「さん」が付いても名前ではない、仕事や家族の呼び方
const ROLE = /(看護師|美容師|理容師|薬剤師|保育士|介護士|栄養士|弁護士|税理士|運転手|歌手|選手|大家|妹|弟)$/;
// 見つけた文字のうち [何文字目から, 何文字] を個人情報とみなすか。null なら対象外
const PATTERNS = [
  ['メールアドレス', /[\w.+-]+@[\w-]+(\.[\w-]+)+/g],
  ['長い番号', new RegExp(`${N}{4}${D}${N}{4}${D}${N}{4}(${D}${N}{1,4})?`, 'g')],
  ['電話番号', new RegExp(`[0０]${N}{1,4}${D}${N}{1,4}${D}${N}{3,4}`, 'g'), m => { const n = m.replace(/[^0-9０-９]/g, '').length; return n === 10 || n === 11 ? [0, m.length] : null; }],
  ['郵便番号', new RegExp(`〒?${N}{3}[-‐－−]${N}{4}`, 'g')],
  ['住所', new RegExp(`[一-龠々ぁ-んァ-ヶ]{1,10}[市区町村][^\\s、。]{0,12}?${N}+(丁目|番地?|[-‐－−]${N}+)[^\\s、。]{0,8}`, 'g')],
  ['パスワードなど', /(パスワード|暗証番号|口座番号)\s*(は|[:：])\s*[^\s、。]+/g],
  // トーリ株式会社／ひまわり株式会社
  ['会社名', new RegExp(`([${NAMECH}]{1,20}|[ぁ-ん]{2,12})[ 　]?(${CORP})`, 'g'), (m, a) => { const p = lastPart(a); return [a.length - p.length, m.length - (a.length - p.length)]; }],
  // 株式会社トーリ／株式会社ひまわり
  ['会社名', new RegExp(`(${CORP})[ 　]?([${NAMECH}]{1,20}|[ぁ-ん]{2,8})`, 'g'), (m, a, b) => {
    const cut = /^[ぁ-ん]/.test(b) ? b.split(/[のはがをにでとへも]/)[0] : b; return cut.length < 2 && /^[ぁ-ん]/.test(b) ? null : [0, m.length - (b.length - cut.length)]; }],
  ['会社名', new RegExp(`[${NAMECH}]{2,15}(商事|物産|製作所|工務店|ホールディングス|コーポレーション)`, 'g')],
  ['名前', new RegExp(`(?:名前は|氏名は|氏名[:：]|名前[:：])[ 　]*([^\\s、。です]{2,12})`, 'g'), (m, a) => [m.length - a.length, a.length]],
  ['名前', /([一-龠々ァ-ヶー]{2,10})(と申します|といいます|と言います)/g, (m, a) => [0, a.length]],
  // 名字（＋下の名前）（＋さん、部長など）
  ['名前', new RegExp(`(${sur})([ 　]?(?:[一-龠々]{0,2}[${GIVEN_END}]))?(${HON})?`, 'g'), (m, s, g, h) => {
    if (s.length === 1 && !h) return null;
    if (VAGUE.has(s) && !h && !(g && g.trim().length > 1)) return null;
    if (g && g.trim().length === 1 && !h) return [0, s.length];
    return [0, m.length]; }],
  ['名前', new RegExp(`(${FIRST.join('|')})(${HON})?`, 'g')],
  ['名前', /([一-龠々]{1,4})(さん|様|氏|くん|君|ちゃん)/g, (m, a) => /[客皆母父兄姉奥嫁神者員長仕同模多異有娘屋赤諸王貴]$/.test(a) || /^(今日|昨日|明日|毎日)$/.test(a) || ROLE.test(a) ? null : [0, m.length]],
  ['名前', /([ァ-ヶー]{2,12}|[A-Za-z]{2,15})(さん|様|さま|氏|くん|君|ちゃん)/g, (m, a) => /^(サンタ|サポート|スタッフ|ママ|パパ|ユーザー|メーカー|オーナー|ゲスト)$/.test(a) ? null : [0, m.length]],
  ['名前', /([ぁ-ん]{2,8})(さん|ちゃん|くん)/g, (m, a) => {
    const p = lastPart(a);
    if (p.length > 4 || /(たく|みな|かあ|とう|じい|ばあ|にい|ねえ|おじ|おば|おく|むすめ|おまわり|おいしゃ|きゃく|やく|あか|お子|だれ|どちら|じょう|かな)$/.test(p)) return null;
    return [a.length - p.length, m.length - (a.length - p.length)]; }]
];
function findPrivate(text, skip) {
  let work = text; const hits = [];
  for (const [kind, re, part] of PATTERNS) {
    if (kind === skip) continue;
    work = work.replace(re, (m, ...a) => {
      const at = a.find(x => typeof x === 'number');
      const p = part ? part(m, ...a) : [0, m.length];
      if (!p) return m;
      const t = m.slice(p[0], p[0] + p[1]);
      hits.push({ kind, text: t, at: at + p[0] });
      return m.slice(0, p[0]) + '\u0000'.repeat(p[1]) + m.slice(p[0] + p[1]);
    });
  }
  return hits.sort((a, b) => a.at - b.at);
}
// 置きかえる言葉。同じ人は同じ文字、別の人は B、C と変える
function maskWord(hit, names, text) {
  if (hit.kind === '会社名') return '〇〇社';
  if (hit.kind !== '名前') return `（${hit.kind}）`;
  const h = (hit.text.match(new RegExp(`(${HON})$`)) || [''])[0];
  const base = hit.text.slice(0, hit.text.length - h.length) || hit.text;
  const known = Object.keys(names).find(k => k === base || (k.length > 1 && base.startsWith(k)) || (base.length > 1 && k.startsWith(base)));
  const letter = known ? names[known] : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c => !Object.values(names).includes(c) && !new RegExp(`${c}(${HON})`).test(text)) || 'A';
  return { word: letter + (h || 'さん'), base, letter };
}
