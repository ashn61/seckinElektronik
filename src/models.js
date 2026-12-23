import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import wideSrc from '../assets/img/ekran-genis.jpg';
import tallSrc from '../assets/img/ekran-dik.jpg';

const std = (color, roughness = .45, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
/* İnce kum dokusu: plastiklerde ve kauçukta gerçekçi yüzey */
const grain = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 90 + Math.random() * 165; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); return t;
})();
const phys = (color, roughness, o = {}) => new T.MeshPhysicalMaterial({ color, roughness, ...o });
export const M = {
  white: phys('#f6f6f4', .3, { clearcoat: .6, clearcoatRoughness: .18 }),
  coal: std('#24272a', .5, .1, { bumpMap: grain, bumpScale: .25 }), black: phys('#08090a', .22, { clearcoat: .8, clearcoatRoughness: .1 }),
  rubber: std('#141516', .92, 0, { bumpMap: grain, bumpScale: .8 }),
  blue: phys('#1268b3', .3, { metalness: .35, clearcoat: .7, clearcoatRoughness: .12 }),
  lamp: std('#e8b62a', .45), steel: std('#eceef0', .11, 1), brass: std('#dcc188', .22, 1),
  silver: std('#b4b8bc', .34, .9), gun: std('#6d7378', .3, .95), grey: std('#7d8388', .5, .1),
  glass: phys('#dfeefa', .04, { transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false, clearcoat: 1 }),
};

const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = !mat.transparent; m.receiveShadow = true;
  g.add(m); return m;
};
const rb = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (r, h, r2 = r, s = 48) => new T.CylinderGeometry(r2, r, h, s);
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
const tube = (pts, r, n = 60, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), n, r, 16, closed);
/* Boyunca incelen ya da yassılan boru */
function taper(pts, r0, r1, flat = 1, n = 70) {
  const c = new T.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), g = new T.TubeGeometry(c, n, 1, 20), p = g.attributes.position, q = V(0, 0);
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= 20; j++) { const k = i * 21 + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r * flat); } }
  g.computeVertexNormals(); return g;
}
const lathe = (pts, s = 72) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), s);
/* Köşeli profili eğriye çevirir, silüet pürüzsüz olur */
const smooth = (pts, n = 110) => new T.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal').getPoints(n).map(p => [Math.max(0, p.x), p.y]);

function rrect(p, w, h, r) {
  const x = w / 2, y = h / 2;
  p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.quadraticCurveTo(x, -y, x, -y + r);
  p.lineTo(x, y - r); p.quadraticCurveTo(x, y, x - r, y); p.lineTo(-x + r, y);
  p.quadraticCurveTo(-x, y, -x, y - r); p.lineTo(-x, -y + r); p.quadraticCurveTo(-x, -y, -x + r, -y);
  return p;
}
/* Köşeleri yuvarlatılmış ince plaka; hole verilirse çerçeve olur */
function slab(w, h, d, r, bevel = .015, hole) {
  const s = rrect(new T.Shape(), w - bevel * 2, h - bevel * 2, r);
  if (hole) s.holes.push(hole);
  const g = new T.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, -(d - bevel * 2) / 2); return g;
}
function face(w, h, r) {
  const g = new T.ShapeGeometry(rrect(new T.Shape(), w, h, r), 16), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.redraw = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* Ekranlar: gerçek fotoğraf + cam yansıması */
const wide = canvasTex(1280, 720, () => {}), tall = canvasTex(520, 1100, () => {});
const photos = Promise.all([[wide, wideSrc], [tall, tallSrc]].map(([t, src]) => new Promise(ok => {
  const i = new Image(); i.onload = () => { t.photo = i; t.image.getContext('2d').drawImage(i, 0, 0); t.needsUpdate = true; ok(); }; i.onerror = ok; i.src = src;
})));
export const ready = () => photos.then(() => {
  const c = tall.image.getContext('2d'), w = 520; c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = '500 128px Gabarito, sans-serif'; c.fillText('09.00', w / 2, 262);
  c.font = '500 30px Figtree, sans-serif'; c.fillText('Pazartesi', w / 2, 140);
  c.font = '600 25px Figtree, sans-serif'; c.fillText('09.00', 84, 56);
  c.fillRect(w - 118, 38, 40, 19); c.fillRect(w - 77, 43, 4, 9); for (let i = 0; i < 4; i++) c.fillRect(w - 158 + i * 8, 53 - i * 5, 5, 5 + i * 5);
  c.fillRect(w / 2 - 80, 1072, 160, 7); tall.needsUpdate = true;
});
const lit = map => phys('#050506', .09, { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .95, envMapIntensity: .55 });

/* ---------- Fiş ---------- */
export function plug() {
  const g = new T.Group();
  const body = [[0, -1.5], [.15, -1.5], [.17, -1.47], [.19, -1.05], [.22, -1], [.33, -.96], [.42, -.84], [.47, -.6], [.5, -.25], [.53, -.02], [.585, .06], [.6, .1], [.6, .44], [.585, .485], [.55, .5], [0, .5]];
  add(g, lathe(smooth(body, 160), 96), M.white, 0, 0, 0, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 5; i++) add(g, new T.TorusGeometry(.185 + i * .003, .022, 12, 48), M.white, -1.42 + i * .085, 0, 0, 0, Math.PI / 2);
  for (const s of [1, -1]) {
    add(g, new T.CapsuleGeometry(.082, .5, 8, 24), M.brass, .74, s * .26, 0, 0, 0, Math.PI / 2);
    add(g, cyl(.092, .2), M.coal, .56, s * .26, 0, 0, 0, Math.PI / 2);
    add(g, rb(.36, .03, .16, .012), M.steel, .33, 0, s * .6, Math.PI / 2);
    for (let i = 0; i < 4; i++) add(g, rb(.035, .3, .05, .015), M.white, -.62 + i * .11, 0, s * (.455 + i * .013));
  }
  return g;
}

/* ---------- Kablo: kontrol noktaları değiştikçe aynı tampon güncellenir ---------- */
export class Cable {
  constructor(r = .125, n = 200, k = 14) {
    Object.assign(this, { r, n, k });
    const g = this.geo = new T.BufferGeometry(), idx = [];
    this.p = new Float32Array((n + 1) * (k + 1) * 3); this.nr = new Float32Array(this.p.length);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    g.setIndex(idx);
    g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(this.nr, 3));
    this.mesh = new T.Mesh(g, M.white); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(points) {
    const { n, k, r, p, nr } = this, c = new T.CatmullRomCurve3(points, false, 'centripetal');
    const N = V(0, 0, 1), P = V(0, 0), D = V(0, 0), B = V(0, 0), Q = V(0, 0); let o = 0;
    for (let i = 0; i <= n; i++) {
      c.getPoint(i / n, P); c.getTangent(i / n, D);
      N.addScaledVector(D, -N.dot(D)).normalize(); B.crossVectors(D, N);
      for (let j = 0; j <= k; j++) {
        const a = j / k * Math.PI * 2; Q.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        nr[o] = Q.x; nr[o + 1] = Q.y; nr[o + 2] = Q.z;
        p[o] = P.x + Q.x * r; p[o + 1] = P.y + Q.y * r; p[o + 2] = P.z + Q.z * r; o += 3;
      }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

/* ---------- Priz (yüzü +z) ---------- */
export function socket() {
  const g = new T.Group(), hole = new T.Path().absarc(0, 0, .68, 0, Math.PI * 2, true);
  add(g, slab(2.3, 2.3, .2, .3, .04, hole), M.white);
  add(g, new T.TorusGeometry(.7, .035, 16, 96), M.white, 0, 0, .1);
  const well = std('#e9e9e5', .5, 0, { side: T.DoubleSide });
  add(g, new T.CylinderGeometry(.68, .66, .5, 72, 1, true), well, 0, 0, -.15, Math.PI / 2);
  add(g, new T.CircleGeometry(.68, 72), well, 0, 0, -.4);
  for (const s of [1, -1]) {
    add(g, new T.CircleGeometry(.1, 32), M.black, 0, s * .26, -.395);
    add(g, rb(.16, .05, .4, .02), M.steel, s * .64, 0, -.18, 0, 0, Math.PI / 2);
  }
  g.led = std('#b9bdbf', .4, 0, { emissive: '#1476c6', emissiveIntensity: 0 });
  add(g, new T.TorusGeometry(.86, .028, 12, 120), g.led, 0, 0, .1);
  return g;
}

/* ---------- Televizyon: patlatılabilir altı katman ---------- */
export function tv() {
  const g = new T.Group(), W = 3.3, H = 1.94, L = [];
  const layer = (name, z) => { const l = new T.Group(); l.name = name; l.userData.z = z; l.position.z = z; g.add(l); L.push(l); return l; };

  let l = layer('Ön çerçeve', .06);
  add(l, slab(W, H, .09, .02, .006, rrect(new T.Path(), W - .036, H - .036, .015)), M.gun);
  add(l, rb(W - .03, .045, .07, .01), M.black, 0, -H / 2 + .03, .005); add(l, rb(.16, .012, .02, .004), M.gun, 0, -H / 2 + .032, .035);

  l = layer('LCD panel', .045);
  add(l, rb(W - .035, H - .035, .02, .008), M.black);
  add(l, new T.PlaneGeometry(W - .05, H - .05), lit(wide), 0, 0, .0125).castShadow = false;
  const fault = g.fault = new T.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, map: canvasTex(1024, 600, (c, w, h) => {
    [['#ff3b6b', .3, 5], ['#39e08c', .315, 3], ['#ffffff', .62, 4], ['#3b7bff', .63, 9], ['#111', .81, 12]].forEach(([f, x, t]) => { c.fillStyle = f; c.fillRect(w * x, 0, t, h); });
    c.fillStyle = '#000c'; c.beginPath(); c.ellipse(w * .47, h * .72, 58, 40, .4, 0, 7); c.fill();
  }) });
  add(l, new T.PlaneGeometry(W - .05, H - .05), fault, 0, 0, .016).castShadow = false;

  l = layer('Işık yayıcı', .02);
  add(l, rb(W - .1, H - .12, .02, .008), std('#ffffff', .7, 0, { transparent: true, opacity: .93 })).castShadow = true;

  l = layer('LED aydınlatma', -.01);
  add(l, slab(W - .1, H - .12, .03, .03, .008), std('#eceeee', .5, .1));
  const strip = rb(W - .3, .085, .012, .005), stripM = std('#f4f5f5', .45, .2);
  const on = g.leds = std('#fff6da', .25, 0, { emissive: '#ffc65a', emissiveIntensity: .9 }), off = std('#8b9093', .3);
  const bulb = lathe(smooth([[.066, 0], [.07, .012], [.062, .036], [.03, .052], [0, .05]], 24), 28), core = cyl(.02, .006, .02, 16), screw = cyl(.018, .01, .018, 16);
  for (let r = 0; r < 6; r++) {
    const y = -.75 + r * .3; add(l, strip, stripM, 0, y, .02);
    const im = new T.InstancedMesh(bulb, r === 2 ? off : on, 10), sc = new T.InstancedMesh(screw, M.steel, 9), m = new T.Matrix4();
    for (let i = 0; i < 10; i++) im.setMatrixAt(i, m.makeRotationX(Math.PI / 2).setPosition(-1.35 + i * .3, y, .026));
    for (let i = 0; i < 9; i++) sc.setMatrixAt(i, m.makeRotationX(Math.PI / 2).setPosition(-1.2 + i * .3, y, .028));
    l.add(im, sc);
  }
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) add(l, cyl(.016, .1, .01, 14), M.white, -1.35 + i * .54, s * .15 - .3, .07, Math.PI / 2);

  l = layer('Güç kartı ve anakart', -.05);
  add(l, slab(W - .14, H - .16, .03, .03, .008), M.silver);
  const pcb = (x, w, h, col, seed) => {
    const map = canvasTex(1024, Math.round(1024 * h / w), (c, cw, ch) => {
      let k = seed; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
      c.fillStyle = col; c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 26; i++) { // paralel yol demetleri
        const X = rnd() * cw, Y = rnd() * ch, n = 3 + rnd() * 7 | 0, L1 = 60 + rnd() * 160, L2 = 60 + rnd() * 200, dir = rnd() > .5 ? 1 : -1; c.strokeStyle = '#ffffff24'; c.lineWidth = 3;
        for (let j = 0; j < n; j++) { const o = j * 8; c.beginPath(); c.moveTo(X, Y + o); c.lineTo(X + L1 - o * dir, Y + o); c.lineTo(X + L1 + 40 - o * dir, Y + o + 40 * dir); c.lineTo(X + L1 + 40 - o * dir, Y + o + L2 * dir); c.stroke(); }
      }
      for (let i = 0; i < 260; i++) { const X = rnd() * cw, Y = rnd() * ch; c.fillStyle = '#d8dbd4'; c.beginPath(); c.arc(X, Y, 3.4, 0, 7); c.fill(); c.fillStyle = '#0008'; c.beginPath(); c.arc(X, Y, 1.4, 0, 7); c.fill(); }
      c.strokeStyle = c.fillStyle = '#f2f2ea'; c.font = '17px monospace'; c.lineWidth = 2;
      for (let i = 0; i < 46; i++) { const X = rnd() * cw, Y = rnd() * ch, w2 = 22 + rnd() * 44; c.strokeRect(X, Y, w2, 18 + rnd() * 20); c.fillText('RCLDQ'[i % 5] + (100 + i * 7), X, Y - 4); }
      for (const [X, Y] of [[34, 34], [cw - 34, 34], [34, ch - 34], [cw - 34, ch - 34]]) { c.fillStyle = '#c9ccc6'; c.beginPath(); c.arc(X, Y, 20, 0, 7); c.fill(); }
    });
    add(l, rb(w, h, .025, .004), std('#fff', .42, .05, { map }), x, .1, .045);
    const sm = new T.InstancedMesh(rb(.032, .018, .014, .003), std('#fff', .5), 90), m = new T.Matrix4(), col2 = new T.Color(); let k = seed + 9; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { m.makeRotationZ(i % 3 ? 0 : Math.PI / 2).setPosition(x + (rnd() - .5) * (w - .12), .1 + (rnd() - .5) * (h - .12), .064); sm.setMatrixAt(i, m); sm.setColorAt(i, col2.set(['#1a1b1c', '#b08a55', '#d9d9d4'][i % 3])); }
    l.add(sm);
    for (const a of [1, -1]) for (const b of [1, -1]) add(l, cyl(.024, .02, .024, 20), M.steel, x + a * (w / 2 - .04), .1 + b * (h / 2 - .04), .062, Math.PI / 2);
  };
  pcb(-.78, 1.15, 1.2, '#9c7a3c', 77); pcb(.72, 1.25, 1.05, '#0d4a33', 421);
  for (const s of [1, -1]) { add(l, rb(.62, .2, .1, .04), M.coal, s * 1.15, -.78, .06); add(l, new T.TorusGeometry(.07, .012, 10, 40), M.rubber, s * 1.3, -.78, .112); add(l, cyl(.06, .008, .06, 32), M.grey, s * 1.3, -.78, .11, Math.PI / 2); }
  add(l, rb(1.5, .16, .02, .004), std('#1c5c3c', .4), 0, .8, .03); for (const x of [-.45, .45]) add(l, rb(.5, .1, .006, .002), std('#b98a3a', .35, .4), x, .86, .045);
  const Z = .06;
  for (const [x, y, r, h] of [[-1.15, .48, .1, .2], [-1.15, .22, .1, .2], [-.92, .5, .07, .16], [-.55, -.3, .06, .13], [-.38, -.3, .06, .13]]) {
    add(l, cyl(r, h), M.blue, x, y, Z + h / 2, Math.PI / 2); add(l, cyl(r * .94, .01), M.steel, x, y, Z + h, Math.PI / 2);
  }
  add(l, rb(.36, .32, .2, .03), M.lamp, -.5, .34, Z + .1); add(l, rb(.42, .1, .2, .02), M.steel, -1.02, -.2, Z + .1);
  add(l, rb(.4, .4, .05, .01), M.black, .62, .24, Z + .025);
  for (let i = 0; i < 6; i++) add(l, rb(.34, .02, .1, .005), M.steel, .62, .1 + i * .056, Z + .08);
  for (const [x, y] of [[1.05, .42], [1.05, .22], [1.05, .02]]) add(l, rb(.2, .12, .03, .01), M.black, x, y, Z + .015);
  for (let i = 0; i < 5; i++) add(l, rb(.14, .1, .09, .01), M.steel, .28 + i * .2, -.33, Z + .045);
  add(l, tube([[-.2, .3, .1], [-.08, .4, .22], [.05, .3, .22], [.14, .25, .1]], .025, 30), M.white);
  add(l, tube([[-.2, .22, .1], [-.08, .32, .2], [.05, .22, .2], [.14, .17, .1]], .025, 30), M.lamp);

  l = layer('Arka kapak', -.1);
  add(l, slab(W, H, .06, .05, .02), M.coal); add(l, rb(W * .72, H * .55, .14, .05), M.coal, 0, -.18, -.08); for (let i = 0; i < 9; i++) add(l, rb(.9, .014, .02, .004), M.black, 0, .5 + i * .035, .03);

  const feet = g.feet = new T.Group(); g.add(feet);
  for (const s of [1, -1]) {
    add(feet, tube([[s * 1.05, -H / 2 + .02, 0], [s * 1.12, -H / 2 - .09, .1], [s * 1.2, -H / 2 - .16, .3]], .028, 24), M.coal);
    add(feet, tube([[s * 1.05, -H / 2 + .02, 0], [s * 1.12, -H / 2 - .09, -.1], [s * 1.2, -H / 2 - .16, -.3]], .028, 24), M.coal);
  }
  const bar = g.bar = new T.Group(); g.add(bar);
  add(bar, rb(2.0, .13, .2, .045), M.rubber, 0, -H / 2 - .115, .42); for (const s of [1, -1]) add(bar, rb(.03, .134, .204, .012), M.gun, s * .985, -H / 2 - .115, .42);
  g.parts = L; g.half = [W / 2, H / 2]; g.base = H / 2 + .19; return g;
}

/* ---------- Dizüstü ---------- */
export function laptop() {
  const g = new T.Group();
  const base = add(g, slab(2.9, 1.95, .11, .12, .03), M.silver, 0, .06, 0, -Math.PI / 2);
  add(base, slab(2.55, .92, .012, .05, .003), M.coal, 0, .3, .052);
  const im = new T.InstancedMesh(rb(.165, .15, .03, .012), M.black, 65), m = new T.Matrix4();
  for (let i = 0; i < 65; i++) im.setMatrixAt(i, m.makeTranslation(-1.15 + (i % 13) * .1915, .65 - Math.floor(i / 13) * .176, .066));
  base.add(im); const legend = canvasTex(1300, 460, (c, w, h) => { c.fillStyle = '#e9ecee'; c.textAlign = 'center'; c.font = '500 30px Figtree, sans-serif';
    ['1234567890*-⌫', '⇥QWERTYUIOPĞÜ', '⇪ASDFGHJKLŞİ,', '⇧<ZXCVBNMÖÇ.⇧', '⌃⌥⌘       ◂▴▸'].forEach((row, y) => [...row].forEach((k, x) => c.fillText(k, 50 + x * 100, 58 + y * 92))); });
  add(base, new T.PlaneGeometry(2.49, .88), new T.MeshBasicMaterial({ map: legend, transparent: true, opacity: .85 }), 0, .298, .083).castShadow = false;
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) add(base, rb(.012, i ? .12 : .16, .035, .004), M.black, s * 1.447, .55 - i * .24, 0);
  add(base, slab(.95, .56, .01, .05, .003), std('#b9bec1', .3, .6), 0, -.56, .054);
  const lid = new T.Group(); lid.position.set(0, .12, -.95); lid.rotation.x = -.3; g.add(lid);
  add(lid, slab(2.9, 1.9, .06, .12, .02), M.silver, 0, .95, 0);
  add(lid, slab(2.8, 1.8, .012, .08, .003), M.black, 0, .95, .032);
  add(lid, face(2.74, 1.7, .05), lit(wide), 0, .97, .04).castShadow = false; add(lid, new T.CircleGeometry(.014, 20), M.black, 0, 1.845, .042);
  add(g, cyl(.05, 2.1), M.coal, 0, .11, -.95, 0, 0, Math.PI / 2);
  g.position.y = 0; g.tilt = .18; return g;
}

/* ---------- Telefon, ön ve arka ---------- */
export function phones() {
  const g = new T.Group();
  const one = () => { const p = new T.Group(); add(p, slab(1.12, 2.36, .095, .17, .028), M.gun); for (const s of [1, -1]) add(p, rb(.004, .03, .096, .001), M.grey, s * .5605, .86, 0); return p; };
  const a = one(); add(a, slab(1.1, 2.34, .012, .16, .004), M.black, 0, 0, .048);
  add(a, face(1.055, 2.29, .14), lit(tall), 0, 0, .056).castShadow = false;
  add(a, new T.CircleGeometry(.032, 24), M.black, 0, 1.03, .058);
  for (const y of [.42, .12]) add(a, rb(.03, .22, .045, .012), M.steel, .565, y, 0);
  a.position.set(-.42, 1.32, .4); a.rotation.set(-.06, .28, .05);
  const b = one(); add(b, slab(1.1, 2.34, .012, .16, .004), phys('#1b5c96', .28, { metalness: .5, clearcoat: 1, clearcoatRoughness: .06 }), 0, 0, .048);
  add(b, slab(.42, .82, .06, .14, .015), M.coal, -.26, .66, .07);
  for (const y of [.88, .6]) { add(b, cyl(.135, .05), M.steel, -.26, y, .11, Math.PI / 2); add(b, cyl(.11, .055), M.black, -.26, y, .112, Math.PI / 2); add(b, new T.SphereGeometry(.05, 20, 12), std('#24476b', .05, .3), -.26, y, .115); }
  add(b, new T.CircleGeometry(.045, 24), M.lamp, -.26, .39, .102);
  b.position.set(.62, 1.42, -.35); b.rotation.set(-.05, -.22, -.09);
  g.add(a, b); return g;
}

/* ---------- Dikey ve robot süpürge, 1 birim = 50 cm ---------- */
export function vacuum() {
  const g = new T.Group(), s = new T.Group(); g.add(s);
  /* Zemin başlığı: şeffaf ön kapak, döner fırça, arka tekerler */
  const side = new T.Shape(); side.moveTo(-.12, .02); side.lineTo(.02, .02); side.lineTo(.02, .15); side.quadraticCurveTo(-.05, .16, -.1, .1); side.quadraticCurveTo(-.125, .07, -.12, .02);
  const hg = new T.ExtrudeGeometry(side, { depth: .54, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 14 }); hg.translate(0, 0, -.27); hg.rotateY(-Math.PI / 2);
  add(s, hg, M.coal);
  const brush = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#23272b'; c.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) for (let x = 0; x < w; x += 2) { const y = (x * .16 + k * h / 3) % h; c.fillStyle = k % 2 ? '#1b71bb' : '#c23a3a'; c.fillRect(x, y, 2, 15 + Math.random() * 6); } });
  add(s, cyl(.062, .52, .062, 40), std('#fff', .95, 0, { map: brush, bumpMap: grain, bumpScale: 1 }), 0, .075, .085, 0, 0, Math.PI / 2);
  add(s, new T.CylinderGeometry(.078, .078, .54, 40, 1, true, 0, Math.PI), M.glass, 0, .078, .085, 0, 0, Math.PI / 2).rotation.set(0, -Math.PI / 2, Math.PI / 2);
  for (const k of [1, -1]) { add(s, cyl(.08, .018, .08, 40), M.coal, k * .278, .08, .08, 0, 0, Math.PI / 2); add(s, cyl(.034, .03, .034, 24), M.rubber, k * .2, .034, -.12, 0, 0, Math.PI / 2); }
  add(s, new T.SphereGeometry(.058, 32, 20), M.gun, 0, .13, -.06);
  add(s, taper([[0, .13, -.06], [0, .19, -.075], [0, .27, -.09]], .046, .05), M.coal);
  /* Boru ve gövde aynı eksende */
  const w = new T.Group(); w.position.set(0, .25, -.085); w.rotation.x = -.15; s.add(w);
  add(w, cyl(.05, .12), M.coal, 0, .05, 0); add(w, rb(.035, .05, .03, .01), M.lamp, 0, .06, .05);
  add(w, cyl(.036, 1.22), phys('#1b66a8', .24, { metalness: .9, clearcoat: .4 }), 0, .7, 0);
  add(w, rb(.012, 1.2, .012, .004), M.gun, 0, .7, .036);
  add(w, cyl(.05, .13), M.coal, 0, 1.36, 0); add(w, rb(.035, .05, .03, .01), M.lamp, 0, 1.36, .05);
  const b = new T.Group(); b.position.set(0, 1.42, .075); w.add(b);
  add(b, taper([[0, 0, -.075], [0, .08, -.05], [0, .15, -.01]], .05, .062), M.coal);
  /* Şeffaf hazne, içinde delikli çelik süzgeç */
  const holes = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#c9cdd0'; c.fillRect(0, 0, W, H); c.fillStyle = '#17191b'; for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { c.beginPath(); c.arc(x + (y / 8 % 2) * 4, y, 2.3, 0, 7); c.fill(); } });
  add(b, cyl(.068, .3, .068, 48), std('#fff', .3, .8, { map: holes }), 0, .27, 0);
  add(b, cyl(.05, .06, .068), M.coal, 0, .1, 0);
  add(b, new T.CylinderGeometry(.118, .112, .38, 64, 1, true), M.glass, 0, .26, 0);
  add(b, cyl(.116, .022), M.coal, 0, .065, 0); add(b, new T.TorusGeometry(.115, .007, 10, 64), M.gun, 0, .08, 0, Math.PI / 2);
  add(b, new T.TorusGeometry(.119, .01, 10, 64), M.gun, 0, .45, 0, Math.PI / 2);
  /* Siklon konileri */
  add(b, cyl(.078, .22), M.coal, 0, .56, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(b, lathe(smooth([[.012, 0], [.018, .02], [.034, .13], [.036, .19], [.026, .215], [0, .22]], 30), 20), M.blue, Math.cos(a) * .09, .455, Math.sin(a) * .09); }
  /* Motor, filtre kafesi, ekran */
  add(b, lathe(smooth([[0, 0], [.125, 0], [.13, .015], [.13, .16], [.124, .18], [0, .18]], 60)), M.gun, 0, .67, 0);
  add(b, cyl(.118, .15), M.black, 0, .92, 0);
  const fin = new T.InstancedMesh(rb(.007, .14, .02, .003), M.coal, 54), m = new T.Matrix4(), q = new T.Quaternion(), one = V(1, 1, 1);
  for (let i = 0; i < 54; i++) { const a = i / 54 * Math.PI * 2; m.compose(V(Math.sin(a) * .121, .92, Math.cos(a) * .121), q.setFromAxisAngle(V(0, 1), a), one); fin.setMatrixAt(i, m); } fin.castShadow = true; b.add(fin);
  add(b, lathe(smooth([[0, 0], [.13, 0], [.132, .012], [.128, .035], [.11, .045], [0, .045]], 40)), M.coal, 0, .99, 0);
  add(b, new T.TorusGeometry(.131, .004, 8, 64), M.blue, 0, .995, 0, Math.PI / 2);
  add(b, cyl(.085, .006), M.black, 0, 1.037, 0);
  /* Kabza, tetik, batarya */
  add(b, taper([[0, .8, -.1], [0, .8, -.22], [0, .7, -.29], [0, .5, -.3], [0, .33, -.29]], .046, .04, 1.1), M.coal);
  add(b, taper([[0, .62, -.268], [0, .5, -.272], [0, .38, -.262]], .034, .03, .9), M.rubber);
  add(b, rb(.03, .085, .035, .012), M.lamp, 0, .66, -.235, .25);
  add(b, rb(.115, .16, .23, .025), M.coal, 0, .26, -.25); add(b, rb(.117, .012, .232, .004), M.gun, 0, .31, -.25); add(b, rb(.05, .09, .12, .02), M.coal, 0, .26, -.12);
  s.position.set(.28, 0, -.1); s.rotation.y = -.95;

  /* Robot süpürge, 35 cm çap */
  const o = new T.Group(); g.add(o);
  add(o, lathe(smooth([[0, .025], [.33, .025], [.35, .04], [.352, .15], [.342, .172], [.31, .18], [0, .18]], 90), 110), M.white);
  add(o, new T.TorusGeometry(.353, .005, 8, 110, Math.PI), M.black, 0, .125, 0, Math.PI / 2); add(o, new T.CylinderGeometry(.354, .354, .012, 100, 1, true), M.black, 0, .065, 0);
  add(o, lathe(smooth([[0, 0], [.1, 0], [.103, .01], [.1, .05], [.09, .058], [0, .06]], 40)), M.coal, 0, .178, -.1); add(o, cyl(.055, .003), M.gun, 0, .239, -.1);
  add(o, new T.TorusGeometry(.337, .003, 8, 100), M.grey, 0, .173, 0, Math.PI / 2);
  add(o, rb(.12, .008, .04, .004), M.gun, 0, .181, .17); add(o, new T.TorusGeometry(.011, .0025, 8, 24), new T.MeshBasicMaterial({ color: '#2aa2ff' }), 0, .187, .17, Math.PI / 2);
  o.position.set(-.5, 0, .5); g.position.x = .1; return g;
}

/* ---------- Scooter ---------- */
export function scooter() {
  const g = new T.Group();
  const wheel = x => {
    add(g, new T.TorusGeometry(.2, .075, 22, 90), M.rubber, x, .275, 0);
    const tr = new T.InstancedMesh(rb(.012, .022, .1, .004), M.rubber, 48), m = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; m.compose(V(x + Math.cos(a) * .271, .275 + Math.sin(a) * .271, 0), q.setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2), V(1, 1, 1)); tr.setMatrixAt(i, m); } g.add(tr);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(g, rb(.13, .035, .085, .01), M.gun, x + Math.cos(a) * .085, .275 + Math.sin(a) * .085, 0, 0, 0, a); }
    add(g, new T.TorusGeometry(.145, .014, 12, 60), M.silver, x, .275, .04); add(g, new T.TorusGeometry(.145, .014, 12, 60), M.silver, x, .275, -.04);
    add(g, cyl(.05, .13), M.gun, x, .275, 0, Math.PI / 2); add(g, cyl(.06, .16), M.coal, x, .275, 0, Math.PI / 2);
  };
  wheel(-1.12); wheel(1.12);
  const d = new T.Shape(); d.moveTo(-.86, .02); d.lineTo(.62, .02); d.quadraticCurveTo(.8, .03, .93, .28); d.lineTo(.84, .33); d.quadraticCurveTo(.72, .15, .58, .15); d.lineTo(-.8, .15); d.quadraticCurveTo(-.9, .1, -.86, .02);
  const dg = new T.ExtrudeGeometry(d, { depth: .3, bevelSize: .025, bevelThickness: .025, bevelSegments: 4, curveSegments: 16 }); dg.translate(0, .2, -.15);
  add(g, dg, M.white); add(g, rb(1.3, .02, .28, .008), M.rubber, -.12, .385, 0);
  for (let i = 0; i < 9; i++) add(g, rb(.02, .012, .24, .004), M.grey, -.62 + i * .125, .398, 0);
  add(g, rb(1.2, .05, .345, .015), M.blue, -.12, .285, 0);
  for (const s of [1, -1]) { add(g, rb(.42, .07, .04, .015), M.white, -.98, .28, s * .115); add(g, cyl(.028, .42), M.white, 1.07, .42, s * .115, 0, 0, .28); }
  const arc = (x, a, b, m) => { const p = []; for (let i = 0; i <= 8; i++) { const t = a + (b - a) * i / 8; p.push([x + Math.cos(t) * .33, .275 + Math.sin(t) * .33, 0]); } const t = add(g, tube(p, .04, 40), m); t.scale.z = 2; };
  arc(-1.12, 1.1, 2.9, M.coal); arc(1.12, .2, 1.9, M.coal);
  add(g, new T.RingGeometry(.05, .11, 40), std('#c9cdd0', .2, 1, { side: T.DoubleSide }), -1.12, .275, .075); add(g, rb(.07, .06, .04, .01), M.coal, -1.03, .34, .085);
  add(g, rb(.02, .05, .12, .008), std('#a30f12', .2, 0, { emissive: '#d11', emissiveIntensity: .5 }), -1.44, .42, 0);
  add(g, tube([[-.35, .22, .17], [-.42, .12, .24], [-.5, .015, .3]], .014, 20), M.steel);
  for (let i = 0; i < 4; i++) add(g, cyl(.012, .01, .012, 12), M.steel, -.6 + i * .34, .285, .176, Math.PI / 2);
  const st = new T.Group(); st.scale.y = 1.16; st.position.set(1.02, .6, 0); st.rotation.z = .16; g.add(st);
  add(st, cyl(.075, .34), M.white, 0, .06, 0); add(st, cyl(.05, 1.6), M.white, 0, .9, 0); add(st, cyl(.064, .16), M.gun, 0, .32, 0); add(st, rb(.03, .2, .05, .01), M.coal, -.065, .33, 0); add(st, cyl(.02, .15), M.steel, 0, .26, 0, Math.PI / 2);
  add(st, rb(.13, .13, .2, .04), M.coal, .03, 1.62, 0); add(st, cyl(.05, .05), new T.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false }), .1, 1.6, 0, 0, 0, Math.PI / 2);
  add(st, cyl(.03, .98), M.coal, -.02, 1.7, 0, Math.PI / 2); add(st, rb(.12, .03, .16, .012), M.black, -.04, 1.73, 0, 0, 0, .3);
  for (const s of [1, -1]) { add(st, new T.CapsuleGeometry(.047, .22, 6, 20), M.rubber, -.02, 1.7, s * .42, Math.PI / 2); add(st, tube([[.03, 1.69, s * .26], [.1, 1.66, s * .34], [.09, 1.64, s * .5]], .012, 20), M.steel); }
  add(st, tube([[.05, 1.66, .24], [.2, 1.45, .16], [.12, 1.1, .07], [.05, .5, .06]], .012, 50), M.coal);
  g.position.x = 0; return g;
}

/* ---------- Elektrikli çaycı ---------- */
export function tea() {
  const g = new T.Group();
  add(g, cyl(.78, .12, .74), M.coal, 0, .06, 0); add(g, new T.TorusGeometry(.765, .016, 10, 90), M.blue, 0, .1, 0, Math.PI / 2);
  add(g, lathe(smooth([[0, .13], [.6, .13], [.7, .17], [.83, .36], [.87, .58], [.82, .82], [.68, 1.02], [.52, 1.12], [.5, 1.16], [.53, 1.19], [.53, 1.22], [0, 1.22]]), 128), M.steel);
  add(g, lathe(smooth([[0, 1.22], [.38, 1.22], [.45, 1.25], [.55, 1.38], [.58, 1.54], [.53, 1.72], [.42, 1.85], [.36, 1.89], [.37, 1.92], [.34, 1.96], [.2, 2.03], [0, 2.05]]), 128), M.steel);
  add(g, cyl(.035, .08), M.coal, 0, 2.08, 0); add(g, new T.SphereGeometry(.075, 28, 18), M.coal, 0, 2.15, 0);
  add(g, taper([[.66, .5, 0], [.8, .56, 0], [1.02, .66, 0], [1.14, .9, 0], [1.26, 1.04, 0]], .13, .055), M.steel);
  add(g, taper([[.42, 1.42, 0], [.52, 1.45, 0], [.7, 1.5, 0], [.8, 1.7, 0], [.92, 1.82, 0]], .088, .036), M.steel);
  add(g, tube([[-.66, .98, 0], [-1.02, 1.08, 0], [-1.2, .88, 0], [-1.1, .5, 0], [-.8, .36, 0]], .058, 50), M.coal);
  add(g, tube([[-.46, 1.76, 0], [-.74, 1.86, 0], [-.9, 1.7, 0], [-.82, 1.42, 0], [-.5, 1.33, 0]], .05, 50), M.coal);
  /* ince belli bardak */
  const c = new T.Group(); c.position.set(.95, 0, .85); g.add(c);
  add(c, lathe([[0, .02], [.2, .02], [.3, .06], [.31, .075], [.2, .045], [0, .045]]), M.white);
  const p = [[.13, .06], [.16, .12], [.165, .2], [.125, .34], [.13, .44], [.17, .56]];
  add(c, lathe(smooth(p, 40)), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: .22, side: T.DoubleSide }));
  add(c, lathe([[0, .08], ...p.slice(1, 5).map(([r, y]) => [r - .012, y]), [.14, .48], [0, .48]]), std('#a5320f', .15, 0, { emissive: '#7a1d05', emissiveIntensity: .35 }));
  return g;
}
