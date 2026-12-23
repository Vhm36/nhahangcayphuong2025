const $ = s => document.querySelector(s);
const labels = { overview:'Tổng quan', menu:'Quản lý thực đơn', rooms:'Quản lý phòng', orders:'Đơn hàng', reservations:'Đặt bàn', stays:'Đặt phòng' };
const statusNames = { pending:'Chờ xác nhận', confirmed:'Đã xác nhận', cancelled:'Đã hủy', completed:'Hoàn tất' };
const money = n => new Intl.NumberFormat('vi-VN', { style:'currency', currency:'VND' }).format(n);
let tab = 'overview', data = { orders:[], reservations:[], stays:[] }, menu = [], rooms = [], editing = null;
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, action, secondary = true) {
  const b = el('button', text, 'admin-btn' + (secondary ? ' secondary' : ''));
  b.type = 'button'; b.onclick = action; return b;
}
let timer;
function toast(text) {
  $('#admin-toast').textContent = text;
  clearTimeout(timer); timer = setTimeout(() => { $('#admin-toast').textContent = ''; }, 3000);
}
async function json(url, body) {
  const r = await fetch(url, body ? { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) } : undefined);
  const result = await r.json();
  if (!r.ok) throw Error(result.error || 'Không thể xử lý yêu cầu.');
  return result;
}
async function load() {
  try {
    [data, menu, rooms] = await Promise.all([json('/api/desk'), json('/api/menu'), json('/api/rooms')]);
    render();
  } catch (error) { toast(error.message || 'Không tải được dữ liệu.'); }
}
function go(name) {
  tab = name;
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  render();
}
function entries() {
  return ['orders','reservations','stays'].flatMap(group => data[group].map(record => ({ ...record, group })))
    .sort((a,b) => b.createdAt.localeCompare(a.createdAt));
}
function table(headers, rows) {
  const head = el('tr');
  headers.forEach(h => head.append(el('th', h)));
  $('#table-head').replaceChildren(head);
  $('#table-body').replaceChildren(...rows);
  $('#admin-empty').hidden = rows.length > 0;
  $('.admin-table-wrap').hidden = rows.length === 0;
}
function requestRow(record) {
  const row = el('tr');
  const detail = record.group === 'stays' ? record.roomName + ' · ' + record.checkIn + ' → ' + record.checkOut :
    record.group === 'reservations' ? record.date + ' ' + record.time + ' · ' + record.guests + ' khách' : money(record.total);
  row.append(el('td', record.id), el('td', record.name), el('td', labels[record.group]), el('td', detail));
  const status = el('td'); status.append(el('span', statusNames[record.status] || record.status, 'status ' + record.status)); row.append(status);
  const actions = el('td');
  for (const [name, target] of record.status === 'pending' ? [['Xác nhận','confirmed'],['Hủy','cancelled']] :
      record.status === 'confirmed' ? [['Hoàn tất','completed'],['Hủy','cancelled']] : []) {
    actions.append(button(name, async () => {
      try { await json('/api/desk/status', { group:record.group, id:record.id, status:target }); await load(); toast('Đã cập nhật trạng thái.'); }
      catch (error) { toast(error.message); }
    }));
  }
  row.append(actions); return row;
}
function catalogRow(item, group) {
  const row = el('tr');
  row.append(el('td', item.name), el('td', group === 'menu' ? item.category : item.units.join(', ')),
    el('td', money(item.price) + (group === 'rooms' ? ' / đêm' : '')));
  if (group === 'rooms') row.append(el('td', item.capacity + ' khách'));
  const action = el('td'); action.append(button('Chỉnh sửa', () => edit(group, item))); row.append(action);
  return row;
}
function render() {
  $('#admin-title').textContent = labels[tab];
  $('#admin-sub').textContent = tab === 'overview' ? 'Theo dõi hoạt động nhà hàng và phòng nghỉ.' : 'Xem và cập nhật dữ liệu ' + labels[tab].toLowerCase() + '.';
  $('#metrics').hidden = tab !== 'overview';
  $('#inventory-panel').hidden = tab !== 'overview';
  const metrics = [['Đơn hàng',data.orders.length],['Yêu cầu đặt bàn',data.reservations.length],
    ['Yêu cầu đặt phòng',data.stays.length],['Phòng hiện có',rooms.reduce((n,r) => n+r.units.length,0)]];
  $('#metrics').replaceChildren(...metrics.map(([name,n]) => {
    const card = el('div', undefined, 'metric'); card.append(el('small',name), el('strong',String(n))); return card;
  }));
  const actions = $('#panel-actions'); actions.replaceChildren();
  if (tab === 'menu' || tab === 'rooms') {
    $('#panel-title').textContent = tab === 'menu' ? 'Danh sách món' : 'Danh sách hạng phòng';
    actions.append(button(tab === 'menu' ? '+ Thêm món' : '+ Thêm hạng phòng', () => edit(tab), false));
    table(tab === 'menu' ? ['Tên món','Danh mục','Giá','Thao tác'] : ['Hạng phòng','Mã phòng','Giá','Sức chứa','Thao tác'],
      (tab === 'menu' ? menu : rooms).map(item => catalogRow(item, tab)));
  } else {
    $('#panel-title').textContent = tab === 'overview' ? 'Yêu cầu gần đây' : labels[tab];
    const records = tab === 'overview' ? entries().slice(0,10) : entries().filter(r => r.group === tab);
    table(['Mã','Tên khách','Loại','Chi tiết','Trạng thái','Thao tác'], records.map(requestRow));
  }
  $('#inventory').replaceChildren(...rooms.map(room => {
    const card = el('div', undefined, 'inventory-item');
    card.append(el('strong',room.name), el('small',room.units.length + ' phòng · ' + money(room.price) + ' / đêm'));
    return card;
  }));
}
function edit(group, item) {
  editing = { group, id:item?.id };
  const form = $('#catalog-form'); form.reset();
  $('#catalog-title').textContent = (item ? 'Chỉnh sửa ' : 'Thêm ') + (group === 'menu' ? 'món' : 'hạng phòng');
  $('#category-field').hidden = group !== 'menu';
  $('#capacity-field').hidden = $('#units-field').hidden = group !== 'rooms';
  form.elements.category.required = group === 'menu';
  form.elements.capacity.required = form.elements.units.required = group === 'rooms';
  if (item) for (const key of ['name','description','price','category','capacity']) if (item[key] !== undefined) form.elements[key].value = item[key];
  if (item?.units) form.elements.units.value = item.units.join(', ');
  $('#catalog-feedback').textContent = '';
  $('#admin-dialog').showModal();
}
$('#catalog-form').onsubmit = async event => {
  event.preventDefault();
  try {
    const values = Object.fromEntries(new FormData(event.currentTarget));
    await json('/api/desk/catalog', { ...values, ...editing });
    $('#admin-dialog').close(); await load(); toast('Đã lưu dữ liệu.');
  } catch (error) { $('#catalog-feedback').textContent = error.message; }
};
$('#catalog-close').onclick = () => $('#admin-dialog').close();
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$('#refresh').onclick = load;
load();
