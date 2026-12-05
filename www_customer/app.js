const $ = id => document.getElementById(id);
const rupiah = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function toCompactCode(prefix, obj) {
  const jsonStr = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(jsonStr);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `${prefix}:${btoa(bin)}`;
}

function fromCompactCode(rawText, expectedPrefix) {
  const clean = String(rawText || '').trim().replace(/\s+/g, '');
  const idx = clean.indexOf(':');
  if (idx === -1) throw new Error('Format kode tidak valid');
  const prefix = clean.slice(0, idx);
  const b64 = clean.slice(idx + 1);
  if (!b64 || (expectedPrefix && prefix !== expectedPrefix)) {
    throw new Error(`Kode harus diawali ${expectedPrefix}:`);
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { prefix, data: JSON.parse(new TextDecoder().decode(bytes)) };
}

const DEFAULT_MENUS = [
  { id: 'm-1', name: 'Aqua Botol 600ml', category: 'Minuman', icon: '💧', price: 4000, available: true },
  { id: 'm-2', name: 'Teh Botol Sosro', category: 'Minuman', icon: '🧋', price: 5000, available: true },
  { id: 'm-3', name: 'Kopi Susu Kaleng', category: 'Minuman', icon: '☕', price: 8500, available: true },
  { id: 'm-4', name: 'Beras Ramos 5kg', category: 'Sembako', icon: '🌾', price: 72000, available: true },
  { id: 'm-5', name: 'Minyak Goreng 2L', category: 'Sembako', icon: '🫗', price: 36000, available: true },
  { id: 'm-6', name: 'Gula Pasir 1kg', category: 'Sembako', icon: '🧂', price: 17500, available: true },
  { id: 'm-7', name: 'Telur Ayam 1kg', category: 'Sembako', icon: '🥚', price: 28000, available: true },
  { id: 'm-8', name: 'Indomie Goreng', category: 'Sembako', icon: '🍜', price: 3500, available: true },
  { id: 'm-9', name: 'Chitato Sapi Panggang', category: 'Snack', icon: '🥔', price: 11500, available: true },
  { id: 'm-10', name: 'Sabun Cuci Piring', category: 'Kebutuhan Rumah', icon: '🧽', price: 14000, available: true },
  { id: 'm-11', name: 'Tisu Wajah 250s', category: 'Kebutuhan Rumah', icon: '🧻', price: 16000, available: true },
  { id: 'm-12', name: 'Sabun Mandi Cair', category: 'Perawatan', icon: '🧴', price: 22000, available: true }
];

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function saveJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

let settings = loadJson('hdc_settings_v2', {
  ownerWa: '6281234567890',
  shopName: 'KasirKu Minimart',
  shopAddress: 'Jl. Raya Minimart No. 12'
});

let menus = loadJson('hdc_menus_v2', DEFAULT_MENUS);
if (!Array.isArray(menus) || !menus.length) {
  menus = DEFAULT_MENUS;
  saveJson('hdc_menus_v2', menus);
}

let orders = loadJson('hdc_orders_v2', []);
let cart = [];
let activeCategory = 'Semua';
let deliveryMode = 'Antar ke Alamat';

function notify(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(notify._t);
  notify._t = setTimeout(() => { el.style.display = 'none'; }, 2400);
}

function renderShopHeader() {
  $('headerShopTitle').textContent = settings.shopName || 'KasirKu Minimart';
  $('headerShopAddress').textContent = settings.shopAddress || 'Belanja Kebutuhan Harian Praktis';
}

function renderMenus() {
  const q = ($('searchMenu').value || '').trim().toLowerCase();
  const filtered = menus.filter(m => {
    if (m.available === false) return false;
    const matchCat = activeCategory === 'Semua' || m.category === activeCategory;
    const matchQuery = !q || m.name.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (!filtered.length) {
    $('menuGrid').innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--muted);padding:24px;">Produk tidak ditemukan.</div>';
    return;
  }

  $('menuGrid').innerHTML = filtered.map(m => `
    <div class="item-card">
      <div>
        <div class="item-thumb">
          <div class="item-emoji">${esc(m.icon || '🛒')}</div>
          <div class="item-thumb-label">${esc(m.name.slice(0, 14))}</div>
        </div>
        <div class="item-name">${esc(m.name)}</div>
        <div class="item-cat">${esc(m.category || 'Umum')}</div>
      </div>
      <div class="item-bottom">
        <span class="item-price">${rupiah(m.price)}</span>
        <button class="btn-add-mini" type="button" data-id="${esc(m.id)}">+ Beli</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('.btn-add-mini').forEach(btn => {
    btn.onclick = () => {
      const item = menus.find(x => x.id === btn.dataset.id);
      if (!item) return;
      const existing = cart.find(x => x.id === item.id);
      if (existing) existing.qty += 1;
      else cart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
      renderCart();
      notify(`+ ${item.name}`);
    };
  });
}

function renderCart() {
  const totalQty = cart.reduce((acc, i) => acc + i.qty, 0);
  const subtotal = cart.reduce((acc, i) => acc + i.price * i.qty, 0);

  $('floatQty').textContent = `${totalQty} item dipilih`;
  $('floatTotal').textContent = rupiah(subtotal);
  $('subtotalText').textContent = rupiah(subtotal);
  $('floatingCartBar').classList.toggle('hidden', totalQty === 0);

  const box = $('cartList');
  if (!cart.length) {
    box.innerHTML = '<p style="text-align:center;color:var(--muted);padding:16px;">Keranjang masih kosong</p>';
    return;
  }

  box.innerHTML = cart.map(item => `
    <div class="cart-line">
      <div>
        <strong>${esc(item.name)}</strong>
        <div style="font-size:12px;color:var(--muted);">${rupiah(item.price)}</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn dec" type="button" data-id="${esc(item.id)}">−</button>
        <strong>${item.qty}</strong>
        <button class="qty-btn inc" type="button" data-id="${esc(item.id)}">+</button>
      </div>
    </div>
  `).join('');

  box.querySelectorAll('.dec').forEach(b => b.onclick = () => {
    const t = cart.find(x => x.id === b.dataset.id);
    if (!t) return;
    if (t.qty > 1) t.qty--;
    else cart = cart.filter(x => x.id !== t.id);
    renderCart();
  });

  box.querySelectorAll('.inc').forEach(b => b.onclick = () => {
    const t = cart.find(x => x.id === b.dataset.id);
    if (t) t.qty++;
    renderCart();
  });
}

function buildOrderReport(order) {
  const orderCode = toCompactCode('HDO1', {
    id: order.id, c: order.code, n: order.customerName, p: order.customerPhone,
    m: order.deliveryMode, a: order.address || '', nt: order.note || '',
    i: order.items.map(x => ({ n: x.name, p: x.price, q: x.qty })),
    t: order.total, s: 'Baru Masuk', d: order.createdAt
  });
  return [
    `*PESANAN BARU — ${order.shopName}*`,
    `No. Order: #${order.code}`,
    `Nama: ${order.customerName} (${order.customerPhone})`,
    `Metode: ${order.deliveryMode}`,
    order.address ? `Alamat: ${order.address}` : null,
    ``,
    ...order.items.map(i => `• ${i.name} (${i.qty}x) = ${rupiah(i.price * i.qty)}`),
    ``,
    `*Total: ${rupiah(order.total)}*`,
    order.note ? `Catatan: ${order.note}` : null,
    ``,
    `Kode Input Kasir:`,
    orderCode
  ].filter(Boolean).join('\n');
}

function updateHistoryBadge() {
  $('historyCount').textContent = String(orders.length);
}

function renderHistory() {
  const box = $('historyList');
  if (!orders.length) {
    box.innerHTML = '<p style="color:var(--muted);font-size:13px;">Belum ada riwayat pesanan.</p>';
    return;
  }
  box.innerHTML = orders.map(o => `
    <div class="history-card-item">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
        <strong>#${esc(o.code)} • ${esc(o.deliveryMode)}</strong>
        <strong style="color:var(--red);">${rupiah(o.total)}</strong>
      </div>
      <div style="color:var(--muted);font-size:12px;margin-bottom:6px;">${new Date(o.createdAt).toLocaleString('id-ID')}</div>
      <div>${o.items.map(i => `${esc(i.name)} (${i.qty}x)`).join(', ')}</div>
    </div>
  `).join('');
}

// EVENTS
document.querySelectorAll('.cat-chip').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.cat-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    renderMenus();
  };
});

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    deliveryMode = btn.dataset.mode;
    $('custAddress').classList.toggle('hidden', deliveryMode === 'Ambil di Tempat');
  };
});

$('searchMenu').addEventListener('input', renderMenus);
$('openCheckoutBtn').onclick = () => $('checkoutModal').classList.remove('hidden');
$('closeCheckoutBtn').onclick = () => $('checkoutModal').classList.add('hidden');
$('clearCartBtn').onclick = () => {
  cart = [];
  renderCart();
  $('checkoutModal').classList.add('hidden');
};

$('sendWaOrderBtn').onclick = () => {
  if (!cart.length) return notify('Keranjang kosong');
  const customerName = $('custName').value.trim();
  const customerPhone = $('custPhone').value.trim();
  const address = $('custAddress').value.trim();
  const note = $('custNote').value.trim();

  if (!customerName || !customerPhone) return notify('Isi Nama & Nomor WA Anda');
  if (deliveryMode === 'Antar ke Alamat' && !address) return notify('Isi alamat pengantaran');

  const total = cart.reduce((acc, i) => acc + i.price * i.qty, 0);
  const nowId = Date.now().toString();
  const record = {
    id: nowId,
    code: 'ORD-' + nowId.slice(-4),
    shopName: settings.shopName || 'KasirKu Minimart',
    customerName,
    customerPhone,
    deliveryMode,
    address,
    note,
    items: cart.map(i => ({ ...i })),
    total,
    createdAt: new Date().toISOString()
  };

  orders.unshift(record);
  saveJson('hdc_orders_v2', orders);
  cart = [];
  renderCart();
  updateHistoryBadge();
  $('checkoutModal').classList.add('hidden');

  const cleanWa = (settings.ownerWa || '').replace(/[^0-9]/g, '');
  const text = encodeURIComponent(buildOrderReport(record));
  window.open(cleanWa ? `https://wa.me/${cleanWa}?text=${text}` : `https://wa.me/?text=${text}`, '_blank');
};

$('openHistoryBtn').onclick = () => {
  renderHistory();
  $('historySection').classList.toggle('hidden');
};
$('closeHistoryBtn').onclick = () => $('historySection').classList.add('hidden');

$('openWaSettingsBtn').onclick = () => {
  $('ownerWaInput').value = settings.ownerWa || '';
  $('shopNameInput').value = settings.shopName || 'KasirKu Minimart';
  $('shopAddressInput').value = settings.shopAddress || '';
  $('waModal').classList.remove('hidden');
};
$('closeWaModalBtn').onclick = () => $('waModal').classList.add('hidden');
const restoreCatalogBtn = $('restoreCatalogBtn');
if (restoreCatalogBtn) restoreCatalogBtn.onclick = () => {
  const backup = loadJson('hdc_catalog_backup', null);
  if (!backup || !Array.isArray(backup.menus)) { notify('Belum ada katalog cadangan.'); return; }
  if (!confirm('Pulihkan katalog dan profil dari update sebelumnya? Riwayat pesanan tidak berubah.')) return;
  menus = backup.menus; settings = backup.settings || settings;
  saveJson('hdc_menus_v2', menus); saveJson('hdc_settings_v2', settings); saveJson('hdc_catalog_meta', backup.meta || {});
  renderShopHeader(); renderMenus(); notify('Katalog sebelumnya berhasil dipulihkan.');
};
$('saveWaSettingsBtn').onclick = () => {
  settings = {
    ownerWa: $('ownerWaInput').value.replace(/[^0-9]/g, '') || '6281234567890',
    shopName: $('shopNameInput').value.trim() || 'KasirKu Minimart',
    shopAddress: $('shopAddressInput').value.trim()
  };
  saveJson('hdc_settings_v2', settings);
  renderShopHeader();
  $('waModal').classList.add('hidden');
  notify('Pengaturan disimpan');
};

function applyCatalogUpdate(payload) {
  if (!payload || payload.app !== 'KasirKu' || payload.type !== 'catalog-update' || payload.schemaVersion !== 1) throw new Error('Format file update tidak dikenali.');
  if (!Array.isArray(payload.products) || !payload.products.length) throw new Error('File tidak berisi daftar produk.');
  const cleanProducts = payload.products.map((item, idx) => ({
    id: String(item.id || ('m-' + idx)), name: String(item.name || 'Produk'),
    price: Math.max(0, Number(item.price) || 0), category: String(item.category || 'Sembako'),
    icon: String(item.icon || '🛒'), available: item.available !== false,
    badge: String(item.badge || item.category || ''), desc: String(item.desc || '')
  }));
  const oldVersion = Number(loadJson('hdc_catalog_meta', {}).version || 0);
  const newVersion = Number(payload.version || 0);
  if (newVersion && oldVersion && newVersion < oldVersion && !confirm('File ini lebih lama daripada katalog yang sudah terpasang. Tetap lanjutkan?')) return false;
  // Backup katalog dan profil sebelum mengganti; pesanan dan keranjang tidak disentuh.
  saveJson('hdc_catalog_backup', { menus, settings, meta: loadJson('hdc_catalog_meta', {}) });
  menus = cleanProducts;
  if (payload.profile && typeof payload.profile === 'object') {
    settings = { ...settings, ownerWa: String(payload.profile.ownerWa || settings.ownerWa || ''), shopName: String(payload.profile.shopName || settings.shopName || 'KasirKu Minimart'), shopAddress: String(payload.profile.shopAddress || '') };
    saveJson('hdc_settings_v2', settings);
  }
  saveJson('hdc_menus_v2', menus);
  saveJson('hdc_catalog_meta', { version: newVersion, exportedAt: payload.exportedAt || '', storeCode: payload.storeCode || '', importedAt: new Date().toISOString(), productCount: menus.length });
  renderShopHeader(); renderMenus();
  notify(`Update berhasil: ${menus.length} produk diterapkan. Riwayat pesanan tetap aman.`);
  return true;
}

function importCatalogFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try { applyCatalogUpdate(JSON.parse(String(reader.result || '{}'))); }
    catch (err) { notify(err.message || 'File update tidak valid. Katalog tidak diubah.'); }
  };
  reader.onerror = () => notify('File tidak dapat dibaca.');
  reader.readAsText(file);
}

const catalogFileInput = document.getElementById('catalogUpdateFile');
if (catalogFileInput) catalogFileInput.addEventListener('change', () => { importCatalogFile(catalogFileInput.files[0]); catalogFileInput.value = ''; });
$('syncNowBtn').onclick = () => {
  const chooseFile = confirm('Tekan OK untuk memilih file update JSON dari Owner. Tekan Batal untuk memasukkan kode katalog HDM1 lama.');
  if (chooseFile) { if (catalogFileInput) catalogFileInput.click(); return; }
  const raw = prompt('Tempel Kode Katalog (HDM1:) dari Owner:');
  if (!raw) return;
  try {
    const { data } = fromCompactCode(raw, 'HDM1');
    const rawMenus = Array.isArray(data && data.m) ? data.m : [];
    if (!rawMenus.length) throw new Error('Daftar produk kosong.');
    menus = rawMenus.map((item, idx) => ({ id: item.id || ('m-' + idx), name: item.n || item.name || 'Produk', price: Number(item.p ?? item.price) || 0, category: item.c || item.category || 'Sembako', icon: item.i || '🛒', available: item.av !== false, badge: item.b || '', desc: item.d || '' }));
    if (data.s) { settings = { ...settings, ownerWa: data.s.w || settings.ownerWa, shopName: data.s.n || settings.shopName, shopAddress: data.s.a || settings.shopAddress }; saveJson('hdc_settings_v2', settings); }
    saveJson('hdc_menus_v2', menus); saveJson('hdc_catalog_meta', { version: Date.now(), importedAt: new Date().toISOString(), productCount: menus.length });
    renderShopHeader(); renderMenus(); notify('Katalog diperbarui melalui kode HDM1.');
  } catch (err) { notify(err.message || 'Kode katalog tidak valid'); }
};

renderShopHeader();
const catalogMeta = loadJson('hdc_catalog_meta', {});
const catalogInfo = $('catalogUpdateInfo');
if (catalogInfo && catalogMeta.importedAt) catalogInfo.textContent = `Update terakhir: ${new Date(catalogMeta.importedAt).toLocaleString('id-ID')} • ${catalogMeta.productCount || menus.length} produk`;
renderMenus();
renderCart();
updateHistoryBadge();
