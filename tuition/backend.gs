/**
 * หลังบ้าน ใบเบิกค่าเล่าเรียนบุตร (สก.6) · กฟส.อ่าวลึก
 * - เก็บใบเบิกใน Google Sheet (สร้างให้เองครั้งแรก) ใช้ได้ทุกเครื่อง
 * - ตรวจสิทธิ์ด้วย token ของระบบตัดงบทำการ (บัญชีเดียวกัน)
 * ใช้งานจริง: โปรเจ็กต์ "ใบเบิกค่าเล่าเรียนบุตร API" (aloofpea@gmail.com) · ชีต "ทะเบียนใบเบิกค่าเล่าเรียนบุตร กฟส.อ่าวลึก"
 * วิธีติดตั้ง: วางไฟล์นี้ใน Apps Script > Deploy > New deployment > Web app
 *   Execute as: Me · Who has access: Anyone
 */
/* กดรันครั้งเดียวในหน้า Apps Script เพื่ออนุญาตสิทธิ์ และสร้างชีต */
function setup() { Logger.log(book_().getUrl()); UrlFetchApp.fetch(BUDGET_API, { muteHttpExceptions: true }); }

const BUDGET_API = 'https://script.google.com/macros/s/AKfycbygECo4LkNmO4KLt2CXCrX25vwXE0armUUsdajOWF1CL3djNXaELZX8gwb8zU1GFdsWwQ/exec';
const SHEET = 'ใบเบิก';
const COLS = ['id', 'updatedAt', 'createdAt', 'createdBy', 'name', 'dept', 'term', 'year', 'amount', 'kids', 'schools', 'budgetStatus', 'acct', 'budgetDept', 'budgetDetail', 'localKey', 'json'];
const ADMIN_ROLE = 'ผู้ดูแลระบบ';

function doGet() { return out_({ ok: true, data: 'tuition api ready' }); }

function doPost(e) {
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const me = auth_(b.token);
    const fn = { list: list_, save: save_, remove: remove_, importLocal: importLocal_ }[b.fn];
    if (!fn) throw new Error('ไม่รู้จักคำสั่ง ' + b.fn);
    return out_({ ok: true, data: fn.apply(null, [me].concat(b.args || [])) });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- ตรวจสิทธิ์ผ่านระบบตัดงบ (จำผลไว้ 6 ชม.) ---------- */
function auth_(token) {
  if (!token) throw new Error('AUTH_REQUIRED');
  const key = 'tk_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const res = UrlFetchApp.fetch(BUDGET_API, { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true,
    payload: JSON.stringify({ fn: 'getBootData', args: [], token: token }), followRedirects: true });
  let j; try { j = JSON.parse(res.getContentText()); } catch (e) { throw new Error('ตรวจสอบการเข้าระบบไม่ได้ ลองใหม่อีกครั้ง'); }
  if (!j.ok || !j.data || !j.data.me) throw new Error('AUTH_REQUIRED');
  const me = { name: String(j.data.me.name || ''), role: String(j.data.me.role || ''), dept: String(j.data.me.dept || '') };
  cache.put(key, JSON.stringify(me), 21600);
  return me;
}

/* ---------- ชีต ---------- */
function book_() {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty('SHEET_ID'), ss = null;
  if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) { ss = SpreadsheetApp.create('ทะเบียนใบเบิกค่าเล่าเรียนบุตร กฟส.อ่าวลึก'); p.setProperty('SHEET_ID', ss.getId()); }
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.getSheets()[0]; sh.setName(SHEET);
    sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return ss;
}
function sheet_() { return book_().getSheetByName(SHEET); }
function rows_() {
  const sh = sheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, COLS.length).getValues().map((r, i) => ({ row: i + 2, rec: JSON.parse(r[COLS.indexOf('json')] || '{}') }));
}
function toRow_(rec) {
  return COLS.map(c => c === 'json' ? JSON.stringify(rec)
    : (c === 'kids' || c === 'schools') ? (rec[c] || []).join(', ')
    : (c === 'updatedAt' || c === 'createdAt') ? (rec[c] ? new Date(rec[c]) : '')
    : (rec[c] == null ? '' : rec[c]));
}
function newId_(all) {
  const pre = 'ทล' + String(new Date().getFullYear() + 543).slice(-2) + '-';
  const n = all.map(x => String(x.rec.id)).filter(s => s.indexOf(pre) === 0).map(s => +s.slice(pre.length) || 0);
  return pre + ('00' + ((n.length ? Math.max.apply(null, n) : 0) + 1)).slice(-3);
}
function norm_(s) { return String(s || '').replace(/^(นางสาว|นาย|นาง)/, '').replace(/\s+/g, ' ').trim(); }
function canEdit_(me, rec) { return me.role === ADMIN_ROLE || !rec.createdBy || norm_(rec.createdBy) === norm_(me.name); }

/* ---------- คำสั่ง ---------- */
function list_() { return rows_().map(x => x.rec); }

function save_(me, rec) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const all = rows_(), now = Date.now(), sh = sheet_();
    const hit = rec.id ? all.find(x => x.rec.id === rec.id) : null;
    if (hit) {
      if (!canEdit_(me, hit.rec)) throw new Error('แก้ไขได้เฉพาะผู้บันทึกหรือผู้ดูแลระบบ');
      rec = Object.assign({}, hit.rec, rec, { createdAt: hit.rec.createdAt, createdBy: hit.rec.createdBy, updatedAt: now, updatedBy: me.name });
      sh.getRange(hit.row, 1, 1, COLS.length).setValues([toRow_(rec)]);
    } else {
      rec = Object.assign({}, rec, { id: newId_(all), createdAt: now, createdBy: me.name, updatedAt: now });
      sh.appendRow(toRow_(rec));
    }
    return rec;
  } finally { lock.releaseLock(); }
}

function remove_(me, id) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const hit = rows_().find(x => x.rec.id === id);
    if (!hit) return true;
    if (!canEdit_(me, hit.rec)) throw new Error('ลบได้เฉพาะผู้บันทึกหรือผู้ดูแลระบบ');
    sheet_().deleteRow(hit.row);
    return true;
  } finally { lock.releaseLock(); }
}

// ย้ายใบเบิกที่เคยเก็บไว้ในเครื่องขึ้นระบบกลาง (ไม่ซ้ำ: ดูจาก localKey)
function importLocal_(me, recs) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const all = rows_(), sh = sheet_(), done = [];
    (recs || []).forEach(r => {
      const lk = r.localKey || (r.createdAt + '|' + norm_(r.name));
      const hit = all.find(x => x.rec.localKey === lk);
      if (hit) { done.push(hit.rec); return; }
      const rec = Object.assign({}, r, { localKey: lk, oldId: r.id, id: newId_(all), createdBy: r.createdBy || me.name });
      sh.appendRow(toRow_(rec)); all.push({ rec }); done.push(rec);
    });
    return done;
  } finally { lock.releaseLock(); }
}

