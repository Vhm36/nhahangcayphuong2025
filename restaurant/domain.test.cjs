const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cay-phuong-test-'));
process.env.RESTAURANT_DATA_DIR = dir;
const { menu, rooms, createReservation, createOrder, createStay, updateStatus, updateCatalog } = require('./domain.cjs');
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test('menu contains unique dishes with prices', () => {
  assert.equal(new Set(menu.map(dish => dish.id)).size, menu.length);
  assert.ok(menu.every(dish => dish.price > 0));
});
test('reservation is saved as pending', () => {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  const day = [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  const result = createReservation({ name: 'Khách thử', date: day, time: '18:30', guests: 2 });
  assert.equal(result.status, 'pending');
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'requests.json'), 'utf8'));
  assert.equal(saved.reservations[0].id, result.id);
});
test('order totals use menu prices', () => {
  const result = createOrder({ name: 'Khách thử', items: [{ id: menu[0].id, quantity: 2 }], total: 1 });
  assert.equal(result.total, menu[0].price * 2);
});
test('invalid requests are rejected', () => {
  assert.throws(() => createReservation({ name: 'A', date: '2020-02-31', time: '25:00', guests: 0 }), /kiểm tra/);
  assert.throws(() => createOrder({ name: 'A', items: [{ id: 'unknown', quantity: 1 }] }), /không hợp lệ/);
});
test('room requests allocate units and can be confirmed', () => {
  const d = new Date(); d.setDate(d.getDate()+5);
  const e = new Date(d); e.setDate(e.getDate()+2);
  const fmt = x => [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
  const request = { name:'Khách thử', roomId:rooms[0].id, checkIn:fmt(d), checkOut:fmt(e), guests:2 };
  const first = createStay(request);
  createStay(request);
  assert.throws(() => createStay(request), /hết/);
  assert.equal(updateStatus({ group:'stays', id:first.id, status:'confirmed' }).status, 'confirmed');
  updateStatus({ group:'stays', id:first.id, status:'cancelled' });
  assert.equal(createStay(request).status, 'pending');
});
test('catalog changes persist', () => {
  const item = updateCatalog({ group:'menu', name:'Món thử', description:'Món mẫu', price:10000, category:'Khai vị' });
  assert.ok(menu.some(m => m.id === item.id));
  assert.ok(fs.existsSync(path.join(dir, 'catalog.json')));
});
