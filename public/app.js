/* =====================================================================
   Inventory App – Frontend Logic
   ===================================================================== */

const LOW_STOCK_THRESHOLD = 10;
const API = '/api/products';

let allProducts = [];
let categories = [];
let activeCategory = 'all';
let searchQuery = '';
let deleteTargetId = null;

// ── DOM refs ──────────────────────────────────────────────────────────
const productGrid    = document.getElementById('productGrid');
const emptyState     = document.getElementById('emptyState');
const searchInput    = document.getElementById('searchInput');
const categoryTabs   = document.getElementById('categoryTabs');
const modalOverlay   = document.getElementById('modalOverlay');
const deleteOverlay  = document.getElementById('deleteOverlay');
const productForm    = document.getElementById('productForm');
const modalTitle     = document.getElementById('modalTitle');
const formError      = document.getElementById('formError');
const toast          = document.getElementById('toast');
const categoryList   = document.getElementById('categoryList');

// Stat elements
const statTotal      = document.getElementById('statTotal');
const statCategories = document.getElementById('statCategories');
const statInventory  = document.getElementById('statInventory');
const statLow        = document.getElementById('statLow');

// ── Init ──────────────────────────────────────────────────────────────
async function init() {
  await Promise.all([fetchProducts(), fetchCategories()]);
  renderAll();
}

// ── API calls ─────────────────────────────────────────────────────────
async function fetchProducts() {
  const params = new URLSearchParams();
  if (searchQuery) params.set('search', searchQuery);
  if (activeCategory !== 'all') params.set('category', activeCategory);
  const url = `${API}?${params}`;
  const res = await fetch(url);
  allProducts = await res.json();
}

async function fetchCategories() {
  const res = await fetch(`${API}/categories`);
  categories = await res.json();
  renderCategoryTabs();
  renderCategoryDatalist();
}

async function createProduct(data) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create product');
  }
  return res.json();
}

async function updateProduct(id, data) {
  const res = await fetch(`${API}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to update product');
  }
  return res.json();
}

async function patchQuantity(id, quantity) {
  const res = await fetch(`${API}/${id}/quantity`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
  if (!res.ok) throw new Error('Failed to update quantity');
  return res.json();
}

async function deleteProduct(id) {
  const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete product');
}

// ── Render helpers ────────────────────────────────────────────────────
function getCategoryClass(cat) {
  const map = {
    'Electronics': 'badge-electronics',
    'Footwear':    'badge-footwear',
    'Clothing':    'badge-clothing',
    'Kitchen':     'badge-kitchen',
    'Toys':        'badge-toys',
    'Sports':      'badge-sports',
    'Books':       'badge-books',
    'Home':        'badge-home',
    'Beauty':      'badge-beauty',
  };
  return map[cat] || 'badge-default';
}

function getQtyClass(qty) {
  if (qty < LOW_STOCK_THRESHOLD) return 'low';
  if (qty < 25) return 'medium';
  return 'good';
}

function renderAll() {
  renderStats();
  renderProducts();
}

function renderStats() {
  statTotal.textContent = allProducts.length;
  const cats = new Set(allProducts.map(p => p.category));
  statCategories.textContent = cats.size;
  statInventory.textContent = allProducts.reduce((s, p) => s + p.quantity, 0).toLocaleString();
  statLow.textContent = allProducts.filter(p => p.quantity < LOW_STOCK_THRESHOLD).length;
}

function renderProducts() {
  if (allProducts.length === 0) {
    productGrid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');
  productGrid.innerHTML = allProducts.map(productCard).join('');
}

function productCard(p) {
  const qtyClass = getQtyClass(p.quantity);
  const badgeClass = getCategoryClass(p.category);
  return `
    <div class="product-card" data-id="${p.id}">
      <div class="product-card-header">
        <div>
          <div class="product-name">${escHtml(p.name)}</div>
          <div class="product-sku">${escHtml(p.sku)}</div>
        </div>
        <div class="card-actions">
          <button class="btn-icon" title="Edit" data-action="edit" data-id="${p.id}">
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <path d="M10.5 1.5l3 3L4 14H1v-3L10.5 1.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
            </svg>
          </button>
          <button class="btn-icon" title="Delete" data-action="delete" data-id="${p.id}" data-name="${escHtml(p.name)}">
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <path d="M2 4h11M5 4V2h5v2M6 7v4M9 7v4M3 4l1 9h7l1-9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
      <span class="category-badge ${badgeClass}">${escHtml(p.category)}</span>
      <div class="product-footer">
        <div class="product-price">$${Number(p.price).toFixed(2)}</div>
        <div class="qty-control">
          <button class="qty-btn" data-action="qty-dec" data-id="${p.id}" data-qty="${p.quantity - 1}" ${p.quantity <= 0 ? 'disabled' : ''} title="Decrease">−</button>
          <div class="qty-value ${qtyClass}" title="Stock quantity">${p.quantity}</div>
          <button class="qty-btn" data-action="qty-inc" data-id="${p.id}" data-qty="${p.quantity + 1}" title="Increase">+</button>
        </div>
      </div>
    </div>`;
}

function renderCategoryTabs() {
  const existing = Array.from(categoryTabs.querySelectorAll('.tab'));
  // keep "All" tab, remove old category tabs
  existing.forEach(t => { if (t.dataset.category !== 'all') t.remove(); });
  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'tab' + (activeCategory === cat ? ' active' : '');
    btn.dataset.category = cat;
    btn.textContent = cat;
    btn.addEventListener('click', () => setCategory(cat));
    categoryTabs.appendChild(btn);
  });
  // update all-tab active state
  const allTab = categoryTabs.querySelector('[data-category="all"]');
  if (allTab) allTab.classList.toggle('active', activeCategory === 'all');
}

function renderCategoryDatalist() {
  categoryList.innerHTML = categories.map(c => `<option value="${escHtml(c)}">`).join('');
}

// ── Event delegation for product grid ────────────────────────────────
productGrid.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const id = parseInt(btn.dataset.id, 10);

  if (action === 'edit') {
    openEditModal(id);
  } else if (action === 'delete') {
    openDeleteModal(id, btn.dataset.name);
  } else if (action === 'qty-dec' || action === 'qty-inc') {
    const newQty = parseInt(btn.dataset.qty, 10);
    await changeQty(id, newQty);
  }
});
  if (newQty < 0) return;
  try {
    const updated = await patchQuantity(id, newQty);
    const idx = allProducts.findIndex(p => p.id === id);
    if (idx !== -1) allProducts[idx] = updated;
    renderAll();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function setCategory(cat) {
  activeCategory = cat;
  renderCategoryTabs();
  await fetchProducts();
  renderAll();
}

// ── Modals ────────────────────────────────────────────────────────────
function openAddModal() {
  modalTitle.textContent = 'Add Product';
  document.getElementById('submitBtn').textContent = 'Add Product';
  productForm.reset();
  document.getElementById('productId').value = '';
  hideFormError();
  modalOverlay.classList.remove('hidden');
  document.getElementById('inputName').focus();
}

async function openEditModal(id) {
  const product = allProducts.find(p => p.id === id);
  if (!product) return;
  modalTitle.textContent = 'Edit Product';
  document.getElementById('submitBtn').textContent = 'Save Changes';
  document.getElementById('productId').value = id;
  document.getElementById('inputName').value = product.name;
  document.getElementById('inputSku').value = product.sku;
  document.getElementById('inputCategory').value = product.category;
  document.getElementById('inputPrice').value = product.price;
  document.getElementById('inputQuantity').value = product.quantity;
  hideFormError();
  modalOverlay.classList.remove('hidden');
  document.getElementById('inputName').focus();
}

function closeModal() {
  modalOverlay.classList.add('hidden');
}

function openDeleteModal(id, name) {
  deleteTargetId = id;
  document.getElementById('deleteProductName').textContent = name;
  deleteOverlay.classList.remove('hidden');
}

function closeDeleteModal() {
  deleteOverlay.classList.add('hidden');
  deleteTargetId = null;
}

// ── Form submit ───────────────────────────────────────────────────────
productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideFormError();

  const id = document.getElementById('productId').value;
  const data = {
    name:     document.getElementById('inputName').value.trim(),
    sku:      document.getElementById('inputSku').value.trim(),
    category: document.getElementById('inputCategory').value.trim(),
    price:    parseFloat(document.getElementById('inputPrice').value),
    quantity: parseInt(document.getElementById('inputQuantity').value, 10),
  };

  if (!data.name || !data.sku || !data.category || isNaN(data.price) || isNaN(data.quantity)) {
    showFormError('Please fill in all required fields.');
    return;
  }

  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving…';

  try {
    if (id) {
      await updateProduct(id, data);
      showToast('Product updated successfully', 'success');
    } else {
      await createProduct(data);
      showToast('Product added successfully', 'success');
    }
    closeModal();
    await fetchProducts();
    await fetchCategories();
    renderAll();
  } catch (err) {
    showFormError(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = id ? 'Save Changes' : 'Add Product';
  }
});

// ── Delete confirm ────────────────────────────────────────────────────
document.getElementById('deleteConfirmBtn').addEventListener('click', async () => {
  if (deleteTargetId === null) return;
  try {
    await deleteProduct(deleteTargetId);
    closeDeleteModal();
    showToast('Product deleted', 'success');
    await fetchProducts();
    await fetchCategories();
    renderAll();
  } catch (err) {
    showToast(err.message, 'error');
    closeDeleteModal();
  }
});

// ── Search ────────────────────────────────────────────────────────────
let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    searchQuery = searchInput.value.trim();
    await fetchProducts();
    renderAll();
  }, 250);
});

// ── Event listeners ───────────────────────────────────────────────────
document.getElementById('addProductBtn').addEventListener('click', openAddModal);
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('cancelBtn').addEventListener('click', closeModal);
document.getElementById('deleteClose').addEventListener('click', closeDeleteModal);
document.getElementById('deleteCancelBtn').addEventListener('click', closeDeleteModal);

categoryTabs.querySelector('[data-category="all"]').addEventListener('click', () => setCategory('all'));

// Close modals on overlay click
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
deleteOverlay.addEventListener('click', (e) => { if (e.target === deleteOverlay) closeDeleteModal(); });

// Escape key closes modals
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
    closeDeleteModal();
  }
});

// ── Utilities ─────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showFormError(msg) {
  formError.textContent = msg;
  formError.classList.remove('hidden');
}

function hideFormError() {
  formError.textContent = '';
  formError.classList.add('hidden');
}

let toastTimer;
function showToast(msg, type = '') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = 'toast' + (type ? ` ${type}` : '');
  toastTimer = setTimeout(() => { toast.className = 'toast hidden'; }, 3000);
}

// ── Start ─────────────────────────────────────────────────────────────
init();
