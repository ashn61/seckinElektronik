import * as T from 'three';
import { plug, Cable, socket, tv, laptop, phones, vacuum, scooter, tea, ready } from './models.js';

/* Marka ya da kategori değişirse yalnızca bu liste düzenlenir */
const WEB = 'https://www.seckinelektronik.com.tr/';
const PRODUCTS = [
  { ad: 'TV ve ses', baslik: 'Televizyon ve ses sistemleri', markalar: ['Philips', 'Sony', 'TCL', 'Thomson', 'Awox', 'Fobem'], bg: '#f5f5f3', ink: 'dark', yaw: -.38 },
  { ad: 'Bilgisayar', baslik: 'Bilgisayar', markalar: ['Casper'], bg: '#1476c6', ink: 'light', yaw: -.5, make: laptop, s: 1 },
  { ad: 'Telefon', baslik: 'Telefon', markalar: ['General Mobile'], bg: '#ffd24a', ink: 'dark', yaw: -.12, make: phones, s: 1 },
  { ad: 'Süpürge', baslik: 'Süpürge', markalar: ['Dyson', 'Viomi'], bg: '#f5f5f3', ink: 'dark', yaw: .35, make: vacuum, s: 1.12 },
  { ad: 'Scooter', baslik: 'Elektrikli scooter', markalar: ['Segway'], bg: '#212427', ink: 'light', yaw: -.55, make: scooter, s: 1.08 },
  { ad: 'Mutfak', baslik: 'Mutfak aletleri', markalar: ['Korkmaz'], bg: '#1476c6', ink: 'light', yaw: -.3, make: tea, s: 1.12 },
];

/* Logo dosyası ve metin satırındaki göz kararı yüksekliği (px); plaka: zeminiyle birlikte kullanılan logo */
const LOGOS = {
  Philips: ['philips.svg', 27], Sony: ['sony.svg', 25], TCL: ['tcl.svg', 31], Thomson: ['thomson.svg', 46], Awox: ['awox.svg', 21], Fobem: ['fobem.png', 27],
  Casper: ['casper.svg', 58], 'General Mobile': ['general-mobile.png', 22], Dyson: ['dyson.svg', 50], Viomi: ['viomi.svg', 34], Segway: ['segway.png', 58], Korkmaz: ['korkmaz.svg', 104, 'plaka'],
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- İçerik ---------- */
const devs = $('#devs'), tabs = el('div', { className: 'tabs' });
PRODUCTS.forEach((p, i) => {
  const ul = el('ul', { className: 'brands' }, ...p.markalar.map(m => { const [src, h, c = ''] = LOGOS[m] || [], li = el('li', src ? {} : { textContent: m }); if (src) { const im = el('img', { src: 'assets/logos/' + src, alt: m, className: c }); im.style.setProperty('--h', h + 'px'); li.append(im); } return li; }));
  const b = el('a', { className: 'btn', href: '#kayit', textContent: 'Bu ürün için kayıt aç' });
  b.onclick = () => pick(i);
  devs.append(el('div', { className: 'copy step ' + p.ink }, el('h2', { textContent: p.baslik }), ul, el('div', { className: 'acts' }, b)));
  const t = el('button', { type: 'button', textContent: p.ad }); t.onclick = () => goStep(i); tabs.append(t);
  b.onfocus = () => { if (b.matches(':focus-visible')) goStep(i); };
});
devs.append(tabs);

/* ---------- Form ---------- */
const form = $('#form'), fu = form.elements.urun, fm = form.elements.marka;
PRODUCTS.forEach((p, i) => fu.append(new Option(p.ad, i))); fu.append(new Option('Diğer', 'x'));
function brands() { const p = PRODUCTS[fu.value]; fm.replaceChildren(...(p ? p.markalar : []).map(m => new Option(m)), new Option('Diğer')); }
function pick(i) { fu.value = i; brands(); }
fu.onchange = brands; brands();
form.addEventListener('submit', e => {
  e.preventDefault();
  const { ad, tel, ariza } = form.elements, digits = tel.value.replace(/\D/g, '');
  const bad = [[ad, !ad.value.trim(), 'Adınızı yazın.'], [tel, digits.length < 10 || digits.length > 13, 'Telefon numaranızı alan koduyla yazın, örneğin 05xx xxx xx xx.'], [ariza, !ariza.value.trim(), 'Arızayı ya da talebinizi kısaca yazın.']];
  bad.forEach(([f, x]) => f.setAttribute('aria-invalid', x));
  const first = bad.find(b => b[1]); $('#f-err').textContent = first ? first[2] : '';
  if (first) return first[0].focus();
  const text = `Merhaba, servis kaydı oluşturmak istiyorum.\nAd soyad: ${ad.value.trim()}\nTelefon: ${tel.value.trim()}\nÜrün: ${fu.selectedOptions[0].text}, ${fm.value}\nArıza/talep: ${ariza.value.trim()}`;
  open('https://api.whatsapp.com/send?phone=905331522661&text=' + encodeURIComponent(text), '_blank', 'noopener');
});

/* Mesai durumu, Türkiye saatine göre */
function hours() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  $('#open').textContent = p.weekday !== 'Sun' && +p.hour >= 9 && +p.hour < 18 ? 'Şu an mesai saatleri içindeyiz.' : 'Şu an mesai saatleri dışındayız.';
}
hours(); setInterval(hours, 60000);

/* ---------- Kaydırma ölçümü ---------- */
const S = {}; let W, H, sy = scrollY, mobile;
const secs = $$('main > section');
function measure() {
  W = document.documentElement.clientWidth; H = innerHeight; mobile = W <= 820 || W <= H;
  secs.forEach(s => { S[s.id] = { top: s.offsetTop, h: s.offsetHeight, el: s }; });
}
const prog = id => clamp((sy - S[id].top) / (S[id].h - H));
const enter = id => clamp((sy - S[id].top + H) / H);
const N = PRODUCTS.length;
function goStep(i) { scrollTo({ top: S.urunler.top + (S.urunler.h - H) * i / (N - 1) }); }
function steps(root, i) { $$('.step', root).forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('past', k < i); }); }

/* ---------- Dükkân: kapıdan ve ekrandan geçiş ---------- */
const rooms = $$('.room').map(r => ({ el: r, img: $('img', r) })), caps = $$('.cap');
const PORTAL = [
  { q: [[621, 441], [751, 447], [751, 745], [622, 758]], fx: .43 },
  { q: [[915, 574], [1053, 574], [1049, 707], [912, 689]], fx: .61 },
  { fx: .5 },
];
const IW = 1600, IH = 1200;
function place(room, fx, z, cx, cy) { // z=1 ekranı kaplar; (cx,cy) görüntü merkezinin ekrandaki yeri
  const k = Math.max(W / IW, H / IH) * z, spare = IW * k - W * z;
  const x = cx - W * z / 2 - spare * fx, y = cy - IH * k / 2;
  room.img.style.width = IW + 'px'; room.img.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  return { x, y, k };
}
function shop(p) {
  if (calm) p = p < .33 ? 0 : p < .72 ? .5 : 1;
  const t = [ss(.1, .42, p), ss(.55, .87, p)];
  let z = 1, cx = W / 2, cy = H / 2;
  rooms.forEach((r, i) => {
    const vis = i === 0 ? t[0] < 1 : i === 1 ? t[0] > 0 && t[1] < 1 : t[1] > 0;
    r.el.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) { z = 1; cx = W / 2; cy = H / 2; return; }
    const P = PORTAL[i];
    if (!P.q) { place(r, P.fx, z, cx, cy); return; }
    const u = t[i], b = place(r, P.fx, z, cx, cy);
    if (!u) return;
    const q0 = P.q.map(([x, y]) => [b.x + x * b.k, b.y + y * b.k]), xs = q0.map(q => q[0]), ys = q0.map(q => q[1]);
    const l = Math.max(xs[0], xs[3]), rr = Math.min(xs[1], xs[2]), tp = Math.max(ys[0], ys[1]), bt = Math.min(ys[2], ys[3]);
    const Z = Math.max(W / (rr - l), H / (bt - tp)) * 1.03, c = [(l + rr) / 2, (tp + bt) / 2];
    const s = Math.exp(Math.log(Z) * u), o = [(Z * c[0] - W / 2) / (Z - 1), (Z * c[1] - H / 2) / (Z - 1)];
    const f = ([x, y]) => [o[0] + (x - o[0]) * s, o[1] + (y - o[1]) * s];
    const [nx, ny] = f([b.x, b.y]); r.img.style.transform = `translate(${nx}px,${ny}px) scale(${b.k * s})`;
    const Q = q0.map(f), nxt = rooms[i + 1].el;
    nxt.style.clipPath = u < 1 ? `polygon(${Q.map(q => q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px').join(',')})` : 'none';
    nxt.style.opacity = ss(0, .22, u);
    const X0 = clamp(Math.min(Q[0][0], Q[3][0]), 0, W), X1 = clamp(Math.max(Q[1][0], Q[2][0]), 0, W), Y0 = clamp(Math.min(Q[0][1], Q[1][1]), 0, H), Y1 = clamp(Math.max(Q[2][1], Q[3][1]), 0, H);
    z = Math.max((X1 - X0) / W, (Y1 - Y0) / H, .02); cx = (X0 + X1) / 2; cy = (Y0 + Y1) / 2;
  });
  const a = p < .22 ? 0 : p > .4 && p < .64 ? 1 : p > .84 ? 2 : -1;
  caps.forEach((c, i) => c.classList.toggle('on', i === a));
}

/* ---------- 3D sahne ---------- */
const canvas = $('#gl'); let R;
try { R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch { document.documentElement.classList.remove('js'); canvas.remove(); }

if (R) start();

/* Ürün fotoğrafı stüdyosu: geniş tepe ışığı, iki yan şerit, ön dolgu */
function studio() {
  const s = new T.Scene(), glow = v => new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide });
  s.add(new T.Mesh(new T.SphereGeometry(12, 32, 20), new T.MeshBasicMaterial({ color: new T.Color(.2, .21, .23), side: T.BackSide })));
  const ground = new T.Mesh(new T.CircleGeometry(11, 40), glow(.4)); ground.rotation.x = -Math.PI / 2; ground.position.y = -3.5; s.add(ground);
  for (const [w, h, v, x, y, z] of [[8, 5, 6.5, -1, 8, 1.5], [2, 8, 7, -8, 1.5, 3], [1.1, 8, 6, 8, 1.5, 1], [4, 2.4, 2.2, 2, 3, 9], [3, 7, .02, -4.5, 0, 8], [2.4, 8, .02, 5.4, 0, 5]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), glow(v)); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  return s;
}

function start() {
  R.toneMapping = T.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 80);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(studio(), .012).texture; scene.environmentIntensity = 1.05;
  const key = new T.DirectionalLight('#fff', 1.7); key.position.set(-3.5, 6.5, 5.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.normalBias = .03; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 }); scene.add(key);
  const rim = new T.DirectionalLight('#fff', .9); rim.position.set(5, 3, -4); scene.add(rim);

  const FLOOR = -1.28, sm = new T.ShadowMaterial({ opacity: .2 });
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), sm); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; scene.add(floor);
  /* Temas gölgesi: ürün zemine oturur */
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const cx2 = cc.getContext('2d'), rg = cx2.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.45, 'rgba(0,0,0,.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); cx2.fillStyle = rg; cx2.fillRect(0, 0, 256, 256);
  const blobM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cc), transparent: true, depthWrite: false, toneMapped: false }), blob = new T.Mesh(new T.PlaneGeometry(1, 1), blobM);
  blob.rotation.x = -Math.PI / 2; blob.position.y = FLOOR + .003; scene.add(blob);

  /* Fiş, kablo, priz */
  const rig = new T.Group(), P = new T.Group(), cable = new Cable(), sock = socket();
  P.add(plug(), cable.mesh); rig.add(P); scene.add(rig);
  sock.rotation.y = -Math.PI / 2; sock.position.x = 3.05; rig.add(sock);
  const wallM = new T.ShadowMaterial({ opacity: .22 }), wall = new T.Mesh(new T.PlaneGeometry(30, 30), wallM);
  wall.rotation.y = -Math.PI / 2; wall.position.x = 3.16; wall.receiveShadow = true; rig.add(wall);
  const v = a => a.map(p => new T.Vector3(...p));
  /* Logodaki S: düz parçalar ve yarım daireler; hepsi eşit aralıklı 48 noktaya örneklenir */
  const even = list => new T.CatmullRomCurve3(v(list), false, 'centripetal').getSpacedPoints(47);
  const arc = (cx, cy, r, a, b) => Array.from({ length: 11 }, (_, i) => { const t = (a + (b - a) * i / 10) * Math.PI; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r, 0]; });
  const CS = even([[-1.4, 0, 0], [-1.7, 0, 0], ...arc(-2.05, .72, .72, 1.5, .5), [-1.6, 1.44, 0], [-1.15, 1.44, 0], ...arc(-.75, 2.16, .72, -.5, .5), [-1.2, 2.88, 0], [-1.8, 2.88, 0], ...arc(-2.2, 3.78, .9, 1.5, 1), [-3.1, 5, -.1], [-3.1, 7, -.2], [-3.1, 9, -.2]]);
  const CSm = even([[-1.4, 0, 0], [-1.7, 0, 0], ...arc(-2.05, .72, .72, 1.5, .5), [-1.6, 1.44, 0], [-1.15, 1.44, 0], ...arc(-.75, 2.16, .72, -.5, .5), ...arc(-.77, 3.58, .7, 1.5, 1), [-1.47, 5, 0], [-1.47, 7, 0], [-1.47, 9, 0]]);
  const CR = even([[-1.4, 0, 0], [-1.85, 0, 0], [-2.6, .06, 0], [-3.7, .4, 0], [-5, 1.1, 0], [-6.7, 2.4, 0], [-8.6, 4.6, 0], [-10, 7.5, 0]]);
  const CE = even([[-1.4, 0, 0], [-1.7, 0, 0], ...arc(-1.75, -1, 1, .5, 1).slice(1), [-2.75, -2, 0], [-2.75, -4, 0], [-2.75, -7, 0], [-2.75, -10, 0]]);
  const pts = CS.map(p => p.clone()); let last = '';
  const morph = (a, b, t) => { const k = [a === CE, mobile, t.toFixed(4)].join(); if (k === last) return; last = k; pts.forEach((p, i) => p.lerpVectors(a[i], b[i], t)); cable.set(pts); };

  /* Ürünler */
  const T0 = tv(), items = PRODUCTS.map((p, i) => {
    const g = new T.Group(), m = i ? p.make() : T0; m.scale.setScalar(p.s || 1); if (!i) m.position.y = T0.base; g.add(m); scene.add(g); return g;
  });

  /* Katman etiketleri */
  const box = $('#labels'), tags = T0.parts.map((l, i) => { const s = el('span', { textContent: l.name }); box.append(s); return s; });
  const tmp = new T.Vector3();
  const EX = [1.75, 1.05, .42, -.2, -.85, -1.6]; let ex = 0;

  const colA = new T.Color(), colB = new T.Color(), bg = new T.Color();
  const mix = (a, b, t) => { colA.set(a); colB.set(b); return bg.copy(colA).lerp(colB, t); };
  let mx = 0, my = 0, tx = 0, ty = 0, dist = 9;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm) { tx = e.clientX / W - .5; ty = e.clientY / H - .5; } }, { passive: true });

  let pr = 0, slow = 0;
  function size() {
    measure(); pr = Math.min(pr || 9, devicePixelRatio, mobile ? 1.75 : 2); R.setPixelRatio(pr); R.setSize(W, H, false);
    const a = W / H; cam.aspect = a; dist = mobile ? Math.max(9.5, 4.15 / (.4987 * a)) : Math.max(9, 4.7 / (.62 * .4987 * a));
    last = ''; dirty = true;
  }
  let dirty = true, prevInk = '', was = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    /* Cihaz yetişemiyorsa çözünürlük kademeli düşer */
    slow = now - was > 24 && now - was < 200 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 24 && pr > 1) { pr = Math.max(1, pr - .25); R.setPixelRatio(pr); slow = 0; dirty = true; }
    const dt = Math.min(.05, (now - was) / 1000); was = now;
    const target = scrollY, d = target - sy;
    sy = calm || Math.abs(d) > H * 6 ? target : Math.abs(d) < .3 ? target : sy + d * (1 - Math.exp(-dt * 8.5));
    mx += (tx - mx) * (1 - Math.exp(-dt * 5)); my += (ty - my) * (1 - Math.exp(-dt * 5));
    const time = calm ? 0 : now / 1000;

    /* Üst menü rengi, gerçek konuma göre */
    const under = secs.filter(s => S[s.id].top <= scrollY + 40).pop() || secs[0];
    const eA = enter('anatomi'), pD = prog('urunler'), pE = prog('iletisim');
    const raw = pD * (N - 1), base = Math.min(N - 2, Math.floor(raw)), f = raw - base;
    const di = calm ? Math.round(raw) : base + ss(.3, .7, f), near = Math.round(di);
    const plugged = pE > .56;

    let ink;
    if (sy < S.urunler.top) { mix('#1476c6', '#f5f5f3', ss(.35, .75, eA)); ink = eA > .55 ? 'dark' : 'light'; }
    else if (sy < S.dukkan.top) { const a = Math.min(N - 2, Math.floor(di)); mix(PRODUCTS[a].bg, PRODUCTS[a + 1].bg, ss(.3, .7, di - a)); ink = PRODUCTS[near].ink; }
    else { mix('#212427', '#ffd24a', ss(.54, .6, pE)); ink = plugged ? 'dark' : 'light'; }
    canvas.style.backgroundColor = bg.getStyle();
    if (ink !== prevInk) { prevInk = ink; ['giris', 'anatomi', 'urunler', 'iletisim'].forEach(id => S[id].el.style.setProperty('--ink', ink === 'dark' ? '#212427' : '#fff')); }
    S.urunler.el.style.setProperty('--on', bg.getStyle()); S.iletisim.el.classList.toggle('live', plugged);
    const plain = under.classList.contains('plain');
    const top = $('#top'); top.dataset.ink = under.id === 'dukkan' || under.id === 'kayit' ? 'light' : plain ? 'dark' : ink;
    top.style.backgroundColor = plain ? (under.id === 'kayit' ? '#1476c6' : '#f5f5f3') : '';

    /* Metin adımları */
    const pA = prog('anatomi');
    steps(S.anatomi.el, pA < .2 ? 0 : pA < .41 ? 1 : pA < .61 ? 2 : pA < .81 ? 3 : 4);
    steps(S.urunler.el, near);
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-current', i === near));
    if (sy > S.dukkan.top - H && sy < S.dukkan.top + S.dukkan.h) shop(prog('dukkan'));

    /* Opak bölümler ekranı kaplıyorsa 3D çizilmez */
    const covered = sy >= S.dukkan.top && sy + H <= S.iletisim.top || sy >= S.iletisim.top + S.iletisim.h;
    if (covered && !dirty) return; dirty = false;

    const hero = sy < S.anatomi.top - H * .15, end = sy >= S.dukkan.top;
    rig.visible = hero || end; sock.visible = wall.visible = end;
    let z = dist, camY = .15;
    key.intensity = 1.7; scene.environmentIntensity = 1.05; floor.visible = false;

    if (hero) {
      const p = sy / S.anatomi.top, a = ss(.12, .72, p), out = ss(.45, .86, p);
      morph(mobile ? CSm : CS, CR, a);
      rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.setScalar(mobile ? .74 : 1);
      P.position.set(lerp(mobile ? 1.13 : .95, .2, a) + out * 7.5, lerp(-1.32, -.1, a) - out * .9 + Math.sin(time * .9) * .035, out * 2);
      P.rotation.set(lerp(.12, -.5, a) + my * .12, lerp(-.42, -.95, a) + out * .75 + mx * .3 + Math.sin(time * .5) * .02, lerp(.03, -.1, a));
    } else if (end) {
      const go = calm ? (pE > .4 ? 1 : 0) : ss(.12, .56, pE), on = ss(.54, .6, pE);
      morph(mobile ? CR : CE, mobile ? CR : CE, 0);
      rig.scale.setScalar(mobile ? .72 : 1); rig.position.set(mobile ? -.45 : -.75, mobile ? .1 : .15, 0);
      rig.rotation.set(.16 + my * .06, .82 + mx * .12, 0);
      const snap = Math.pow(go, 2.2); P.position.set(lerp(-.9, 2.94, snap), lerp(-.18, 0, go) + Math.sin(time) * .03 * (1 - go), 0); P.rotation.set((1 - go) * .5, 0, lerp(.1, 0, go));
      sock.led.emissiveIntensity = on * 2.4; key.intensity = lerp(.9, 1.7, on); scene.environmentIntensity = lerp(.4, 1.05, on);
    }

    /* Ürün sahnesi */
    const showTV = eA > .15 && !end;
    items.forEach((g, i) => {
      const dd = i - di; g.visible = !end && (i ? Math.abs(dd) < .98 && sy >= S.urunler.top : showTV && Math.abs(dd) < .98); if (!g.visible) return;
      const rise = i ? 0 : 1 - ss(.2, 1, eA);
      g.position.y = FLOOR - dd * 5 - rise * 4.6; g.position.z = -Math.abs(dd) * 1.5;
      g.rotation.set(my * .1 + dd * .35, PRODUCTS[i].yaw + (calm ? 0 : (raw - i) * .75) + mx * .45, -dd * .22);
    });
    floor.visible = !end && !hero; const land = (1 - ss(0, .3, Math.abs(di - near))) * ss(.75, 1, eA); sm.opacity = .13 * land;
    blob.visible = floor.visible; blobM.opacity = .4 * land; blob.scale.set(...[[3.9, 1.5], [3.7, 3.1], [2.6, 1.5], [2, 1.7], [3.4, 1.1], [2.7, 2.6]][near], 1); blob.rotation.z = items[near].rotation.y;

    if (items[0].visible) {
      const q = calm ? [0, .3, .5, .7, 1][pA < .2 ? 0 : pA < .41 ? 1 : pA < .61 ? 2 : pA < .81 ? 3 : 4] : pA;
      const e = ss(.1, .26, q) * (1 - ss(.82, .96, q)); ex = e;
      const peel = [ss(.38, .46, q), ss(.39, .47, q), ss(.4, .48, q), ss(.58, .67, q), 0, 0].map(x => x * (1 - ss(.78, .9, q)));
      T0.parts.forEach((l, i) => {
        l.position.z = lerp(l.userData.z, EX[i], e) + peel[i] * .5; l.position.y = peel[i] * 4.4; l.rotation.x = -peel[i] * .55; l.visible = peel[i] < .995;
      });
      T0.feet.visible = T0.bar.visible = true; T0.feet.scale.setScalar(Math.max(.001, 1 - ss(0, .3, e))); T0.bar.scale.setScalar(Math.max(.001, ss(.965, 1, q)));
      T0.fault.opacity = ss(.2, .27, q) * (1 - ss(.7, .8, q));
      T0.leds.emissiveIntensity = 1.4 + (time ? Math.sin(time * 2) * .15 : 0);
      if (pD === 0) { items[0].rotation.y = lerp(items[0].rotation.y, -.82 + mx * .3, e); items[0].rotation.x += e * .2; }
      const s = lerp(1, .84, e); T0.scale.setScalar(s); T0.position.y = lerp(T0.base, T0.base + .12, e);
      z += e * (mobile ? 1.6 : .4); blobM.opacity *= 1 - e * .7; T0.parts[3].scale.z = T0.parts[4].scale.z = lerp(.04, 1, ss(0, .25, e));
    }

    cam.position.set(0, camY + (mobile ? .1 : .35), z); cam.lookAt(0, camY - .1, 0);
    const heroOn = hero || end;
    if (mobile) cam.setViewOffset(W, H, 0, H * (hero ? .16 : .2), W, H); else cam.setViewOffset(W, H, -W * (heroOn ? .2 : .205), 0, W, H);
    R.render(scene, cam);

    /* Etiketler */
    const act = pA > .22 && pA < .8 && ex > .9 && items[0].visible && sy < S.urunler.top;
    scene.updateMatrixWorld();
    const proj = (l, x) => { tmp.set(x, T0.half[1], 0).applyMatrix4(l.matrixWorld).project(cam); return [(tmp.x * .5 + .5) * W, (-tmp.y * .5 + .5) * H]; };
    const focus = pA < .41 ? 1 : pA < .61 ? 3 : 4, up = T0.parts.filter(l => l.position.y < .3);
    const roof = act ? Math.min(...up.flatMap(l => [-1, 1].map(k => proj(l, k * T0.half[0])[1]))) : 0;
    T0.parts.forEach((l, i) => {
      const on = act && up.includes(l) && (!mobile || i === focus), t = tags[i];
      t.style.opacity = on ? 1 : 0; if (!on) return;
      const [x, y] = proj(l, 0), y0 = roof - 34 - (mobile ? 0 : (5 - i) * 21);
      t.style.transform = `translate(${x}px,${y0}px)`; t.style.setProperty('--l', y - y0 + 'px'); t.style.fontWeight = i === focus ? 700 : 500;
    });
  }
  addEventListener('resize', size); addEventListener('load', size); document.fonts.load('600 40px Gabarito').then(() => document.fonts.load('500 20px Figtree', 'ış')).then(() => ready()).then(() => { dirty = true; });
  size();
  /* Gölgelendiriciler ve dokular açılışta hazırlanır; ilk kaydırmada takılma olmaz */
  morph(CS, CS, 0); scene.traverse(o => { o.userData.v = o.visible; o.visible = true; o.userData.c = o.frustumCulled; o.frustumCulled = false; });
  R.render(scene, cam); scene.traverse(o => { o.visible = o.userData.v; o.frustumCulled = o.userData.c; });
  requestAnimationFrame(frame);
}
