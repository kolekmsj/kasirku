const $ = id => document.getElementById(id);
const money = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const read = (key, def) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; }
};
const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));

const DEFAULT_PRODUCTS = [
  { id: 'km-1', barcode: '8996001600269', category: 'Minuman', name: 'Aqua Botol 600ml', shortName: 'Aqua Botol 600', unit: 'botol', cost: 2800, price: 4000, stock: 50, desc: 'Air mineral botol 600ml', available: true },
  { id: 'km-2', barcode: '8992761136017', category: 'Minuman', name: 'Teh Botol Sosro', shortName: 'Teh Botol Sosr', unit: 'botol', cost: 3500, price: 5000, stock: 45, desc: 'Teh melati botol', available: true },
  { id: 'km-3', barcode: '8998009010224', category: 'Minuman', name: 'Kopi Susu Kaleng', shortName: 'Kopi Susu Kale', unit: 'kaleng', cost: 6500, price: 8500, stock: 30, desc: 'Kopi susu siap minum', available: true },
  { id: 'km-4', barcode: '8991002101012', category: 'Sembako', name: 'Beras Ramos 5kg', shortName: 'Beras Ramos 5k', unit: 'sak', cost: 64000, price: 72000, stock: 20, desc: 'Beras pulen 5kg', available: true },
  { id: 'km-5', barcode: '8992772322010', category: 'Sembako', name: 'Minyak Goreng 2L', shortName: 'Minyak Goreng', unit: 'pouch', cost: 31000, price: 36000, stock: 25, desc: 'Minyak goreng 2 liter', available: true },
  { id: 'km-6', barcode: '8991002101050', category: 'Sembako', name: 'Gula Pasir 1kg', shortName: 'Gula Pasir 1kg', unit: 'pack', cost: 15500, price: 17500, stock: 40, desc: 'Gula pasir kristal 1kg', available: true },
  { id: 'km-7', barcode: '8991002101098', category: 'Sembako', name: 'Telur Ayam 1kg', shortName: 'Telur Ayam 1kg', unit: 'kg', cost: 24500, price: 28000, stock: 25, desc: 'Telur ayam segar 1kg', available: true },
  { id: 'km-8', barcode: '089686010947', category: 'Sembako', name: 'Indomie Goreng', shortName: 'Indomie Goreng', unit: 'pcs', cost: 2800, price: 3500, stock: 120, desc: 'Mi instan goreng', available: true },
  { id: 'km-9', barcode: '089686598100', category: 'Snack', name: 'Chitato Sapi Panggang', shortName: 'Chitato Sapi P', unit: 'pcs', cost: 9000, price: 11500, stock: 32, desc: 'Keripik kentang sapi panggang', available: true },
  { id: 'km-10', barcode: '8999999036812', category: 'Kebutuhan Rumah', name: 'Sabun Cuci Piring', shortName: 'Sabun Cuci Pir', unit: 'pouch', cost: 11000, price: 14000, stock: 28, desc: 'Sabun cuci piring cair', available: true },
  { id: 'km-11', barcode: '8993053211021', category: 'Kebutuhan Rumah', name: 'Tisu Wajah 250s', shortName: 'Tisu Wajah 250', unit: 'pack', cost: 12500, price: 16000, stock: 22, desc: 'Tisu wajah 250 sheets', available: true },
  { id: 'km-12', barcode: '8999999528416', category: 'Perawatan', name: 'Sabun Mandi Cair', shortName: 'Sabun Mandi Ca', unit: 'pouch', cost: 17500, price: 22000, stock: 18, desc: 'Sabun mandi cair keluarga', available: true }
];

const getShop = () => read('km_shop_v2', {
  name: 'KASIRKU MINIMART',
  tagline: 'Barcode & Laporan Offline',
  address: 'Jl. Raya Minimart No. 12 • Telp 0812-3456-7890',
  footer: 'Terima kasih telah berbelanja di KasirKu Minimart!'
});
const setShop = s => write('km_shop_v2', s);

const getMenu = () => {
  const existing = read('km_products_v2', null);
  if (existing === null) {
    write('km_products_v2', DEFAULT_PRODUCTS);
    return DEFAULT_PRODUCTS;
  }
  return existing;
};
const setMenu = m => write('km_products_v2', m);

const getOrders = () => read('km_orders_v2', []);
const setOrders = o => write('km_orders_v2', o);

let cart = [];
let selectedCartId = null;
let selectedProductId = null;
let activeCategory = 'Semua';
let numpadBuffer = '';
let discountPercent = 0;
let promoAmountVal = 0;
let promoName = '';
let orderCustomer = 'Umum';
let orderNote = '';
let isPriority = false;
let currentReceiptOrder = null;
let btDevice = null;
let cameraStream = null;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { t.style.display = 'none'; }, 2400);
}

function updateOrderNumber() {
  const orders = getOrders();
  const nextNum = String(orders.length + 1).padStart(3, '0');
  $('currentOrderNo').textContent = `#ORD-${nextNum}`;
}

function renderShopBranding() {
  const s = getShop();
  const lines = (s.name || 'KASIRKU MINIMART').split(' ');
  if (lines.length >= 2) {
    $('headerStoreName').innerHTML = `${safe(lines[0])}<br>${safe(lines.slice(1).join(' '))}`;
  } else {
    $('headerStoreName').textContent = s.name || 'KASIRKU MINIMART';
  }
  const tagLines = (s.tagline || 'Barcode & Laporan Offline').split('&');
  if (tagLines.length >= 2) {
    $('headerStoreTagline').innerHTML = `${safe(tagLines[0].trim())} &amp;<br>${safe(tagLines.slice(1).join('&').trim())}`;
  } else {
    $('headerStoreTagline').textContent = s.tagline || 'Barcode & Laporan Offline';
  }
  $('shopNameInput').value = s.name || 'KASIRKU MINIMART';
  $('shopTaglineInput').value = s.tagline || 'Barcode & Laporan Offline';
  $('shopAddressInput').value = s.address || '';
  $('receiptFooterInput').value = s.footer || 'Terima kasih telah berbelanja!';
}

function activateTab(name) {
  document.querySelectorAll('#tabs .nav-pill').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === name));
  if (name === 'kasir') renderProducts();
  if (name === 'stok') renderStockList();
  if (name === 'laporan') renderSalesReport();
  if (name === 'riwayat') renderReceiptHistory();
}

document.querySelectorAll('#tabs .nav-pill').forEach(b => b.onclick = () => activateTab(b.dataset.tab));

document.querySelectorAll('#posCategories .cat-pill').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#posCategories .cat-pill').forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    renderProducts();
  };
});

function addToCartById(id, qtyOverride = null) {
  const m = getMenu().find(x => x.id === id);
  if (!m) return;
  if (m.available === false) return toast('Produk sedang nonaktif');
  selectedProductId = m.id;
  const found = cart.find(x => x.id === m.id);
  const addQty = qtyOverride !== null ? qtyOverride : 1;
  const nextQty = (found ? found.qty : 0) + addQty;
  if (m.stock !== null && m.stock !== undefined && nextQty > m.stock) {
    return toast(`Stok ${m.name} hanya tersisa ${m.stock}`);
  }
  if (found) {
    found.qty = nextQty;
  } else {
    cart.push({
      id: m.id,
      barcode: m.barcode || '',
      name: m.name,
      unit: m.unit || 'pcs',
      cost: Number(m.cost) || 0,
      price: Number(m.price) || 0,
      qty: addQty
    });
  }
  selectedCartId = m.id;
  renderProducts();
  renderCart();
}

$('posSearch').addEventListener('input', renderProducts);
$('posSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const q = $('posSearch').value.trim().toLowerCase();
    if (!q) return;
    const exactBarcode = getMenu().find(m => m.available !== false && (m.barcode || '').toLowerCase() === q);
    if (exactBarcode) {
      addToCartById(exactBarcode.id);
      $('posSearch').value = '';
      renderProducts();
      toast(`${exactBarcode.name} ditambahkan`);
    }
  }
});

$('clearSearchBtn').onclick = () => {
  $('posSearch').value = '';
  activeCategory = 'Semua';
  document.querySelectorAll('#posCategories .cat-pill').forEach((x, i) => x.classList.toggle('active', i === 0));
  renderProducts();
};

function renderProducts() {
  const q = ($('posSearch').value || '').trim().toLowerCase();
  const menu = getMenu().filter(m => {
    if (m.available === false) return false;
    const matchCat = activeCategory === 'Semua' || (m.category || 'Sembako') === activeCategory;
    const matchQ = !q || m.name.toLowerCase().includes(q) || (m.barcode || '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  $('publicMenu').innerHTML = menu.length ? menu.map(m => {
    const thumbLabel = m.shortName || m.name.slice(0, 14);
    const isSel = selectedProductId === m.id;
    return `
      <div class="prod-card ${isSel ? 'selected' : ''}" data-id="${safe(m.id)}">
        <div class="prod-thumb">${safe(thumbLabel)}</div>
        <div class="prod-title">${safe(m.name)}</div>
        <div class="prod-barcode">${safe(m.barcode || '-')}</div>
        <div class="prod-price">${money(m.price)}</div>
        ${m.stock !== null && m.stock !== undefined ? `<div class="prod-stock">Stok: ${m.stock}</div>` : ''}
      </div>
    `;
  }).join('') : '<div style="grid-column:1/-1;color:var(--muted);font-size:13px;">Produk tidak ditemukan.</div>';

  document.querySelectorAll('.prod-card').forEach(card => {
    card.onclick = () => addToCartById(card.dataset.id);
  });
}

function getBillTotals() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discVal = Math.round(subtotal * (discountPercent / 100));
  const promoVal = Math.min(Math.max(0, subtotal - discVal), promoAmountVal);
  const total = Math.max(0, subtotal - discVal - promoVal);
  return { subtotal, discVal, promoVal, total };
}

function renderOrderMetaTags() {
  const tags = [];
  if (isPriority) tags.push('<span class="meta-chip">★ Priority Order</span>');
  if (orderCustomer && orderCustomer !== 'Umum') tags.push(`<span class="meta-chip">👤 ${safe(orderCustomer)}</span>`);
  if (orderNote) tags.push(`<span class="meta-chip">📝 ${safe(orderNote)}</span>`);
  if (promoName) tags.push(`<span class="meta-chip">🎟️ ${safe(promoName)}</span>`);
  $('activeOrderMeta').innerHTML = tags.join('');
}

function renderCart() {
  const tbody = $('cartItems');
  if (!cart.length) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:16px;">Belum ada item dipilih</td></tr>';
  } else {
    tbody.innerHTML = cart.map(i => `
      <tr class="${selectedCartId === i.id ? 'selected-row' : ''}" data-id="${safe(i.id)}">
        <td><strong>${safe(i.name)}</strong></td>
        <td class="t-center">
          <button type="button" class="qty-mini-btn dec" data-id="${safe(i.id)}">-</button>
          <span>${i.qty}</span>
          <button type="button" class="qty-mini-btn inc" data-id="${safe(i.id)}">+</button>
        </td>
        <td class="t-right">${money(i.price)}</td>
        <td class="t-right"><strong>${money(i.price * i.qty)}</strong></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr').forEach(tr => {
      tr.onclick = e => {
        if (e.target.tagName === 'BUTTON') return;
        selectedCartId = tr.dataset.id;
        renderCart();
      };
    });
    tbody.querySelectorAll('.dec').forEach(b => b.onclick = () => {
      const item = cart.find(x => x.id === b.dataset.id);
      if (!item) return;
      if (item.qty > 1) item.qty--;
      else cart = cart.filter(x => x.id !== item.id);
      renderCart();
    });
    tbody.querySelectorAll('.inc').forEach(b => b.onclick = () => addToCartById(b.dataset.id));
  }

  const { subtotal, discVal, promoVal, total } = getBillTotals();
  $('subtotalAmount').textContent = money(subtotal);
  $('discountLabel').textContent = `Diskon (${discountPercent}%)`;
  $('discountAmount').textContent = `-${money(discVal)}`;
  $('promoLabel').textContent = promoName ? `Promo (${promoName})` : 'Promo';
  $('promoAmount').textContent = `-${money(promoVal)}`;
  $('cartTotal').textContent = money(total);
  $('diskonBtn').textContent = `Diskon: ${discountPercent}%`;
  renderOrderMetaTags();
}

// NUMPAD CONTROLS
document.querySelectorAll('.num-btn').forEach(btn => {
  btn.onclick = () => {
    if (numpadBuffer.length >= 9) return;
    if (numpadBuffer === '0') numpadBuffer = btn.dataset.num;
    else numpadBuffer += btn.dataset.num;
    $('numpadValue').textContent = Number(numpadBuffer || 0).toLocaleString('id-ID');

    // Jika ada item terpilih di keranjang, langsung terapkan qty jika masuk akal (1-999)
    const val = Number(numpadBuffer);
    if (selectedCartId && val > 0 && val <= 999) {
      const target = cart.find(x => x.id === selectedCartId);
      if (target) {
        target.qty = val;
        renderCart();
      }
    }
  };
});

$('numpadValue').onclick = () => {
  numpadBuffer = '';
  $('numpadValue').textContent = '0';
  toast('Input angka direset');
};

// ACTION BUTTONS
$('voidItemBtn').onclick = () => {
  if (!cart.length) return toast('Keranjang kosong');
  const targetId = selectedCartId || cart[cart.length - 1].id;
  const removed = cart.find(x => x.id === targetId);
  cart = cart.filter(x => x.id !== targetId);
  selectedCartId = cart.length ? cart[cart.length - 1].id : null;
  numpadBuffer = '';
  $('numpadValue').textContent = '0';
  renderCart();
  if (removed) toast(`Void: ${removed.name}`);
};

$('priorityBtn').onclick = () => {
  isPriority = !isPriority;
  $('priorityBtn').classList.toggle('active-flag', isPriority);
  renderOrderMetaTags();
  toast(isPriority ? 'Order ditandai Priority' : 'Priority dibatalkan');
};

$('reprintLastBtn').onclick = () => {
  const orders = getOrders();
  if (!orders.length) return toast('Belum ada transaksi untuk dicetak ulang');
  showReceiptModal(orders[0]);
};

$('pelangganBtn').onclick = () => {
  const name = prompt('Masukkan Nama Pelanggan:', orderCustomer === 'Umum' ? '' : orderCustomer);
  if (name !== null) {
    orderCustomer = name.trim() || 'Umum';
    renderOrderMetaTags();
  }
};

$('catatanBtn').onclick = () => {
  const note = prompt('Masukkan Catatan Order:', orderNote);
  if (note !== null) {
    orderNote = note.trim();
    renderOrderMetaTags();
  }
};

$('holdOrderBtn').onclick = () => {
  if (!cart.length) return toast('Keranjang masih kosong');
  const holds = read('km_holds', []);
  holds.unshift({
    id: Date.now().toString(),
    customer: orderCustomer,
    note: orderNote,
    cart: [...cart],
    created: new Date().toISOString()
  });
  write('km_holds', holds);
  resetCurrentOrder();
  toast('Order disimpan sementara (Hold)');
};

$('promoBannerBtn').onclick = () => {
  const choice = prompt('Pilih Promo:\n1. Potongan Rp 2.000 (MINIMART2K)\n2. Potongan Rp 5.000 (HEMAT5K)\n0. Hapus Promo', '1');
  if (choice === '1') {
    promoAmountVal = 2000;
    promoName = 'MINIMART2K';
  } else if (choice === '2') {
    promoAmountVal = 5000;
    promoName = 'HEMAT5K';
  } else if (choice === '0') {
    promoAmountVal = 0;
    promoName = '';
  }
  renderCart();
};

$('diskonBtn').onclick = () => {
  const val = numpadBuffer ? Number(numpadBuffer) : Number(prompt('Masukkan Diskon (%):', String(discountPercent)));
  if (!isNaN(val) && val >= 0 && val <= 100) {
    discountPercent = val;
    numpadBuffer = '';
    $('numpadValue').textContent = '0';
    renderCart();
    toast(`Diskon diatur ke ${discountPercent}%`);
  }
};

function resetCurrentOrder() {
  cart = [];
  selectedCartId = null;
  selectedProductId = null;
  numpadBuffer = '';
  $('numpadValue').textContent = '0';
  discountPercent = 0;
  promoAmountVal = 0;
  promoName = '';
  orderCustomer = 'Umum';
  orderNote = '';
  isPriority = false;
  $('priorityBtn').classList.remove('active-flag');
  renderProducts();
  renderCart();
  updateOrderNumber();
}

$('clearCartBtn').onclick = () => {
  resetCurrentOrder();
  toast('Order direset');
};

// PAY MODAL
function updatePaymentCalc() {
  const { total } = getBillTotals();
  $('modalPayTotal').textContent = money(total);
  const method = $('payMethod').value;
  $('cashInputWrap').classList.toggle('hidden', method !== 'Tunai');
  $('quickCashBtns').classList.toggle('hidden', method !== 'Tunai');

  if (method !== 'Tunai') {
    $('changeAmount').textContent = 'Rp 0 (Non-Tunai)';
    $('changeAmount').className = 'change-ok';
    return;
  }
  const paid = Number($('cashReceived').value) || 0;
  const diff = paid - total;
  if (paid === 0 && total > 0) {
    $('changeAmount').textContent = 'Belum diisi';
    $('changeAmount').className = 'change-kurang';
  } else if (diff < 0) {
    $('changeAmount').textContent = `Kurang ${money(Math.abs(diff))}`;
    $('changeAmount').className = 'change-kurang';
  } else {
    $('changeAmount').textContent = money(diff);
    $('changeAmount').className = 'change-ok';
  }
}

$('bayarBtn').onclick = () => {
  if (!cart.length) return toast('Pilih produk terlebih dahulu');
  const { total } = getBillTotals();
  $('cashReceived').value = numpadBuffer && Number(numpadBuffer) >= total ? Number(numpadBuffer) : '';
  updatePaymentCalc();
  $('payModal').classList.remove('hidden');
};

$('cancelPayBtn').onclick = () => $('payModal').classList.add('hidden');
$('cashReceived').addEventListener('input', updatePaymentCalc);
$('payMethod').addEventListener('change', updatePaymentCalc);

document.querySelectorAll('#quickCashBtns button').forEach(btn => {
  btn.onclick = () => {
    const val = btn.dataset.cash;
    $('cashReceived').value = val === 'exact' ? getBillTotals().total : Number(val);
    updatePaymentCalc();
  };
});

$('submitOrder').onclick = () => {
  const { subtotal, discVal, promoVal, total } = getBillTotals();
  const payMethod = $('payMethod').value;
  const cashPaid = payMethod === 'Tunai' ? (Number($('cashReceived').value) || total) : total;

  if (payMethod === 'Tunai' && $('cashReceived').value !== '' && cashPaid < total) {
    return toast('Uang tunai kurang dari total tagihan');
  }

  // Kurangi stok
  const menus = getMenu();
  for (const item of cart) {
    const prod = menus.find(m => m.id === item.id);
    if (prod && prod.stock !== null && prod.stock !== undefined) {
      prod.stock = Math.max(0, Number(prod.stock) - item.qty);
    }
  }
  setMenu(menus);

  const totalCost = cart.reduce((s, i) => s + (Number(i.cost) || 0) * i.qty, 0);
  const orders = getOrders();
  const orderNo = 'ORD-' + String(orders.length + 1).padStart(3, '0');
  const order = {
    id: Date.now().toString(),
    invoice: orderNo,
    name: orderCustomer,
    note: orderNote,
    priority: isPriority,
    phone: $('customerPhone').value.trim(),
    payMethod,
    subtotal,
    discountPercent,
    discount: discVal,
    promoName,
    promo: promoVal,
    total,
    profit: Math.max(0, total - totalCost),
    cashPaid,
    change: Math.max(0, cashPaid - total),
    items: cart.map(i => ({ ...i })),
    created: new Date().toISOString()
  };

  orders.unshift(order);
  setOrders(orders);

  $('payModal').classList.add('hidden');
  $('customerPhone').value = '';
  resetCurrentOrder();
  showReceiptModal(order);
  toast('Transaksi berhasil disimpan!');
};

// RECEIPT MODAL
function formatReceiptText(order) {
  const s = getShop();
  const lines = [
    `================================`,
    `      ${(s.name || 'KASIRKU MINIMART').toUpperCase()}`,
    s.address ? `  ${s.address}` : null,
    `================================`,
    `No. Order : #${order.invoice}`,
    `Tanggal   : ${new Date(order.created).toLocaleString('id-ID')}`,
    `Pelanggan : ${order.name || 'Umum'}`,
    `Bayar     : ${order.payMethod || 'Tunai'}`,
    `--------------------------------`,
    ...order.items.map(i => `${i.name}
  ${i.qty} x ${money(i.price)} = ${money(i.price * i.qty)}`),
    `--------------------------------`,
    `Subtotal  : ${money(order.subtotal)}`,
    order.discount > 0 ? `Diskon    : -${money(order.discount)}` : null,
    order.promo > 0 ? `Promo     : -${money(order.promo)}` : null,
    `TOTAL     : ${money(order.total)}`,
    order.payMethod === 'Tunai' ? `Tunai     : ${money(order.cashPaid)}` : null,
    order.payMethod === 'Tunai' ? `Kembali   : ${money(order.change)}` : null,
    `================================`,
    `  ${s.footer || 'Terima kasih telah berbelanja!'}`,
    `================================`
  ].filter(Boolean);
  return lines.join('\n');
}

function showReceiptModal(order) {
  currentReceiptOrder = order;
  $('receiptPrintArea').textContent = formatReceiptText(order);
  $('receiptModal').classList.remove('hidden');
}

$('closeReceiptBtn').onclick = () => $('receiptModal').classList.add('hidden');
$('printReceiptBtn').onclick = () => window.print();
$('waReceiptBtn').onclick = () => {
  if (!currentReceiptOrder) return;
  const phone = (currentReceiptOrder.phone || '').replace(/[^0-9]/g, '');
  const formattedPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
  const text = encodeURIComponent(formatReceiptText(currentReceiptOrder));
  const url = formattedPhone ? `https://wa.me/${formattedPhone}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, '_blank');
};

// CAMERA SCANNER MODAL
$('scanCameraBtn').onclick = async () => {
  $('scanModal').classList.remove('hidden');
  $('manualBarcodeInput').value = '';
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      $('cameraPreview').srcObject = cameraStream;
    }
  } catch {
    toast('Kamera tidak tersedia, gunakan input barcode manual');
  }
};

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  $('scanModal').classList.add('hidden');
}

$('closeScanBtn').onclick = stopCamera;
$('manualBarcodeSubmit').onclick = () => {
  const code = $('manualBarcodeInput').value.trim().toLowerCase();
  if (!code) return;
  const prod = getMenu().find(m => (m.barcode || '').toLowerCase() === code || m.name.toLowerCase().includes(code));
  if (prod) {
    addToCartById(prod.id);
    stopCamera();
    toast(`${prod.name} ditemukan & masuk order`);
  } else {
    toast('Kode barcode tidak ditemukan');
  }
};

// STOCK MANAGEMENT PANEL
$('adminSearch').addEventListener('input', renderStockList);

function renderStockList() {
  const allMenu = getMenu();
  const q = ($('adminSearch').value || '').trim().toLowerCase();
  const filtered = allMenu.filter(m => !q || m.name.toLowerCase().includes(q) || (m.barcode || '').toLowerCase().includes(q));

  $('ownerMenuList').innerHTML = filtered.length ? filtered.map(m => `
    <div class="list-row">
      <div>
        <strong>${safe(m.name)}</strong> <span class="meta-chip">${safe(m.category || 'Umum')}</span><br>
        <small style="color:var(--muted);">Barcode: ${safe(m.barcode || '-')} • Jual: <b>${money(m.price)}</b> • Stok: <b>${m.stock ?? '∞'}</b></small>
      </div>
      <div class="btn-row" style="margin-top:0;">
        <button class="btn-outline restock" type="button" data-id="${safe(m.id)}">+Stok</button>
        <button class="btn-outline edit" type="button" data-id="${safe(m.id)}">Edit</button>
        <button class="act-btn act-void del" style="padding:8px 12px;" type="button" data-id="${safe(m.id)}">Hapus</button>
      </div>
    </div>
  `).join('') : '<p class="muted-text">Belum ada produk.</p>';

  document.querySelectorAll('.restock').forEach(b => b.onclick = () => {
    const ms = getMenu();
    const m = ms.find(x => x.id === b.dataset.id);
    if (!m) return;
    const add = prompt(`Tambah stok untuk ${m.name}:`, '10');
    if (add !== null && !isNaN(Number(add))) {
      m.stock = Math.max(0, (Number(m.stock) || 0) + Number(add));
      setMenu(ms);
      renderStockList();
      renderProducts();
      toast(`Stok ${m.name} menjadi ${m.stock}`);
    }
  });

  document.querySelectorAll('.edit').forEach(b => b.onclick = () => {
    const m = getMenu().find(x => x.id === b.dataset.id);
    if (!m) return;
    $('editMenuId').value = m.id;
    $('menuBarcode').value = m.barcode || '';
    $('menuCategory').value = m.category || 'Minuman';
    $('menuName').value = m.name;
    $('menuUnit').value = m.unit || 'pcs';
    $('menuCost').value = m.cost || '';
    $('menuPrice').value = m.price;
    $('menuStock').value = m.stock ?? '';
    $('menuDesc').value = m.desc || '';
    $('cancelEdit').classList.remove('hidden');
    $('saveMenu').textContent = 'Update Barang';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelectorAll('.del').forEach(b => b.onclick = () => {
    if (confirm('Hapus barang ini?')) {
      setMenu(getMenu().filter(x => x.id !== b.dataset.id));
      renderStockList();
      renderProducts();
    }
  });
}

$('cancelEdit').onclick = () => {
  $('editMenuId').value = '';
  $('menuBarcode').value = '';
  $('menuName').value = '';
  $('menuCost').value = '';
  $('menuPrice').value = '';
  $('menuStock').value = '';
  $('menuDesc').value = '';
  $('cancelEdit').classList.add('hidden');
  $('saveMenu').textContent = '💾 Simpan Barang';
};

$('saveMenu').onclick = () => {
  const name = $('menuName').value.trim();
  const price = Number($('menuPrice').value);
  if (!name || price <= 0) return toast('Isi nama barang dan harga jual yang benar');

  const barcode = $('menuBarcode').value.trim();
  const category = $('menuCategory').value;
  const unit = $('menuUnit').value.trim() || 'pcs';
  const cost = Number($('menuCost').value) || 0;
  const stockVal = $('menuStock').value;
  const stock = stockVal === '' ? null : Number(stockVal);
  const desc = $('menuDesc').value.trim();
  const shortName = name.slice(0, 14);

  const menus = getMenu();
  const id = $('editMenuId').value;
  if (id) {
    const m = menus.find(x => x.id === id);
    if (m) Object.assign(m, { barcode, category, name, shortName, unit, cost, price, stock, desc });
  } else {
    menus.unshift({ id: 'km-' + Date.now(), barcode, category, name, shortName, unit, cost, price, stock, desc, available: true });
  }
  setMenu(menus);
  $('cancelEdit').click();
  renderStockList();
  renderProducts();
  toast('Barang berhasil disimpan');
};

$('seedSampleBtn').onclick = () => {
  setMenu(DEFAULT_PRODUCTS);
  renderStockList();
  renderProducts();
  toast('Contoh produk minimart dimuat');
};

// SALES REPORT & RECEIPT HISTORY
function renderSalesReport() {
  const allMenu = getMenu();
  const orders = getOrders();
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter(o => (o.created || '').slice(0, 10) === today);
  const lowCount = allMenu.filter(m => m.stock !== null && m.stock !== undefined && m.stock <= 5).length;

  $('statOrders').textContent = todayOrders.length;
  $('statSales').textContent = money(todayOrders.reduce((s, o) => s + (Number(o.total) || 0), 0));
  $('statProfit').textContent = money(todayOrders.reduce((s, o) => s + (Number(o.profit) || 0), 0));
  $('statLowStock').textContent = lowCount;

  $('salesReportList').innerHTML = orders.length ? orders.map(o => `
    <div class="list-row">
      <div>
        <strong>#${safe(o.invoice)} • ${safe(o.name)}</strong> (${safe(o.payMethod)})<br>
        <small style="color:var(--muted);">${new Date(o.created).toLocaleString('id-ID')} • ${o.items.map(i => `${i.name} x${i.qty}`).join(', ')}</small>
      </div>
      <div>
        <strong>${money(o.total)}</strong>
      </div>
    </div>
  `).join('') : '<p class="muted-text">Belum ada data penjualan.</p>';
}

function renderReceiptHistory() {
  const orders = getOrders();
  $('publicOrdersList').innerHTML = orders.length ? orders.map(o => `
    <div class="list-row">
      <div>
        <strong>#${safe(o.invoice)} • ${safe(o.name)}</strong> <span class="meta-chip">${safe(o.payMethod)}</span><br>
        <small style="color:var(--muted);">${new Date(o.created).toLocaleString('id-ID')} • Total: <b>${money(o.total)}</b></small>
      </div>
      <button class="btn-outline view-receipt" type="button" data-id="${safe(o.id)}">🧾 Lihat Struk</button>
    </div>
  `).join('') : '<p class="muted-text">Belum ada riwayat struk.</p>';

  document.querySelectorAll('.view-receipt').forEach(btn => {
    btn.onclick = () => {
      const ord = getOrders().find(x => x.id === btn.dataset.id);
      if (ord) showReceiptModal(ord);
    };
  });
}

$('exportData').onclick = () => {
  const data = { shop: getShop(), products: getMenu(), orders: getOrders(), exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'kasirku-minimart-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
};

$('clearData').onclick = () => {
  if (confirm('Hapus semua data transaksi & reset produk?')) {
    localStorage.removeItem('km_products_v2');
    localStorage.removeItem('km_orders_v2');
    resetCurrentOrder();
    renderSalesReport();
    toast('Data berhasil direset');
  }
};

// BLUETOOTH PRINTER & SETTINGS
$('connectBtBtn').onclick = async () => {
  if (!navigator.bluetooth) {
    $('btPrinterStatus').textContent = 'Web Bluetooth tidak didukung di WebView ini (Gunakan Print Browser / RawBT)';
    return toast('Gunakan tombol Cetak Struk untuk print via sistem/RawBT');
  }
  try {
    btDevice = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
    $('btPrinterStatus').textContent = `Terhubung: ${btDevice.name || 'Thermal Printer'}`;
    toast(`Terhubung ke ${btDevice.name || 'Printer'}`);
  } catch {
    toast('Pencarian Bluetooth dibatalkan');
  }
};

$('testPrintBtn').onclick = () => {
  showReceiptModal({
    invoice: 'TEST-001',
    name: 'Tes Printer',
    payMethod: 'Tunai',
    subtotal: 10000,
    discount: 0,
    promo: 0,
    total: 10000,
    cashPaid: 10000,
    change: 0,
    items: [{ name: 'Tes Cetak Thermal 58mm', qty: 1, price: 10000 }],
    created: new Date().toISOString()
  });
};

$('saveShopSettings').onclick = () => {
  setShop({
    name: $('shopNameInput').value.trim() || 'KASIRKU MINIMART',
    tagline: $('shopTaglineInput').value.trim() || 'Barcode & Laporan Offline',
    address: $('shopAddressInput').value.trim(),
    footer: $('receiptFooterInput').value.trim() || 'Terima kasih telah berbelanja!'
  });
  renderShopBranding();
  toast('Identitas toko disimpan');
};

renderShopBranding();
updateOrderNumber();
renderProducts();
renderCart();
