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
  window.EV = EV;
})();
