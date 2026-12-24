/** ▶ Run ฟังก์ชันนี้ครั้งแรก (สร้างชีต + ขอสิทธิ์) */
function setup() { setupAll_(); }

/**
 * ระบบจัดซ่อมรถยนต์ กฟส.อ่าวลึก — หลังบ้าน (JSON API)
 * หน้าเว็บ: https://aloofpea-aul.github.io/repair/  (GitHub Pages ในศูนย์รวมงาน)
 *
 * ติดตั้ง: วางไฟล์นี้ใน Apps Script → Run setup (อนุญาตสิทธิ์) → Deploy › Web app · Execute as: Me · Anyone
 * อัปเดต: วางทับ → Deploy › Manage deployments › ✏️ › New version (ลิงก์เดิม)
 *
 * เข้าสู่ระบบด้วยชื่อ + รหัสผ่านศูนย์รวมงาน · ต้องมีสิทธิ์ "จัดซื้อจัดจ้าง" (หรือเป็นผู้ดูแล)
 * 1 งาน = 1 แถวในชีต "งาน" · ไฟล์แนบ (มีสำเนาบัตร/สมุดบัญชี) = โฟลเดอร์ส่วนตัวใน Drive ไม่แชร์ลิงก์ อ่านผ่านระบบนี้เท่านั้น
 */

const SPREADSHEET_ID = '';   // เว้นว่าง = ใช้ชีตที่ setup สร้างไว้ (Script Properties › RP_SHEET_ID)
const HUB_API = 'https://script.google.com/macros/s/AKfycbzqsOqJJQlF4SS1UX_YM6hmhd3lUXCVocAJiK7l28Tzddms9SQ9Z7p-iYgrrgd2B2meWw/exec';
const TZ = 'Asia/Bangkok';
const VERSION = '1.0';

const JOBS = { name: 'งาน',
  cols:   ['id', 'year', 'plate', 'dept', 'title', 'vendor', 'total', 'nums', 'createdBy', 'createdAt', 'updatedBy', 'updatedAt', 'deleted', 'sum', 'data'],
  labels: ['รหัสงาน', 'ปี (พ.ศ.)', 'ทะเบียนรถ', 'แผนก', 'งาน', 'ผู้รับจ้าง', 'ยอดเงินรวม VAT (บาท)', 'เลขหนังสือ', 'สร้างโดย', 'สร้างเมื่อ', 'แก้ไขล่าสุดโดย', 'แก้ไขล่าสุดเมื่อ', 'ลบแล้ว', 'สรุป (JSON)', 'ข้อมูลเต็ม (JSON — ห้ามแก้มือ)'] };
const SETS = { name: 'ตั้งค่า', labels: ['รายการ', 'ค่า (JSON)'] };
const LOG  = { name: 'ประวัติ', labels: ['วันเวลา', 'ผู้ใช้', 'การกระทำ', 'รหัสงาน', 'รายละเอียด'] };

const DEFAULT_SETTINGS = { office: 'กฟส.อ่าวลึก', bookPrefix: 'ต.2 กฟส.อล.', authNo: 'พ.(ม)28/2568', authDate: '2025-11-17', authMax: 500000,
  approver: { name: '', pos: 'ผจก.กฟส.อ่าวลึก' },
  depts: { 'ผปร.': { code: '(ปร.)', head: 'หผ.ปร.', cc: 'K304201010', acc: '5-3-05-105-0', accName: 'ค่าซ่อมแซมบำรุงรักษา-ยานพาหนะ' },
    'ผบง.': { code: '(บง.)', head: 'หผ.บง.', cc: '', acc: '5-3-05-105-0', accName: 'ค่าซ่อมแซมบำรุงรักษา-ยานพาหนะ' },
    'ผบค.': { code: '(บค.)', head: 'หผ.บค.', cc: '', acc: '5-3-05-105-0', accName: 'ค่าซ่อมแซมบำรุงรักษา-ยานพาหนะ' } } };

/* ====================================================================== */

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'ping') return json_({ ok: true, version: VERSION });
  return HtmlService.createHtmlOutput('<meta http-equiv="refresh" content="0;url=https://aloofpea-aul.github.io/repair/">ระบบจัดซ่อมรถยนต์ กฟส.อ่าวลึก')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  let b;
  try { b = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  try {
    if (!b.user || !b.pass) return json_({ ok: false, error: 'unauthorized', message: 'กรุณาเข้าสู่ระบบศูนย์รวมงาน' });
    let me;
    try { me = who_(b.user, b.pass); }
    catch (err) { if (err.code === 'forbidden') return json_({ ok: false, error: 'forbidden', message: err.message }); return json_({ ok: false, error: 'hub', message: 'ตรวจสอบกับศูนย์รวมงานไม่ได้ ลองใหม่อีกครั้ง (' + String(err.message || err).slice(0, 100) + ')' }); }
    if (!me) return json_({ ok: false, error: 'unauthorized', message: 'ชื่อหรือรหัสผ่านศูนย์รวมงานไม่ถูกต้อง' });

    // อ่านอย่างเดียว ไม่ต้องล็อก
    if (b.action === 'bootstrap') return json_(bootstrap_(me));
    if (b.action === 'get') return json_({ ok: true, job: getJob_(String(b.id || '')) });
    // ไฟล์แนบทีละหน้า (ไม่ต้องล็อก แนบพร้อมกันได้)
    if (b.action === 'filePut') return json_(filePut_(b, me));
    if (b.action === 'fileGet') return json_(fileGet_(b));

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
  /** บันทึกทั้งงาน (สร้างใหม่ถ้าไม่มี id) · baseUpdatedAt กันเขียนทับงานที่คนอื่นเพิ่งแก้ */
  save: function (b, me) {
    const job = b.job;
    if (!job || typeof job !== 'object') throw new Error('ไม่มีข้อมูลงาน');
    const t = table_(JOBS), now = nowIso_();
    let r = job.id ? findRow_(t, 'id', job.id) : null;
    if (r == null) {
      job.id = job.id || newId_();
      job.createdBy = me.name; job.createdAt = now; job.rev = 1;
      const row = rowOf_(job, me, now);
      t.sheet.appendRow(row);
      log_(me, 'สร้างงาน', job.id, summary_(job).title);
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
      t.sheet.getRange(r + 2, 1, 1, JOBS.cols.length).setValues([rowOf_(job, me, now)]);
      log_(me, 'แก้ไขงาน', job.id, summary_(job).title);
    }
    return { job: job, rev: job.rev, summary: summary_(job) };
  },

  /** บันทึกเลขหนังสือที่ได้จากระบบออกเลขหนังสือ (แก้เฉพาะฉบับนั้น ไม่ทับส่วนอื่น) */
  setDocNo: function (b, me) {
    const t = table_(JOBS), r = findRow_(t, 'id', b.id);
    if (r == null) throw new Error('ไม่พบงานนี้');
    const job = parse_(getCell_(t, r, 'data')) || {};
    const k = String(b.docKey || '');
    if (!/^d[1-9]$/.test(k)) throw new Error('ฉบับเอกสารไม่ถูกต้อง');
    job.docs = job.docs || {}; job.docs[k] = job.docs[k] || {};
    if (job.docs[k].no && !b.replace) throw new Error('ฉบับนี้มีเลขแล้ว (' + job.docs[k].no + ')');
    job.docs[k].no = clean_(b.no); if (b.date) job.docs[k].date = clean_(b.date);
    job.docs[k].bookRef = clean_(b.bookRef || '');
    job.rev = Number(job.rev || 0) + 1;
    const now = nowIso_();
    t.sheet.getRange(r + 2, 1, 1, JOBS.cols.length).setValues([rowOf_(job, me, now)]);
    log_(me, 'ออกเลขหนังสือ', job.id, k + ' = ' + job.docs[k].no);
    return { job: job, rev: job.rev, summary: summary_(job) };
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
  const t = table_(JOBS), c = function (n) { return JOBS.cols.indexOf(n); };
  const rows = t.rows.filter(function (x) { return x[0] && String(x[c('deleted')]) !== 'Y'; })
    .sort(function (a, b) { return new Date(b[c('updatedAt')]) - new Date(a[c('updatedAt')]); });
  const cars = {}, vendors = {}, last = {};      // ใช้ร่วมกันทุกเครื่อง: รถ/ร้าน/ผู้ลงนามที่เคยใช้ (งานล่าสุดก่อน)
  rows.forEach(function (x) {
    const j = parse_(x[c('data')]); if (!j) return;
    const p = nm_((j.car || {}).plate), v = nm_((j.vendor || {}).name);
    if (p.length >= 6 && !cars[p]) cars[p] = j.car;
    if (v && (j.vendor || {}).addr) {
      const f = (j.files || []).filter(function (y) { return String(y.k).charAt(0) === 's'; });
      if (!vendors[v]) vendors[v] = { vendor: j.vendor, files: f }; else if (!vendors[v].files.length) vendors[v].files = f;
    }
    if (j.dept && !last[j.dept] && (j.officer || {}).name) { const ap = {}; Object.keys(j.docs || {}).forEach(function (k) { if (j.docs[k].ap) ap[k] = j.docs[k].ap; });
      last[j.dept] = { dept: j.dept, officer: j.officer, head: j.head, condCm: j.condCm, committee: j.committee, ap: ap }; }
  });
  return { ok: true, version: VERSION, me: { name: me.name, admin: me.admin }, settings: settings_(), cars: cars, vendors: vendors, last: last,
    jobs: rows.map(function (x) { const o = parse_(x[c('sum')]) || {}; o.id = String(x[0]); o.updatedBy = x[c('updatedBy')]; o.updatedAt = iso2_(x[c('updatedAt')]); return o; }) };
}
function iso2_(d) { return d instanceof Date ? d.toISOString() : String(d || ''); }

/* ---------------- ไฟล์แนบ: 1 หน้า = 1 รูป JPEG ในโฟลเดอร์ส่วนตัว ---------------- */
function folder_() {
  const P = PropertiesService.getScriptProperties(), id = P.getProperty('RP_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder('ระบบจัดซ่อมรถยนต์ — ไฟล์แนบ (ห้ามแชร์)');
  P.setProperty('RP_FOLDER_ID', f.getId()); return f;
}
function filePut_(b, me) {
  const m = String(b.data || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/);
  if (!m) throw new Error('ไฟล์ไม่ถูกต้อง');
  if (m[1].length > 6e6) throw new Error('หน้านี้ใหญ่เกินไป');
  const name = clean_(b.name || 'ไฟล์').slice(0, 80) + ' - หน้า ' + (Number(b.n) || 1) + '.jpg';
  const f = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', name));
  f.setDescription('แนบโดย ' + me.name + ' · งาน ' + clean_(b.id));
  return { ok: true, pid: f.getId() };
}
function fileGet_(b) {
  const f = DriveApp.getFileById(String(b.pid || '')), home = folder_().getId();
  let ok = false; const it = f.getParents(); while (it.hasNext()) if (it.next().getId() === home) ok = true;
  if (!ok) throw new Error('ไม่พบไฟล์นี้');       // อ่านได้เฉพาะไฟล์ในโฟลเดอร์ของระบบนี้
  return { ok: true, data: 'data:image/jpeg;base64,' + Utilities.base64Encode(f.getBlob().getBytes()) };
}
function getJob_(id) {
  const t = table_(JOBS), r = findRow_(t, 'id', id);
  if (r == null) throw new Error('ไม่พบงานนี้');
  const job = parse_(getCell_(t, r, 'data')) || {};
  job._deleted = String(getCell_(t, r, 'deleted')) === 'Y';
  return job;
}

/* ---------------- แปลงงาน → แถว ---------------- */
function rowOf_(job, me, now) {
  delete job._deleted;
  const s = summary_(job);
  const o = { id: job.id, year: s.year, plate: (job.car || {}).plate || '', dept: job.dept || '', title: s.title, vendor: (job.vendor || {}).name || '',
    total: s.total, nums: s.nums, createdBy: job.createdBy || me.name, createdAt: new Date(job.createdAt || now), updatedBy: me.name, updatedAt: new Date(), deleted: '',
    sum: JSON.stringify(Object.assign({}, job._sum || {}, { id: job.id, dept: s.dept, title: s.title, vendor: s.vendor, total: s.total, nums: s.nums })), data: '' };
  const d = Object.assign({}, job); delete d._sum; o.data = JSON.stringify(d);
  if (o.data.length > 49000) throw new Error('ข้อมูลงานยาวเกินไป — ลดจำนวนรายการหรือข้อความที่แก้เอง');
  return JOBS.cols.map(function (c) { return o[c]; });
}
function r2_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function summary_(job) {
  const net = r2_((job.items || []).reduce(function (a, i) { return a + r2_((Number(i.qty) || 0) * (Number(i.price) || 0)); }, 0)), total = r2_(net + r2_(net * 0.07));
  const docs = job.docs || {}, c = job.car || {}, d1 = (docs.d1 || {}).date || job.createdAt || nowIso_();
  return Object.assign({ n: 10, bar: [], next: '', sup: { got: 0, need: 9 }, bill: false }, job._sum || {}, { id: job.id, dept: job.dept || '', vendor: (job.vendor || {}).name || '', total: total,
    title: 'ซ่อมรถ ' + (c.plate || '(ยังไม่ระบุทะเบียน)') + (job.work ? ' (' + job.work + ')' : ''), year: Number(String(d1).slice(0, 4)) + 543, updatedAt: new Date().toISOString(),
    nums: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9'].map(function (k) { return (docs[k] || {}).no; }).filter(Boolean).join(', ') });
}
function keepNums_(job, old) {
  job.docs = job.docs || {};
  Object.keys(old.docs || {}).forEach(function (k) {
    const o = old.docs[k] || {}; if (!o.no) return;
    job.docs[k] = job.docs[k] || {};
    if (!job.docs[k].no && o.bookRef) { job.docs[k].no = o.no; job.docs[k].bookRef = o.bookRef; }
  });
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

/* ---------------- ผู้ใช้ ---------------- */
function who_(user, pass) {
  const h = hubWho_(user, pass);
  if (!h) return null;
  const extra = String(PropertiesService.getScriptProperties().getProperty('RP_ADMINS') || '').split(',').map(nm_).filter(String);
  const admin = h.role === 'admin' || extra.indexOf(nm_(user)) >= 0;
  if (!admin && h.apps && h.apps.indexOf('procure') < 0) { const e = new Error('บัญชีนี้ยังไม่ได้รับสิทธิ์จัดซื้อจัดจ้าง — ขอสิทธิ์ได้ที่ศูนย์รวมงาน'); e.code = 'forbidden'; throw e; }
  return { name: String(user).trim(), role: h.role, admin: admin };
}
function hubWho_(user, pass) {
  const key = 'hubw_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, user + '\u0001' + pass));
  const cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit != null) return parse_(hit);
  const res = UrlFetchApp.fetch(HUB_API, { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true,
    payload: JSON.stringify({ action: 'whoAmI', changedBy: user, changedByPassword: pass }) });
  let r;
  try { r = JSON.parse(res.getContentText()); } catch (e) { throw new Error('ศูนย์รวมงานตอบกลับไม่ถูกต้อง (HTTP ' + res.getResponseCode() + ')'); }
  const o = (r && r.role) ? { role: String(r.role), apps: Array.isArray(r.apps) ? r.apps : null } : null;
  cache.put(key, JSON.stringify(o), o ? 1800 : 30);
  return o;
}

/* ---------------- ชีต ---------------- */
function ss_() {
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('RP_SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const act = SpreadsheetApp.getActiveSpreadsheet && SpreadsheetApp.getActiveSpreadsheet();
  if (act) return act;
  const ss = SpreadsheetApp.create('ฐานข้อมูล ระบบจัดซ่อมรถยนต์ กฟส.อ่าวลึก');
  pr.setProperty('RP_SHEET_ID', ss.getId());
  return ss;
}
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
function newId_() { return 'RP' + Utilities.formatDate(new Date(), TZ, 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10); }

/** Run ครั้งแรก: สร้างชีต + ขอสิทธิ์ + ทดสอบติดต่อศูนย์รวมงาน */
function setupAll_() {
  [JOBS, SETS, LOG].forEach(sheet_);
  folder_();
  const jobs = sheet_(JOBS);
  jobs.hideColumns(JOBS.cols.indexOf('sum') + 1, 2);
  ['plate', 'nums'].forEach(function (c) { jobs.getRange(1, JOBS.cols.indexOf(c) + 1, jobs.getMaxRows(), 1).setNumberFormat('@'); });
  jobs.setColumnWidth(JOBS.cols.indexOf('title') + 1, 320);
  if (!getSetting_('settings')) setSetting_('settings', DEFAULT_SETTINGS);
  const def = ss_().getSheetByName('Sheet1') || ss_().getSheetByName('ชีต1');
  if (def && def.getLastRow() === 0 && ss_().getSheets().length > 1) ss_().deleteSheet(def);
  const res = UrlFetchApp.fetch(HUB_API + '?action=ping', { muteHttpExceptions: true });
  Logger.log('พร้อมใช้งาน v' + VERSION + ' · ชีต: ' + ss_().getUrl() + ' · ติดต่อศูนย์รวมงาน HTTP ' + res.getResponseCode());
}
