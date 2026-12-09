// Service Worker — ระบบออกเลขหนังสือ กฟส.อ่าวลึก
// ไฟล์หน้าเว็บ: ใช้ของใหม่จากเน็ตก่อน (ได้เวอร์ชันล่าสุดเสมอ) ถ้าไม่มีเน็ตค่อยใช้ที่เก็บไว้
// ข้อมูลเลขหนังสือ (POST ไป Apps Script) ไม่เก็บแคชเด็ดขาด
const CACHE_NAME = 'booknum-v4.3';
const CORE = ['./', './index.html', './pea-emblem.png', './app.css', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(CORE).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ns => Promise.all(ns.filter(n => n.startsWith('booknum-') && n !== CACHE_NAME).map(n => caches.delete(n)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.includes('/booknum/')) return;
  // V4.1: เน็ตช้า/ค้าง เกิน 6 วิ -> เปิดหน้าที่เก็บไว้ก่อน (ไม่ค้างหน้าขาว) แล้วอัปเดตเบื้องหลัง
  const net = fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, copy)); }
    return res;
  });
  e.respondWith(new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : null));
    const timer = setTimeout(() => fromCache().then(r => { if (r && !done) { done = true; resolve(r); } }), 6000);
    net.then(res => { if (!done) { done = true; clearTimeout(timer); resolve(res); } })
      .catch(() => fromCache().then(r => { if (!done) { done = true; clearTimeout(timer); resolve(r || Response.error()); } }));
  }));
});
