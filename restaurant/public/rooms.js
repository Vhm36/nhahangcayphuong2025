const $ = s => document.querySelector(s);
const money = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);
const day = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
let selected;
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
const form = $('#stay-form'), dialog = $('#stay-dialog');
const checkIn = form.elements.checkIn, checkOut = form.elements.checkOut;
checkIn.min = day(new Date());
function total() {
  const nights = Math.round((Date.parse(checkOut.value) - Date.parse(checkIn.value)) / 86400000);
  $('#stay-total').textContent = selected && nights > 0 ? nights + ' đêm · ' + money(nights * selected.price) : 'Chọn ngày để xem tổng tiền.';
}
checkIn.onchange = () => {
  const next = new Date(checkIn.value + 'T12:00:00');
  next.setDate(next.getDate() + 1);
  if (Number.isFinite(next.getTime())) checkOut.min = day(next);
  if (checkOut.value && checkOut.value <= checkIn.value) checkOut.value = '';
  total();
};
checkOut.onchange = total;
$('#stay-close').onclick = () => dialog.close();
function open(room) {
  selected = room; form.reset();
  form.elements.guests.max = room.capacity;
  $('#stay-room').textContent = room.name + ' · ' + money(room.price) + ' / đêm · Tối đa ' + room.capacity + ' khách';
  form.querySelector('.feedback').textContent = '';
  total(); dialog.showModal();
}
form.onsubmit = async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.roomId = selected.id;
  const feedback = form.querySelector('.feedback');
  try {
    const response = await fetch('/api/stays', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json();
    if (!response.ok) throw Error(result.error);
    feedback.textContent = 'Đã lưu yêu cầu ' + result.id + ' · Chờ xác nhận.';
    form.querySelector('[type=submit]').disabled = true;
  } catch (error) { feedback.textContent = error.message || 'Không thể gửi yêu cầu.'; }
};
dialog.addEventListener('close', () => { form.querySelector('[type=submit]').disabled = false; });
fetch('/api/rooms').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(rooms => {
  const grid = $('#room-grid'); grid.replaceChildren();
  for (const room of rooms) {
    const card = el('article', 'dish-card');
    const art = el('div', 'room-art art-' + room.art);
    art.setAttribute('role', 'img'); art.setAttribute('aria-label', 'Minh họa ' + room.name);
    const body = el('div', 'dish-body');
    const bottom = el('div', 'dish-bottom');
    if (room.photo) {
      const photo = new Image();
      photo.onload = () => { art.style.backgroundImage = 'url("' + room.photo + '")'; art.classList.add('loaded-photo'); };
      photo.src = room.photo;
    }
    const book = el('a', 'add', 'Xem chi tiết'); book.href = '/room?id=' + encodeURIComponent(room.id);
    bottom.append(el('span', 'price', money(room.price) + ' / đêm'), book);
    body.append(el('p', 'dish-category', 'Tối đa ' + room.capacity + ' khách'), el('h3', '', room.name),
      el('p', 'dish-desc', room.description), bottom);
    card.append(art, body); grid.append(card);
  }
  const bookId = new URLSearchParams(location.search).get('book');
  const selectedRoom = rooms.find(room => room.id === bookId);
  if (selectedRoom) open(selectedRoom);
}).catch(() => { $('#room-grid').textContent = 'Không tải được danh sách phòng.'; });
