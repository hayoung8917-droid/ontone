/* 온톤 on-tone · 과제용 HTML 프로토타입
   화면 이동: #이름 (예: #home, #pouch). 기록은 이 브라우저의 localStorage에만 저장돼요. */
{
'use strict';
const D = window.ONTONE_DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const col = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#cccccc');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- 데이터 ---------- */
const TONES = {}; D.tones.forEach(t => (TONES[t.id] = t));
const PRODUCTS = {}; D.products.forEach(p => (PRODUCTS[p.id] = p));
const SHADES = {}; D.shades.forEach(s => (SHADES[s.id] = s));
const BY_P = {}; D.shades.forEach(s => (BY_P[s.p] = BY_P[s.p] || []).push(s));
const BRANDS = [...new Set(D.products.map(p => p.brand))];
const SEASONS = [...new Set(D.tones.map(t => t.season))];

const CHARS = [
  { id: 'long', name: '긴 생머리', img: 'assets/characters/long.png' },
  { id: 'bob', name: '주근깨 단발', img: 'assets/characters/bob.png' },
  { id: 'waves', name: '긴 웨이브', img: 'assets/characters/waves.png' },
  { id: 'bun', name: '똥머리', img: 'assets/characters/bun.png' }
];
const CHAR = id => CHARS.find(c => c.id === id) || CHARS[2];
const MOODS = [
  { id: 'fresh', name: '화사하고 생기 있는', en: 'fresh', tones: ['PL', 'PT'] },
  { id: 'clear', name: '맑고 청순한', en: 'clear', tones: ['SL', 'SC'] },
  { id: 'calm', name: '차분하고 부드러운', en: 'calm', tones: ['SM', 'AM'] },
  { id: 'deep', name: '따뜻하고 깊은', en: 'deep', tones: ['AT', 'AD'] },
  { id: 'vivid', name: '선명하고 화려한', en: 'vivid', tones: ['PB', 'WB'] },
  { id: 'chic', name: '시크하고 강렬한', en: 'chic', tones: ['WC', 'WD'] }
];
const BOARDS = [
  { id: 'today', name: '오늘의 톤', ph: '오늘 어떤 조합으로 화장했는지 자랑해 주세요.' },
  { id: 'tip', name: '꿀팁', ph: '초보에게 도움이 된 바르는 방법이나 정리 팁을 알려 주세요.' },
  { id: 'qna', name: '초보 Q&A', ph: '궁금한 점을 편하게 물어보세요.' }
];
const MAIN_CATS = ['팔레트', '블러셔', '립'];
const EXTRA_CATS = ['애교살 펜슬', '립펜슬']; // 1.4: 파우치에 있을 때만 레시피에 더해져요
const CATS = MAIN_CATS.concat(EXTRA_CATS);
const CAT_PART = { '팔레트': '눈', '블러셔': '볼', '립': '입술', '애교살 펜슬': '애교살', '립펜슬': '입술 라인' };
const CAT_ICON = { '팔레트': 'palette', '블러셔': 'blush', '립': 'tube', '애교살 펜슬': 'aegyo', '립펜슬': 'lippencil' };
const HERO_ICON = { '팔레트': 'palette', '블러셔': 'shadow', '립': 'lipstick', '애교살 펜슬': 'aegyo', '립펜슬': 'lippencil' };
const ICON_FILE = { palette: 'palette', blush: 'blush', pot: 'shadow', tube: 'tube', aegyo: 'aegyo', lippencil: 'lippencil' };
const STATUS = { assessed: '톤 분류 완료', provisional: '잠정 분류', review: '톤 보류', modifier: '믹싱용', user: '내가 고른 톤', unclassified: '미분류' };
const LABEL = { primary: ['딱 맞아요', 'mint'], secondary: ['잘 어울려요', 'pink'], similar: ['비슷해요', 'white'], alt: ['대체 추천', 'muted'] };
// 1.6: 레시피 카드 첫 배지를 '대표톤 일치'·'보조톤 일치'로, 바로 옆에 대표톤·보조톤을 나란히 보여줘요
function matchText(type, target) {
  if (type === 'primary') return '대표톤 일치';
  if (type === 'secondary') return '보조톤 일치';
  if (type === 'similar') return TONES[target] ? `같은 ${TONES[target].undertone}톤 계열` : '비슷해요';
  return '대체 추천';
}
const toneTag = (id, tag, hit) => (id && TONES[id] ? `<span class="chip tone tiny tone-tag ${hit ? 'hit' : ''}" style="${toneVars(id)}"><small>${tag}</small>${esc(TONES[id].name)}</span>` : '');
const tonePair = (sh, type) => toneTag(sh.t1, '대표톤', type === 'primary') + toneTag(sh.t2, '보조톤', type === 'secondary');
const CAT_PICON = { '팔레트': 'palette', '블러셔': 'blush', '립': 'tube', '애교살 펜슬': 'aegyo', '립펜슬': 'lippencil' };
const CAT_DEF_COLOR = { '팔레트': ['#E9C3B5', '#C99786', '#8F6658'], '블러셔': ['#EFA3A0'], '립': ['#D9737A'], '애교살 펜슬': ['#F1D6C8'], '립펜슬': ['#B76E6E'] };
const PAO = p => (p.id === 'lil' || p.cat === '립' || EXTRA_CATS.includes(p.cat) ? 12 : 24);

/* ---------- 날짜 (기기 현지 날짜 기준) ---------- */
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const validYmd = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
function addMonths(s, n) {
  const d = parseYmd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return ymd(d);
}
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dday = s => Math.round((parseYmd(s) - parseYmd(today())) / 864e5);
const fmt = s => s ? s.replace(/-/g, '.') : '-';
function ago(ts) {
  const m = Math.floor((Date.now() - ts) / 6e4);
  if (m < 1) return '방금'; if (m < 60) return m + '분 전';
  const h = Math.floor(m / 60); if (h < 24) return h + '시간 전';
  const d = Math.floor(h / 24); if (d < 7) return d + '일 전';
  return fmt(ymd(new Date(ts)));
}
const hasJong = w => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0; };
const josa = (w, a, b) => w + (hasJong(w) ? a : b);
const ro = w => { const c = String(w).charCodeAt(String(w).length - 1); const j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j === 0 || j === 8 ? '로' : '으로'); };

/* ---------- 저장소 ---------- */
const KEY = 'ontone.v1';
const fresh = () => ({ v: 1, custom: { products: [], shades: [] }, onboarded: false, profile: { nickname: '', characterId: 'waves', toneId: null }, pouch: [], samplePouch: null, saved: [], posts: [], likes: [], settings: { expiryBanner: true, sampleMode: false }, today: null, lastRecipe: null, seeded: false });
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!S || S.v !== 1) S = fresh();
else { const f = fresh(); S = Object.assign(f, S, { profile: Object.assign(f.profile, S.profile), settings: Object.assign(f.settings, S.settings) }); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경: 화면 안에서만 유지 */ } };
/* 1.5: DB에 없는 제품을 직접 입력해 파우치에 넣어요. 이 기기에만 저장돼요. */
if (!S.custom || !Array.isArray(S.custom.products)) S.custom = { products: [], shades: [] };
function registerCustom() {
  S.custom.products.forEach(p => { PRODUCTS[p.id] = p; });
  S.custom.shades.forEach(s => { SHADES[s.id] = s; if (!BY_P[s.p]) BY_P[s.p] = []; if (!BY_P[s.p].includes(s)) BY_P[s.p].push(s); });
}
registerCustom();

const ui = {};

/* ---------- 파우치 ---------- */
const SAMPLE = [['cli:04', 12], ['cli:01', 300], ['wak:01', 480], ['lil:02', 5], ['nam:베이글', 210], ['sun:11', 400], ['alt:03', 150], ['alt:10', -3], ['glow:19', 90], ['col:08', 250]];
function makeSamplePouch() {
  const t = today();
  return SAMPLE.filter(([id]) => SHADES[id]).map(([id, left], i) => {
    const p = PRODUCTS[SHADES[id].p], pao = PAO(p), exp = addDays(t, left);
    return { id: 'sample-' + i, shadeId: id, openedAt: addMonths(exp, -pao), expiresAt: exp, pao, addedAt: Date.now() - i * 864e5, source: 'sample' };
  });
}
function pouch() {
  if (S.settings.sampleMode) { if (!S.samplePouch) { S.samplePouch = makeSamplePouch(); save(); } return S.samplePouch; }
  return S.pouch;
}
const pouchItems = () => pouch().map(it => ({ it, sh: SHADES[it.shadeId] })).filter(x => x.sh);

/* ---------- 추천 규칙 ---------- */
function toneSim(sh, target) {
  if (sh.t1 === target) return { score: 3, type: 'primary' };
  if (sh.t2 === target) return { score: 2, type: 'secondary' };
  const T = TONES[target], A = TONES[sh.t1], B = sh.t2 ? TONES[sh.t2] : null;
  let s = 0;
  if (A) { if (A.undertone === T.undertone) s += 1; if (A.subtype === T.subtype) s += 0.5; if (A.season === T.season) s += 0.25; }
  if (B) { if (B.undertone === T.undertone) s += 0.3; if (B.subtype === T.subtype) s += 0.2; }
  return { score: s, type: s >= 1.25 ? 'similar' : 'alt' };
}
function moodTarget(moodId) {
  const m = MOODS.find(x => x.id === moodId); if (!m) return null;
  const my = S.profile.toneId && TONES[S.profile.toneId];
  if (my) { const hit = m.tones.find(t => TONES[t].undertone === my.undertone); if (hit) return hit; }
  return m.tones[0];
}
function buildRecipe(target, source) {
  const items = []; let expired = 0, held = 0, unc = 0;
  for (const cat of CATS) {
    let best = null;
    for (const { it, sh } of pouchItems()) {
      const p = PRODUCTS[sh.p]; if (p.cat !== cat) continue;
      const d = dday(it.expiresAt);
      if (d < 0) { expired++; continue; }
      if (sh.st === 'unclassified' || !TONES[sh.t1]) { unc++; continue; }
      if (sh.st === 'review' || sh.st === 'modifier') { held++; continue; }
      const m = toneSim(sh, target);
      const score = m.score - (sh.st === 'provisional' || sh.st === 'user' ? 0.3 : 0) + (d <= 30 ? 0.5 : 0);
      if (!best || score > best.score || (score === best.score && d < best.d)) best = { it, sh, m, score, d };
    }
    if (!best && EXTRA_CATS.includes(cat)) continue; // 펜슬은 있을 때만 추가
    items.push(best ? { cat, pouchId: best.it.id, shadeId: best.sh.id, type: best.m.type, d: best.d } : { cat, empty: true });
  }
  return { id: null, target, source, items, expired, held, unc, createdAt: Date.now() };
}
function refsFor(target, cat) {
  return D.shades.filter(s => s.t1 === target && s.st === 'assessed' && PRODUCTS[s.p].cat === cat).slice(0, 2);
}
const HOW = {
  '팔레트': {
    '라이트': ['가장 밝은 베이스 색을 눈두덩 전체에 넓게 펴 발라요.', '중간 색은 쌍꺼풀 라인 정도까지만 얇게 올려요.', '펄이 있다면 눈 중앙에 톡 얹어 맑게 마무리해요.'],
    '트루': ['베이스 색을 눈두덩 전체에 깔아 피부 톤을 정리해요.', '메인 색을 눈두덩 절반까지 그라데이션해요.', '가장 진한 색은 눈꼬리에만 살짝 더해 또렷하게 해요.'],
    '브라이트': ['밝은 색으로 눈두덩을 깨끗하게 정리해요.', '선명한 포인트 색은 눈꼬리 3분의 1에만 올려요.', '같은 색을 아래 눈꼬리에 살짝 이어 주면 더 또렷해요.'],
    '뮤트': ['중간 톤 음영 색을 브러시로 넓게, 경계 없이 블렌딩해요.', '펄보다는 매트한 색 위주로 차분하게 쌓아요.', '진한 색은 속눈썹 라인에 아이라인처럼 얇게만 써요.'],
    '딥': ['음영 색을 눈두덩 절반 이상 넓게 펴 발라 깊이를 만들어요.', '가장 진한 색으로 속눈썹 사이를 메워 눈매를 잡아요.', '밝은 색은 눈 앞머리에 살짝 찍어 답답하지 않게 해요.']
  },
  '블러셔': {
    '라이트': ['브러시에 묻힌 뒤 손등에 한 번 털어 양을 줄여요.', '광대 위쪽에 넓고 연하게 쓸어 줘요.'],
    '트루': ['웃을 때 올라오는 볼 가운데에서 시작해요.', '광대 방향으로 둥글게 펴 발라 생기를 더해요.'],
    '브라이트': ['볼 가운데에 아주 조금만 콕 올려요.', '경계를 손가락이나 빈 브러시로 풀어 선명한 생기만 남겨요.'],
    '뮤트': ['광대 아래에서 귀 쪽으로 사선으로 넓게 펴요.', '음영처럼 차분하게, 여러 번 얇게 겹쳐요.'],
    '딥': ['광대 바깥쪽에서 안쪽으로 얇게 여러 번 겹쳐 발라요.', '마지막에 경계를 풀어 윤곽이 자연스럽게 보이게 해요.']
  },
  '립': {
    '라이트': ['입술 안쪽에만 바르고 바깥쪽으로 톡톡 펴 맑게 표현해요.', '각질이 보이면 립밤을 먼저 얇게 발라 주세요.'],
    '트루': ['입술 전체에 얇게 한 번 바르고, 가운데에만 한 번 더 올려요.', '위아래 입술을 가볍게 맞대어 고르게 펴요.'],
    '브라이트': ['입술 전체를 꽉 채워 선명하게 발라요.', '윤곽이 번지면 면봉으로 깔끔하게 정리해요.'],
    '뮤트': ['한 번 바른 뒤 티슈로 살짝 눌러 블러처럼 표현해요.', '안쪽에 한 번 더 올려 은은한 그라데이션을 만들어요.'],
    '딥': ['입술 라인을 먼저 따라 그린 뒤 안쪽을 채워요.', '너무 진하면 바깥쪽은 손가락으로 풀어 부드럽게 해요.']
  },
  '애교살 펜슬': {
    '라이트': ['웃을 때 볼록해지는 애교살 가운데에 짧게 그어요.', '손가락으로 톡톡 두드려 경계를 풀면 맑고 도톰해 보여요.'],
    '트루': ['애교살 전체에 얇게 그은 뒤 손가락으로 펴 발라요.', '눈 앞머리 쪽에 한 번 더 찍어 생기를 더해요.'],
    '브라이트': ['애교살 가운데에만 짧게 올려 밝게 강조해요.', '번지지 않게 면봉으로 아래 경계만 깔끔하게 정리해요.'],
    '뮤트': ['애교살 아래 그림자 라인을 아주 얇게 그어요.', '경계를 손가락으로 길게 풀어 자연스러운 음영처럼 만들어요.'],
    '딥': ['애교살 아래 그림자를 눈꼬리 쪽부터 얇게 그어요.', '안쪽으로 갈수록 힘을 빼고 펴 발라 깊이만 남겨요.']
  },
  '립펜슬': {
    '라이트': ['입술 산과 아랫입술 가운데 라인만 가볍게 따라 그려요.', '안쪽은 립을 바르고 경계를 손가락으로 풀어 맑게 표현해요.'],
    '트루': ['입술 라인을 따라 얇게 그린 뒤 안쪽으로 살짝 채워요.', '그 위에 립을 덧발라 지속력을 높여요.'],
    '브라이트': ['입술 라인을 또렷하게 그려 모양을 잡아요.', '선명한 립을 안쪽에 채워 경계가 깔끔하게 보이게 해요.'],
    '뮤트': ['입술 라인을 그린 뒤 면봉으로 안쪽으로 블렌딩해요.', '립을 얇게 덧발라 블러처럼 부드럽게 마무리해요.'],
    '딥': ['입꼬리와 입술 라인을 먼저 그려 깊이를 잡아요.', '안쪽은 립으로 채우고 경계를 살짝 풀어 자연스럽게 해요.']
  }
};
function howSteps(cat, target, sh) {
  const st = (HOW[cat][TONES[target].subtype] || HOW[cat]['트루']).slice();
  if (sh && sh.p === 'lil') st[0] = '손가락에 조금 덜어 볼에 톡톡 두드려 발라요.';
  return st;
}
function tipText(x, sh, target) {
  const T = TONES[target], A = TONES[sh.t1], out = [];
  if (x.type === 'primary') out.push(`${T.name}에 딱 맞는 색이에요. 평소 양대로 발라도 좋아요.`);
  else if (x.type === 'secondary') out.push(`${T.name}에도 잘 어울리는 색이에요. 처음엔 얇게 올리고 조금씩 더해 보세요.`);
  else if (x.type === 'similar') out.push(`같은 ${T.undertone}톤 계열이라 무난해요. 얇게 펴 바르면 더 자연스러워요.`);
  else if (A && A.undertone !== T.undertone) out.push(A.undertone === '웜' ? '웜 계열 색이라 오늘 톤에선 살짝 튈 수 있어요. 아주 얇게 바르거나 핑크·모브 계열과 섞어 보세요.' : '쿨 계열 색이라 오늘 톤에선 창백해 보일 수 있어요. 얇게 바르고 코럴·피치 계열을 살짝 겹쳐 보세요.');
  else out.push('밝기나 선명도에 차이가 있어요. 밝은 톤이면 양을 줄이고, 깊은 톤이면 여러 번 겹쳐 맞춰 보세요.');
  if (sh.st === 'provisional') out.push('잠정 분류된 색이라 손등에 먼저 발라 보고 써 주세요.');
  if (sh.st === 'user') out.push('직접 입력한 제품이라 내가 고른 톤으로 추천했어요.');
  if (x.d != null && x.d >= 0 && x.d <= 30) out.push(`유통기한이 ${x.d === 0 ? '오늘까지라' : x.d + '일 남아'} 먼저 쓰면 좋아요.`);
  return out.join(' ');
}

/* ---------- 3D 아이콘에 색 입히기 (캔버스) ---------- */
const tintCache = new Map(), imgCache = new Map();
function loadImg(src) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return imgCache.get(src);
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function tint(icon, colors) {
  const key = icon + '|' + colors.join(',');
  if (tintCache.has(key)) return tintCache.get(key);
  const src = `assets/icons/${icon}.png`;
  const job = loadImg(src).then(img => {
    const W = img.naturalWidth, H = img.naturalHeight, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    const im = cx.getImageData(0, 0, W, H), a = im.data, mask = new Uint8Array(W * H);
    let sum = 0, n = 0;
    for (let i = 0, j = 0; i < a.length; i += 4, j++) {
      if (a[i + 3] < 8) continue;
      const r = a[i], g = a[i + 1], b = a[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
      if (c / 255 < 0.12) continue;
      let h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; h *= 60; if (h < 0) h += 360;
      if (h >= 290 || h <= 20) { mask[j] = 1; sum += 0.2126 * r + 0.7152 * g + 0.0722 * b; n++; }
    }
    if (!n) return src;
    const mean = sum / n, cs = colors.map(rgb);
    for (let i = 0, j = 0; i < a.length; i += 4, j++) {
      if (!mask[j]) continue;
      const c = cs.length > 1 && (j % W) > W * 0.53 ? cs[1] : cs[0];
      const f = (0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]) / mean;
      for (let k = 0; k < 3; k++) { const v = f <= 1 ? c[k] * f : c[k] + (255 - c[k]) * Math.min(1, (f - 1) * 1.6); a[i + k] = v < 0 ? 0 : v > 255 ? 255 : v; }
    }
    cx.putImageData(im, 0, 0);
    return cv.toDataURL('image/png');
  }).catch(() => src);
  tintCache.set(key, job);
  return job;
}
function applyTints(root) {
  for (const el of $$('img[data-tint]', root)) {
    const [icon, cs] = el.dataset.tint.split('|'); el.removeAttribute('data-tint');
    tint(icon, cs.split(',')).then(u => { if (el.isConnected) el.src = u; });
  }
}
function tintImg(sh, cls = '', heroCat = null) {
  const p = PRODUCTS[sh.p];
  const icon = heroCat ? HERO_ICON[heroCat] : ICON_FILE[p.icon];
  const cs = (p.cat === '팔레트' ? [sh.c[1] || sh.c[0], sh.c[2] || sh.c[0]] : [sh.c[0]]).map(col);
  return `<img class="${cls}" src="assets/icons/${icon}.png" data-tint="${icon}|${cs.join(',')}" alt="${esc(p.cat)} 아이콘">`;
}

/* ---------- 작은 UI 조각 ---------- */
const SV = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  back: SV('<path d="M15 5l-7 7 7 7"/>', 2.4), close: SV('<path d="M6 6l12 12M18 6 6 18"/>', 2.2),
  plus: SV('<path d="M12 5v14M5 12h14"/>', 2.6), chev: SV('<path d="M9 5l7 7-7 7"/>', 2.2),
  arrow: SV('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.4), search: SV('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', 2.2),
  heart: SV('<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>', 2),
  heartF: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/></svg>',
  cmt: SV('<path d="M20 15.5a2 2 0 0 1-2 2H8l-4 3.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>', 2),
  camera: SV('<path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>', 2),
  check: SV('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 3), trash: SV('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', 2),
  edit: SV('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 2.2), sort: SV('<path d="M7 5v14M4 16l3 3 3-3M17 19V5M14 8l3-3 3 3"/>', 2)
};
const toneVars = id => { const t = TONES[id]; return t ? `--tb:${col(t.bg)};--tc:${id === 'WD' ? '#fff' : '#000'};--mk:${col(t.mk)}` : ''; };
const toneChip = (id, cls = '') => (id && TONES[id] ? `<span class="chip tone ${cls}" style="${toneVars(id)}">${esc(TONES[id].name)}</span>` : '');
const shadeName = s => (s.no ? `${s.no} ${s.name}` : s.name);
const dots = sh => `<span class="dots" aria-hidden="true">${sh.c.map(c => `<i class="dot" style="background:${col(c)}"></i>`).join('')}</span>`;
function swatch(sh) {
  if (PRODUCTS[sh.p].cat === '팔레트') { const c = sh.c.concat(sh.c).slice(0, 4); return `<span class="pal-sw" aria-hidden="true">${c.map(x => `<i style="background:${col(x)}"></i>`).join('')}</span>`; }
  return `<span class="sw" aria-hidden="true" style="background:${col(sh.c[0])}"></span>`;
}
function ddayBadge(exp) {
  const d = dday(exp);
  if (d < 0) return '<span class="dday over">기한 지남</span>';
  return `<span class="dday ${d <= 7 ? 'urgent' : d <= 30 ? 'soon' : ''}">D-${d === 0 ? 'DAY' : d}</span>`;
}
const statusChip = (sh, cls = 'white') => (sh.st !== 'assessed' ? `<span class="chip tiny ${cls}">${STATUS[sh.st]}</span>` : '');
const topBar = (title, opts = {}) => `<div class="top ${opts.cls || ''}"><button class="icon-btn" data-back aria-label="뒤로">${opts.close ? IC.close : IC.back}</button><div class="t">${esc(title)}</div>${opts.right || ''}</div>`;

let toastT;
function toast(msg, icon) {
  const t = $('#toast');
  t.className = 'toast' + (icon ? '' : ' no-ic');
  t.innerHTML = (icon ? `<img src="assets/icons/${icon}.png" alt="">` : '') + `<span>${esc(msg)}</span>`;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2300);
}
let sheetOk = null;
function sheet(o, onOk) {
  sheetOk = onOk;
  $('#sheet').innerHTML = `<div class="sheet-bg" data-sheet-close></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shT"><div class="grab"></div><h2 id="shT">${esc(o.title)}</h2><p>${esc(o.body)}</p><div class="btns" style="margin-top:32px"><button class="btn sub" data-sheet-close>${esc(o.cancel || '취소')}</button><button class="btn" data-sheet-ok>${esc(o.ok)}</button></div></div>`;
  const b = $('[data-sheet-ok]'); if (b) b.focus();
}
const closeSheet = () => { $('#sheet').innerHTML = ''; sheetOk = null; };

/* ---------- 커뮤니티 예시 글 ---------- */
function recipeSnap(target, ids) {
  return { target, source: { mode: 'tone' }, items: MAIN_CATS.map(cat => { const id = ids.find(x => SHADES[x] && PRODUCTS[SHADES[x].p].cat === cat); return id ? { cat, shadeId: id, type: toneSim(SHADES[id], target).type } : { cat, empty: true }; }) };
}
function seedPosts() {
  const now = Date.now(), H = 36e5;
  const mk = (board, nick, charId, tone, title, body, h, likes, recipe, comments) => ({
    id: uid() + Math.random().toString(36).slice(2, 4), board, author: { nick, charId, tone }, title, body, recipe: recipe || null, createdAt: now - h * H, baseLikes: likes,
    comments: (comments || []).map(([n, c, b, hh]) => ({ id: uid(), nick: n, charId: c, body: b, createdAt: now - hh * H })), sample: true
  });
  return [
    mk('today', '말랑복숭아', 'bun', 'PL', '봄 라이트 데일리 성공했어요', '파우치에 있던 웨이크메이크 바닐라 블러링이랑 릴리바이레드 청초빔으로 맞춰 봤어요. 처음으로 볼이 둥둥 떠 보이지 않아서 기분 좋아요!', 2, 24, recipeSnap('PL', ['wak:01', 'lil:01', 'alt:10']), [['쿨톤초보', 'long', '청초빔 저도 있는데 이렇게 써 봐야겠어요', 1]]),
    mk('today', '쿨톤초보', 'long', 'SL', '여름 라이트로 10분 출근 화장', '핑크 페어링 밝은 색만 눈두덩에 넓게 바르고 순수빔 톡톡, 립은 딸기기니로 마무리했어요. 바쁜 아침엔 이 정도면 충분해요.', 9, 31, recipeSnap('SL', ['cli:04', 'lil:02', 'glow:01'])),
    mk('today', '가을뮤트러버', 'waves', 'AM', '차분한 무드 데이', '오늘은 회의가 있어서 코랄 스튜디오랑 베이글 블러셔로 차분하게 갔어요. 립은 밀크 카라멜!', 27, 18, recipeSnap('AM', ['cli:01', 'nam:베이글', 'alt:01'])),
    mk('tip', '블셔조절실패왕', 'bob', 'SM', '블러셔는 손등에 한 번 털고 바르기', '브러시에 묻힌 그대로 볼에 가면 동그랗게 진하게 남아요. 손등에 한 번 털고 광대 위에 넓게 쓸어 주면 초보도 자연스러워요.', 5, 42),
    mk('tip', '말랑복숭아', 'bun', 'PL', '팔레트 색을 다 안 써도 괜찮아요', '밝은 베이스 색 하나와 중간 색 하나만 써도 충분히 예뻐요. 진한 색은 눈꼬리에 아주 조금만 쓰면 실패가 줄어요.', 30, 37),
    mk('tip', '틴트요정', 'long', 'SC', '틴트 경계는 면봉으로 풀어요', '입술 안쪽에 바르고 면봉으로 바깥쪽을 살살 문지르면 그라데이션이 쉬워요. 휴지보다 훨씬 깔끔해요.', 50, 29),
    mk('qna', '화장일주일차', 'waves', null, '웜톤인데 쿨 핑크 립을 쓰면 이상할까요?', '선물 받은 쿨 핑크 틴트가 있는데 바르면 얼굴이 좀 떠 보여요. 버리기는 아까운데 방법이 있을까요?', 4, 8, null, [['가을뮤트러버', 'waves', '코럴이나 피치 립을 위에 살짝 겹치면 덜 떠 보여요!', 3], ['쿨톤초보', 'long', '아주 얇게 바르고 티슈로 한 번 눌러 주는 것도 추천해요', 2]]),
    mk('qna', '첫파우치', 'bob', 'SL', '개봉일 꼭 기록해야 하나요?', '화장품을 언제 뜯었는지 기억이 안 나요. 대충 넣어도 될까요?', 20, 12, null, [['말랑복숭아', 'bun', '기억이 안 나면 대략적인 날짜로 넣어도 괜찮아요. 온톤이 D-day로 알려 줘서 편해요!', 18]])
  ];
}

/* ---------- 화면들 ---------- */
function vIntro() {
  return { foot: 2, html: `
  <div class="blob"></div>
  <div class="top clear"><img class="logo" src="assets/logo/horizontal.png" alt="on tone"></div>
  <div class="hero-ill" aria-hidden="true">
    <img class="float" src="assets/icons/pouch.png" style="width:172px;left:50%;top:62px;margin-left:-86px" alt="">
    <img class="float" src="assets/icons/palette.png" style="width:98px;left:22px;top:18px;animation-delay:-1s" alt="">
    <img class="float" src="assets/icons/lipstick.png" style="width:86px;right:30px;top:12px;animation-delay:-2s" alt="">
    <img class="float" src="assets/icons/blush.png" style="width:92px;right:34px;bottom:8px;animation-delay:-.5s" alt="">
    <img class="float" src="assets/icons/hourglass.png" style="width:72px;left:38px;bottom:16px;animation-delay:-1.5s" alt="">
  </div>
  <div class="pad">
    <h1>가진 화장품으로<br>오늘의 톤 맞추기</h1>
    <p class="sub" style="margin-top:20px">새로 사지 않아도 괜찮아요. 내 파우치 속 섀도·블러셔·립으로 퍼스널컬러와 무드에 맞는 조합을 찾아 드려요.</p>
    <div class="points" style="margin-top:36px">
      <div class="p"><img src="assets/icons/pouch.png" alt=""><div><b>내 파우치 등록</b><span>사진 글자 인식 또는 브랜드·제품·호수 선택</span></div></div>
      <div class="p"><img src="assets/icons/toggle.png" alt=""><div><b>오늘의 on-tone</b><span>퍼스널컬러·무드에 맞는 눈·볼·입술 조합</span></div></div>
      <div class="p"><img src="assets/icons/hourglass.png" alt=""><div><b>유통기한 D-day</b><span>개봉일만 넣으면 남은 기간을 알려 줘요</span></div></div>
    </div>
  </div>
  <div class="foot"><button class="btn" data-go="profile">시작하기</button><button class="btn ghost" data-act="try-sample">샘플 파우치로 바로 둘러보기</button></div>` };
}

function profileForm(mode) {
  const onboard = mode === 'onboard';
  if (!onboard && lastRoute !== 'edit-profile') ui.draft = null; // 프로필 수정에 새로 들어오면 저장된 값에서 시작
  const d = ui.draft || (ui.draft = { nickname: S.profile.nickname, characterId: S.profile.characterId || 'waves', toneId: S.profile.toneId });
  return { foot: 1, html: `
  ${topBar(onboard ? '프로필 만들기' : '프로필 수정')}
  <div class="pad gap-l">
    ${onboard ? '<div class="steps-dots" aria-label="2단계 중 1단계"><i class="on"></i><i></i></div>' : ''}
    <h1>${onboard ? '반가워요!<br>뭐라고 불러 드릴까요?' : '닉네임과 캐릭터를<br>바꿀 수 있어요'}</h1>
    <label class="field"><span>닉네임 (최대 10자)</span><input class="input" id="nick" maxlength="10" placeholder="예: 용용" value="${esc(d.nickname)}" autocomplete="off" data-in="nick"></label>
    <div><h2>나를 닮은 캐릭터를 골라 주세요</h2><p class="sub sm" style="margin-top:8px">홈 화면 가운데에서 매일 나를 대신해요.</p></div>
    <div class="chars" role="radiogroup" aria-label="캐릭터">
      ${CHARS.map((c, i) => `<button class="char-opt ${d.characterId === c.id ? 'on' : ''}" role="radio" aria-checked="${d.characterId === c.id}" aria-label="캐릭터 ${i + 1}" data-act="pick-char" data-id="${c.id}"><span class="check">${IC.check}</span><img src="${c.img}" alt=""></button>`).join('')}
    </div>
    ${onboard ? '' : `<div><h2>내 퍼스널컬러를 골라 주세요</h2><p class="sub sm" style="margin-top:8px">저장하면 마이페이지 프로필과 오늘의 조합 추천에 반영돼요.</p></div>
    <div>${toneGrid(d.toneId, 'pick-ptone')}</div>
    <div id="toneGuide">${guideBox(d.toneId)}</div>`}
  </div>
  <div class="foot"><button class="btn" data-act="profile-save" data-mode="${mode}">${onboard ? '다음' : '저장하기'}</button></div>` };
}
const vProfile = () => profileForm('onboard');
const vEditProfile = () => profileForm('edit');

function vTone() {
  const onboard = !S.onboarded;
  if (ui.toneDraft === undefined) ui.toneDraft = S.profile.toneId;
  const sel = ui.toneDraft;
  return { foot: onboard ? 2 : 1, html: `
  ${topBar(onboard ? '퍼스널컬러' : '퍼스널컬러 다시 고르기')}
  <div class="pad">
    ${onboard ? '<div class="steps-dots" style="margin:8px 0 20px" aria-label="2단계 중 2단계"><i></i><i class="on"></i></div>' : ''}
    <h1>내 퍼스널컬러를<br>골라 주세요</h1>
    <p class="sub" style="margin-top:16px">진단받은 톤이 있다면 골라 주세요. 오늘의 조합을 추천하는 기준이 돼요.</p>
    <div style="margin-top:40px">${toneGrid(sel, 'pick-tone')}</div>
    <div id="toneGuide" style="margin-top:36px">${guideBox(sel)}</div>
    <button class="btn sub" data-go="check" style="margin-top:24px">잘 모르겠어요 · 간단 셀프 체크</button>
  </div>
  <div class="foot"><button class="btn" data-act="tone-done">${onboard ? '온톤 시작하기' : '이 톤으로 바꾸기'}</button>${onboard ? '<button class="btn ghost" data-act="tone-skip">나중에 정할게요</button>' : ''}</div>` };
}
const toneGrid = (sel, act) => SEASONS.map(se => `<div class="season"><h3>${esc(se)}톤</h3><div class="tones">${D.tones.filter(t => t.season === se).map(t => toneOpt(t, sel === t.id, act)).join('')}</div></div>`).join('');
const toneOpt = (t, on, act) => `<button class="tone-opt ${on ? 'on' : ''}" style="${toneVars(t.id)}" data-act="${act}" data-id="${t.id}" aria-pressed="${on}" aria-label="${esc(t.name)}"><span class="check">${IC.check}</span><i class="sw"></i>${esc(t.subtype)}</button>`;
function guideBox(id) {
  const t = TONES[id];
  if (!t) return '<div class="notice gray">톤을 누르면 특징을 볼 수 있어요.</div>';
  return `<div class="guide-box" style="${toneVars(id)}"><div class="card-h"><b class="grow" style="font-size:18px">${esc(t.name)}</b><span class="en" style="font-size:14px;opacity:.75">${esc(t.en)}</span></div><p>${esc(t.guide)}</p></div>`;
}

const QUIZ = [
  { id: 'vein', q: '손목 안쪽 혈관은 어떤 색에 가까워요?', a: [['초록빛', 'w'], ['파란·보랏빛', 'c'], ['잘 모르겠어요', '']] },
  { id: 'metal', q: '더 잘 어울린다는 말을 듣는 액세서리는?', a: [['골드', 'w'], ['실버', 'c'], ['둘 다 비슷해요', '']] },
  { id: 'sun', q: '햇볕을 오래 쬐면 피부는 어떻게 돼요?', a: [['금방 갈색으로 타요', 'w'], ['붉어지고 잘 안 타요', 'c'], ['잘 모르겠어요', '']] },
  { id: 'mood', q: '주변에서 잘 어울린다고 하는 색 느낌은?', a: [['밝고 맑은', 'light'], ['선명하고 쨍한', 'bright'], ['부드럽고 차분한', 'mute'], ['깊고 진한', 'deep']] }
];
const QMAP = { w: { light: 'PL', bright: 'PB', mute: 'AM', deep: 'AD' }, c: { light: 'SL', bright: 'WB', mute: 'SM', deep: 'WD' } };
function quizResult() {
  const a = ui.quiz || {}; if (!a.mood) return null;
  let w = 0, c = 0; ['vein', 'metal', 'sun'].forEach(k => { if (a[k] === 'w') w++; if (a[k] === 'c') c++; });
  if (w > c) return [QMAP.w[a.mood]]; if (c > w) return [QMAP.c[a.mood]];
  return [QMAP.w[a.mood], QMAP.c[a.mood]];
}
function vCheck() {
  ui.quiz = ui.quiz || {};
  const res = quizResult();
  return { html: `
  ${topBar('간단 셀프 체크')}
  <div class="pad">
    <h1>네 가지만 답해 주세요</h1>
    <p class="sub" style="margin-top:16px">질문 몇 개로 보는 참고용 결과예요. 정확한 퍼스널컬러는 전문 진단을 추천해요.</p>
    <div style="margin-top:40px">${QUIZ.map(q => `<div class="q"><h3>${q.q}</h3><div class="opts">${q.a.map(([l, v]) => `<button class="opt ${ui.quiz[q.id] === v && ui.quiz[q.id + '_l'] === l ? 'on' : ''}" data-act="quiz" data-q="${q.id}" data-v="${v}" data-l="${esc(l)}">${esc(l)}</button>`).join('')}</div></div>`).join('')}</div>
    <div style="margin-top:48px" class="gap">
      ${res ? `<h2>참고 결과</h2>${res.length > 1 ? '<p class="sub sm">웜·쿨 답이 반반이라 두 톤 중에 골라 주세요.</p>' : ''}${res.map(id => `${guideBox(id)}<button class="btn" data-act="quiz-use" data-id="${id}">${esc(ro(TONES[id].name))} 할게요</button>`).join('')}` : '<div class="notice gray">마지막 질문까지 고르면 결과가 나와요.</div>'}
    </div>
  </div>` };
}

function expirySummary(items) {
  const live = items.map(x => dday(x.it.expiresAt));
  const near = live.filter(d => d >= 0).sort((a, b) => a - b)[0];
  const over = live.filter(d => d < 0).length;
  if (!items.length) return { label: '-', near, over };
  if (near != null && near <= 30) return { label: near === 0 ? 'D-DAY' : 'D-' + near, near, over };
  if (over) return { label: over + '개 지남', near, over };
  return { label: '여유', near, over };
}
function homeBanner(items) {
  if (!S.settings.expiryBanner) return '';
  const soon = items.map(x => ({ ...x, d: dday(x.it.expiresAt) })).filter(x => x.d >= 0 && x.d <= 30).sort((a, b) => a.d - b.d);
  const over = items.filter(x => dday(x.it.expiresAt) < 0).length;
  let h = '';
  if (soon.length) {
    const f = soon[0], p = PRODUCTS[f.sh.p];
    h += `<button class="banner soon" data-act="go-expiry"><img src="assets/icons/hourglass.png" alt=""><span class="grow">${esc(p.brand)} ${esc(shadeName(f.sh))} 유통기한이 <b>${f.d === 0 ? '오늘까지예요' : f.d + '일 남았어요'}</b>${soon.length > 1 ? ` 외 ${soon.length - 1}개` : ''}</span>${IC.chev}</button>`;
  }
  if (over) h += `<button class="banner" data-act="go-expiry"><img src="assets/icons/calendar.png" alt=""><span class="grow">유통기한이 지난 제품이 <b>${over}개</b> 있어요. 정리해 볼까요?</span>${IC.chev}</button>`;
  return h;
}
function vHome() {
  const p = S.profile, ch = CHAR(p.characterId), items = pouchItems(), ex = expirySummary(items);
  const td = S.today && S.today.date === today() && TONES[S.today.tone] ? S.today : null;
  const my = p.toneId && TONES[p.toneId];
  const bubble = td ? `오늘은 <b>${esc(TONES[td.tone].name)}</b> 무드!` : items.length ? '오늘은 어떤 톤으로 해 볼까?' : '파우치부터 채워 볼까?';
  const ls = S.saved[0];
  const lp = S.posts.slice().sort((a, b) => b.createdAt - a.createdAt)[0];
  const pill = td ? `<button class="chip tone" style="${toneVars(td.tone)}" data-act="open-today">오늘의 톤 · ${esc(TONES[td.tone].name)} 레시피 보기</button>`
    : my ? `<span class="chip tone" style="${toneVars(my.id)}">내 퍼스널컬러 · ${esc(my.name)}</span>` : '<button class="chip black" data-act="edit-tone">퍼스널컬러 설정하기</button>';
  return { nav: 'home', html: `
  <div class="home-bg" aria-hidden="true"><i class="g1"></i><i class="g2"></i></div>
  <section class="hero">
    <div class="home-top"><img class="logo" src="assets/logo/horizontal.png" alt="on tone">${S.settings.sampleMode ? '<button class="chip pink" data-go="my">샘플 체험 중</button>' : ''}</div>
    <div class="greet"><h1>${esc(p.nickname || '나')}님의<br>오늘의 톤은?</h1></div>
    <div class="today-pill">${pill}</div>
    <div class="stage"><img class="me" src="${ch.img}" alt="내 캐릭터"><div class="bubble">${bubble}</div></div>
  </section>
  <div class="home-body gap">
    ${homeBanner(items)}
    <button class="cta" data-go="today"><img src="assets/icons/toggle.png" alt=""><div><b>오늘의 on-tone 하기</b><span>내 파우치 속 화장품으로 조합 만들기</span></div><span class="arr">${IC.arrow}</span></button>
    <div class="grid2">
      <button class="tile mintbg" data-go="pouch"><img src="assets/icons/pouch.png" alt=""><span class="k">내 파우치 속</span><span class="v">${items.length}<small>개</small></span></button>
      <button class="tile pinkbg" data-act="go-expiry"><img src="assets/icons/hourglass.png" alt=""><span class="k">유통기한 임박</span><span class="v">${esc(ex.label)}</span></button>
    </div>
    <button class="wide" data-go="saved"><img src="assets/icons/bookmark.png" alt=""><div class="grow"><b>저장한 톤 레시피</b><span>${ls ? `${S.saved.length}개 · 최근 ${esc(TONES[ls.target].name)}` : '마음에 드는 조합을 저장해 보세요'}</span></div>${IC.chev}</button>
    <button class="wide" data-go="community"><img src="assets/icons/chat.png" alt=""><div class="grow"><b>커뮤니티</b><span>${lp ? esc(lp.title) : '초보끼리 꿀팁 나누기'}</span></div>${IC.chev}</button>
  </div>` };
}

function vToday() {
  const st = ui.today || (ui.today = { mode: S.profile.toneId ? 'mine' : 'mood', mood: null, tone: null });
  const my = S.profile.toneId, items = pouchItems();
  let body = '', target = null, why = '';
  if (st.mode === 'mine') {
    target = my;
    body = my ? '<p class="sub sm">설정해 둔 퍼스널컬러로 오늘의 조합을 만들어요.</p>' : '<div class="notice gray"><span>아직 퍼스널컬러가 없어요. 설정하거나 무드로 골라 보세요.</span></div><button class="btn sub" data-act="edit-tone">퍼스널컬러 설정하기</button>';
    why = '내 퍼스널컬러';
  } else if (st.mode === 'mood') {
    target = st.mood ? moodTarget(st.mood) : null;
    const m = MOODS.find(x => x.id === st.mood);
    body = `<div class="moods">${MOODS.map(x => `<button class="mood ${st.mood === x.id ? 'on' : ''}" style="--a:${col(TONES[x.tones[0]].bg)};--b:${col(TONES[x.tones[1]].bg)}" data-act="pick-mood" data-id="${x.id}" aria-pressed="${st.mood === x.id}"><span class="check">${IC.check}</span><span class="en">${x.en}</span><b>${x.name}</b><span class="dots">${x.tones.map(t => `<i class="dot" style="background:${col(TONES[t].mk)}"></i>`).join('')}</span></button>`).join('')}</div>`;
    if (m && target) why = my && TONES[target].undertone === TONES[my].undertone ? `${m.name} 무드 · 내 ${TONES[my].undertone}톤에 맞춰 골랐어요` : `${m.name} 무드의 대표 톤이에요`;
  } else {
    target = st.tone;
    body = `<div>${toneGrid(st.tone, 'today-tone')}</div>`;
    why = '직접 고른 톤';
  }
  const sum = target ? `<div class="pick-sum" style="${toneVars(target)}"><div class="grow"><span class="xs">오늘의 톤 · ${esc(why)}</span><b>${esc(TONES[target].name)}</b><p>${esc(TONES[target].guide)}</p></div><span class="en">${esc(TONES[target].en)}</span></div>` : '';
  const empty = !items.length;
  return { foot: 1, html: `
  ${topBar('오늘의 on-tone')}
  <div class="pad gap">
    <h1>오늘은 어떤 톤으로<br>할까요?</h1>
    <div class="seg" role="tablist">${[['mine', '내 퍼스널컬러'], ['mood', '무드로 고르기'], ['tone', '12톤 직접']].map(([k, l]) => `<button role="tab" aria-selected="${st.mode === k}" class="${st.mode === k ? 'on' : ''}" data-act="today-mode" data-id="${k}">${l}</button>`).join('')}</div>
    ${body}
    ${sum}
    ${empty ? `<div class="notice pink"><span>파우치가 비어 있어요. 화장품을 먼저 등록하거나 샘플 파우치로 체험해 보세요.</span></div><div class="btns"><button class="btn sub" data-go="add">화장품 등록</button><button class="btn sub" data-act="sample-on">샘플 파우치 켜기</button></div>` : ''}
  </div>
  <div class="foot"><button class="btn" data-act="make-recipe" data-target="${target || ''}" ${!target || empty ? 'disabled' : ''}>${target ? esc(ro(TONES[target].name)) + ' 레시피 만들기' : '톤을 골라 주세요'}</button></div>` };
}

/* 1.5: 팔레트 안에서 어느 칸을 쓰는지 (색 밝기 순서로 칸을 나눠요) */
const PAL_ROLE = { '라이트': ['L', 'M', 'L'], '트루': ['L', 'M', 'D'], '브라이트': ['L', 'D', 'D'], '뮤트': ['M', 'M', 'D'], '딥': ['M', 'D', 'L'] };
const lum = c => { const h = col(c); return (parseInt(h.slice(1, 3), 16) * 299 + parseInt(h.slice(3, 5), 16) * 587 + parseInt(h.slice(5, 7), 16) * 114) / 1000; };
function palCells(sh) {
  const cs = [...new Set((sh.c || []).map(col))].sort((x, y) => lum(y) - lum(x));
  if (cs.length < 2 || sh.custom) return null;
  const nm = cs.map((_, i) => (i === 0 ? '밝은 칸' : i === cs.length - 1 ? '진한 칸' : cs.length > 3 ? `중간 칸 ${i}` : '중간 칸'));
  const role = { L: 0, M: Math.min(1, cs.length - 1), D: cs.length - 1 };
  return { cs, nm, at: r => role[r] };
}
const NUM = ['1', '2', '3', '4', '5'];
const cellTag = (pc, i) => `<span class="cell-tag"><i style="background:${pc.cs[i]}">${NUM[i]}</i>${pc.nm[i]}</span>`;

function recipeView(rc, saved) {
  const T = TONES[rc.target]; if (!T) return '';
  const src = rc.source || {};
  const m = src.mode === 'mood' && MOODS.find(x => x.id === src.mood);
  const label = m ? `무드 · ${m.name}` : src.mode === 'mine' ? '내 퍼스널컬러' : '오늘의 톤';
  const its = rc.items.map(x => {
    const sh = x.shadeId && SHADES[x.shadeId];
    const live = x.pouchId && pouch().find(i => i.id === x.pouchId);
    const d = live ? dday(live.expiresAt) : null;
    return { ...x, sh, d, over: d != null && d < 0, gone: saved && x.pouchId && !live };
  });
  const usable = its.filter(x => x.sh), missing = its.filter(x => !x.sh);
  const n = usable.length;
  const trio = its.filter(x => MAIN_CATS.includes(x.cat)).map(x => `<figure><div class="ib">${x.sh ? tintImg(x.sh, '', x.cat) : `<img class="dim" src="assets/icons/${HERO_ICON[x.cat]}.png" alt="">`}</div><figcaption>${CAT_PART[x.cat]}</figcaption></figure>`).join('');
  const card = x => {
    const p = PRODUCTS[x.sh.p], lb = LABEL[x.type] || LABEL.alt;
    const warn = x.over ? '<div class="tip warn">사용기한이 지난 제품이에요. 이 조합은 기록으로 남겨 두지만, 이 제품은 새로 바르지 말고 교체해 주세요.</div>' : x.gone ? '<div class="tip warn">지금은 파우치에서 뺀 제품이에요. 기록으로만 남아 있어요.</div>' : '';
    return `<div class="ritem ${x.over ? 'is-over' : ''}"><div class="top-r"><div class="ic">${tintImg(x.sh)}</div><div class="grow"><div class="cat">${CAT_PART[x.cat]} · ${esc(p.cat)}</div><div class="nm">${esc(shadeName(x.sh))}</div><div class="br">${esc(p.brand)} ${esc(p.name)}</div></div>${x.over ? '<span class="dday over">사용기한 지남</span>' : ''}</div>
      <div class="chips match-row"><span class="chip tiny ${lb[1]}">${esc(matchText(x.type, rc.target))}</span>${tonePair(x.sh, x.type)}${!x.over && x.d != null && x.d >= 0 && x.d <= 30 ? `<span class="chip pink tiny">D-${x.d || 'DAY'} 먼저 쓰기</span>` : ''}${statusChip(x.sh)}${dots(x.sh)}</div>
      ${warn}<div class="tip">${esc(tipText(x, x.sh, rc.target))}</div></div>`;
  };
  const emptyCard = x => {
    const refs = refsFor(rc.target, x.cat);
    return `<div class="ritem empty-r"><div class="top-r"><div class="ic"><img src="assets/icons/${CAT_ICON[x.cat]}.png" alt=""></div><div class="grow"><div class="cat">${CAT_PART[x.cat]} · ${x.cat}</div><div class="nm">파우치에 ${esc(josa(x.cat, '이', '가'))} 없어요</div></div></div>${refs.length ? `<p class="note">이 톤의 DB 속 색: ${refs.map(s => esc(`${PRODUCTS[s.p].brand} ${PRODUCTS[s.p].name} ${shadeName(s)}`)).join(', ')} (구매 연결 없는 참고 정보)</p>` : ''}${saved ? '' : `<button class="btn small sub" data-go="add">${esc(x.cat)} 등록하기</button>`}</div>`;
  };
  const how = usable.map(x => {
    const pc = x.cat === '팔레트' ? palCells(x.sh) : null;
    const steps = howSteps(x.cat, rc.target, x.sh), roles = PAL_ROLE[T.subtype] || PAL_ROLE['트루'];
    const map = pc ? `<div class="pal-map" aria-label="팔레트 칸 안내">${pc.cs.map((c, i) => `<div class="cell"><i style="background:${c}"><b>${NUM[i]}</b></i><span>${pc.nm[i]}</span></div>`).join('')}</div><p class="note" style="margin:0 0 8px">실제 팔레트의 칸 배치는 제품마다 달라요. 화면 속 색과 가장 비슷한 칸을 찾아 써요.</p>` : '';
    return `<div class="h"><img src="assets/icons/${CAT_ICON[x.cat]}.png" alt=""><h3>${CAT_PART[x.cat]} · ${esc(shadeName(x.sh))}${x.over ? ' <span class="dday over">사용기한 지남</span>' : ''}</h3></div>${map}<ul>${steps.map((st, i) => `<li>${pc && roles[i] ? cellTag(pc, pc.at(roles[i])) : ''}${esc(st)}</li>`).join('')}</ul>`;
  }).join('');
  const note = [];
  if (rc.expired) note.push(`유통기한이 지난 제품 ${rc.expired}개는 빼고 골랐어요.`);
  if (rc.held) note.push(`톤 보류·믹싱용 제품 ${rc.held}개는 추천에서 뺐어요.`);
  if (rc.unc) note.push(`톤이 미분류인 제품 ${rc.unc}개는 화장품 정보에서 톤을 정하면 추천에 들어가요.`);
  const overN = usable.filter(x => x.over).length;
  const catNames = [...new Set(usable.map(x => x.cat))].join('·');
  const headline = !n ? '지금 추천할 수 있는 제품이 없어요' : missing.length ? `오늘은 ${catNames} ${n}개로 시작해요` : `내 파우치 속 ${n}개로 완성해요`;
  const zero = !n ? `<div class="notice pink"><span><b>사용 가능한 제품을 등록해 주세요.</b><br>${rc.expired ? '파우치에 있는 제품이 모두 유통기한이 지났어요. ' : ''}${rc.unc ? '미분류 제품은 톤을 정하면 쓸 수 있어요. ' : ''}쓸 수 있는 제품이 하나라도 있으면 바로 레시피를 만들어 드려요.</span></div>` : '';
  return `
  <div class="rhead" style="${toneVars(rc.target)}">
    ${topBar(saved ? '저장한 레시피' : '오늘의 톤 레시피', { cls: 'clear' })}
    <div class="ttl"><div class="lbl">${esc(label)}${saved && rc.createdAt ? ' · ' + fmt(ymd(new Date(rc.createdAt))) : ''}</div><h1>${esc(T.name)}</h1><div class="en">${esc(T.en)}</div></div>
    <div class="trio">${trio}</div>
    <p class="rguide">${esc(T.guide)}</p>
  </div>
  <div class="pad">
    <div class="sec-h"><h2>${esc(headline)}</h2><span class="en">my pouch</span></div>
    ${saved && overN ? `<div class="notice pink" style="margin-bottom:16px"><span>사용기한이 지난 제품 ${overN}개가 있어요. 조합은 기록으로 남겨 두고, 해당 제품에 표시해 뒀어요.</span></div>` : ''}
    ${zero}
    ${n ? `<div class="list">${usable.map(card).join('')}</div>` : ''}
    ${how ? `<div class="sec-h"><h2>바르는 방법</h2><span class="en">how to</span></div><div class="howto" style="--tbd:${col(T.mk)}">${how}</div>` : ''}
    ${missing.length ? `<div class="sec-h"><h2>${n ? '더 채우면 좋은 단계' : '파우치에 없는 단계'}</h2><span class="en">next</span></div><div class="list">${missing.map(emptyCard).join('')}</div>` : ''}
    ${note.length ? `<p class="note" style="margin-top:20px">${esc(note.join(' '))}</p>` : ''}
    <p class="swatch-note" style="margin-top:32px">화면 속 색은 DB의 색 설명으로 만든 참고용 색이에요. 실제 발색과 다를 수 있어요.</p>
  </div>`;
}
const usableCount = rc => (rc && rc.items ? rc.items.filter(x => x.shadeId && SHADES[x.shadeId]).length : 0);
function vRecipe() {
  const rc = ui.recipe || S.lastRecipe;
  if (!rc || !TONES[rc.target]) return { redirect: 'today' };
  ui.recipe = rc;
  const isSaved = rc.id && S.saved.some(s => s.id === rc.id);
  return { foot: 1, html: recipeView(rc, false) + `
  <div class="foot">${usableCount(rc) ? `<div class="btns"><button class="btn" data-act="save-recipe" ${isSaved ? 'disabled' : ''}>${isSaved ? '저장했어요' : '조합 저장하기'}</button><button class="btn sub" data-act="share-recipe">커뮤니티에 공유</button></div>` : '<button class="btn" data-go="add">화장품 등록하기</button>'}</div>` };
}

function vPouch() {
  const f = ui.pf || '전체', sort = ui.ps || 'expiry';
  const all = pouchItems();
  let list = f === '전체' ? all : all.filter(x => PRODUCTS[x.sh.p].cat === f);
  list = list.slice().sort(sort === 'expiry' ? (a, b) => a.it.expiresAt.localeCompare(b.it.expiresAt) : (a, b) => b.it.addedAt - a.it.addedAt);
  const cnt = c => (c === '전체' ? all.length : all.filter(x => PRODUCTS[x.sh.p].cat === c).length);
  return { html: `
  ${topBar('내 파우치 속')}
  ${S.settings.sampleMode ? '<div class="pad" style="margin:4px 0 20px"><div class="notice pink"><span><b>샘플 파우치</b>를 보고 있어요. 마이페이지에서 끄면 내 파우치로 돌아가요.</span></div></div>' : ''}
  <div class="filter" role="tablist">${['전체'].concat(CATS).map(c => `<button role="tab" aria-selected="${f === c}" class="${f === c ? 'on' : ''}" data-act="pf" data-id="${c}">${c} ${cnt(c)}</button>`).join('')}</div>
  <div class="sort"><span>${list.length}개</span><button data-act="ps">${IC.sort}${sort === 'expiry' ? '유통기한 임박순' : '최근 등록순'}</button></div>
  <div class="pad list">
    ${list.length ? list.map(({ it, sh }) => { const p = PRODUCTS[sh.p]; return `<button class="row tap" data-act="open-item" data-id="${esc(it.id)}"><div class="ic">${tintImg(sh)}</div><div class="body"><span class="brand">${esc(p.brand)} · ${esc(p.name)}</span><span class="name">${esc(shadeName(sh))}</span><div class="meta">${toneChip(sh.t1, 'tiny') || '<span class="chip tiny white">미분류</span>'}${sh.custom ? '<span class="chip tiny white">직접 입력</span>' : ''}${dots(sh)}</div></div>${ddayBadge(it.expiresAt)}</button>`; }).join('')
      : `<div class="empty"><img src="assets/icons/pouch.png" alt=""><h3>${all.length ? '이 종류는 아직 없어요' : '파우치가 비어 있어요'}</h3><p class="sm" style="margin-top:12px">가진 화장품을 등록하면 오늘의 조합을 만들어 드려요.</p>${all.length ? '' : '<button class="btn sub small" style="margin-top:24px" data-act="sample-on">샘플 파우치로 체험하기</button>'}</div>`}
  </div>
  <button class="fab" data-go="add">${IC.plus}화장품 추가</button>`, pb: 130 };
}

function vAdd() {
  return { html: `
  ${topBar('화장품 추가')}
  <div class="pad gap">
    <h1>어떻게 등록할까요?</h1>
    <button class="method rec" data-act="start-scan"><img src="assets/icons/sparkle.png" alt=""><div class="grow"><b>사진으로 찾기</b><span>제품명·호수 글자가 보이게 찍으면 글자를 읽어 DB에서 찾아요</span></div>${IC.chev}</button>
    <button class="method" data-act="start-pick"><img src="assets/icons/pouch.png" alt=""><div class="grow"><b>목록에서 고르기</b><span>브랜드 → 제품 → 호수 순서로 골라요</span></div>${IC.chev}</button>
    <button class="method" data-act="start-manual"><img src="assets/icons/toggle.png" alt=""><div class="grow"><b>목록에 없는 제품 직접 입력</b><span>제품명·종류·사용기한만 넣으면 돼요. 톤을 모르면 ‘미분류’로 보관해요</span></div>${IC.chev}</button>
    <div class="notice gray"><span>지금 온톤 DB에는 <b>${D.products.length}개 제품, ${D.shades.length}가지 색</b>이 들어 있어요 (${esc(D.checked)} 조회 기준). 목록에 없는 제품도 직접 입력해서 파우치에 넣을 수 있어요.</span></div>
    <div class="chips">${D.products.map(p => `<span class="chip tiny">${esc(p.brand)} ${esc(p.name)}</span>`).join('')}</div>
  </div>` };
}

const OCR_STATUS = { 'loading tesseract core': '인식 엔진 불러오는 중', 'initializing tesseract': '인식 엔진 준비 중', 'initialized tesseract': '인식 엔진 준비 완료', 'loading language traineddata': '한글·영문 글자 데이터 불러오는 중', 'loading language traineddata (from cache)': '글자 데이터 불러오는 중', 'loaded language traineddata': '글자 데이터 준비 완료', 'initializing api': '거의 다 됐어요', 'initialized api': '거의 다 됐어요', 'recognizing text': '글자 읽는 중' };
function vScan() {
  const s = ui.scan || (ui.scan = { status: 'idle' });
  if (s.status === 'idle' && !s.probed) {
    s.probed = true;
    window.OnToneOCR.available().then(ok => { if (!ok && ui.scan === s && s.status === 'idle') { s.status = 'missing'; if (cur() === 'scan') render(); } });
  }
  if (s.status === 'missing') {
    return { html: `
  ${topBar('사진으로 찾기')}
  <div class="pad gap">
    <div class="drop"><img class="ill" src="assets/icons/sparkle.png" alt=""><h3>지금은 사진 인식을 쓸 수 없어요</h3><p class="sub sm" style="margin-top:12px">이 화면에서는 사진 인식 파일(엔진·글자 데이터 약 9MB)을 불러올 수 없어요. 미리보기 링크나 index.html을 바로 연 경우에 그래요. 배포 링크나 로컬 서버로 열면 사진 인식이 동작해요.</p></div>
    <button class="btn" data-act="start-pick">직접 고르기로 등록하기</button>
  </div>` };
  }
  let res = '';
  if (s.status === 'done') {
    const r = s.result || { products: [], candidates: [] };
    const top = r.products[0];
    res = `<div class="sec-h" style="margin:32px 0 0"><h2>찾은 결과</h2>${s.sampleShade ? '<span class="chip tiny">예시 라벨</span>' : ''}</div>
    ${r.candidates.length ? `<div class="list">${r.candidates.map((c, i) => `<button class="cand ${i === 0 ? 'best' : ''}" data-act="pick-shade" data-id="${esc(c.shade.id)}"><div class="ic">${tintImg(c.shade)}</div><div class="grow"><span class="xs sub">${esc(c.product.brand)} · ${esc(c.product.name)}</span><b>${esc(shadeName(c.shade))}</b>${i === 0 ? '<span class="xs">가장 비슷해요 · 눌러서 파우치에 넣기</span>' : ''}</div>${IC.chev}</button>`).join('')}</div>`
      : top ? `<div class="notice"><span>제품은 <b>${esc(top.p.brand)} ${esc(top.p.name)}</b>${esc(ro(top.p.name).slice(top.p.name.length))} 보이는데 호수를 읽지 못했어요.</span></div><button class="btn" data-act="pick-product" data-id="${top.p.id}">이 제품에서 호수 고르기</button>`
        : '<div class="notice pink"><span>글자는 읽었지만 온톤 DB에 없는 제품이에요. 직접 입력하면 파우치에 넣을 수 있어요.</span></div><div class="btns"><button class="btn" data-act="start-manual" data-from="scan">직접 입력하기</button><button class="btn sub" data-act="start-pick">목록에서 고르기</button></div>'}
    <details class="card"><summary style="font-weight:700;cursor:pointer">읽은 글자 보기·고치기</summary><textarea class="input ocr-text" id="ocrText" style="margin-top:16px;background:#fff" aria-label="읽은 글자">${esc(s.text)}</textarea><button class="btn small" style="margin-top:16px" data-act="ocr-rematch">이 글자로 다시 찾기</button></details>`;
  }
  return { html: `
  ${topBar('사진으로 찾기')}
  <div class="pad gap">
    ${s.preview ? `<div class="preview"><img src="${esc(s.preview)}" alt="인식할 사진"></div>` : `<div class="drop" id="drop"><img class="ill" src="assets/icons/sparkle.png" alt=""><h3>제품 사진을 올려 주세요</h3><p class="sub sm" style="margin-top:12px">제품명과 호수 글자가 크게 보이게 찍으면 잘 찾아요. 사진은 이 기기 안에서만 읽고 어디에도 올리지 않아요.</p></div>`}
    ${s.status === 'loading' ? `<div class="card"><div class="card-h" style="margin-bottom:16px"><b class="grow" id="ocrStatus">${esc(s.statusText || '준비 중')}</b><span id="ocrPct" class="sub sm">${s.pct || 0}%</span></div><div class="prog"><i id="ocrBar" style="width:${s.pct || 0}%"></i></div><p class="note" style="margin-top:16px">처음 한 번은 글자 데이터(약 9MB)를 내려받느라 시간이 걸려요.</p></div>` : ''}
    ${s.status === 'error' ? `<div class="notice pink"><span>${s.error === 'engine-missing' ? '사진 인식 파일을 불러올 수 없어요. 배포 링크나 로컬 서버로 열면 동작해요.' : '글자 인식을 마치지 못했어요. 다시 시도하거나 직접 골라 주세요.'}<br><span class="xs sub">${esc(s.error === 'engine-missing' ? '' : s.error || '')}</span></span></div>` : ''}
    ${res}
    ${s.status !== 'loading' ? `<div class="btns"><label class="btn file-btn">${IC.camera}${s.preview ? '다른 사진' : '사진 올리기'}<input type="file" accept="image/*" data-act="ocr-file" aria-label="사진 고르기"></label><button class="btn sub" data-act="ocr-sample">예시 라벨로 해보기</button></div>` : ''}
    <p class="note center">인식이 어렵다면 <button class="btn ghost small" style="display:inline-flex;min-height:36px;padding:0 4px;text-decoration:underline" data-act="start-pick">목록에서 고르기</button>나 <button class="btn ghost small" style="display:inline-flex;min-height:36px;padding:0 4px;text-decoration:underline" data-act="start-manual" data-from="scan">직접 입력</button>으로 등록할 수 있어요.</p>
  </div>` };
}

function vPick() {
  const pk = ui.pick || (ui.pick = { brand: null, product: null });
  const owned = new Set(pouch().map(i => i.shadeId));
  let title = '브랜드를 골라 주세요', body = '';
  if (!pk.brand) {
    body = `<div class="brand-grid">${BRANDS.map(b => { const ps = D.products.filter(p => p.brand === b); return `<button class="brand-btn" data-act="pick-brand" data-id="${esc(b)}"><b>${esc(b)}</b><span>${ps.map(p => p.cat).join('·')} ${ps.length}개 제품</span></button>`; }).join('')}</div><button class="method" data-act="start-manual" data-from="pick"><img src="assets/icons/toggle.png" alt=""><div class="grow"><b>찾는 제품이 없나요?</b><span>제품명·종류·사용기한만 넣어 직접 입력해요</span></div>${IC.chev}</button>`;
  } else if (!pk.product) {
    title = '제품을 골라 주세요';
    body = `<div class="list">${D.products.filter(p => p.brand === pk.brand).map(p => `<button class="row tap" data-act="pick-product" data-id="${p.id}"><div class="ic"><img src="assets/icons/${ICON_FILE[p.icon]}.png" alt=""></div><div class="body"><span class="brand">${esc(p.cat)} · ${BY_P[p.id].length}가지 색</span><span class="name">${esc(p.name)}</span><span class="xs sub">${esc(p.scope || '')}</span></div><span class="chev">${IC.chev}</span></button>`).join('')}</div>`;
  } else {
    const p = PRODUCTS[pk.product];
    title = '호수를 골라 주세요';
    body = `<div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input class="input" id="shadeQ" placeholder="호수나 색 이름 검색 (예: 01, 피치)" data-in="shade-q" aria-label="호수 검색"></div>
    <div id="shadeList" class="list">${BY_P[p.id].map(sh => `<button class="shade-row ${owned.has(sh.id) ? 'has' : ''}" data-act="pick-shade" data-id="${esc(sh.id)}" data-q="${esc((shadeName(sh) + ' ' + (sh.al || []).join(' ') + ' ' + sh.note + ' ' + (TONES[sh.t1] ? TONES[sh.t1].name : '')).toLowerCase())}">${swatch(sh)}<div class="grow"><b>${esc(shadeName(sh))}${sh.ed ? ` <span class="chip tiny white">${esc(sh.ed)}</span>` : ''}</b><span class="xs">${esc(sh.note)}</span><div class="chips">${toneChip(sh.t1, 'tiny')}${sh.t2 ? toneChip(sh.t2, 'tiny') : ''}${statusChip(sh)}</div></div>${owned.has(sh.id) ? '<span class="chip tiny white">보유 중</span>' : ''}</button>`).join('')}</div>
    <p class="note">색 동그라미는 색 설명으로 만든 참고용 색이에요.</p>`;
  }
  const crumbs = [pk.brand && `<button class="chip black" data-act="pick-reset">${esc(pk.brand)} ✕</button>`, pk.product && `<button class="chip" data-act="pick-unproduct">${esc(PRODUCTS[pk.product].name)} ✕</button>`].filter(Boolean).join('');
  return { html: `
  <div class="top"><button class="icon-btn" data-act="pick-back" aria-label="뒤로">${IC.back}</button><div class="t">목록에서 고르기</div></div>
  <div class="pad gap">
    ${crumbs ? `<div class="chips">${crumbs}</div>` : ''}
    <h2>${title}</h2>
    ${body}
  </div>` };
}

function vConfirm() {
  const c = ui.confirm; if (!c || !SHADES[c.shadeId]) return { redirect: 'add' };
  const sh = SHADES[c.shadeId], p = PRODUCTS[sh.p], def = PAO(p);
  const exp = c.custom && validYmd(c.custom) ? c.custom : addMonths(c.openedAt, c.pao);
  const dup = pouch().some(i => i.shadeId === sh.id);
  return { foot: 1, html: `
  ${topBar('파우치에 넣기')}
  <div class="pad gap">
    ${tintImg(sh, 'big-ic')}
    <div class="center"><span class="sub sm">${esc(p.brand)} · ${esc(p.name)}</span><h2 style="margin-top:6px">${esc(shadeName(sh))}</h2><div class="chips" style="justify-content:center;margin-top:16px">${toneChip(sh.t1)}${sh.t2 ? toneChip(sh.t2) : ''}${statusChip(sh, '')}</div><p class="sub sm" style="margin-top:16px;line-height:1.6">${esc(sh.note)}</p></div>
    ${dup ? '<div class="notice pink"><span>이미 파우치에 있는 색이에요. 하나 더 있다면 그대로 넣어도 돼요.</span></div>' : ''}
    <div class="card gap">
      <label class="field"><span>개봉일</span><input type="date" class="input" id="cOpened" value="${esc(c.openedAt)}" max="${today()}" data-in="c-opened"></label>
      <label class="field"><span>개봉 후 사용 기간</span><select class="input" id="cPao" data-act="c-pao">${[6, 12, 18, 24, 36].map(m => `<option value="${m}" ${m === c.pao ? 'selected' : ''}>${m}개월${m === def ? ' (기본)' : ''}</option>`).join('')}</select></label>
      <label class="field"><span>제품에 적힌 사용기한 (있으면 이 날짜가 우선)</span><input type="date" class="input" id="cCustom" value="${esc(c.custom || '')}" data-in="c-custom"></label>
      <div class="card-h" style="padding:4px 4px 0"><span class="grow sub sm">예상 유통기한</span><b id="cExp">${fmt(exp)}</b>${ddayBadge(exp)}</div>
    </div>
    <p class="note">기본 기간은 일반적인 개봉 후 사용 기간(PAO) 기준이에요. 제품의 ‘12M’ 같은 표시나 사용기한이 있으면 그 기준을 따라 주세요.</p>
  </div>
  <div class="foot"><button class="btn" data-act="confirm-add">파우치에 넣기</button></div>` };
}

function toneOptions(sel) {
  return `<option value="" ${!sel ? 'selected' : ''}>모르겠어요 (미분류로 보관)</option>` + SEASONS.map(se => `<optgroup label="${esc(se)}">${D.tones.filter(t => t.season === se).map(t => `<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>`).join('');
}
function vManual() {
  const m = ui.manual || (ui.manual = { cat: null, name: '', brand: '', shade: '', tone: '', color: '', exp: '' });
  const defExp = m.cat ? addMonths(today(), PAO({ cat: m.cat, id: '' })) : '';
  return { foot: 1, html: `
  ${topBar('직접 입력')}
  <div class="pad gap">
    <h1>목록에 없는 제품을<br>파우치에 넣어요</h1>
    <p class="sub sm">필수는 <b>종류·제품명·사용기한</b> 세 가지예요. 톤을 모르면 ‘미분류’로 보관했다가 나중에 정할 수 있어요.</p>
    <div class="field"><span>종류 (필수)</span><div class="chips" role="radiogroup">${CATS.map(c => `<button class="chip ${m.cat === c ? 'black' : ''}" role="radio" aria-checked="${m.cat === c}" data-act="m-cat" data-id="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
    <label class="field"><span>제품명 (필수)</span><input class="input" id="mName" maxlength="40" placeholder="예: 무드 글로우 립틴트" value="${esc(m.name)}" data-in="m-name" autocomplete="off"></label>
    <label class="field"><span>브랜드 (선택)</span><input class="input" maxlength="20" placeholder="예: 온톤" value="${esc(m.brand)}" data-in="m-brand" autocomplete="off"></label>
    <label class="field"><span>호수·색 이름 (선택)</span><input class="input" maxlength="20" placeholder="예: 03 로즈 베이지" value="${esc(m.shade)}" data-in="m-shade" autocomplete="off"></label>
    <label class="field"><span>사용기한 (필수)</span><input type="date" class="input" id="mExp" value="${esc(m.exp || defExp)}" data-in="m-exp"></label>
    <p class="note" style="margin-top:-12px">제품에 적힌 날짜가 없으면 오늘 개봉 기준 ${m.cat ? PAO({ cat: m.cat, id: '' }) + '개월' : '기본 기간'}으로 미리 넣어 둬요.</p>
    <label class="field"><span>톤 (선택)</span><select class="input" data-act="m-tone">${toneOptions(m.tone)}</select></label>
    <label class="field"><span>대표 색 (선택 · 화면 표시용)</span><input type="color" class="input color-in" value="${esc(m.color || (m.cat ? CAT_DEF_COLOR[m.cat][0] : '#D9737A'))}" data-in="m-color" aria-label="대표 색"></label>
    <p class="note">직접 입력한 제품은 이 기기에만 저장돼요. 톤을 고르면 그 톤을 기준으로 추천에 들어가고, 미분류는 추천에서 빠져요.</p>
  </div>
  <div class="foot"><button class="btn" data-act="manual-add">파우치에 넣기</button></div>` };
}
function vItem() {
  const it = pouch().find(i => i.id === ui.itemId); if (!it || !SHADES[it.shadeId]) return { redirect: 'pouch' };
  const sh = SHADES[it.shadeId], p = PRODUCTS[sh.p];
  const srcs = (sh.src || []).map(id => D.sources[id]).filter(Boolean);
  const link = s => /^https?:\/\//.test(s.u || '') ? `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)}</a>` : esc(s.t);
  return { html: `
  ${topBar('화장품 정보')}
  <div class="pad gap">
    ${tintImg(sh, 'big-ic')}
    <div class="center"><span class="sub sm">${esc(p.brand)} · ${esc(p.name)}</span><h2 style="margin-top:6px">${esc(shadeName(sh))}</h2><div class="chips" style="justify-content:center;margin-top:16px">${ddayBadge(it.expiresAt)}${sh.ed ? `<span class="chip">${esc(sh.ed)}</span>` : ''}</div></div>
    <div class="card"><h3 style="margin-bottom:20px">톤 정보</h3>
      ${sh.custom ? `<label class="field" style="margin-bottom:20px"><span>톤 (직접 입력한 제품)</span><select class="input" data-act="item-tone">${toneOptions(sh.t1)}</select></label>` : ''}
      <dl class="kv" style="margin:0"><dt>주 톤</dt><dd>${toneChip(sh.t1) || '미분류'}</dd><dt>보조 톤</dt><dd>${sh.t2 ? toneChip(sh.t2) : '-'}</dd><dt>분류 상태</dt><dd>${STATUS[sh.st]}</dd>${sh.bt ? `<dt>브랜드 표기</dt><dd>${esc(sh.bt)}</dd>` : ''}</dl>
      <p class="note" style="margin-top:20px">${esc(sh.note)}</p>
      <div class="swatch-note" style="margin-top:14px">${dots(sh)} 색 설명으로 만든 참고용 색</div></div>
    <div class="card gap"><h3>유통기한</h3>
      <label class="field"><span>개봉일</span><input type="date" class="input" id="iOpened" value="${esc(it.openedAt)}" max="${today()}" data-in="i-opened"></label>
      <label class="field"><span>사용기한</span><input type="date" class="input" id="iExp" value="${esc(it.expiresAt)}"></label>
      <button class="btn small sub" data-act="item-save">날짜 저장</button></div>
    ${srcs.length ? `<div class="card src"><h3>근거 자료</h3><ul>${srcs.map(s => `<li>${link(s)}</li>`).join('')}</ul>${sh.basis ? `<p class="note" style="margin-top:14px">분류 근거: ${esc(sh.basis)}</p>` : ''}</div>` : ''}
    <button class="btn sub" data-act="item-del">${IC.trash}파우치에서 빼기</button>
  </div>` };
}

function savedCard(r) {
  const T = TONES[r.target]; if (!T) return '';
  const its = r.items.filter(x => x.shadeId && SHADES[x.shadeId]);
  const over = its.filter(x => { const l = x.pouchId && pouch().find(i => i.id === x.pouchId); return l && dday(l.expiresAt) < 0; }).length;
  return `<button class="saved-card" data-act="open-saved" data-id="${esc(r.id)}"><div class="hd" style="${toneVars(r.target)}"><b>${esc(T.name)}</b>${over ? `<span class="dday over">사용기한 지남 ${over}</span>` : ''}<span class="xs">${fmt(ymd(new Date(r.createdAt)))}</span></div><div class="bd">${its.map(x => tintImg(SHADES[x.shadeId])).join('')}<div class="names">${its.map(x => esc(shadeName(SHADES[x.shadeId]))).join('<br>')}</div></div></button>`;
}
function vSaved() {
  return { html: `
  ${topBar('저장한 톤 레시피')}
  <div class="pad list">
    ${S.saved.length ? S.saved.map(savedCard).join('') : '<div class="empty"><img src="assets/icons/bookmark.png" alt=""><h3>아직 저장한 레시피가 없어요</h3><p class="sm" style="margin-top:12px">마음에 드는 조합을 저장하면 여기서 다시 볼 수 있어요.</p><button class="btn small" style="margin-top:28px" data-go="today">오늘의 on-tone 하기</button></div>'}
  </div>` };
}
function vSavedRecipe() {
  const r = S.saved.find(x => x.id === ui.savedId); if (!r) return { redirect: 'saved' };
  return { foot: 1, html: recipeView(r, true) + `<div class="foot"><div class="btns">${usableCount(r) ? '<button class="btn" data-act="share-saved">커뮤니티에 공유</button>' : ''}<button class="btn sub" data-act="del-saved">삭제</button></div></div>` };
}

function miniRecipe(r) {
  if (!r || !TONES[r.target]) return '';
  const its = r.items.filter(x => x.shadeId && SHADES[x.shadeId]);
  return `<div class="mini-recipe" style="${toneVars(r.target)}"><img src="assets/icons/bookmark.png" alt="" style="width:26px;height:26px"><span class="grow">${esc(TONES[r.target].name)} 레시피 · ${its.length}개 제품</span><span class="dots">${its.map(x => `<i class="dot" style="background:${col(SHADES[x.shadeId].c[1] || SHADES[x.shadeId].c[0])}"></i>`).join('')}</span></div>`;
}
const likeCount = p => (p.baseLikes || 0) + (S.likes.includes(p.id) ? 1 : 0);
const avatar = c => `<div class="av"><img src="${CHAR(c).img}" alt=""></div>`;
function postCard(p) {
  return `<button class="post" data-act="open-post" data-id="${esc(p.id)}">
    <div class="who">${avatar(p.author.charId)}<div><div class="n">${esc(p.author.nick)}${p.mine ? '<span class="chip tiny mint">나</span>' : ''}${p.sample ? '<span class="chip tiny white">예시</span>' : ''}</div><div class="t">${ago(p.createdAt)}${p.author.tone && TONES[p.author.tone] ? ' · ' + esc(TONES[p.author.tone].name) : ''}</div></div></div>
    <h3>${esc(p.title)}</h3><p>${esc(p.body)}</p>${miniRecipe(p.recipe)}
    <div class="stats"><span class="${S.likes.includes(p.id) ? 'liked' : ''}">${S.likes.includes(p.id) ? IC.heartF : IC.heart}${likeCount(p)}</span><span>${IC.cmt}${p.comments.length}</span></div></button>`;
}
function vCommunity() {
  const b = ui.board || 'today';
  const posts = S.posts.filter(p => p.board === b).sort((x, y) => y.createdAt - x.createdAt);
  return { nav: 'community', html: `
  <div class="top"><div class="t left">커뮤니티 <span class="en sub" style="font-size:14px;margin-left:4px">community</span></div></div>
  <div class="filter" role="tablist" style="margin-top:4px">${BOARDS.map(x => `<button role="tab" aria-selected="${x.id === b}" class="${x.id === b ? 'on' : ''}" data-act="board" data-id="${x.id}">${x.name}</button>`).join('')}</div>
  <div class="pad" style="margin-top:20px"><div class="notice gray xs"><span>체험용 게시판이에요. 예시 글과 내가 쓴 글은 이 기기에만 저장되고 다른 사람에게는 보이지 않아요.</span></div></div>
  <div class="pad list" style="margin-top:20px">${posts.length ? posts.map(postCard).join('') : '<div class="empty"><img src="assets/icons/chat.png" alt=""><h3>아직 글이 없어요</h3></div>'}</div>
  <button class="fab up" data-act="write">${IC.edit}글쓰기</button>` };
}
function vPost() {
  const p = S.posts.find(x => x.id === ui.postId); if (!p) return { redirect: 'community' };
  const liked = S.likes.includes(p.id);
  const r = p.recipe && TONES[p.recipe.target] ? p.recipe : null;
  const rItems = r ? r.items.filter(x => x.shadeId && SHADES[x.shadeId]) : [];
  return { html: `
  ${topBar(BOARDS.find(x => x.id === p.board)?.name || '커뮤니티')}
  <div class="pad gap">
    <div class="who">${avatar(p.author.charId)}<div><div class="n">${esc(p.author.nick)}${p.mine ? '<span class="chip tiny mint">나</span>' : ''}${p.sample ? '<span class="chip tiny">예시</span>' : ''}</div><div class="t">${ago(p.createdAt)}${p.author.tone && TONES[p.author.tone] ? ' · ' + esc(TONES[p.author.tone].name) : ''}</div></div></div>
    <h2>${esc(p.title)}</h2>
    <p style="white-space:pre-wrap;font-size:15.5px;line-height:1.65">${esc(p.body)}</p>
    ${r ? `<div class="card" style="padding:0;overflow:hidden"><div class="mini-recipe" style="${toneVars(r.target)};border-radius:0;padding:12px 16px"><span class="grow">${esc(TONES[r.target].name)} 톤 레시피</span><span class="en">${esc(TONES[r.target].en)}</span></div><div style="padding:8px 16px 12px">${rItems.map(x => { const s = SHADES[x.shadeId], pp = PRODUCTS[s.p], lb = LABEL[x.type] || LABEL.alt; return `<div class="card-h" style="padding:10px 0">${tintImg(s, 'i3d" style="width:44px;height:44px')}<div class="grow"><div class="xs sub">${CAT_PART[x.cat]} · ${esc(pp.brand)} ${esc(pp.name)}</div><b style="font-size:14.5px">${esc(shadeName(s))}</b></div><span class="chip tiny ${lb[1]}">${esc(matchText(x.type, r.target))}</span></div>`; }).join('')}</div></div>` : ''}
    <div class="card-h"><button class="like ${liked ? 'on' : ''}" data-act="like" aria-pressed="${liked}">${liked ? IC.heartF : IC.heart}좋아요 ${likeCount(p)}</button><span class="grow"></span>${p.mine ? `<button class="btn ghost small" data-act="del-post">${IC.trash}삭제</button>` : ''}</div>
    <div class="sec-h" style="margin:24px 0 0"><h3>댓글 ${p.comments.length}</h3></div>
    <div class="list">${p.comments.map(c => `<div class="cmt">${avatar(c.charId)}<div class="grow"><div class="who" style="gap:8px"><span class="n" style="font-size:13.5px">${esc(c.nick)}</span><span class="t" style="margin:0">${ago(c.createdAt)}</span>${c.mine ? '<span class="chip tiny mint">나</span>' : ''}</div><p>${esc(c.body)}</p></div></div>`).join('') || '<p class="note">첫 댓글을 남겨 보세요.</p>'}</div>
    <div class="cmt-form"><textarea class="input" id="cmtBody" maxlength="300" placeholder="따뜻한 댓글을 남겨 주세요" aria-label="댓글"></textarea><button class="btn" data-act="add-cmt">등록</button></div>
  </div>` };
}
function vWrite() {
  const w = ui.write || (ui.write = { board: ui.board || 'today', title: '', body: '', attach: ui.share ? 'share' : 'none' });
  const opts = [['none', '첨부 안 함', null]];
  if (ui.share) opts.push(['share', `방금 공유한 레시피 · ${TONES[ui.share.target].name}`, ui.share]);
  S.saved.slice(0, 6).forEach(r => opts.push([r.id, `저장한 레시피 · ${TONES[r.target].name} (${fmt(ymd(new Date(r.createdAt)))})`, r]));
  return { foot: 1, html: `
  ${topBar('글쓰기', { close: true })}
  <div class="pad gap">
    <div class="seg" role="tablist">${BOARDS.map(b => `<button role="tab" aria-selected="${w.board === b.id}" class="${w.board === b.id ? 'on' : ''}" data-act="w-board" data-id="${b.id}">${b.name}</button>`).join('')}</div>
    <label class="field"><span>제목</span><input class="input" id="wTitle" maxlength="40" value="${esc(w.title)}" placeholder="제목을 입력해 주세요" data-in="w-title"></label>
    <label class="field"><span>내용</span><textarea class="input" id="wBody" maxlength="1000" placeholder="${esc(BOARDS.find(b => b.id === w.board).ph)}" data-in="w-body">${esc(w.body)}</textarea></label>
    <div class="field"><span>톤 레시피 첨부</span><div class="list">${opts.map(([v, l]) => `<label class="row" style="cursor:pointer;min-height:56px"><input type="radio" class="radio" name="att" value="${esc(v)}" ${w.attach === v ? 'checked' : ''} data-act="w-att"><span class="grow" style="font-weight:600;font-size:14.5px">${esc(l)}</span></label>`).join('')}</div></div>
    <div class="notice gray xs"><span>얼굴 사진 대신 내 캐릭터가 프로필로 보여요. 글은 이 기기에만 저장돼요.</span></div>
  </div>
  <div class="foot"><button class="btn" data-act="write-submit">올리기</button></div>` };
}

function vMy() {
  const p = S.profile, ch = CHAR(p.characterId), my = p.toneId && TONES[p.toneId];
  const mine = S.posts.filter(x => x.mine).length;
  const mi = (go, img, label, v, round) => `<button class="mi" ${go}><img src="${img}" alt="" ${round ? 'style="border-radius:50%;object-fit:cover;object-position:50% 6%;background:var(--mint-soft)"' : ''}><span class="grow">${label}</span>${v ? `<span class="v">${v}</span>` : ''}${IC.chev.replace('<svg', '<svg class="chev"')}</button>`;
  return { nav: 'my', html: `
  <div class="top"><div class="t left">마이페이지 <span class="en sub" style="font-size:14px;margin-left:4px">my</span></div></div>
  <div class="pad">
    <div class="profile"><div class="pic"><img src="${ch.img}" alt="내 캐릭터"></div><div class="grow"><b>${esc(p.nickname)}</b><div class="chips">${my ? toneChip(p.toneId) : '<span class="chip white">퍼스널컬러 미설정</span>'}</div></div><button class="btn small white" data-go="edit-profile">프로필 수정</button></div>
    <div class="stats3" style="margin-top:24px"><button data-go="pouch"><b>${pouch().length}</b><span>파우치</span></button><button data-go="saved"><b>${S.saved.length}</b><span>저장한 레시피</span></button><button data-go="myposts"><b>${mine}</b><span>내가 쓴 글</span></button></div>
    <div class="menu-h">내 톤과 캐릭터</div>
    <div class="menu">${mi('data-act="edit-tone"', 'assets/icons/toggle.png', '퍼스널컬러 다시 고르기', my ? esc(my.name) : '미설정')}${mi('data-go="edit-profile"', ch.img, '캐릭터 바꾸기', '', true)}</div>
    <div class="menu-h">내 기록</div>
    <div class="menu">${mi('data-go="pouch"', 'assets/icons/pouch.png', '파우치 관리', pouch().length + '개')}${mi('data-go="saved"', 'assets/icons/bookmark.png', '저장한 톤 레시피', S.saved.length + '개')}${mi('data-go="myposts"', 'assets/icons/chat.png', '내가 쓴 글과 댓글', '')}</div>
    <div class="menu-h">설정</div>
    <div class="menu">
      <label class="mi"><img src="assets/icons/hourglass.png" alt=""><span class="grow">유통기한 알림 배너<br><span class="v">D-30·D-7 제품을 홈에서 알려요</span></span><span class="switch"><input type="checkbox" data-act="set-banner" ${S.settings.expiryBanner ? 'checked' : ''} aria-label="유통기한 알림 배너"><i></i></span></label>
      <label class="mi"><img src="assets/icons/sparkle.png" alt=""><span class="grow">샘플 파우치 체험 모드<br><span class="v">예시 화장품 10개로 바로 체험</span></span><span class="switch"><input type="checkbox" data-act="set-sample" ${S.settings.sampleMode ? 'checked' : ''} aria-label="샘플 파우치 체험 모드"><i></i></span></label>
      <button class="mi danger" data-act="reset"><span style="width:32px;height:32px;display:grid;place-items:center">${IC.trash}</span><span class="grow">내 데이터 모두 지우기</span></button>
    </div>
    <div class="menu-h">앱 정보</div>
    <div class="menu">${mi('data-go="about"', 'assets/icons/calendar.png', '온톤 소개와 사용 방법', '')}${mi('data-go="ai-info"', 'assets/icons/sparkle.png', 'AI 활용 안내', '')}<div class="mi"><span class="grow">버전</span><span class="v">1.6 · 과제용 프로토타입</span></div></div>
  </div>` };
}
function vMyPosts() {
  const posts = S.posts.filter(p => p.mine).sort((a, b) => b.createdAt - a.createdAt);
  const cm = [];
  S.posts.forEach(p => p.comments.forEach(c => { if (c.mine) cm.push({ p, c }); }));
  cm.sort((a, b) => b.c.createdAt - a.c.createdAt);
  return { html: `
  ${topBar('내가 쓴 글과 댓글')}
  <div class="pad"><div class="sec-h" style="margin-top:12px"><h2>내가 쓴 글 ${posts.length}</h2></div></div>
  <div class="pad list">${posts.map(postCard).join('') || '<p class="note">아직 쓴 글이 없어요.</p>'}</div>
  <div class="pad"><div class="sec-h"><h2>내가 단 댓글 ${cm.length}</h2></div><div class="list">${cm.map(({ p, c }) => `<button class="row tap" data-act="open-post" data-id="${esc(p.id)}"><div class="body"><span class="brand">${esc(p.title)}</span><span class="name" style="font-weight:600">${esc(c.body)}</span><span class="xs sub">${ago(c.createdAt)}</span></div></button>`).join('') || '<p class="note">아직 단 댓글이 없어요.</p>'}</div></div>` };
}
function vAbout() {
  return { html: `
  ${topBar('온톤 소개')}
  <div class="pad doc">
    <img src="assets/logo/vertical.png" alt="on tone" style="width:120px;margin:16px auto 32px">
    <p>온톤은 화장품이 많지 않은 화장 초보를 위해, <b>이미 가진 색조 화장품만으로</b> 퍼스널컬러와 오늘의 무드에 맞는 눈·볼·입술 조합을 찾아 주는 앱이에요.</p>
    <h2>사용 방법</h2>
    <div class="flow">
      <div class="s"><img src="${CHAR(S.profile.characterId).img}" alt="" style="border-radius:50%;object-fit:cover;object-position:50% 6%;background:var(--mint-soft)"><div><b>캐릭터·퍼스널컬러 설정</b><span>모르면 간단 셀프 체크로 참고 톤을 볼 수 있어요</span></div></div>
      <div class="s"><img src="assets/icons/pouch.png" alt=""><div><b>내 파우치에 등록</b><span>사진 글자 인식 또는 브랜드 → 제품 → 호수 선택</span></div></div>
      <div class="s"><img src="assets/icons/toggle.png" alt=""><div><b>오늘의 on-tone 하기</b><span>내 톤·무드·12톤 중에 골라 조합 받기</span></div></div>
      <div class="s"><img src="assets/icons/bookmark.png" alt=""><div><b>저장하고 나누기</b><span>조합 저장, 커뮤니티에 공유</span></div></div>
    </div>
    <h2>지금 동작하는 기능과 앞으로의 기능</h2>
    <div class="two-col">
      <div class="card"><h3>이 프로토타입에서 동작</h3><ul><li>캐릭터 4종·12톤 설정, 셀프 체크</li><li>사진 글자 인식(OCR)으로 DB 찾기</li><li>브랜드·제품·호수 직접 선택</li><li>보유 제품 기반 3단 조합 추천</li><li>무드 6가지 → 톤 연결</li><li>유통기한 D-day·홈 알림 배너</li><li>레시피 저장, 체험용 커뮤니티</li></ul></div>
      <div class="card"><h3>향후 기능 (아직 없음)</h3><ul><li>실제 회원 가입·게시판 서버</li><li>휴대폰 푸시 알림</li><li>얼굴 사진 퍼스널컬러 진단</li><li>팔레트 칸별 색 인식</li><li>DB에 없는 제품 추가 요청</li><li>쇼핑·가격 정보 연결</li></ul></div>
    </div>
    <h2>데이터 안내</h2>
    <ul>
      <li>화장품 DB: ${D.products.length}개 제품, ${D.shades.length}가지 색 (${esc(D.checked)} 조회 기준). 브랜드·판매처의 공개 자료를 근거로 12톤에 맞춰 분류했어요.</li>
      <li>톤 분류와 화면 속 색은 색 설명 기반 추정이라 실제 발색, 바르는 양, 조명에 따라 달라질 수 있어요.</li>
      <li>사진 글자 인식은 오픈소스 Tesseract.js로 이 기기 안에서 처리해요. 사진은 어디에도 올라가지 않아요.</li>
      <li>모든 기록은 이 브라우저에만 저장돼요. 다른 기기와 공유되지 않아요.</li>
    </ul>
    <h2>사용한 공개 자료</h2>
    <ul class="sm"><li>Pretendard 글꼴 (SIL OFL 1.1)</li><li>Tesseract.js 5 · 한글·영문 글자 데이터 (Apache-2.0)</li><li>영문 포인트 글꼴: godoRounded R을 쓰고, 기기에 없으면 Nunito(Google Fonts)로 표시</li></ul>
  </div>` };
}
function vAI() {
  return { html: `
  ${topBar('AI 활용 안내')}
  <div class="pad doc">
    <h2 style="margin-top:12px">앱을 만들 때 AI를 이렇게 썼어요</h2>
    <ul>
      <li><b>아이디어·조사·기획</b>: Claude와 함께 아이디어를 비교하고 비슷한 서비스를 조사해 기능 범위를 정했어요.</li>
      <li><b>화면 설계·디자인 콘셉트</b>: 정보 구조, 화면 흐름, 와이어프레임과 디자인 콘셉트 문서를 함께 정리했어요.</li>
      <li><b>개발</b>: 이 HTML·CSS·JavaScript 코드는 Claude가 기획서와 디자인 기준에 맞춰 작성하고, 브라우저에서 테스트하며 고쳤어요.</li>
    </ul>
    <h2>직접 정하고 만든 것</h2>
    <ul><li>주제와 기능 선택, 화면 구성 결정</li><li>로고·컬러·글꼴·3D 아이콘·캐릭터 (기획서)</li><li>화장품 DB에 넣을 제품 선정</li></ul>
    <h2>앱 안의 기능은 유료 AI를 쓰지 않아요</h2>
    <p>조합 추천은 정해 둔 규칙(톤 일치 점수, 유통기한 가산점)으로 계산하고, 사진 글자 인식은 기기 안에서 도는 오픈소스 OCR을 써요. 그래서 서버나 API 키 없이 링크만으로 실행돼요.</p>
  </div>` };
}

/* ---------- 라우터 ---------- */
const R = {
  intro: { v: vIntro, guest: 1 }, profile: { v: vProfile, guest: 1, parent: 'intro' }, tone: { v: vTone, guest: 1, parent: () => (S.onboarded ? ui.toneReturn || 'my' : 'profile') },
  check: { v: vCheck, guest: 1, parent: 'tone' }, home: { v: vHome }, today: { v: vToday, parent: 'home' }, recipe: { v: vRecipe, parent: 'today' },
  pouch: { v: vPouch, parent: 'home' }, add: { v: vAdd, parent: 'pouch' }, scan: { v: vScan, parent: 'add' }, pick: { v: vPick, parent: 'add' },
  confirm: { v: vConfirm, parent: () => ui.confirmFrom || 'pick' }, manual: { v: vManual, parent: () => ui.manualFrom || 'add' }, item: { v: vItem, parent: 'pouch' }, saved: { v: vSaved, parent: 'home' },
  'saved-recipe': { v: vSavedRecipe, parent: 'saved' }, community: { v: vCommunity }, post: { v: vPost, parent: () => ui.postFrom || 'community' },
  write: { v: vWrite, parent: () => ui.writeFrom || 'community' }, my: { v: vMy }, 'edit-profile': { v: vEditProfile, parent: 'my' },
  myposts: { v: vMyPosts, parent: 'my' }, about: { v: vAbout, parent: 'my' }, 'ai-info': { v: vAI, parent: 'my' }
};
const cur = () => { const h = decodeURIComponent(location.hash.slice(1)); return R[h] ? h : null; };
let lastRoute = null;
function go(name) { if (cur() === name) render(); else location.hash = name; }
function goBack() { const r = R[cur()] || {}; const p = typeof r.parent === 'function' ? r.parent() : r.parent; go(p || 'home'); }
function render() {
  let name = cur();
  if (!S.onboarded && !(name && R[name].guest)) name = 'intro';
  if (S.onboarded && (!name || name === 'intro' || name === 'profile')) name = 'home';
  if (name !== cur()) { location.replace('#' + name); return; }
  const out = R[name].v();
  if (out.redirect) { location.replace('#' + out.redirect); return; }
  const scr = $('#screen');
  const pb = out.nav ? 'has-nav' : out.foot ? 'has-foot' : '';
  scr.innerHTML = `<div class="view ${pb} ${lastRoute !== name ? 'anim' : ''}" style="${out.foot === 2 ? 'padding-bottom:210px' : out.pb ? 'padding-bottom:' + out.pb + 'px' : ''}">${out.html}</div>`;
  const dock = $('#dock'); dock.innerHTML = '';
  $$('.view > .foot, .view > .fab', scr).forEach(el => dock.appendChild(el));
  const nav = $('#nav'); nav.hidden = !out.nav;
  $$('#nav a').forEach(a => { const on = a.dataset.tab === out.nav; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (lastRoute !== name) scr.scrollTop = 0;
  lastRoute = name;
  applyTints($("#phone"));
  closeSheet();
}

/* ---------- 동작 ---------- */
function startOCR(source, sampleShade) {
  ui.scan = { status: 'loading', statusText: '인식 엔진 준비 중', pct: 0, sampleShade: sampleShade || null, preview: source instanceof HTMLCanvasElement ? source.toDataURL('image/png') : URL.createObjectURL(source) };
  render();
  window.OnToneOCR.run(source, m => {
    const s = ui.scan; if (!s) return;
    s.statusText = OCR_STATUS[m.status] || s.statusText; s.pct = Math.round((m.progress || 0) * 100);
    const a = $('#ocrStatus'), b = $('#ocrBar'), c = $('#ocrPct');
    if (a) a.textContent = s.statusText; if (b) b.style.width = s.pct + '%'; if (c) c.textContent = s.pct + '%';
  }).then(r => {
    ui.scan.text = r.text; ui.scan.result = window.OnToneOCR.match(r.text); ui.scan.status = 'done';
  }).catch(e => {
    ui.scan.status = 'error'; ui.scan.error = String((e && e.message) || e);
  }).finally(() => { if (cur() === 'scan') render(); });
}
function openConfirm(shadeId, from) {
  const sh = SHADES[shadeId]; if (!sh) return;
  ui.confirm = { shadeId, openedAt: today(), pao: PAO(PRODUCTS[sh.p]), custom: '', from };
  ui.confirmFrom = from;
  go('confirm');
}
function refreshConfirmExp() {
  const c = ui.confirm; if (!c) return;
  const exp = c.custom && validYmd(c.custom) ? c.custom : validYmd(c.openedAt) ? addMonths(c.openedAt, c.pao) : null;
  const el = $('#cExp'); if (!el || !exp) return;
  el.textContent = fmt(exp);
  const badge = el.nextElementSibling; if (badge) badge.outerHTML = ddayBadge(exp);
}
function shareRecipe(r) {
  ui.share = JSON.parse(JSON.stringify(r)); ui.write = null; ui.board = 'today'; ui.writeFrom = cur(); go('write');
}
const ACT = {
  'try-sample': () => {
    S.profile = { nickname: '온톤', characterId: 'waves', toneId: 'SL' };
    S.settings.sampleMode = true; S.samplePouch = makeSamplePouch(); S.onboarded = true; save();
    toast('샘플 파우치로 둘러보는 중이에요', 'pouch'); go('home');
  },
  'pick-char': el => {
    ui.draft.characterId = el.dataset.id;
    $$('.char-opt').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  },
  'profile-save': el => {
    const nick = (ui.draft.nickname || '').trim();
    if (!nick) { toast('닉네임을 입력해 주세요'); $('#nick')?.focus(); return; }
    S.profile.nickname = nick; S.profile.characterId = ui.draft.characterId;
    if (el.dataset.mode === 'edit' && ui.draft.toneId) S.profile.toneId = ui.draft.toneId;
    save(); ui.draft = null;
    if (el.dataset.mode === 'onboard') { ui.toneDraft = S.profile.toneId; go('tone'); } else { toast('프로필을 저장했어요', 'sparkle'); go('my'); }
  },
  'pick-ptone': el => {
    ui.draft.toneId = el.dataset.id;
    $$('.tone-opt').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#toneGuide').innerHTML = guideBox(ui.draft.toneId);
  },
  'pick-tone': el => {
    ui.toneDraft = el.dataset.id;
    $$('.tone-opt').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#toneGuide').innerHTML = guideBox(ui.toneDraft);
  },
  'tone-done': () => {
    if (!ui.toneDraft) { toast('톤을 골라 주세요'); return; }
    S.profile.toneId = ui.toneDraft; const first = !S.onboarded; S.onboarded = true; save();
    const back = ui.toneReturn; ui.toneDraft = undefined; ui.toneReturn = null;
    if (first) { toast(`${S.profile.nickname}님, 환영해요!`, 'sparkle'); go('home'); } else { toast('퍼스널컬러를 바꿨어요', 'sparkle'); go(back || 'my'); }
  },
  'tone-skip': () => { S.profile.toneId = null; S.onboarded = true; save(); ui.toneDraft = undefined; go('home'); },
  'edit-tone': () => { ui.toneDraft = S.profile.toneId; ui.toneReturn = cur() === 'tone' ? ui.toneReturn : cur(); go('tone'); },
  'quiz': el => { ui.quiz[el.dataset.q] = el.dataset.v; ui.quiz[el.dataset.q + '_l'] = el.dataset.l; render(); },
  'quiz-use': el => { ui.toneDraft = el.dataset.id; toast(`${josa(TONES[el.dataset.id].name, '을', '를')} 골라 뒀어요`); go('tone'); },
  'open-today': () => { if (S.lastRecipe) { ui.recipe = S.lastRecipe; go('recipe'); } else go('today'); },
  'go-expiry': () => { ui.pf = '전체'; ui.ps = 'expiry'; go('pouch'); },
  'today-mode': el => { ui.today.mode = el.dataset.id; render(); },
  'pick-mood': el => { ui.today.mood = el.dataset.id; render(); },
  'today-tone': el => { ui.today.tone = el.dataset.id; render(); },
  'sample-on': () => { S.settings.sampleMode = true; if (!S.samplePouch) S.samplePouch = makeSamplePouch(); save(); toast('샘플 파우치를 켰어요', 'pouch'); render(); },
  'make-recipe': el => {
    const t = el.dataset.target; if (!TONES[t]) return;
    const st = ui.today || {};
    const rc = buildRecipe(t, { mode: st.mode, mood: st.mood });
    ui.recipe = rc; S.lastRecipe = rc; S.today = { date: today(), tone: t }; save(); go('recipe');
  },
  'save-recipe': () => {
    const rc = ui.recipe; if (!rc) return;
    if (!usableCount(rc)) { toast('사용 가능한 제품을 먼저 등록해 주세요'); return; }
    if (!rc.id) rc.id = uid();
    if (!S.saved.some(s => s.id === rc.id)) S.saved.unshift(JSON.parse(JSON.stringify(rc)));
    S.lastRecipe = rc; save(); toast('톤 레시피를 저장했어요', 'sparkle'); render();
  },
  'share-recipe': () => { if (ui.recipe && usableCount(ui.recipe)) shareRecipe(ui.recipe); else toast('사용 가능한 제품을 먼저 등록해 주세요'); },
  'pf': el => { ui.pf = el.dataset.id; render(); },
  'ps': () => { ui.ps = (ui.ps || 'expiry') === 'expiry' ? 'recent' : 'expiry'; render(); },
  'open-item': el => { ui.itemId = el.dataset.id; go('item'); },
  'start-scan': () => { if (!ui.scan || ui.scan.status !== 'loading') ui.scan = { status: 'idle' }; go('scan'); },
  'start-pick': () => { ui.pick = { brand: null, product: null }; go('pick'); },
  'ocr-sample': async () => { const s = await window.OnToneOCR.sampleLabel(); startOCR(s.canvas, s.shade); },
  'ocr-rematch': () => { const t = $('#ocrText').value; ui.scan.text = t; ui.scan.result = window.OnToneOCR.match(t); render(); },
  'pick-brand': el => { ui.pick = { brand: el.dataset.id, product: null }; render(); },
  'pick-product': el => { const p = PRODUCTS[el.dataset.id]; if (!p) return; ui.pick = { brand: p.brand, product: p.id }; if (cur() !== 'pick') go('pick'); else render(); },
  'pick-reset': () => { ui.pick = { brand: null, product: null }; render(); },
  'pick-unproduct': () => { ui.pick.product = null; render(); },
  'pick-back': () => { const pk = ui.pick || {}; if (pk.product) { pk.product = null; render(); } else if (pk.brand) { pk.brand = null; render(); } else go('add'); },
  'pick-shade': el => openConfirm(el.dataset.id, cur() === 'scan' ? 'scan' : 'pick'),
  'start-manual': el => { ui.manual = null; ui.manualFrom = (el && el.dataset.from) || 'add'; go('manual'); },
  'm-cat': el => {
    const m = ui.manual; const prevDef = m.cat ? addMonths(today(), PAO({ cat: m.cat, id: '' })) : '';
    m.cat = el.dataset.id; if (!m.exp || m.exp === prevDef) m.exp = addMonths(today(), PAO({ cat: m.cat, id: '' }));
    if (!m.colorTouched) m.color = CAT_DEF_COLOR[m.cat][0];
    render();
  },
  'manual-add': () => {
    const m = ui.manual; if (!m) return;
    if (!m.cat) { toast('종류를 골라 주세요'); return; }
    if (!m.name.trim()) { toast('제품명을 입력해 주세요'); $('#mName')?.focus(); return; }
    const exp = m.exp || $('#mExp').value;
    if (!validYmd(exp)) { toast('사용기한을 확인해 주세요'); return; }
    const pid = 'u-' + uid(), tone = TONES[m.tone] ? m.tone : null;
    const base = col(m.color || CAT_DEF_COLOR[m.cat][0]);
    const prod = { id: pid, cat: m.cat, brand: m.brand.trim() || '직접 입력', name: m.name.trim(), icon: CAT_PICON[m.cat], custom: true, brandEn: [], nameEn: [] };
    const shade = { id: pid + ':1', p: pid, no: '', name: m.shade.trim() || m.name.trim(), ed: null, t1: tone, t2: null, note: '직접 입력한 제품이에요.', bt: null, basis: '사용자 직접 입력', st: tone ? 'user' : 'unclassified', c: m.cat === '팔레트' ? [base, base, base] : [base], custom: true, al: [], src: [] };
    S.custom.products.push(prod); S.custom.shades.push(shade); registerCustom();
    const pao = PAO(prod);
    pouch().push({ id: uid(), shadeId: shade.id, openedAt: today(), expiresAt: exp, pao, addedAt: Date.now(), source: 'custom' });
    save(); ui.manual = null; ui.scan = null; ui.pf = '전체'; ui.ps = 'recent';
    toast(tone ? '파우치에 넣었어요' : '미분류로 파우치에 넣었어요', 'pouch'); go('pouch');
  },
  'confirm-add': () => {
    const c = ui.confirm; if (!c) return;
    if (!validYmd(c.openedAt)) { toast('개봉일을 확인해 주세요'); return; }
    const sh = SHADES[c.shadeId];
    const exp = c.custom && validYmd(c.custom) ? c.custom : addMonths(c.openedAt, c.pao);
    pouch().push({ id: uid(), shadeId: sh.id, openedAt: c.openedAt, expiresAt: exp, pao: c.pao, addedAt: Date.now(), source: c.from === 'scan' ? 'ocr' : 'manual' });
    save(); ui.confirm = null; ui.scan = null; ui.pf = '전체'; ui.ps = 'recent';
    toast('파우치에 넣었어요', 'pouch'); go('pouch');
  },
  'item-save': () => {
    const it = pouch().find(i => i.id === ui.itemId); if (!it) return;
    const o = $('#iOpened').value, e = $('#iExp').value;
    if (!validYmd(o) || !validYmd(e)) { toast('날짜를 확인해 주세요'); return; }
    it.openedAt = o; it.expiresAt = e; save(); toast('날짜를 저장했어요', 'calendar'); render();
  },
  'item-del': () => sheet({ title: '파우치에서 뺄까요?', body: '저장한 레시피에 들어 있는 기록은 그대로 남아요.', ok: '빼기' }, () => {
    const arr = pouch(), i = arr.findIndex(x => x.id === ui.itemId); if (i > -1) arr.splice(i, 1); save(); toast('파우치에서 뺐어요'); go('pouch');
  }),
  'open-saved': el => { ui.savedId = el.dataset.id; go('saved-recipe'); },
  'share-saved': () => { const r = S.saved.find(x => x.id === ui.savedId); if (r && usableCount(r)) shareRecipe(r); },
  'del-saved': () => sheet({ title: '이 레시피를 삭제할까요?', body: '삭제하면 되돌릴 수 없어요.', ok: '삭제' }, () => {
    S.saved = S.saved.filter(x => x.id !== ui.savedId); save(); toast('레시피를 삭제했어요'); go('saved');
  }),
  'board': el => { ui.board = el.dataset.id; render(); },
  'write': () => { ui.share = null; ui.write = null; ui.writeFrom = 'community'; go('write'); },
  'open-post': el => { ui.postId = el.dataset.id; ui.postFrom = cur(); go('post'); },
  'like': () => {
    const i = S.likes.indexOf(ui.postId);
    if (i > -1) S.likes.splice(i, 1); else S.likes.push(ui.postId);
    save(); render();
  },
  'add-cmt': () => {
    const p = S.posts.find(x => x.id === ui.postId), b = $('#cmtBody').value.trim();
    if (!p) return; if (!b) { toast('댓글을 입력해 주세요'); return; }
    p.comments.push({ id: uid(), nick: S.profile.nickname, charId: S.profile.characterId, body: b, createdAt: Date.now(), mine: true });
    save(); render(); toast('댓글을 남겼어요');
  },
  'del-post': () => sheet({ title: '글을 삭제할까요?', body: '삭제하면 되돌릴 수 없어요.', ok: '삭제' }, () => {
    S.posts = S.posts.filter(x => x.id !== ui.postId); save(); toast('글을 삭제했어요'); go('community');
  }),
  'w-board': el => { ui.write.board = el.dataset.id; render(); },
  'write-submit': () => {
    const w = ui.write; const t = (w.title || '').trim(), b = (w.body || '').trim();
    if (!t) { toast('제목을 입력해 주세요'); $('#wTitle')?.focus(); return; }
    if (!b) { toast('내용을 입력해 주세요'); $('#wBody')?.focus(); return; }
    let recipe = null;
    if (w.attach === 'share' && ui.share) recipe = ui.share;
    else if (w.attach !== 'none') recipe = S.saved.find(r => r.id === w.attach) || null;
    const post = { id: uid(), board: w.board, author: { nick: S.profile.nickname, charId: S.profile.characterId, tone: S.profile.toneId }, title: t, body: b, recipe: recipe ? JSON.parse(JSON.stringify(recipe)) : null, createdAt: Date.now(), baseLikes: 0, comments: [], mine: true };
    S.posts.push(post); save(); ui.board = w.board; ui.write = null; ui.share = null;
    toast('글을 올렸어요', 'chat'); ui.postId = post.id; ui.postFrom = 'community'; location.replace('#post'); if (cur() === 'post') render();
  },
  'reset': () => sheet({ title: '내 데이터를 모두 지울까요?', body: '프로필, 파우치, 저장한 레시피, 내가 쓴 글이 이 기기에서 모두 지워져요. 되돌릴 수 없어요.', ok: '모두 지우기' }, () => {
    try { localStorage.removeItem(KEY); } catch (e) { }
    S = fresh(); S.posts = seedPosts(); S.seeded = true; save();
    Object.keys(ui).forEach(k => delete ui[k]); toast('모두 지웠어요'); go('intro');
  })
};
const CHG = {
  'ocr-file': el => { const f = el.files && el.files[0]; if (f) startOCR(f); },
  'c-pao': el => { ui.confirm.pao = Number(el.value); refreshConfirmExp(); },
  'm-tone': el => { ui.manual.tone = el.value; },
  'item-tone': el => {
    const it = pouch().find(i => i.id === ui.itemId); const sh = it && SHADES[it.shadeId]; if (!sh || !sh.custom) return;
    sh.t1 = TONES[el.value] ? el.value : null; sh.st = sh.t1 ? 'user' : 'unclassified';
    save(); toast(sh.t1 ? `${ro(TONES[sh.t1].name)} 정했어요` : '미분류로 바꿨어요', 'palette'); render();
  },
  'set-banner': el => { S.settings.expiryBanner = el.checked; save(); toast(el.checked ? '유통기한 배너를 켰어요' : '유통기한 배너를 껐어요'); },
  'set-sample': el => {
    S.settings.sampleMode = el.checked; if (el.checked && !S.samplePouch) S.samplePouch = makeSamplePouch(); save();
    toast(el.checked ? '샘플 파우치로 바꿨어요' : '내 파우치로 돌아왔어요', 'pouch'); render();
  },
  'w-att': el => { ui.write.attach = el.value; }
};
const INP = {
  'nick': el => { ui.draft.nickname = el.value; },
  'shade-q': el => {
    const q = el.value.trim().toLowerCase();
    $$('#shadeList .shade-row').forEach(r => { r.hidden = q && !r.dataset.q.includes(q); });
  },
  'c-opened': el => { ui.confirm.openedAt = el.value; refreshConfirmExp(); },
  'c-custom': el => { ui.confirm.custom = el.value; refreshConfirmExp(); },
  'm-name': el => { ui.manual.name = el.value; },
  'm-brand': el => { ui.manual.brand = el.value; },
  'm-shade': el => { ui.manual.shade = el.value; },
  'm-exp': el => { ui.manual.exp = el.value; },
  'm-color': el => { ui.manual.color = el.value; ui.manual.colorTouched = true; },
  'i-opened': el => {
    const it = pouch().find(i => i.id === ui.itemId); if (!it || !validYmd(el.value)) return;
    $('#iExp').value = addMonths(el.value, it.pao || PAO(PRODUCTS[SHADES[it.shadeId].p]));
  },
  'w-title': el => { ui.write.title = el.value; },
  'w-body': el => { ui.write.body = el.value; }
};

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-sheet-close]')) { closeSheet(); return; }
  if (t.closest('[data-sheet-ok]')) { const f = sheetOk; closeSheet(); if (f) f(); return; }
  if (t.closest('[data-back]')) { goBack(); return; }
  const g = t.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
  const a = t.closest('[data-act]');
  if (a && !a.matches('input,select,textarea') && ACT[a.dataset.act]) ACT[a.dataset.act](a, e);
});
document.addEventListener('change', e => { const a = e.target.closest('[data-act]'); if (a && CHG[a.dataset.act]) CHG[a.dataset.act](a, e); });
document.addEventListener('input', e => { const a = e.target.closest('[data-in]'); if (a && INP[a.dataset.in]) INP[a.dataset.in](a, e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOk) closeSheet(); });
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => {
  const d = e.target.closest && e.target.closest('#drop'); if (!d) return;
  e.preventDefault(); const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (f && /^image\//.test(f.type)) startOCR(f);
});

/* ---------- 시작 ---------- */
if (!S.seeded) { S.posts = seedPosts().concat(S.posts || []); S.seeded = true; save(); }
window.addEventListener('hashchange', render);
render();
const sp = $('#splash');
setTimeout(() => sp.classList.add('out'), 3200);
}
