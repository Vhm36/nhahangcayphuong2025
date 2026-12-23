const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const menu = JSON.parse(fs.readFileSync(path.join(__dirname, 'menu.json'), 'utf8'));
const rooms = JSON.parse(fs.readFileSync(path.join(__dirname, 'rooms.json'), 'utf8'));
const dataDir = process.env.RESTAURANT_DATA_DIR || path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'requests.json');
const catalogFile = path.join(dataDir, 'catalog.json');
if (fs.existsSync(catalogFile)) {
  const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
  if (Array.isArray(catalog.menu)) menu.splice(0, menu.length, ...catalog.menu);
  if (Array.isArray(catalog.rooms)) rooms.splice(0, rooms.length, ...catalog.rooms);
}
function label(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
function readData() {
  const data = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : {};
  return { reservations: data.reservations || [], orders: data.orders || [], stays: data.stays || [] };
}
function writeData(data) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}
function save(kind, record) {
  const data = readData();
  data[kind].push(record);
  writeData(data);
}
function invalid(message) {
  const error = new Error(message);
  error.invalidInput = true;
  throw error;
}
function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
function createReservation(input = {}) {
  if (!input || typeof input !== 'object') invalid('Dữ liệu không hợp lệ.');
  const name = label(input.name, 80), date = label(input.date, 10), time = label(input.time, 5);
  const guests = Number(input.guests);
  const parsed = new Date(date + 'T12:00:00Z');
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0,10) !== date || date < today() ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isInteger(guests) || guests < 1 || guests > 20)
    invalid('Vui lòng kiểm tra thông tin đặt bàn.');
  const record = { id: randomUUID().slice(0, 8).toUpperCase(), name, date, time, guests,
    note: label(input.note, 300), status: 'pending', createdAt: new Date().toISOString() };
  save('reservations', record);
  return { id: record.id, status: record.status };
}
function createOrder(input = {}) {
  if (!input || typeof input !== 'object') invalid('Dữ liệu không hợp lệ.');
  const name = label(input.name, 80);
  if (!name || !Array.isArray(input.items) || !input.items.length || input.items.length > menu.length)
    invalid('Vui lòng kiểm tra đơn hàng.');
  const items = [], seen = new Set();
  for (const line of input.items) {
    const dish = menu.find(item => item.id === line?.id);
    if (!dish || seen.has(dish.id) || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 20)
      invalid('Món ăn hoặc số lượng không hợp lệ.');
    seen.add(dish.id);
    items.push({ id: dish.id, name: dish.name, price: dish.price, quantity: line.quantity });
  }
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const record = { id: randomUUID().slice(0, 8).toUpperCase(), name, items, total,
    note: label(input.note, 300), status: 'pending', createdAt: new Date().toISOString() };
  save('orders', record);
  return { id: record.id, total, status: record.status };
}
function validDay(value) {
  const parsed = new Date(value + 'T12:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}
function createStay(input = {}) {
  if (!input || typeof input !== 'object') invalid('Dữ liệu không hợp lệ.');
  const name = label(input.name, 80), room = rooms.find(item => item.id === input.roomId);
  const checkIn = label(input.checkIn, 10), checkOut = label(input.checkOut, 10), guests = Number(input.guests);
  if (!name || !room || !validDay(checkIn) || !validDay(checkOut) || checkIn < today() ||
      checkOut <= checkIn || !Number.isInteger(guests) || guests < 1 || guests > room.capacity)
    invalid('Vui lòng kiểm tra phòng, ngày ở và số khách.');
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000);
  if (nights > 30) invalid('Mỗi yêu cầu tối đa 30 đêm.');
  const stays = readData().stays;
  const unit = room.units.find(unit => !stays.some(s => s.unit === unit &&
    ['pending', 'confirmed'].includes(s.status) && s.checkIn < checkOut && s.checkOut > checkIn));
  if (!unit) invalid('Hạng phòng đã hết trong khoảng ngày này.');
  const record = { id: randomUUID().slice(0, 8).toUpperCase(), name, roomId: room.id, roomName: room.name,
    unit, checkIn, checkOut, guests, nights, total: nights * room.price, status: 'pending', createdAt: new Date().toISOString() };
  save('stays', record);
  return { id: record.id, total: record.total, status: record.status };
}
function updateStatus(input = {}) {
  if (!input || typeof input !== 'object') invalid('Dữ liệu không hợp lệ.');
  const data = readData();
  const group = ['orders', 'reservations', 'stays'].includes(input.group) ? input.group : null;
  const record = group && data[group].find(item => item.id === input.id);
  const transitions = { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'] };
  if (!record || !transitions[record.status]?.includes(input.status)) invalid('Không thể cập nhật trạng thái này.');
  record.status = input.status;
  writeData(data);
  return { id: record.id, status: record.status };
}
function updateCatalog(input = {}) {
  if (!input || typeof input !== 'object' || !['menu', 'rooms'].includes(input.group)) invalid('Danh mục không hợp lệ.');
  const name = label(input.name, 80), description = label(input.description, 300), price = Number(input.price);
  if (!name || !description || !Number.isSafeInteger(price) || price < 0) invalid('Vui lòng kiểm tra thông tin.');
  const list = input.group === 'menu' ? menu : rooms;
  const existing = input.id ? list.find(item => item.id === input.id) : null;
  if (input.id && !existing) invalid('Không tìm thấy mục.');
  let item;
  if (input.group === 'menu') {
    const category = label(input.category, 50);
    if (!category) invalid('Vui lòng nhập danh mục.');
    item = { id: existing?.id || randomUUID(), name, description, price, category, art: existing?.art ?? 0, ...(existing?.photo ? { photo: existing.photo } : {}) };
  } else {
    const capacity = Number(input.capacity);
    const units = label(input.units, 200).split(',').map(v => v.trim()).filter(Boolean);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20 || !units.length ||
        new Set(units).size !== units.length || units.some(u => !/^[A-Za-z0-9-]{1,12}$/.test(u)) ||
        rooms.some(r => r.id !== existing?.id && r.units.some(u => units.includes(u))))
      invalid('Sức chứa hoặc mã phòng không hợp lệ.');
    if (existing && readData().stays.some(s => s.roomId === existing.id &&
        ['pending','confirmed'].includes(s.status) && !units.includes(s.unit)))
      invalid('Không thể bỏ mã phòng đang có yêu cầu lưu trú.');
    item = { id: existing?.id || randomUUID(), name, description, price, capacity, units, art: existing?.art ?? 0, ...(existing?.photo ? { photo: existing.photo } : {}) };
  }
  if (existing) Object.assign(existing, item); else list.push(item);
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(catalogFile, JSON.stringify({ menu, rooms }, null, 2));
  return item;
}
module.exports = { menu, rooms, createReservation, createOrder, createStay, readData, updateStatus, updateCatalog };
