/* ใช้ร่วมกันในหน้า งานสุ่มของขวัญ (รายการงาน / ร่วมใส่ของขวัญ / ดูสด / ผล / หน้ากดสุ่ม)
   ข้อมูลเก็บในระบบลงเวลา — ทุกคำขอแนบบัญชีศูนย์รวมงานของเครื่องนี้ไปตรวจสิทธิ์ */
(function () {
  var GAS = 'https://script.google.com/macros/s/AKfycbxY0vjjr3MAl6e_OSTTbubrK-cVTrsx3o38xQGLJkJMro8rS8H-LaWl2J3oeE_I31FR/exec';
  function ls(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var EV = {
    me: function () { return ls('pea_aoluek_username'); },
    api: function (op, data) {
      var body = Object.assign({ action: 'ev', op: op, hubUser: ls('pea_aoluek_username'), hubPass: ls('pea_aoluek_password') }, data || {});
      return fetch(GAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j || !j.success) { var e = new Error((j && j.message) || 'ทำรายการไม่สำเร็จ'); e.res = j; throw e; } return j; });
    },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    hm: function (t) { var d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    stamp: function (t) { var d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + (d.getFullYear() + 543) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' น.'; },
    // ย่อรูปของขวัญให้เล็กพอเก็บในระบบ (ไม่เกิน ~45,000 ตัวอักษร)
    shrink: function (file) {
      return new Promise(function (res, rej) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () {
          var out = '', m = 320, q = .7;
          for (var k = 0; k < 6; k++) {
            var s = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            out = c.toDataURL('image/jpeg', q);
            if (out.length < 45000) break;
            m = Math.round(m * .85); q = Math.max(.45, q - .07);
          }
          URL.revokeObjectURL(url); res(out);
        };
        im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('เปิดรูปนี้ไม่ได้ ลองรูปอื่น')); };
        im.src = url;
      });
    },
    photos: (function () { try { return JSON.parse(localStorage.getItem('pea_event_photos_v1') || '{}'); } catch (e) { return {}; } })(),
    loadPhotos: function () {
      return EV.api('roster').then(function (j) {
        (j.people || []).forEach(function (x) { if (x.pic) EV.photos[x.name] = x.pic; });
        try { localStorage.setItem('pea_event_photos_v1', JSON.stringify(EV.photos)); } catch (e) {}
      }).catch(function () {});
    },
    ini: function (n) { return (String(n).replace(/^[\s\u0e40-\u0e44]+/, '')[0] || '?'); },
    avCol: function (n) { var c = ['#8e44ad', '#16a085', '#d35400', '#2c3e50', '#c0392b', '#2980b9']; return c[[].reduce.call(String(n), function (a, ch) { return a + ch.charCodeAt(0); }, 0) % 6]; },
    avHTML: function (n) { var u = EV.photos[String(n).replace(/\s+/g, ' ').trim()]; return u ? '<img src="' + EV.esc(u) + '" alt="">' : EV.esc(EV.ini(n)); },
    statusTxt: { prep: 'เตรียมงาน', live: 'กำลังสุ่ม', done: 'จบแล้ว' }
  };

  // ===================================================================
  // ตกแต่งรูปของขวัญ: (1) อัตโนมัติ ครอปจัตุรัส ปรับแสง/สี ขอบเงา
  //                   (2) ✨ ลบพื้นหลังด้วย AI ในเครื่อง (@imgly/background-removal, AGPL-3.0) วางบนพื้นธีมปีใหม่
  // EV.pickPhoto(file) → Promise<dataURL jpeg ≤45k ตัวอักษร | null ถ้ากดยกเลิก>
  // ===================================================================
  var OUT = 480;
  function loadImg(src) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('เปิดรูปนี้ไม่ได้ ลองรูปอื่น')); }; i.src = src; }); }
  // ย่อจนกว่าจะเล็กกว่า 45,000 ตัวอักษร (ระบบรับรูปได้ไม่เกิน 48,000) — วนจนผ่านเสมอ
  function toJpeg(c) { var q = .82, cc = c, out = cc.toDataURL('image/jpeg', q);
    for (var k = 0; k < 40 && out.length >= 45000; k++) {
      if (q > .55) q -= .08; else { var n = document.createElement('canvas'); n.width = Math.max(60, Math.round(cc.width * .85)); n.height = Math.max(60, Math.round(cc.height * .85)); n.getContext('2d').drawImage(cc, 0, 0, n.width, n.height); cc = n; q = .7; }
      out = cc.toDataURL('image/jpeg', q);
    }
    return out; }
  // ยืดช่วงแสงทั้งภาพเท่ากันทุกสี (สีไม่เพี้ยน) + เพิ่มความสดของสี
  function tone(ctx, w, h, sat) {
    var d = ctx.getImageData(0, 0, w, h), a = d.data, hist = new Uint32Array(256), n = w * h, i;
    for (i = 0; i < a.length; i += 4) hist[(a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114) | 0]++;
    var lo = 0, hi = 255, acc = 0; for (i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * .01) { lo = i; break; } }
    acc = 0; for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * .01) { hi = i; break; } }
    var sc = hi - lo > 40 ? 255 / (hi - lo) : 1, off = hi - lo > 40 ? lo : 0;
    sc = Math.min(sc, 1.8);
    for (i = 0; i < a.length; i += 4) {
      var r = (a[i] - off) * sc, g = (a[i + 1] - off) * sc, b = (a[i + 2] - off) * sc, y = r * .299 + g * .587 + b * .114;
      a[i] = y + (r - y) * sat; a[i + 1] = y + (g - y) * sat; a[i + 2] = y + (b - y) * sat;
    }
    ctx.putImageData(d, 0, 0);
  }
  function autoEnhance(img) {
    var c = document.createElement('canvas'); c.width = c.height = OUT; var x = c.getContext('2d');
    var s = Math.min(img.width, img.height); x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, OUT, OUT);
    tone(x, OUT, OUT, 1.22);
    var g = x.createRadialGradient(OUT / 2, OUT / 2, OUT * .35, OUT / 2, OUT / 2, OUT * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)');
    x.fillStyle = g; x.fillRect(0, 0, OUT, OUT);
    return toJpeg(c);
  }
  function plain(img) { var c = document.createElement('canvas'), s = Math.min(1, 640 / Math.max(img.width, img.height)); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return toJpeg(c); }
  // วางของที่ตัดแล้วบนพื้นธีมปีใหม่
  function festive(cut) {
    var w = cut.width, h = cut.height, t = document.createElement('canvas'); t.width = w; t.height = h; var tx = t.getContext('2d'); tx.drawImage(cut, 0, 0);
    var a = tx.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) if (a[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0 || y1 <= y0) throw new Error('ไม่พบของขวัญในรูป ลองถ่ายใหม่ให้ของเด่นขึ้น');
    var ow = x1 - x0 + 1, oh = y1 - y0 + 1;
    var c = document.createElement('canvas'); c.width = c.height = OUT; var g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 0, OUT); bg.addColorStop(0, '#3b0a5c'); bg.addColorStop(1, '#0d1033'); g.fillStyle = bg; g.fillRect(0, 0, OUT, OUT);
    var gl = g.createRadialGradient(OUT / 2, OUT * .47, 10, OUT / 2, OUT * .47, OUT * .55); gl.addColorStop(0, 'rgba(255,200,61,.55)'); gl.addColorStop(1, 'rgba(255,200,61,0)'); g.fillStyle = gl; g.fillRect(0, 0, OUT, OUT);
    var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var k = 0; k < 70; k++) { g.fillStyle = rnd() < .6 ? 'rgba(255,230,140,.9)' : 'rgba(255,120,160,.85)'; var sz = 1 + rnd() * 2.5; g.fillRect(rnd() * OUT, rnd() * OUT, sz, sz); }
    var sc = Math.min(OUT * .8 / ow, OUT * .8 / oh), dw = ow * sc, dh = oh * sc, dx = (OUT - dw) / 2, dy = OUT * .48 - dh / 2;
    g.save(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(OUT / 2, dy + dh - 4, dw * .42, 16, 0, 0, 7); g.fill(); g.restore();
    var o = document.createElement('canvas'); o.width = Math.round(dw); o.height = Math.round(dh); var ox = o.getContext('2d'); ox.drawImage(cut, x0, y0, ow, oh, 0, 0, o.width, o.height);
    tone(ox, o.width, o.height, 1.25);
    // tone() แตะช่องสีอย่างเดียว ความโปร่งใสยังเหมือนเดิม
    g.save(); g.shadowColor = 'rgba(255,200,61,.6)'; g.shadowBlur = 26; g.drawImage(o, dx, dy); g.restore();
    return toJpeg(c);
  }
  var bgLib = null;
  function removeBg(blob, onProg) {
    if (!bgLib) bgLib = import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm');
    return bgLib.then(function (m) {
      return m.removeBackground(blob, { model: 'isnet_quint8', output: { format: 'image/png' }, progress: function (key, cur, tot) { if (onProg && tot) onProg(key, cur / tot); } });
    });
  }
  function shrinkBlob(img) { return new Promise(function (res) { var s = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(res, 'image/jpeg', .9); }); }
  var css = '.evp{position:fixed;inset:0;z-index:50;background:rgba(5,6,25,.86);display:grid;place-items:center;padding:16px;font-family:Sarabun,system-ui,sans-serif;color:#fff}' +
    '.evp>div{background:#171b4d;border:2px solid #ffc83d;border-radius:20px;padding:16px;width:min(420px,100%);text-align:center}' +
    '.evp img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:14px;background:#0d1033;display:block}' +
    '.evp b{display:block;font-size:19px;margin-bottom:8px}.evp p{margin:8px 0;color:#b9bde8;font-size:14px;min-height:1.4em}' +
    '.evp .bt{display:grid;grid-template-columns:1fr 1fr;gap:8px}.evp button{font:inherit;font-weight:700;min-height:46px;border:0;border-radius:12px;cursor:pointer;color:#fff;background:#343a85}' +
    '.evp .ai{grid-column:1/-1;background:linear-gradient(90deg,#c77dff,#ff3d6e)}.evp .ok{grid-column:1/-1;background:#ffc83d;color:#2a1a00;font-size:17px}.evp button:disabled{opacity:.5}' +
    '.evp .bar{height:8px;border-radius:5px;background:#343a85;overflow:hidden;margin:6px 0}.evp .bar i{display:block;height:100%;width:0;background:#ffc83d;transition:width .3s}';
  EV.pickPhoto = function (file) {
    return new Promise(function (resolve) {
      if (!file) return resolve(null);
      var url = URL.createObjectURL(file);
      loadImg(url).then(function (img) {
        var auto = autoEnhance(img), orig = plain(img), ai = '', cur = auto;
        if (!document.getElementById('evpCss')) { var st = document.createElement('style'); st.id = 'evpCss'; st.textContent = css; document.head.appendChild(st); }
        var ov = document.createElement('div'); ov.className = 'evp';
        ov.innerHTML = '<div role="dialog" aria-modal="true" aria-label="ตกแต่งรูปของขวัญ"><b>ตกแต่งรูปของขวัญ</b><img alt="ตัวอย่างรูปของขวัญ"><p class="msg">ตกแต่งอัตโนมัติแล้ว · ลองกดลบพื้นหลังให้สวยขึ้นได้</p><div class="bar" hidden><i></i></div>' +
          '<div class="bt"><button type="button" class="ai">✨ ลบพื้นหลัง (AI)</button><button type="button" class="au">ตกแต่งอัตโนมัติ</button><button type="button" class="or">ใช้รูปเดิม</button><button type="button" class="ok">ใช้รูปนี้</button><button type="button" class="cx" style="grid-column:1/-1;background:transparent;color:#b9bde8">ยกเลิก</button></div></div>';
        document.body.appendChild(ov);
        var $ = function (q) { return ov.querySelector(q); }, im = $('img'), msg = $('.msg');
        function show(u, m) { cur = u; im.src = u; if (m != null) msg.textContent = m; }
        function done(v) { URL.revokeObjectURL(url); ov.remove(); resolve(v); }
        show(auto);
        $('.au').onclick = function () { show(auto, 'ตกแต่งอัตโนมัติ: ครอปจัตุรัส ปรับแสงและสี'); };
        $('.or').onclick = function () { show(orig, 'รูปเดิม ไม่ตกแต่ง'); };
        $('.ok').onclick = function () { done(cur); };
        $('.cx').onclick = function () { done(null); };
        $('.ai').onclick = function () {
          if (ai) { show(ai, 'ลบพื้นหลังแล้ว'); return; }
          var b = $('.ai'); b.disabled = true; $('.ok').disabled = true; $('.bar').hidden = false;
          msg.textContent = 'กำลังเตรียม AI… ครั้งแรกอาจใช้เวลาสักครู่';
          shrinkBlob(img).then(function (blob) {
            return removeBg(blob, function (key, f) { $('.bar i').style.width = Math.round(f * 100) + '%'; msg.textContent = /fetch/.test(key) ? 'กำลังโหลด AI ' + Math.round(f * 100) + '% (ครั้งแรกเท่านั้น)' : 'กำลังตัดพื้นหลัง…'; });
          }).then(function (png) { return loadImg(URL.createObjectURL(png)); })
            .then(function (cut) { ai = festive(cut); show(ai, '✨ ลบพื้นหลังแล้ว · ถ้าตัดไม่สวย กด "ตกแต่งอัตโนมัติ" หรือ "ใช้รูปเดิม"'); })
            .catch(function (e) { msg.textContent = 'ลบพื้นหลังไม่สำเร็จ: ' + (e && e.message || e) + ' · ใช้แบบอื่นแทนได้'; })
            .then(function () { b.disabled = false; $('.ok').disabled = false; $('.bar').hidden = true; });
        };
      }).catch(function (e) { URL.revokeObjectURL(url); alertMsg(e.message); resolve(null); });
    });
  };
  // ใช้ตกแต่งหลายรูป: src = dataURL หรือ Blob, mode = 'auto' | 'bg'
  EV.processPhoto = function (src, mode, onProg) {
    var u = typeof src === 'string' ? src : URL.createObjectURL(src);
    return loadImg(u).then(function (img) {
      if (mode !== 'bg') return autoEnhance(img);
      return shrinkBlob(img).then(function (b) { return removeBg(b, onProg); })
        .then(function (png) { var pu = URL.createObjectURL(png); return loadImg(pu).then(function (cut) { URL.revokeObjectURL(pu); return festive(cut); }); });
    }).then(function (r) { if (typeof src !== 'string') URL.revokeObjectURL(u); return r; });
  };
  function alertMsg(t) { var m = document.getElementById('msg') || document.getElementById('lockMsg'); if (m) m.textContent = t; }
  window.EV = EV;
})();
