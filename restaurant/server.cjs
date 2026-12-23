const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { menu, rooms, createReservation, createOrder, createStay, readData, updateStatus, updateCatalog } = require('./domain.cjs');
const root = path.join(__dirname, 'public');
const files = {
  '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js',
  '/style.css': 'style.css', '/manifest.webmanifest': 'manifest.webmanifest',
  '/sw.js': 'sw.js', '/hero.svg': 'hero.svg', '/dishes.svg': 'dishes.svg',
  '/icon.svg': 'icon.svg', '/icon-192.png': 'icon-192.png', '/icon-512.png': 'icon-512.png',
  '/rooms': 'rooms.html', '/rooms.js': 'rooms.js', '/rooms.svg': 'rooms.svg',
  '/admin': 'admin.html', '/admin.js': 'admin.js', '/admin.css': 'admin.css',
  '/figma.css': 'figma.css', '/room': 'room.html', '/room.js': 'room.js', '/credits': 'credits.html',
  '/home-rooms.js': 'home-rooms.js',
};
const types = { '.jpg': 'image/jpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
function reply(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
async function body(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 12000) throw Object.assign(Error('Dữ liệu quá dài.'), { invalidInput: true });
  }
  try { return JSON.parse(text); }
  catch { throw Object.assign(Error('Dữ liệu không hợp lệ.'), { invalidInput: true }); }
}
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/api/menu') return reply(res, 200, menu);
    if (req.method === 'GET' && url.pathname === '/api/rooms') return reply(res, 200, rooms);
    if (req.method === 'GET' && url.pathname === '/api/desk') return reply(res, 200, readData());
    if (req.method === 'POST' && url.pathname === '/api/stays') return reply(res, 201, createStay(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/desk/status') return reply(res, 200, updateStatus(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/desk/catalog') return reply(res, 200, updateCatalog(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/reservations') return reply(res, 201, createReservation(await body(req)));
    if (req.method === 'POST' && url.pathname === '/api/orders') return reply(res, 201, createOrder(await body(req)));
    const file = files[url.pathname];
    if (req.method !== 'GET' || !file) return reply(res, 404, { error: 'Không tìm thấy trang.' });
    const content = fs.readFileSync(path.join(root, file));
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(content);
  } catch (error) {
    reply(res, error.invalidInput ? 400 : 500, { error: error.invalidInput ? error.message : 'Không thể xử lý yêu cầu.' });
  }
}).listen(Number(process.env.PORT || 3100), '127.0.0.1', () => {
  console.log('Cây Phượng: http://127.0.0.1:' + (process.env.PORT || 3100));
});
