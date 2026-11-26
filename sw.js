/* Service worker cho app "Nhân sự" (cài trang nhân sự lên điện thoại).
   CHỈ lưu đệm khung trang và icon (cùng nguồn). TUYỆT ĐỐI không lưu đệm phản hồi của máy chủ Apps Script, đăng nhập, hay bất kỳ
   số liệu nào (lương, hồ sơ, lịch ca). Khung tĩnh dùng "mạng trước" nên luôn nhận bản mới; mất mạng thì lấy bản đã lưu.
   Bản 2 (26/11/2026): trang (index.html) luôn hỏi lại máy chủ, không dùng bộ đệm 10 phút của trình duyệt, nên bản mới hiện ngay;
   không lưu đệm địa chỉ có tham số (?…). Đổi nội dung tệp này thì tăng số phiên bản ở CACHE để máy đã cài dọn bộ đệm cũ. */
const CACHE = 'nhansu-v2';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable.png', './icon-180.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request, url = new URL(req.url);
  // Chỉ xử lý GET cùng nguồn (khung tĩnh). Máy chủ Apps Script, Google và mọi yêu cầu khác để trình duyệt tự lo, không lưu đệm.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  const net = page && req.cache !== 'no-store' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req);
  e.respondWith(
    net.then(function (res) {
      if (res && res.ok && res.type === 'basic' && !url.search) { const copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(page ? './index.html' : req, copy); }); }
      return res;
    }).catch(function () { return caches.match(page ? './index.html' : req, { ignoreSearch: page }).then(function (m) { return m || caches.match('./index.html'); }); })
  );
});
