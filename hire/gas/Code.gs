/**
 * ระบบจัดจ้างก่อสร้าง กฟส.อ่าวลึก — หลังบ้าน (JSON API)
 * หน้าเว็บ: https://aloofpea-aul.github.io/hire/  (GitHub Pages ในศูนย์รวมงาน)
 *
 * ติดตั้ง (ครั้งแรก)
 *   1) สร้าง Google Sheets ใหม่ ใส่รหัสชีตใน SPREADSHEET_ID (หรือเว้นว่างแล้วสร้างสคริปต์จากเมนู ส่วนขยาย › Apps Script ของชีต)
 *   2) วางไฟล์นี้ทั้งหมดใน Apps Script → บันทึก
 *   3) เลือกฟังก์ชัน setup → Run (กดอนุญาตสิทธิ์) → ชีตจะถูกสร้างให้ครบ
 *   4) Deploy › New deployment › Web app · Execute as: Me · Who has access: Anyone → Deploy
 *   5) คัดลอกลิงก์ Web app (…/exec) ส่งให้ผู้พัฒนา/วางในหน้าเว็บ
 * อัปเดตโค้ดครั้งต่อไป: วางทับ → Deploy › Manage deployments › ✏️ › Version: New version › Deploy (ลิงก์เดิม)
 *
 * เข้าสู่ระบบ: ชื่อ + รหัสผ่านศูนย์รวมงาน กฟส.อ่าวลึก (ตรวจกับศูนย์รวมงานด้วย whoAmI)
 * ผู้ดูแล = admin ของศูนย์รวมงาน · หรือชื่อใน Script Properties › HIRE_ADMINS (คั่นด้วย ,)
 * ข้อมูล 1 งาน = 1 แถวในชีต "งาน" (คอลัมน์สรุปไว้ดู/กรอง + คอลัมน์ข้อมูลเต็มแบบ JSON)
 * ไม่มีค่าใช้จ่าย: ใช้ Google Sheets + Apps Script ฟรีทั้งหมด
 */

const SPREADSHEET_ID = '1eIz0CLDlsQJ5rzC6iTlpeabLDE1QZafNKxxJvVIIpes';   // ชีตเก็บข้อมูล (เว้นว่าง = ใช้ชีตที่ผูกกับสคริปต์)
const HUB_API = 'https://script.google.com/macros/s/AKfycbzqsOqJJQlF4SS1UX_YM6hmhd3lUXCVocAJiK7l28Tzddms9SQ9Z7p-iYgrrgd2B2meWw/exec';
const TZ = 'Asia/Bangkok';
const VERSION = '1.4';

// คอลัมน์สรุป (หน้าเว็บคำนวณส่งมา) · CCL อ่านต่อได้จากคอลัมน์เหล่านี้
const SUMS = ['year', 'dept', 'title', 'wbs', 'plan', 'vendor', 'price', 'contract', 'po', 'poDate', 'deliver', 'inspect', 'cclId', 'step', 'nums'];
const JOBS = { name: 'งาน',
  cols:   ['id'].concat(SUMS, ['createdBy', 'createdAt', 'updatedBy', 'updatedAt', 'deleted', 'data']),
  labels: ['รหัสงาน', 'ปี (พ.ศ.)', 'แผนก', 'ชื่องาน', 'หมายเลขงาน (WBS)', 'ผังเลขที่', 'ผู้รับจ้าง', 'ราคากลาง (บาท)', 'ราคาจ้าง (บาท)', 'เลขที่ใบสั่งจ้าง', 'วันที่ใบสั่งจ้าง', 'วันส่งมอบงาน', 'วันตรวจรับ', 'รหัสงาน CCL', 'ความคืบหน้า', 'เลขหนังสือ', 'สร้างโดย', 'สร้างเมื่อ', 'แก้ไขล่าสุดโดย', 'แก้ไขล่าสุดเมื่อ', 'ลบแล้ว', 'ข้อมูลเต็ม (JSON — ห้ามแก้มือ)'] };
const VENDS = { name: 'ผู้รับจ้าง', cols: ['name', 'shop', 'addr1', 'addr2', 'tax', 'tel', 'vat', 'updatedAt'],
  labels: ['ชื่อผู้รับจ้าง', 'ชื่อร้าน/บริษัท', 'ที่อยู่ บรรทัด 1', 'ที่อยู่ บรรทัด 2', 'เลขประจำตัวผู้เสียภาษี', 'โทรศัพท์', 'จด VAT', 'ใช้ล่าสุด'] };
const RATES = { name: 'ค่าแรง', cols: ['code', 'name', 'unit', 'kind', 'variant', 'rate', 'prev', 'by', 'at'],
  labels: ['รหัสพัสดุ', 'ชื่อรายการ', 'หน่วย', 'ติดตั้ง/รื้อถอน', 'ลักษณะงาน', 'ค่าแรงต่อหน่วย (บาท)', 'ค่าแรงเดิม (บาท)', 'ผู้บันทึก', 'วันที่บันทึก'] };
const SETS = { name: 'ตั้งค่า', labels: ['รายการ', 'ค่า (JSON)'] };
const LOG  = { name: 'ประวัติ', labels: ['วันเวลา', 'ผู้ใช้', 'การกระทำ', 'รหัสงาน', 'รายละเอียด'] };

// ว่าง = ใช้ค่าตั้งต้นในหน้าเว็บ · ใส่เฉพาะรายการที่ต้องการเปลี่ยนทั้งสำนักงาน
const DEFAULT_SETTINGS = {};

/* ====================================================================== */

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'ping') return json_({ ok: true, version: VERSION });
  return HtmlService.createHtmlOutput('<meta http-equiv="refresh" content="0;url=https://aloofpea-aul.github.io/hire/">ระบบจัดจ้างก่อสร้าง กฟส.อ่าวลึก')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  let b;
  try { b = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  try {
    if (!b.user || !b.pass) return json_({ ok: false, error: 'unauthorized', message: 'กรุณาเข้าสู่ระบบศูนย์รวมงาน' });
    let me;
    try { me = who_(b.user, b.pass); }
    catch (err) { return json_({ ok: false, error: 'hub', message: 'ตรวจสอบกับศูนย์รวมงานไม่ได้ ลองใหม่อีกครั้ง (' + String(err.message || err).slice(0, 100) + ')' }); }
    if (!me) return json_({ ok: false, error: 'unauthorized', message: 'ชื่อหรือรหัสผ่านศูนย์รวมงานไม่ถูกต้อง' });

    // อ่านอย่างเดียว ไม่ต้องล็อก
    if (b.action === 'bootstrap') return json_(bootstrap_(me));
    if (b.action === 'get') return json_({ ok: true, job: getJob_(String(b.id || '')) });

    const fn = ACTIONS[b.action];
    if (!fn) return json_({ ok: false, error: 'unknown action' });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const out = fn(b, me) || {};
      SpreadsheetApp.flush();
      out.ok = true;
      return json_(out);
    } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ ok: false, error: err.code || 'error', message: String(err.message || err), latest: err.latest || undefined });
  }
}

const ACTIONS = {
  /** บันทึกทั้งงาน (หน้าเว็บส่งสรุปมาด้วยใน summary) (สร้างใหม่ถ้าไม่มี id) · baseUpdatedAt กันเขียนทับงานที่คนอื่นเพิ่งแก้ */
  save: function (b, me) {
    const job = b.job;
    if (!job || typeof job !== 'object') throw new Error('ไม่มีข้อมูลงาน');
    const t = table_(JOBS), now = nowIso_();
    let r = job.id ? findRow_(t, 'id', job.id) : null;
    if (r == null) {
      job.id = job.id || newId_();
      job.createdBy = me.name; job.createdAt = now; job.rev = 1;
      const row = rowOf_(job, me, now, b.summary);
      put_(t.sheet, t.sheet.getLastRow() + 1, row);
      log_(me, 'สร้างงาน', job.id, job.title || '');
    } else {
      if (String(getCell_(t, r, 'deleted')) === 'Y') throw new Error('งานนี้ถูกลบแล้ว');
      const old = parse_(getCell_(t, r, 'data')) || {};
      if (b.baseRev != null && Number(old.rev || 0) !== Number(b.baseRev) && !b.force) {
        const e = new Error('มีผู้อื่นแก้ไขงานนี้หลังจากที่คุณเปิด (' + getCell_(t, r, 'updatedBy') + ')');
        e.code = 'conflict'; e.latest = old; throw e;
      }
      job.rev = Number(old.rev || 0) + 1;
      job.createdBy = old.createdBy || getCell_(t, r, 'createdBy'); job.createdAt = old.createdAt || getCell_(t, r, 'createdAt');
      // เลขหนังสือที่ออกแล้วห้ามหาย (กันเครื่องที่ข้อมูลเก่าบันทึกทับ)
      keepNums_(job, old);
      put_(t.sheet, r + 2, rowOf_(job, me, now, b.summary));
      log_(me, 'แก้ไขงาน', job.id, job.title || '');
    }
    return { job: job, rev: job.rev, summary: summary_(job, b.summary) };
  },

  /** บันทึกเลขหนังสือที่ได้จากระบบออกเลขหนังสือ (แก้เฉพาะฉบับนั้น ไม่ทับส่วนอื่น) */
  setDocNo: function (b, me) {
    const t = table_(JOBS), r = findRow_(t, 'id', b.id);
    if (r == null) throw new Error('ไม่พบงานนี้');
    const job = parse_(getCell_(t, r, 'data')) || {};
    const k = String(b.docKey || '');
    if (!/^d([1-9]|1[0-2])$/.test(k)) throw new Error('ฉบับเอกสารไม่ถูกต้อง');
    job.docs = job.docs || {}; job.docs[k] = job.docs[k] || {};
    if (job.docs[k].no && !b.replace) throw new Error('ฉบับนี้มีเลขแล้ว (' + job.docs[k].no + ')');
    job.docs[k].no = clean_(b.no); if (b.date) job.docs[k].date = clean_(b.date);
    job.docs[k].bookRef = clean_(b.bookRef || '');
    job.rev = Number(job.rev || 0) + 1;
    const now = nowIso_();
    const prev = {}; SUMS.forEach(function (c) { prev[c] = getCell_(t, r, c); });
    put_(t.sheet, r + 2, rowOf_(job, me, now, prev));
    log_(me, 'ออกเลขหนังสือ', job.id, k + ' = ' + job.docs[k].no);
    return { job: job, rev: job.rev, summary: summary_(job, prev) };
  },

  /** ลบงาน (เก็บไว้ในชีต ทำเครื่องหมายลบ) — ผู้สร้างหรือผู้ดูแล ต้องมีเหตุผล */
  remove: function (b, me) {
    const t = table_(JOBS), r = findRow_(t, 'id', b.id);
    if (r == null) throw new Error('ไม่พบงานนี้');
    const reason = clean_(b.reason);
    if (reason.length < 2) throw new Error('กรุณาระบุเหตุผลที่ลบ');
    if (!me.admin && nm_(getCell_(t, r, 'createdBy')) !== nm_(me.name)) throw new Error('ลบได้เฉพาะผู้สร้างงานหรือผู้ดูแลระบบ');
    t.sheet.getRange(r + 2, JOBS.cols.indexOf('deleted') + 1).setValue('Y');
    log_(me, 'ลบงาน', b.id, reason);
    return { removed: b.id };
  },

  /** ผู้รับจ้างที่ใช้ประจำ: เพิ่ม/แก้ (ยึดเลขผู้เสียภาษี ไม่มีจึงใช้ชื่อ) และลบ */
  saveVendor: function (b, me) {
    const v = b.vendor || {};
    if (!clean_(v.name) || !clean_(v.addr1)) throw new Error('ข้อมูลผู้รับจ้างไม่ครบ');
    saveVendor_(v); log_(me, 'บันทึกผู้รับจ้าง', '', clean_(v.name));
    return { vendors: vendors_() };
  },
  removeVendor: function (b, me) {
    const t = table_(VENDS), r = vendorRow_(t, b);
    if (r >= 0) { t.sheet.deleteRow(r + 2); log_(me, 'ลบผู้รับจ้าง', '', clean_(b.name)); }
    return { vendors: vendors_() };
  },

  /** จำข้อมูลที่ใช้ประจำ: ชื่อ คำนำหน้า ตำแหน่ง ชุดกรรมการ รายการงาน */
  learn: function (b, me) {
    const m = memoMerge_(getSetting_('memo') || settings_().memo, b);
    while (JSON.stringify(m).length > 45000 && (m.it.length || m.p.length)) { if (m.it.length) m.it = m.it.slice(0, -20); else m.p = m.p.slice(0, -10); }
    setSetting_('memo', m);
    if (b.forgetSet) log_(me, 'ลบชุดกรรมการที่จำไว้', '', b.forgetSet.k);
    return { memo: m };
  },

  /** ค่าแรงต่อหน่วยที่ใช้ประจำ: จำค่าเดิมไว้จนกว่าจะพิมพ์ค่าใหม่ */
  saveRate: function (b, me) {
    const x = b.rate || {}, v = Math.round(Number(x.rate) * 100) / 100;
    if (!clean_(x.name) || !clean_(x.unit) || !(v > 0) || v > 10000000) throw new Error('ข้อมูลค่าแรงไม่ถูกต้อง');
    const t = table_(RATES), k = rateKey_([clean_(x.code), clean_(x.name), clean_(x.unit), clean_(x.kind), clean_(x.variant)]);
    let r = -1; t.rows.forEach(function (q, i) { if (rateKey_(q) === k) r = i; });
    const old = r >= 0 ? Number(t.rows[r][5]) || 0 : Number(x.prev) || 0;
    if (r >= 0 && old === v) return { rates: rates_() };
    t.sheet.getRange(r >= 0 ? r + 2 : t.sheet.getLastRow() + 1, 1, 1, 9).setNumberFormats([['@', '@', '@', '@', '@', '#,##0.00', '#,##0.00', '@', 'd/m/yyyy h:mm']])
      .setValues([[clean_(x.code), clean_(x.name), clean_(x.unit), clean_(x.kind), clean_(x.variant), v, old || '', me.name, new Date()]]);
    log_(me, 'บันทึกค่าแรง', '', clean_(x.name) + ' ' + (old || '-') + ' → ' + v);
    return { rates: rates_() };
  },

  /** ตั้งค่ากลาง (ผู้ดูแลเท่านั้น) */
  saveSettings: function (b, me) {
    if (!me.admin) throw new Error('เฉพาะผู้ดูแลระบบ');
    const s = Object.assign({}, settings_(), b.settings || {});
    setSetting_('settings', s);
    log_(me, 'แก้ตั้งค่า', '', '');
    return { settings: s };
  }
};

/* ---------------- อ่านข้อมูล ---------------- */
function bootstrap_(me) {
  const t = table_(JOBS);
  const jobs = t.rows.filter(function (x) { return String(x[JOBS.cols.indexOf('deleted')]) !== 'Y' && x[0]; })
    .map(function (x) { const o = {}; JOBS.cols.forEach(function (c, i) { if (c !== 'data') o[c] = x[i] instanceof Date ? x[i].toISOString() : x[i]; }); return o; })
    .sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
  return { ok: true, version: VERSION, me: { name: me.name, admin: me.admin }, settings: settings_(), jobs: jobs, vendors: vendors_(), rates: rates_(), memo: getSetting_('memo') || settings_().memo || {} };
}
function getJob_(id) {
  const t = table_(JOBS), r = findRow_(t, 'id', id);
  if (r == null) throw new Error('ไม่พบงานนี้');
  const job = parse_(getCell_(t, r, 'data')) || {};
  job._deleted = String(getCell_(t, r, 'deleted')) === 'Y';
  return job;
}

/* ---------------- แปลงงาน → แถว ---------------- */
function rowOf_(job, me, now, sum) {
  delete job._deleted;
  const o = summary_(job, sum);
  o.createdBy = job.createdBy || me.name; o.createdAt = new Date(job.createdAt || now);
  o.updatedBy = me.name; o.updatedAt = new Date(); o.deleted = ''; o.data = JSON.stringify(job);
  if (o.data.length > 49000) throw new Error('ข้อมูลงานยาวเกินไป (เกิน 49,000 ตัวอักษร) — ลดจำนวนรายการหรือแยกเป็น 2 งาน');
  return JOBS.cols.map(function (c) { return o[c]; });
}
/** สรุปที่หน้าเว็บคำนวณมา (ราคากลาง ราคาจ้าง) + ส่วนที่อ่านจากตัวงานเอง */
function summary_(job, s) {
  s = s || {}; const docs = job.docs || {}, o = { id: job.id };
  SUMS.forEach(function (c) { o[c] = (c === 'price' || c === 'contract') ? (Number(s[c]) || 0) : clean_(s[c]); });
  const d1 = (docs.d1 || {}).date || job.createdAt || nowIso_();
  o.year = Number(String(d1).slice(0, 4)) + 543; o.dept = clean_(job.dept); o.title = clean_(job.title); o.wbs = clean_(job.wbs); o.plan = clean_(job.plan);
  o.po = clean_(job.poNo); o.cclId = clean_(job.cclId);
  o.nums = Object.keys(docs).sort(function (a, b) { return Number(a.slice(1)) - Number(b.slice(1)); }).map(function (k) { return (docs[k] || {}).no; }).filter(Boolean).join(', ');
  o.updatedAt = new Date().toISOString();
  return o;
}
/** เขียนแถวเป็นข้อความล้วน (กันเลขที่ใบสั่งจ้าง/เลขหนังสือ/วันที่ถูกแปลง และกันสูตร) */
function put_(sh, row, vals) {
  const fmt = JOBS.cols.map(function (c) { return c === 'price' || c === 'contract' ? '#,##0.00' : c === 'year' ? '0' : /At$/.test(c) ? 'd/m/yyyy h:mm' : '@'; });
  sh.getRange(row, 1, 1, vals.length).setNumberFormats([fmt]).setValues([vals]);
}

/* ---------------- ผู้รับจ้าง ---------------- */
function vendors_() {
  return table_(VENDS).rows.filter(function (x) { return x[0]; }).sort(function (a, b) { return new Date(b[7]) - new Date(a[7]); }).slice(0, 200)
    .map(function (x) { return { name: String(x[0]), shop: String(x[1]), addr1: String(x[2]), addr2: String(x[3]), tax: String(x[4]), tel: String(x[5]), vat: x[6] === 'Y' }; });
}
function vendorRow_(t, v) {
  const tax = String(v.tax || '').replace(/\D/g, '');
  for (let i = 0; i < t.rows.length; i++) {
    const x = String(t.rows[i][4]).replace(/\D/g, '');
    if (tax && x ? x === tax : nm_(t.rows[i][0]) === nm_(v.name)) return i;
  }
  return -1;
}
function saveVendor_(v) {
  const t = table_(VENDS), row = [clean_(v.name), clean_(v.shop), clean_(v.addr1), clean_(v.addr2), String(v.tax || '').replace(/\D/g, ''), clean_(v.tel), v.vat ? 'Y' : '', new Date()];
  const r = vendorRow_(t, v);
  if (r >= 0 && row.slice(0, 7).every(function (x, i) { return String(t.rows[r][i]) === x; })) return;
  t.sheet.getRange(r >= 0 ? r + 2 : t.sheet.getLastRow() + 1, 1, 1, 8).setNumberFormats([['@', '@', '@', '@', '@', '@', '@', 'd/m/yyyy h:mm']]).setValues([row]);
}

function keepNums_(job, old) {
  job.docs = job.docs || {};
  Object.keys(old.docs || {}).forEach(function (k) {
    const o = old.docs[k] || {}; if (!o.no) return;
    job.docs[k] = job.docs[k] || {};
    if (!job.docs[k].no) { job.docs[k].no = o.no; if (o.bookRef) job.docs[k].bookRef = o.bookRef; }
  });
}

/* ---------------- ค่าแรง ---------------- */
function rateKey_(q) { return [String(q[0]).trim() || String(q[1]).replace(/\s+/g, ''), String(q[2]).trim(), String(q[3]).trim(), String(q[4]).trim()].join('|'); }
function rates_() {
  if (!ss_().getSheetByName(RATES.name)) return [];
  return table_(RATES).rows.filter(function (q) { return q[1] && Number(q[5]) > 0; })
    .map(function (q) { return { code: String(q[0]).trim(), name: String(q[1]), unit: String(q[2]).trim(), kind: String(q[3]).trim(), variant: String(q[4]).trim(), rate: Number(q[5]) }; });
}

/* ---------------- ตั้งค่า ---------------- */
function settings_() { return Object.assign({}, DEFAULT_SETTINGS, getSetting_('settings') || {}); }
function getSetting_(key) {
  const sh = sheet_(SETS), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === key) return parse_(v[i][1]);
  return null;
}
function setSetting_(key, val) {
  const sh = sheet_(SETS), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === key) { sh.getRange(i + 1, 2).setValue(JSON.stringify(val)); return; }
  sh.appendRow([key, JSON.stringify(val)]);
}

/* ---------------- ข้อมูลที่ใช้ประจำ ---------------- */
/* รวมข้อมูลที่ใช้ประจำ (หน้าเว็บกับหลังบ้านใช้กติกาเดียวกัน) — ใช้ล่าสุดอยู่บนสุด */
function memoMerge_(m, b) {
  m = m || {}; m.p = m.p || []; m.s = m.s || {}; m.d = m.d || {}; m.it = m.it || []; m.g = m.g || [];
  var key = function (n) { return String(n || '').replace(/^\s*(นางสาว|นาง|นาย|ว่าที่\s*ร\.ต\.)\s*/, '').replace(/\s+/g, ''); };
  var str = function (x, n) { return String(x == null ? '' : x).trim().slice(0, n || 160); };
  var up = function (list, k, v, max) { var o = list.filter(function (x) { return k(x) !== k(v); }); o.unshift(v); return o.slice(0, max); };
  (b.people || []).slice(0, 40).forEach(function (x) { if (key(x.n)) m.p = up(m.p, function (q) { return key(q.n); }, { n: str(x.n), pos: str(x.pos) }, 150); });
  (b.sets || []).slice(0, 6).forEach(function (x) { if (!/^(priceCm|inspCm|cmpCm)$/.test(x.k) || !Array.isArray(x.m)) return;
    var v = x.m.slice(0, 7).map(function (q) { return { name: str(q.name), pos: str(q.pos), role: str(q.role, 40) }; });
    m.s[x.k] = up(m.s[x.k] || [], function (q) { return q.map(function (z) { return key(z.name); }).join('|'); }, v, 10); });
  if (b.dept && b.dept.k && b.dept.v) { var d = m.d[str(b.dept.k, 20)] = m.d[str(b.dept.k, 20)] || {}; Object.keys(b.dept.v).slice(0, 12).forEach(function (k) { d[k] = b.dept.v[k]; }); m.ld = str(b.dept.k, 20); }
  (b.items || []).slice(0, 120).forEach(function (x) { if (str(x.n)) m.it = up(m.it, function (q) { return q.n; }, { n: str(x.n, 180), u: str(x.u, 20), r: Math.round((Number(x.r) || 0) * 100) / 100, c: str(x.c, 20) }, 250); });
  (b.groups || []).slice(0, 20).forEach(function (x) { if (str(x)) m.g = up(m.g, function (q) { return q; }, str(x, 120), 30); });
  if (b.hol) { var h = {}; (str(m.hol, 2000) + ' ' + str(b.hol, 1000)).split(/[\s,]+/).forEach(function (x) { if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x)) h[x] = 1; }); m.hol = Object.keys(h).slice(-60).join(' '); }
  if (b.forgetSet && m.s[b.forgetSet.k]) m.s[b.forgetSet.k] = m.s[b.forgetSet.k].filter(function (q) { return q.map(function (z) { return key(z.name); }).join('|') !== b.forgetSet.id; });
  return m;
}

/* ---------------- ผู้ใช้ ---------------- */
function who_(user, pass) {
  const role = hubRole_(user, pass);
  if (!role) return null;
  const extra = String(PropertiesService.getScriptProperties().getProperty('HIRE_ADMINS') || '').split(',').map(nm_).filter(String);
  return { name: String(user).trim(), role: role, admin: role === 'admin' || extra.indexOf(nm_(user)) >= 0 };
}
function hubRole_(user, pass) {
  const key = 'hub_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, user + '\u0001' + pass));
  const cache = CacheService.getScriptCache();
  let role = cache.get(key);
  if (role == null) {
    const res = UrlFetchApp.fetch(HUB_API, { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true,
      payload: JSON.stringify({ action: 'whoAmI', changedBy: user, changedByPassword: pass }) });
    let r;
    try { r = JSON.parse(res.getContentText()); } catch (e) { throw new Error('ศูนย์รวมงานตอบกลับไม่ถูกต้อง (HTTP ' + res.getResponseCode() + ')'); }
    role = (r && r.role) ? String(r.role) : '';
    cache.put(key, role, role ? 21600 : 30);
  }
  return role || null;
}

/* ---------------- ชีต ---------------- */
function ss_() { return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(def) {
  let sh = ss_().getSheetByName(def.name);
  if (!sh) {
    sh = ss_().insertSheet(def.name);
    sh.getRange(1, 1, 1, def.labels.length).setValues([def.labels]).setFontWeight('bold').setBackground('#efe8f3');
    sh.setFrozenRows(1);
  }
  return sh;
}
function table_(def) {
  const sh = sheet_(def), n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, def.cols.length).getValues() : [];
  return { sheet: sh, rows: rows, def: def };
}
function findRow_(t, col, val) {
  const i = t.def.cols.indexOf(col), v = String(val || '');
  if (!v) return null;
  for (let r = 0; r < t.rows.length; r++) if (String(t.rows[r][i]) === v) return r;
  return null;
}
function getCell_(t, r, col) { return t.rows[r][t.def.cols.indexOf(col)]; }
function log_(me, act, id, detail) { sheet_(LOG).appendRow([new Date(), me.name, act, id, String(detail || '').slice(0, 300)]); }

/* ---------------- เครื่องมือ ---------------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s) { return String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 300); }
function nm_(s) { return String(s == null ? '' : s).replace(/[\s​-‍﻿]/g, '').toLowerCase(); }
function parse_(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function nowIso_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss.SSSXXX"); }
function newId_() { return 'HC' + Utilities.formatDate(new Date(), TZ, 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10); }

/** Run ครั้งแรก: สร้างชีต + ขอสิทธิ์ + ทดสอบติดต่อศูนย์รวมงาน */
function setup() {
  [JOBS, SETS, LOG, VENDS, RATES].forEach(sheet_);
  const jobs = sheet_(JOBS);
  jobs.hideColumns(JOBS.cols.indexOf('data') + 1);
  jobs.setColumnWidth(JOBS.cols.indexOf('title') + 1, 280);
  ['title', 'wbs', 'vendor'].forEach(function (c) { jobs.setColumnWidth(JOBS.cols.indexOf(c) + 1, 220); });
  const def = ss_().getSheetByName('Sheet1') || ss_().getSheetByName('ชีต1');
  if (def && def.getLastRow() === 0 && ss_().getSheets().length > 1) ss_().deleteSheet(def);
  const res = UrlFetchApp.fetch(HUB_API + '?action=ping', { muteHttpExceptions: true });
  Logger.log('พร้อมใช้งาน v' + VERSION + ' · ติดต่อศูนย์รวมงาน HTTP ' + res.getResponseCode());
}
