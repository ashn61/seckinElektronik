{
/* ============ AKINSOFT BAĞLANTISI ============
   API boşken aşağıdaki örnek kayıtlar kullanılır. Gerçek servis hazır olunca adresini yazmak yeterli:
   POST { no, tel }  ->  200 { no, cihaz, durum, kayit, guncelleme }   |   404 kayıt yok   |   429 çok fazla deneme
   Telefon eşleşmesi SUNUCUDA denetlenmeli; ad, adres ve telefon yanıtta gönderilmemeli. */
const API = '';

const ORNEK = [
  { no: 'SRV00100', tel: '5555550100', cihaz: 'Telefon', durum: 'isleme', kayit: '2026-12-23', guncelleme: '2026-12-23' },
  { no: 'SRV00101', tel: '5555550101', cihaz: 'Televizyon', durum: 'fiyat', kayit: '2026-12-22', guncelleme: '2026-12-23' },
  { no: 'SRV00102', tel: '5555550102', cihaz: 'Dikey süpürge', durum: 'malzeme', kayit: '2026-12-17', guncelleme: '2026-12-21' },
  { no: 'SRV00103', tel: '5555550103', cihaz: 'Dizüstü bilgisayar', durum: 'test', kayit: '2026-12-15', guncelleme: '2026-12-23' },
  { no: 'SRV00104', tel: '5555550104', cihaz: 'Elektrikli scooter', durum: 'tamam', kayit: '2026-12-08', guncelleme: '2026-12-14' },
];

/* Akınsoft'taki durum adları bu anahtarlara eşlenecek */
const ADIM = ['İşleme girdi', 'Fiyat onayı bekliyor', 'Malzeme bekliyor', 'Test ediliyor', 'Tamir tamamlandı'];
const DURUM = {
  isleme: [0, 'Cihazınız işleme girdi', 'Kaydınız açıldı, cihazınız inceleme sırasında.'],
  fiyat: [1, 'Fiyat onayınız bekleniyor', 'Onarıma başlamak için onayınız gerekiyor. 0850 259 59 22’yi arayabilirsiniz.'],
  malzeme: [2, 'Malzeme bekleniyor', 'Gerekli malzeme geldiğinde onarıma devam edeceğiz.'],
  test: [3, 'Cihazınız test ediliyor', 'Çalışmasını atölyemizde kontrol ediyoruz.'],
  tamam: [4, 'Cihazınızın tamiri tamamlandı', 'Teslim için 0850 259 59 22’yi arayabilirsiniz.'],
};

const $ = s => document.querySelector(s), form = $('#sorgu'), out = $('#sonuc'), err = $('#s-err'), btn = form.querySelector('button');
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const tarih = s => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s));
const noDuzelt = s => { const n = s.replace(/\D/g, ''); return n ? 'SRV' + n.padStart(5, '0') : ''; };
const telDuzelt = s => s.replace(/\D/g, '').slice(-10);

async function getir(no, tel) {
  if (!API) return ORNEK.find(k => k.no === no && k.tel === tel) || null;
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ no, tel }) });
  if (r.status === 404) return null;
  if (r.status === 429) throw Error('Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden deneyin.');
  if (!r.ok) throw Error('Durum bilgisi şu an alınamıyor. Biraz sonra deneyin ya da 0850 259 59 22’yi arayın.');
  return r.json();
}

const FIS = son => `<svg viewBox="0 0 44 62" aria-hidden="true"><path d="M17 0h10v12H17z" fill="#fff"/><path d="M13 12h18l5 9v17a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V21z" fill="#fff"/><path d="M14 42h5v12a2.5 2.5 0 0 1-5 0zM25 42h5v12a2.5 2.5 0 0 1-5 0z" fill="#ffd24a"/>${son ? '<path d="M3 44h38v12a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#ffd24a"/>' : ''}</svg>`;

function goster(k) {
  const [i, baslik, not] = DURUM[k.durum] || [0, 'Kaydınız işlemde', 'Ayrıntı için 0850 259 59 22’yi arayın.'];
  const satir = (a, b) => [el('dt', { textContent: a }), el('dd', { textContent: b })];
  const ol = el('ol', { className: 'adim' }, ...ADIM.map((a, n) => {
    const li = el('li', { className: n < i ? 'gecti' : n === i ? 'simdi' : '' }, el('i'), a);
    if (n === i) { li.setAttribute('aria-current', 'step'); li.insertAdjacentHTML('afterbegin', FIS(i === ADIM.length - 1)); li.append(el('span', { textContent: tarih(k.guncelleme) + ' tarihinde güncellendi' })); }
    return li;
  }));
  out.replaceChildren(el('h2', { textContent: baslik }), el('p', { className: 'not', textContent: not }),
    el('dl', {}, ...satir('Servis no', k.no), ...satir('Cihaz', k.cihaz), ...satir('Kayıt tarihi', tarih(k.kayit))), ol);
  out.focus({ preventScroll: true });
  if (innerWidth <= 820) out.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const { no, tel } = form.elements, n = noDuzelt(no.value), t = telDuzelt(tel.value);
  no.setAttribute('aria-invalid', !n); tel.setAttribute('aria-invalid', t.length < 10);
  err.textContent = !n ? 'Servis numaranızı yazın, örneğin SRV00000.' : t.length < 10 ? 'Telefon numarasını alan koduyla yazın.' : '';
  if (err.textContent) return (n ? tel : no).focus();
  no.value = n; btn.disabled = true; btn.textContent = 'Sorgulanıyor';
  try {
    const k = await getir(n, t);
    if (k) goster(k); else { out.replaceChildren(); err.textContent = 'Bu servis no ve telefonla eşleşen kayıt bulunamadı. Bilgileri mesajınızla karşılaştırın.'; }
  } catch (x) { err.textContent = x instanceof TypeError ? 'Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.' : x.message; }
  btn.disabled = false; btn.textContent = 'Durumu göster';
});

/* Mesajdaki bağlantı numarayı hazır getirir: servis.html?no=SRV00101 */
const q = new URLSearchParams(location.search).get('no');
if (q) { form.elements.no.value = noDuzelt(q); form.elements.tel.focus(); }

if (!API) {
  $('#ornek').hidden = false;
  ORNEK.forEach(k => { const b = el('button', { type: 'button', textContent: `${k.no}, ${k.cihaz}` }); b.onclick = () => { form.elements.no.value = k.no; form.elements.tel.value = '0' + k.tel; form.requestSubmit(); }; $('#ornekler').append(b); });
}
}
