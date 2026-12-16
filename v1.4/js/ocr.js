/* 온톤 사진 글자 인식(OCR) + 화장품 DB 매칭
   - Tesseract.js 5 (오픈소스, Apache-2.0)를 앱 폴더 안 파일로 불러와 브라우저 안에서만 처리해요.
   - 사진은 어디에도 업로드되지 않아요. */
(function () {
  'use strict';
  const D = window.ONTONE_DATA;
  const BY_P = {};
  D.shades.forEach(s => (BY_P[s.p] = BY_P[s.p] || []).push(s));

  const abs = p => new URL(p, location.href).href;
  let workerP = null;
  let progressCb = null;

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (window.Tesseract) return res();
      const s = document.createElement('script');
      s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error('script'));
      document.head.appendChild(s);
    });
  }

  // 사진 인식 파일(엔진·글자 데이터)이 이 링크에 함께 있는지 확인해요.
  let availP = null;
  function available() {
    if (!availP) availP = fetch('vendor/tesseract/tesseract.min.js', { cache: 'force-cache' }).then(r => r.ok).catch(() => false);
    return availP;
  }

  function getWorker() {
    if (!workerP) {
      workerP = (async () => {
        try { await loadScript('vendor/tesseract/tesseract.min.js'); } catch (e) { throw new Error('engine-missing'); }
        const w = await window.Tesseract.createWorker(['kor', 'eng'], 1, {
          workerPath: abs('vendor/tesseract/worker.min.js'),
          corePath: abs('vendor/tesseract/core'),
          langPath: abs('tessdata'),
          logger: m => { if (progressCb) progressCb(m); },
          errorHandler: e => console.warn('[ocr]', e)
        });
        await w.setParameters({ preserve_interword_spaces: '1' });
        return w;
      })().catch(e => { workerP = null; throw e; });
    }
    return workerP;
  }

  function loadImage(url) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  }

  // 사진을 적당한 크기로 줄이고 흑백 + 대비를 높여 인식률을 올려요.
  function prep(img) {
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const scale = Math.min(1, 1800 / Math.max(w0, h0));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w0 * scale)); cv.height = Math.max(1, Math.round(h0 * scale));
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    try {
      const im = cx.getImageData(0, 0, cv.width, cv.height), a = im.data, n = a.length / 4;
      const hist = new Uint32Array(256), L = new Uint8Array(n);
      for (let i = 0, j = 0; j < n; i += 4, j++) { const l = (a[i] * 299 + a[i + 1] * 587 + a[i + 2] * 114) / 1000 | 0; L[j] = l; hist[l]++; }
      let lo = 0, hi = 255, acc = 0;
      for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.02) { lo = v; break; } }
      acc = 0;
      for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.02) { hi = v; break; } }
      const span = Math.max(30, hi - lo);
      for (let i = 0, j = 0; j < n; i += 4, j++) { const v = Math.max(0, Math.min(255, (L[j] - lo) * 255 / span)); a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
      cx.putImageData(im, 0, 0);
    } catch (e) { /* 그대로 사용 */ }
    return cv;
  }

  async function run(source, onProgress) {
    progressCb = onProgress || null;
    let canvas, previewUrl;
    if (source instanceof HTMLCanvasElement) {
      canvas = source; previewUrl = source.toDataURL('image/png');
    } else {
      previewUrl = URL.createObjectURL(source);
      const img = await loadImage(previewUrl);
      canvas = prep(img);
    }
    const w = await getWorker();
    const { data } = await w.recognize(canvas);
    progressCb = null;
    return { text: (data && data.text || '').trim(), previewUrl };
  }

  /* ---------- 매칭 ---------- */
  const N = s => String(s || '').toLowerCase().normalize('NFC').replace(/[^0-9a-z가-힣&]/g, '');
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function grams(s) { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; }
  function dice(a, b) {
    if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
    const A = grams(a), B = grams(b); let x = 0;
    for (const [k, v] of A) x += Math.min(v, B.get(k) || 0);
    return 2 * x / (a.length + b.length - 2);
  }
  function fuzzyIn(text, key) {
    if (!key || key.length < 2) return 0;
    if (text.includes(key)) return 1;
    const L = key.length; let best = 0;
    for (let w = Math.max(2, L - 1); w <= L + 1; w++) {
      for (let i = 0; i + w <= text.length; i++) { const d = dice(text.slice(i, i + w), key); if (d > best) best = d; }
    }
    return best;
  }

  // 같은 위치의 글자를 비교해요. OCR이 한두 글자만 잘못 읽은 경우(손웜수템 → 손월수템)를 잡아요.
  function charSim(text, key) {
    const L = key.length; if (L < 3 || text.length < L) return 0;
    let best = 0;
    for (let i = 0; i + L <= text.length; i++) { let m = 0; for (let j = 0; j < L; j++) if (text[i + j] === key[j]) m++; if (m > best) best = m; }
    return best / L;
  }
  // 호수 번호 점수: 줄 맨 앞에 있으면 높게, 줄 중간이면 낮게. 그림이 "(7)"처럼 읽힌 잡음은 빼요.
  function numScore(lines, no) {
    const full = no.toLowerCase().replace(/^0+(?=\d)/, '');
    const digits = (no.match(/\d+/) || [''])[0].replace(/^0+(?=\d)/, '');
    const head = '(no\\.?\\s*|#\\s*)?0*', tail = '\\s*(호)?(?![0-9a-z])';
    const atStart = new RegExp('^\\s*' + head + escRe(full) + tail, 'i');
    const inside = new RegExp('(^|[^0-9a-z])' + head + escRe(full) + tail, 'i');
    const digitsStart = digits && digits !== full ? new RegExp('^\\s*\\S{0,2}?0*' + escRe(digits) + '(?![0-9])') : null;
    let best = 0;
    for (const l of lines) {
      if (atStart.test(l)) best = Math.max(best, 3);
      else if (inside.test(l)) best = Math.max(best, 1.5);
      else if (digitsStart && digitsStart.test(l)) best = Math.max(best, 1.5);
    }
    return best;
  }

  function match(text) {
    const t = N(text);
    const lines = String(text || '').toLowerCase().split(/\n+/).map(l => l.replace(/\(\s*\d{1,2}\s*\)/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (t.length < 2) return { products: [], candidates: [] };
    const prods = D.products.map(p => {
      const b = Math.max(...[p.brand].concat(p.brandEn).map(k => fuzzyIn(t, N(k))));
      const n = Math.max(...[p.name].concat(p.nameEn).map(k => fuzzyIn(t, N(k))));
      let s = 0;
      if (b >= 0.99) s += 4; else if (b >= 0.7) s += 2.5 * b;
      if (n >= 0.99) s += 4; else if (n >= 0.55) s += 4 * n;
      return { p, s, brand: b, name: n };
    }).filter(x => x.s >= 2).sort((a, b) => b.s - a.s);

    const out = [];
    for (const { p, s } of prods.slice(0, 4)) {
      for (const sh of BY_P[p.id] || []) {
        let ss = 0;
        const nm = N(sh.name);
        if (nm.length >= 2) {
          const f = nm.length >= 3 ? Math.max(fuzzyIn(t, nm), charSim(t, nm)) : (t.includes(nm) ? 1 : 0);
          if (f >= 0.99) ss += 5; else if (f >= 0.75) ss += 4 * f;
          else {
            // 여러 단어 이름은 맞게 읽힌 단어만큼 조금 더해요 (애프리콧 밀크 → '밀크'만 읽힌 경우)
            const pn = N(p.brand + p.name + (p.nameEn || []).join(''));
            const words = String(sh.name).split(/\s+/).map(N).filter(w => w.length >= 2 && !pn.includes(w));
            if (words.length >= 2) { const hit = words.filter(w => t.includes(w)).length; if (hit) ss += 2 * hit / words.length; }
          }
        }
        for (const al of sh.al || []) {
          const k = N(al);
          if (k.length >= 3 && !/^\d+호?$/.test(k) && t.includes(k)) ss = Math.max(ss, 4.5);
        }
        if (sh.no) ss += numScore(lines, sh.no);
        out.push({ shade: sh, product: p, score: s + ss, shadeScore: ss });
      }
    }
    out.sort((a, b) => b.score - a.score);
    return { products: prods, candidates: out.filter(c => c.shadeScore > 0).slice(0, 6) };
  }

  /* ---------- 예시 라벨 (가상으로 그린 이미지) ---------- */
  const labelPool = () => D.shades.filter(s => ['rb', 'glow', 'roj', 'lil', 'col', 'alt'].includes(s.p) && s.no && s.name && s.st === 'assessed');
  async function sampleLabel(shadeId) {
    const pool = labelPool();
    const sh = pool.find(s => s.id === shadeId) || pool[Math.floor(Math.random() * pool.length)];
    const p = D.products.find(x => x.id === sh.p);
    const lines = [(p.brandEn[0] || p.brand).toUpperCase(), p.brand + ' ' + p.name, (p.nameEn[0] || '').toUpperCase(), sh.no + ' ' + sh.name, '온톤 예시 라벨 · 실제 제품 사진이 아니에요'];
    try { await document.fonts.load('800 60px "Pretendard Variable"', lines.join(' ')); } catch (e) { }
    const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 620;
    const cx = cv.getContext('2d');
    const g = cx.createLinearGradient(0, 0, 1000, 620); g.addColorStop(0, '#fff6fb'); g.addColorStop(1, '#f4fff4');
    cx.fillStyle = g; cx.fillRect(0, 0, 1000, 620);
    cx.fillStyle = sh.c[0]; cx.beginPath(); cx.arc(850, 150, 80, 0, Math.PI * 2); cx.fill();
    const F = '"Pretendard Variable", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    const put = (text, weight, size, y, color, maxW) => {
      let s = size;
      cx.font = `${weight} ${s}px ${F}`;
      while (cx.measureText(text).width > (maxW || 860) && s > 22) { s -= 2; cx.font = `${weight} ${s}px ${F}`; }
      cx.fillStyle = color; cx.fillText(text, 70, y);
    };
    put((p.brandEn[0] || p.brand).toUpperCase(), 700, 44, 120, '#111', 680);
    put(p.brand + ' ' + p.name, 800, 62, 250, '#111');
    put((p.nameEn[0] || '').toUpperCase(), 600, 40, 320, '#333');
    put(sh.no + ' ' + sh.name, 800, 76, 460, '#111');
    put('온톤 예시 라벨 · 실제 제품 사진이 아니에요', 500, 30, 560, '#666');
    return { canvas: cv, shade: sh };
  }

  window.OnToneOCR = { run, match, sampleLabel, available, labelPool: () => labelPool().map(s => s.id) };
})();
