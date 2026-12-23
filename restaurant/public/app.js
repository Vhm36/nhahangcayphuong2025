const $ = selector => document.querySelector(selector);
const grid = $('#dish-grid');
const cart = new Map();
let menu = [];
let category = 'Tất cả';
let showAll = false;
let installPrompt;
const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
let toastTimer;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.textContent = ''; }, 2400);
}
function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function renderFilters() {
  const filters = $('#filters');
  filters.replaceChildren();
  for (const name of ['Tất cả', ...new Set(menu.map(dish => dish.category))]) {
    const button = element('button', 'filter', name);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(category === name));
    button.onclick = () => { category = name; renderFilters(); renderMenu(); };
    filters.append(button);
  }
}
function renderMenu() {
  grid.replaceChildren();
  const matches = menu.filter(item => category === 'Tất cả' || item.category === category);
  for (const dish of (category === 'Tất cả' && !showAll ? matches.slice(0, 3) : matches)) {
    const card = element('article', 'dish-card');
    const art = element('div', 'dish-art');
    art.setAttribute('role', 'img');
    art.setAttribute('aria-label', 'Minh họa ' + dish.name);
    const positions = [['0%','0%'],['50%','0%'],['100%','0%'],['0%','100%'],['50%','100%'],['100%','100%']];
    const [x, y] = positions[dish.art] || positions[0];
    art.style.backgroundPosition = x + ' ' + y;
    if (dish.photo) {
      const photo = new Image();
      photo.onload = () => {
        art.style.backgroundImage = 'url("' + dish.photo + '")';
        art.classList.add('loaded-photo');
      };
      photo.src = dish.photo;
    }
    const body = element('div', 'dish-body');
    const bottom = element('div', 'dish-bottom');
    const add = element('button', 'add', '+ Chọn món');
    add.type = 'button';
    add.onclick = () => {
      const count = cart.get(dish.id) || 0;
      if (count >= 20) return toast('Tối đa 20 phần mỗi món.');
      cart.set(dish.id, count + 1);
      updateCount();
      toast('Đã thêm ' + dish.name);
    };
    bottom.append(element('span', 'price', money(dish.price)), add);
    body.append(element('p', 'dish-category', dish.category), element('h3', '', dish.name),
      element('p', 'dish-desc', dish.description), bottom);
    card.append(art, body);
    grid.append(card);
  }
  $('#more-menu').hidden = category !== 'Tất cả' || menu.length <= 3;
  $('#more-menu').textContent = showAll ? 'Thu gọn thực đơn' : 'Xem toàn bộ thực đơn';
}
$('#more-menu').onclick = () => { showAll = !showAll; renderMenu(); };
function updateCount() {
  $('#cart-count').textContent = [...cart.values()].reduce((sum, count) => sum + count, 0);
}
function renderCart() {
  const list = $('#cart-items');
  list.replaceChildren();
  let total = 0;
  for (const [id, count] of cart) {
    const dish = menu.find(item => item.id === id);
    if (!dish) continue;
    total += dish.price * count;
    const row = element('div', 'cart-line');
    const controls = element('div', 'quantity');
    for (const [symbol, delta] of [['−', -1], ['+', 1]]) {
      const button = element('button', '', symbol);
      button.type = 'button';
      button.setAttribute('aria-label', (delta < 0 ? 'Giảm ' : 'Tăng ') + dish.name);
      button.onclick = () => {
        const next = count + delta;
        if (next <= 0) cart.delete(id);
        else if (next <= 20) cart.set(id, next);
        updateCount(); renderCart();
      };
      controls.append(button);
      if (delta < 0) controls.append(element('span', '', count));
    }
    row.append(element('strong', '', dish.name), controls);
    list.append(row);
  }
  if (!cart.size) list.append(element('p', '', 'Giỏ món đang trống. Hãy chọn món từ thực đơn.'));
  $('#cart-total').textContent = 'Tổng cộng · ' + money(total);
  $('#order-submit').disabled = !cart.size;
}
async function post(url, data) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Không thể gửi yêu cầu.');
  return result;
}
function openDialog(dialog) {
  const feedback = dialog.querySelector('.feedback');
  if (feedback) feedback.textContent = '';
  dialog.showModal();
}
document.querySelectorAll('[data-close]').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});
document.querySelectorAll('[data-book]').forEach(button => {
  button.onclick = () => openDialog($('#booking-dialog'));
});
const dateInput = $('#booking-form [name=date]');
const now = new Date();
dateInput.min = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
$('#booking-form').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = form.querySelector('.feedback');
  const data = Object.fromEntries(new FormData(form));
  try {
    const result = await post('/api/reservations', data);
    feedback.textContent = 'Đã lưu yêu cầu ' + result.id + '. Trạng thái chờ xác nhận.';
    form.reset();
  } catch (error) { feedback.textContent = error.message; }
};
$('#cart-open').onclick = () => { renderCart(); openDialog($('#cart-dialog')); };
$('#order-form').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = form.querySelector('.feedback');
  const data = Object.fromEntries(new FormData(form));
  data.items = [...cart].map(([id, quantity]) => ({ id, quantity }));
  try {
    const result = await post('/api/orders', data);
    cart.clear(); updateCount(); renderCart(); form.reset();
    feedback.textContent = 'Đã lưu đơn mẫu ' + result.id + ' · ' + money(result.total) + '.';
  } catch (error) { feedback.textContent = error.message; }
};
$('#app-open').onclick = () => openDialog($('#app-dialog'));
$('#app-menu').onclick = () => $('#app-dialog').close();
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault(); installPrompt = event; $('#install-app').hidden = false; $('#install-help').hidden = true;
});
$('#install-app').onclick = async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null; $('#install-app').hidden = true; $('#install-help').hidden = false;
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
fetch('/api/menu').then(response => {
  if (!response.ok) throw Error('Không tải được thực đơn.');
  return response.json();
}).then(data => {
  menu = data; renderFilters(); renderMenu();
}).catch(() => {
  const retry = element('button', 'button button-light', 'Thử lại');
  retry.onclick = () => location.reload();
  grid.replaceChildren(element('p', '', 'Không tải được thực đơn.'), retry);
});
