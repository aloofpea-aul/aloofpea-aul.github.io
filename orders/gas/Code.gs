/**
 * ระบบสถานะใบสั่ง SAP — หลังบ้าน (Google Apps Script ผูกกับ Google Sheet)
 * กฟส.อ่าวลึก · ศูนย์รวมงาน (หน้าเว็บอยู่ที่ /orders/ บน GitHub Pages)
 *
 * ชีต
 *   Orders   — ใบสั่งทั้งหมด 1 แถวต่อ 1 ใบสั่ง (อัปเดตแบบจับคู่เลขใบสั่ง ไม่ลบของเดิม)
 *   Staging  — พักข้อมูลระหว่างนำเข้าไฟล์
 *   Notes    — บันทึกติดตาม/ผู้รับผิดชอบ/กำหนดปิด (ข้อมูลของเรา SAP ไม่มี)
 *   ImportLog, LineLog — ประวัติ
 *
 * ติดตั้งครั้งแรก: เรียก setup() 1 ครั้ง แล้ว Deploy เป็น Web app (Execute as: Me, Who has access: Anyone)
 * LINE: ตั้งค่า Channel access token ในหน้าเว็บ (แท็บ อัปเดต) แล้วใส่ URL web app เป็น Webhook ใน LINE Developers
 */

var TZ = 'Asia/Bangkok';
var COLS = ['id', 'sys', 'created', 'desc', 'floc', 'by', 'wc', 'office', 'type', 'act', 'plan', 'ustat', 'actual', 'desc2', 'firstSeen', 'changedAt'];
var NDATA = 14; // 14 คอลัมน์แรกมาจาก SAP
var OFFICES = { K041: 'กระบี่', K042: 'อ่าวลึก', K043: 'คลองท่อม', K044: 'เกาะลันตา', K045: 'เหนือคลอง', K046: 'เขาพนม' };
var DEFAULT_SETTINGS = {
  office: 'K042',          // กฟฟ. หลักของกลุ่ม LINE
  members: 20,             // ประมาณจำนวนสมาชิกกลุ่ม (ใช้เมื่อถาม LINE ไม่ได้)
  longDays: 90,            // ค้างนาน
  urgentWord: 'ด่วน',      // คำในคำอธิบายที่ถือว่าด่วน
  autoWeekly: true,        // ส่งสรุปทุกวันจันทร์
  autoUrgent: true,        // ส่งเมื่อใบด่วนค้างเกิน urgentDays วัน
  urgentDays: 3,
  urgentCap: 5,            // ไม่เกินกี่ครั้งต่อเดือน
  stopPct: 80,             // ใช้โควต้าถึง % นี้ หยุดส่งอัตโนมัติ
  sendHour: 8,
  editors: '',             // ชื่อผู้ใช้ศูนย์รวมงานที่นำเข้า/ตั้งค่าได้ (คั่นด้วย ,) ว่าง = ทุกคนที่ล็อกอิน
  types: {},               // ประเภทใบสั่ง → { name, owner }
  sla: {},                 // ประเภทใบสั่ง → จำนวนวันที่ต้อง TECO (ว่าง = ค่าตั้งต้นใน DEF_TYPES)
  target: '2027-01-31',    // เป้า: งานเกินกำหนดเป็น 0 ภายในวันนี้
  fyStart: 1,              // ปีงบประมาณเริ่มเดือน (1 = ม.ค. ตาม กฟภ., 10 = ต.ค.)
  carryCount: false,       // true = นับใบยกมาในสีเตือน/เป้าด้วย
  mailDaily: true,         // ส่งอีเมลรายวัน (จ.–ศ.) ตามรายชื่อ mailTo
  mailTo: 'aloofpea@gmail.com | ทั้งหมด'  // บรรทัดละคน: อีเมล | ผู้รับผิดชอบ (คั่นด้วย , หรือ "ทั้งหมด")
};
/* ประเภทใบสั่ง: [ชื่อเรียก, ผู้รับผิดชอบ, กำหนด TECO (วัน)] — ต้องตรงกับ TDEF ในหน้าเว็บ */
var DEF_TYPES = {
  ZOM1: ['แก้ไฟฟ้าขัดข้อง (จาก OMS)', 'ทีมแก้ไฟ / ผปบ.', 30], ZPM4: ['บำรุงรักษาตามแผน', 'แผนกปฏิบัติการ (ผปร.)', 60],
  ZW04: ['ตรวจสอบหน่วย / เลิกใช้ไฟ (SCS)', 'แผนกบริการลูกค้า', 30], ZW01: ['ขอใช้ไฟใหม่ / เพิ่มขนาด', 'แผนกบริการลูกค้า', 15],
  ZW03: ['งานบริการอื่น / ตรวจนับเสาพาดสาย', 'แผนกปฏิบัติการ (ผปร.)', 60], ZW05: ['งดจ่ายไฟ', 'งานมิเตอร์ / งดจ่าย', 7],
  ZW06: ['ต่อกลับ / ถอดมิเตอร์', 'งานมิเตอร์ / งดจ่าย', 7], ZPM2: ['ซ่อมแก้ไขอุปกรณ์', 'แผนกปฏิบัติการ (ผปร.)', 30], ZPM6: ['รื้อถอน / งานโครงการ', 'งานก่อสร้าง', 90]
};

/* ---------- พื้นฐาน ---------- */
var SHEET_ID = '1Uh9Bld65tt4PvHhGDRgvmUZ8FQ5RDHsba9lQoLcLE34'; // Google Sheet ของระบบนี้
var SS_ = null;
function ss_() { return SS_ || (SS_ = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SHEET_ID)); }
function props_() { return PropertiesService.getScriptProperties(); }
function sheet_(name, header) {
  var s = ss_().getSheetByName(name);
  if (!s) { s = ss_().insertSheet(name); if (header) s.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold'); s.setFrozenRows(1); }
  return s;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function now_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function settings_() {
  var s = {}; try { s = JSON.parse(props_().getProperty('SETTINGS') || '{}'); } catch (e) {}
  var o = {}; for (var k in DEFAULT_SETTINGS) o[k] = (s[k] === undefined ? DEFAULT_SETTINGS[k] : s[k]);
  return o;
}
function canEdit_(user) {
  var ed = String(settings_().editors || '').split(',').map(function (x) { return x.trim(); }).filter(String);
  return !ed.length || ed.indexOf(String(user || '').trim()) >= 0;
}

function setup() {
  var o = sheet_('Orders', COLS); o.getRange('A:A').setNumberFormat('@'); o.getRange('C:C').setNumberFormat('@');
  sheet_('Staging', COLS.slice(0, NDATA)).getRange('A:A').setNumberFormat('@');
  sheet_('Notes', ['id', 'ts', 'user', 'owner', 'due', 'text']).getRange('A:A').setNumberFormat('@');
  sheet_('ImportLog', ['ts', 'user', 'source', 'rows', 'added', 'changed', 'closed', 'same']);
  sheet_('LineLog', ['ts', 'kind', 'to', 'members', 'note']);
  var d = ss_().getSheetByName('Sheet1') || ss_().getSheetByName('ชีต1'); if (d && ss_().getSheets().length > 1) ss_().deleteSheet(d);
  if (!props_().getProperty('SETTINGS')) props_().setProperty('SETTINGS', JSON.stringify(DEFAULT_SETTINGS));
  installTriggers();
  return 'ok';
}
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyJob') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyJob').timeBased().everyDays(1).atHour(Number(settings_().sendHour) || 8).inTimezone(TZ).create();
}

/* ---------- ข้อมูลสำหรับหน้าเว็บ (เก็บเป็นไฟล์ JSON ใน Drive ให้เปิดเร็ว) ---------- */
function readOrders_() {
  var s = sheet_('Orders', COLS), n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, COLS.length).getValues() : [];
}
function state_(sys) { return String(sys || '').trim().split(/\s+/)[0] || ''; }
function buildPayload_() {
  var rows = readOrders_(), counts = {}, closed7 = {}, open = [];
  var wk = Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd');
  rows.forEach(function (r) {
    var off = String(r[7] || '-'), st = state_(r[1]);
    counts[off] = counts[off] || { CLSD: 0, REL: 0, CRTD: 0, TECO: 0, other: 0 };
    if (counts[off][st] === undefined) st = 'other';
    counts[off][st]++;
    if (st === 'CLSD') { if (String(r[15]).slice(0, 10) >= wk && String(r[14]).slice(0, 10) < String(r[15]).slice(0, 10)) closed7[off] = (closed7[off] || 0) + 1; }
    else open.push(r.slice(0, NDATA).map(function (v, i) { return (i === 10 || i === 12) ? Number(v) || 0 : String(v); }).concat([String(r[14]).slice(0, 10)]));
  });
  var lastImp = props_().getProperty('LAST_IMPORT') || '';
  var p = { v: 1, at: now_(), lastImport: lastImp, total: rows.length, counts: counts, closed7: closed7, offices: OFFICES, rows: open };
  var txt = JSON.stringify(p), id = props_().getProperty('CACHE_FILE'), f = null;
  try { if (id) f = DriveApp.getFileById(id); } catch (e) { f = null; }
  if (f) f.setContent(txt); else { f = DriveApp.createFile('orders-payload.json', txt, 'application/json'); props_().setProperty('CACHE_FILE', f.getId()); }
  return p;
}
function payload_() {
  var id = props_().getProperty('CACHE_FILE');
  if (id) { try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString()); } catch (e) {} }
  return buildPayload_();
}
function notes_() {
  var s = sheet_('Notes'), n = s.getLastRow() - 1, out = {};
  if (n <= 0) return out;
  s.getRange(2, 1, n, 6).getValues().forEach(function (r) {
    var id = String(r[0]), o = out[id] = out[id] || { owner: '', due: '', list: [] };
    if (r[3]) o.owner = String(r[3]);
    if (r[4]) o.due = r[4] instanceof Date ? Utilities.formatDate(r[4], TZ, 'yyyy-MM-dd') : String(r[4]);
    if (r[5]) o.list.push({ ts: r[1] instanceof Date ? Utilities.formatDate(r[1], TZ, "yyyy-MM-dd HH:mm") : String(r[1]), user: String(r[2]), text: String(r[5]) });
  });
  return out;
}

/* ---------- Web API ---------- */
function doGet(e) {
  var a = (e && e.parameter && e.parameter.action) || 'data';
  try {
    if (a === 'data') { var p = payload_(); p.notes = notes_(); p.done = done_(); p.snaps = snaps_(); p.settings = publicSettings_(); return json_(p); }
    if (a === 'notes') return json_({ ok: true, notes: notes_() });
    if (a === 'ping') return json_({ ok: true, at: now_() });
    return json_({ error: 'unknown action' });
  } catch (err) { return json_({ error: String(err) }); }
}
function publicSettings_() {
  var s = settings_(); s.lineReady = !!props_().getProperty('LINE_TOKEN'); s.groupId = props_().getProperty('LINE_GROUP') ? 'ตั้งแล้ว' : '';
  return s;
}
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ error: 'bad json' }); }
  if (body.events) { try { lineWebhook_(body.events); } catch (err) { log_('error', '', 0, String(err)); } return json_({ ok: true }); }
  var a = body.action, user = body.user || '';
  try {
    if (a === 'saveNote') return json_(saveNote_(body, user));
    if (a === 'setDone') return json_(setDone_(body, user));
    if (!canEdit_(user) && /^(import|saveSettings|setLineToken|testPush|testMail)/.test(a)) return json_({ error: 'ไม่มีสิทธิ์ (' + user + ')' });
    if (a === 'importBegin') { var st = sheet_('Staging', COLS.slice(0, NDATA)); if (st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, NDATA).clearContent(); return json_({ ok: true }); }
    if (a === 'importChunk') return json_(importChunk_(body.rows || []));
    if (a === 'importPreview') return json_(mergeStaging_(false, user, body.source || 'ไฟล์'));
    if (a === 'importCommit') return json_(mergeStaging_(true, user, body.source || 'ไฟล์'));
    if (a === 'saveSettings') { var cur = settings_(); for (var k in body.settings) if (k in DEFAULT_SETTINGS) cur[k] = body.settings[k]; props_().setProperty('SETTINGS', JSON.stringify(cur)); if (body.settings.sendHour !== undefined) installTriggers(); return json_({ ok: true, settings: publicSettings_() }); }
    if (a === 'setLineToken') { props_().setProperty('LINE_TOKEN', String(body.token || '').trim()); return json_({ ok: true, info: lineInfo_() }); }
    if (a === 'lineStatus') return json_({ ok: true, info: lineInfo_() });
    if (a === 'testPush') return json_(pushSummary_('manual', true));
    if (a === 'testMail') return json_(dailyMail_(true));
    return json_({ error: 'unknown action' });
  } catch (err) { return json_({ error: String(err) }); }
}

/* ---------- บันทึกติดตาม ---------- */
function saveNote_(b, user) {
  if (!b.id) return { error: 'ไม่มีเลขใบสั่ง' };
  sheet_('Notes').appendRow([String(b.id), now_().replace('T', ' '), user, b.owner || '', b.due || '', b.text || '']);
  var n = notes_(); return { ok: true, note: n[String(b.id)] || null };
}

/* ---------- ติ๊กดำเนินการแล้ว (แถวล่าสุดของแต่ละใบสั่งคือสถานะปัจจุบัน) ---------- */
function done_() {
  var s = sheet_('Done', ['id', 'ts', 'user', 'done']), n = s.getLastRow() - 1, out = {};
  if (n <= 0) return out;
  s.getRange(2, 1, n, 4).getValues().forEach(function (r) {
    var id = String(r[0]); if (!id) return;
    if (r[3] === true || String(r[3]) === '1' || String(r[3]).toUpperCase() === 'TRUE') out[id] = { user: String(r[2]), ts: r[1] instanceof Date ? Utilities.formatDate(r[1], TZ, 'yyyy-MM-dd HH:mm') : String(r[1]) };
    else delete out[id];
  });
  return out;
}
function setDone_(b, user) {
  if (!b.id) return { error: 'ไม่มีเลขใบสั่ง' };
  var s = sheet_('Done', ['id', 'ts', 'user', 'done']); s.getRange('A:A').setNumberFormat('@');
  s.appendRow([String(b.id), now_().replace('T', ' ').slice(0, 16), user, b.done ? 1 : 0]);
  return { ok: true, done: done_() };
}

/* ---------- นำเข้าไฟล์ ---------- */
function importChunk_(rows) {
  if (!rows.length) return { ok: true, n: 0 };
  var st = sheet_('Staging', COLS.slice(0, NDATA)), clean = rows.map(function (r) {
    var x = []; for (var i = 0; i < NDATA; i++) x.push(r[i] === null || r[i] === undefined ? '' : r[i]); x[0] = String(x[0]).trim(); return x;
  }).filter(function (r) { return r[0]; });
  if (clean.length) st.getRange(st.getLastRow() + 1, 1, clean.length, NDATA).setValues(clean);
  return { ok: true, n: clean.length };
}
function mergeStaging_(commit, user, source) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var st = sheet_('Staging'), n = st.getLastRow() - 1;
    if (n <= 0) return { error: 'ยังไม่มีข้อมูลที่นำเข้า' };
    var inc = st.getRange(2, 1, n, NDATA).getValues();
    var o = sheet_('Orders', COLS), cur = readOrders_(), idx = {}, t = now_();
    cur.forEach(function (r, i) { idx[String(r[0])] = i; });
    var first = cur.length === 0;
    var add = 0, chg = 0, cls = 0, same = 0, sample = { added: [], changed: [], closed: [] }, seen = {};
    inc.forEach(function (r) {
      var id = String(r[0]); if (seen[id]) return; seen[id] = 1;
      var i = idx[id];
      if (i === undefined) {
        add++; if (sample.added.length < 5) sample.added.push(id);
        if (commit) { var nr = r.slice(0, NDATA).concat(first ? [String(r[2]).slice(0, 10), ''] : [t, t]); idx[id] = cur.length; cur.push(nr); }
        return;
      }
      var old = cur[i], before = state_(old[1]), after = state_(r[1]);
      var changed = String(old[1]).replace(/\s+/g, ' ').trim() !== String(r[1]).replace(/\s+/g, ' ').trim() || String(old[11]).trim() !== String(r[11]).trim();
      if (changed) {
        if (after === 'CLSD' && before !== 'CLSD') { cls++; if (sample.closed.length < 5) sample.closed.push(id); }
        else { chg++; if (sample.changed.length < 5) sample.changed.push(id); }
      } else same++;
      if (commit) { var keep = [old[14], changed ? t : old[15]]; cur[i] = r.slice(0, NDATA).concat(keep); }
    });
    var res = { ok: true, rows: n, added: add, changed: chg, closed: cls, same: same, sample: sample };
    if (commit) {
      var out = cur.map(function (r) { return r.map(function (v, k) { return (k === 10 || k === 12) ? Number(v) || 0 : (v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v)); }); });
      if (o.getMaxRows() < out.length + 1) o.insertRowsAfter(o.getMaxRows(), out.length + 1 - o.getMaxRows());
      o.getRange(2, 1, out.length, COLS.length).setNumberFormat('@').setValues(out);
      o.getRange(2, 11, out.length, 1).setNumberFormat('#,##0.00'); o.getRange(2, 13, out.length, 1).setNumberFormat('#,##0.00');
      st.getRange(2, 1, n, NDATA).clearContent();
      props_().setProperty('LAST_IMPORT', t);
      sheet_('ImportLog').appendRow([t, user, source, n, add, chg, cls, same]);
      buildPayload_();
      try { snapshot_(); } catch (e) { log_('error', 'snapshot', 0, String(e)); }
    }
    return res;
  } finally { lock.releaseLock(); }
}

/* อนาคต: SAP ส่งไฟล์ .xlsx เข้าโฟลเดอร์ Drive แล้วดึงเองทุกเช้า (ต้องเปิดบริการ Drive API ในโปรเจกต์ — ตั้งไว้ใน appsscript.json แล้ว) */
var HEAD_MAP = ['ใบสั่ง', 'สถานะระบบ', 'สร้างเมื่อ', 'คำอธิบาย', 'พท.ซ่อมบำรุง', 'ป้อนโดย', 'ศูนย์งานหลัก', 'ประเภทธุรกิจ', 'ประเภทใบสั่ง', 'กิจกรรมซ่อม', 'ผลรวม (ตามแผน)', 'สถานะผู้ใช้', 'ผลรวม (ค่าจริง)', 'คำอธิบาย'];
function mapHeader_(head) {
  var used = {}, pos = [];
  HEAD_MAP.forEach(function (h) { var j = -1; for (var i = 0; i < head.length; i++) if (String(head[i]).trim() === h && !used[i]) { j = i; break; } if (j >= 0) used[j] = 1; pos.push(j); });
  return pos;
}
function importFromDrive() {
  var s = settings_(), folderId = props_().getProperty('DRIVE_FOLDER'); if (!folderId) return 'ยังไม่ได้ตั้งโฟลเดอร์ (Script property DRIVE_FOLDER)';
  var done = JSON.parse(props_().getProperty('DRIVE_DONE') || '[]'), it = DriveApp.getFolderById(folderId).getFiles(), best = null;
  while (it.hasNext()) { var f = it.next(); if (/\.xlsx?$/i.test(f.getName()) && done.indexOf(f.getId()) < 0 && (!best || f.getLastUpdated() > best.getLastUpdated())) best = f; }
  if (!best) return 'ไม่มีไฟล์ใหม่';
  var r = importFileId(best.getId(), 'Drive: ' + best.getName());
  done.push(best.getId()); props_().setProperty('DRIVE_DONE', JSON.stringify(done.slice(-50)));
  return r;
}
function importFileId(fileId, source) {
  var conv = Drive.Files.copy({ name: 'tmp-import', mimeType: 'application/vnd.google-apps.spreadsheet' }, fileId);
  try {
    var vals = SpreadsheetApp.openById(conv.id).getSheets()[0].getDataRange().getValues();
    var pos = mapHeader_(vals[0]); if (pos[0] < 0) return 'ไม่พบคอลัมน์ ใบสั่ง';
    var rows = vals.slice(1).map(function (r) { return pos.map(function (j, k) { var v = j < 0 ? '' : r[j]; if (v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd'); return k === 0 ? String(v).replace(/\.0+$/, '') : v; }); });
    var st = sheet_('Staging', COLS.slice(0, NDATA)); if (st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, NDATA).clearContent();
    for (var i = 0; i < rows.length; i += 5000) importChunk_(rows.slice(i, i + 5000));
    return JSON.stringify(mergeStaging_(true, 'อัตโนมัติ', source || 'Drive'));
  } finally { DriveApp.getFileById(conv.id).setTrashed(true); }
}

/* ---------- สรุปข้อความ ---------- */
function age_(d) { var t = new Date(String(d).slice(0, 10) + 'T00:00:00+07:00'); return isNaN(t) ? 0 : Math.floor((Date.now() - t.getTime()) / 864e5); }
function stats_(office) {
  var p = payload_(), s = settings_(), rows = p.rows.filter(function (r) { return !office || r[7] === office; });
  var st = { office: office, name: OFFICES[office] || 'ทุก กฟฟ.', open: rows.length, prog: 0, teco: 0, urgent: 0, long: 0, wc: {}, at: p.lastImport || p.at, rows: rows };
  rows.forEach(function (r) {
    var state = state_(r[1]);
    if (state === 'TECO') { st.teco++; return; }
    st.prog++; st.wc[r[6]] = (st.wc[r[6]] || 0) + 1;
    if (String(r[3]).indexOf(s.urgentWord) >= 0) st.urgent++;
    if (age_(r[2]) > s.longDays) st.long++;
  });
  return st;
}
function fmt_(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function summaryText_(office) {
  var s = stats_(office), top = Object.keys(s.wc).sort(function (a, b) { return s.wc[b] - s.wc[a]; }).slice(0, 3);
  return 'สรุปใบสั่งค้าง ' + s.name + ' (' + Utilities.formatDate(new Date(), TZ, 'd/M/yyyy') + ')\n' +
    'ค้างรวม ' + fmt_(s.open) + ' ใบ\n' +
    '  ระหว่างทำ ' + fmt_(s.prog) + ' · รอปิด TECO ' + fmt_(s.teco) + '\n' +
    'ด่วนมาก ยังไม่ปิด ' + fmt_(s.urgent) + '\n' +
    (function () { var f = followStats_(office); return (f.carry ? '⚠️ ยกมาจากปีงบก่อน ' + fmt_(f.carry) + ' ใบ (พิมพ์: ยกมา)\n' : '') + 'ตามกำหนดเวลา: 🟢 ' + fmt_(f.g) + ' · 🟡 ' + fmt_(f.y) + ' · 🟠 ' + fmt_(f.o) + ' · 🔴 ' + fmt_(f.r) + '\n🔵 ยืนยันแล้ว ปิด TECO ได้ทันที ' + fmt_(f.cnf) + '\n'; })() +
    'ค้างเกิน ' + settings_().longDays + ' วัน ' + fmt_(s.long) + '\n' +
    (top.length ? 'ศูนย์งานค้างมาก: ' + top.map(function (k) { return k + ' ' + s.wc[k]; }).join(' · ') + '\n' : '') +
    'ข้อมูล SAP ล่าสุด ' + String(s.at).slice(0, 10) + '\n' +
    'ดูรายการ: https://aloofpea-aul.github.io/orders/';
}
function listText_(office, kind) {
  var s = stats_(office), set = settings_(), title, rows = s.rows.filter(function (r) {
    var st = state_(r[1]);
    if (kind === 'teco') return st === 'TECO';
    if (kind === 'carry') return isCarry_(r, set);
    if (st === 'TECO') return false;
    if (kind === 'urgent') return String(r[3]).indexOf(set.urgentWord) >= 0;
    if (kind === 'long') return age_(r[2]) > set.longDays;
    if (kind === 'over') return /[or]/.test(level_(r, set));
    if (kind === 'near') return level_(r, set) === 'y';
    if (kind === 'cnf') return isCnf_(r) && !isCarry_(r, set);
    if (kind && kind.indexOf('type:') === 0) return r[8] === kind.slice(5);
    return true;
  }).sort(function (a, b) { return String(a[2]).localeCompare(String(b[2])); });
  title = { teco: 'รอปิด TECO', urgent: 'ด่วนมาก ยังไม่ปิด', long: 'ค้างเกิน ' + set.longDays + ' วัน', over: 'เกินกำหนด (🟠+🔴)', near: 'ใกล้ครบกำหนด 🟡', cnf: 'ยืนยันแล้ว ปิด TECO ได้ทันที 🔵', carry: 'ยกมาจากปีงบก่อน ⚠️' }[kind] || ('ใบสั่ง ' + String(kind).slice(5) + ' (ระหว่างทำ)');
  return title + ' · ' + s.name + ' ' + fmt_(rows.length) + ' ใบ\n(เก่าสุด 10 ใบ)\n' +
    rows.slice(0, 10).map(function (r) { return '• ' + r[0] + ' ' + age_(r[2]) + ' วัน' + (r[8] ? ' (' + r[8] + ' กำหนด ' + slaOf_(r[8], set) + ')' : '') + '\n  ' + String(r[3]).slice(0, 40) + (r[13] && r[13] !== '-' ? ' · ' + String(r[13]).slice(0, 30) : ''); }).join('\n');
}
var STATUS_TH = { CRTD: 'สร้างแล้ว', REL: 'ปล่อยแล้ว', PCNF: 'ยืนยันบางส่วน', CNF: 'ยืนยันแล้ว', TECO: 'ปิดทางเทคนิค', CLSD: 'ปิดงาน', GMCO: 'เบิกจ่ายพัสดุแล้ว', MACM: 'ตรวจพัสดุแล้ว', MANC: 'ยังไม่ตรวจพัสดุ', NMAT: 'ไม่มีพัสดุ', PRC: 'คิดต้นทุนแล้ว', SETC: 'ตั้งกฎชำระแล้ว', CSER: 'คิดต้นทุนผิดพลาด', DLFL: 'ทำเครื่องหมายลบ' };
function orderText_(id) {
  var r = readOrders_().filter(function (x) { return String(x[0]) === id; })[0];
  if (!r) return 'ไม่พบใบสั่ง ' + id;
  var codes = String(r[1]).trim().split(/\s+/);
  return 'ใบสั่ง ' + id + ' (' + r[8] + ' · ' + r[7] + ')\n' + r[3] + (r[13] ? '\n' + r[13] : '') +
    '\nสถานะ: ' + codes.map(function (c) { return STATUS_TH[c] || c; }).join(' · ') +
    '\nสร้าง ' + String(r[2]).slice(0, 10) + (state_(r[1]) === 'CLSD' ? '' : ' · ค้าง ' + age_(r[2]) + ' วัน') +
    '\nศูนย์งาน ' + r[6] + ' · แผน ' + fmt_(Number(r[10]).toFixed(2)) + ' / จริง ' + fmt_(Number(r[12]).toFixed(2)) + ' บาท';
}

/* ---------- LINE ---------- */
function lineApi_(method, path, payload) {
  var tok = props_().getProperty('LINE_TOKEN'); if (!tok) throw new Error('ยังไม่ได้ตั้ง LINE token');
  var opt = { method: method, headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true, contentType: 'application/json' };
  if (payload) opt.payload = JSON.stringify(payload);
  var res = UrlFetchApp.fetch('https://api.line.me' + path, opt), code = res.getResponseCode(), txt = res.getContentText();
  if (code >= 300) throw new Error('LINE ' + code + ': ' + txt);
  return txt ? JSON.parse(txt) : {};
}
function reply_(token, text) { lineApi_('post', '/v2/bot/message/reply', { replyToken: token, messages: [{ type: 'text', text: String(text).slice(0, 4900) }] }); }
function lineWebhook_(events) {
  events.forEach(function (ev) {
    var src = ev.source || {}, gid = src.groupId || src.roomId;
    if (gid && !props_().getProperty('LINE_GROUP')) props_().setProperty('LINE_GROUP', gid);
    if (ev.type === 'join' && ev.replyToken) { reply_(ev.replyToken, 'สวัสดีครับ บอทสถานะใบสั่ง\nพิมพ์: ใบสั่ง · เกินกำหนด · ใกล้ครบ · ปิดได้ · ค้าง ZOM1 · ด่วน · TECO · หรือเลขใบสั่ง\n(ตอบเมื่อถามเท่านั้น ไม่เสียโควต้า)'); return; }
    if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text' || !ev.replyToken) return;
    var t = String(ev.message.text).trim(), office = (t.match(/K04[1-6]/i) || [settings_().office])[0].toUpperCase(), out = null;
    var idm = t.match(/\b(\d{10,12})\b/);
    if (idm) out = orderText_(idm[1]);
    else if (/^(ใบสั่ง|สรุป)/.test(t)) out = summaryText_(office);
    else if (/^ด่วน/.test(t)) out = listText_(office, 'urgent');
    else if (/^teco/i.test(t)) out = listText_(office, 'teco');
    else if (/^(ค้างนาน|เกิน\s*90)/.test(t)) out = listText_(office, 'long');
    else if (/^เกินกำหนด/.test(t)) out = listText_(office, 'over');
    else if (/^ใกล้ครบ/.test(t)) out = listText_(office, 'near');
    else if (/^ปิดได้/.test(t)) out = listText_(office, 'cnf');
    else if (/^ยกมา/.test(t)) out = listText_(office, 'carry');
    else if (/^ค้าง\s*(Z[A-Z]{2}\d)/i.test(t)) out = listText_(office, 'type:' + t.match(/Z[A-Z]{2}\d/i)[0].toUpperCase());
    else if (/^(วิธีใช้|help|\?)$/i.test(t)) out = 'คำสั่ง: ใบสั่ง · เกินกำหนด · ใกล้ครบ · ปิดได้ · ค้าง ZOM1 · ด่วน · TECO · ค้างนาน · เลขใบสั่ง\nเติม K041–K046 ต่อท้ายเพื่อดู กฟฟ. อื่น เช่น "ใบสั่ง K043"';
    if (out) reply_(ev.replyToken, out);
  });
}
function lineInfo_() {
  var info = { ready: !!props_().getProperty('LINE_TOKEN'), group: !!props_().getProperty('LINE_GROUP'), limit: 300, used: null, members: null, estimate: Number(settings_().members) || 20 };
  if (!info.ready) return info;
  try { var q = lineApi_('get', '/v2/bot/message/quota'); if (q.type === 'limited') info.limit = q.value; else info.limit = 0; } catch (e) { info.err = String(e); }
  try { info.used = lineApi_('get', '/v2/bot/message/quota/consumption').totalUsage; } catch (e) { info.err = String(e); }
  var g = props_().getProperty('LINE_GROUP');
  if (g) { try { info.members = lineApi_('get', '/v2/bot/group/' + g + '/members/count').count; } catch (e) { try { info.members = lineApi_('get', '/v2/bot/room/' + g + '/members/count').count; } catch (e2) {} } }
  try { info.bot = lineApi_('get', '/v2/bot/info').displayName; } catch (e) {}
  return info;
}
function quotaOk_(info) {
  var m = info.members || info.estimate, lim = info.limit;
  if (!lim) return { ok: true, m: m };
  return { ok: (Number(info.used) || 0) + m <= lim * (Number(settings_().stopPct) || 80) / 100, m: m };
}
function log_(kind, to, members, note) { sheet_('LineLog', ['ts', 'kind', 'to', 'members', 'note']).appendRow([now_(), kind, to, members, note]); }
function pushSummary_(kind, force) {
  var g = props_().getProperty('LINE_GROUP'); if (!g) return { error: 'ยังไม่มีกลุ่ม LINE — เชิญบอทเข้ากลุ่มก่อน' };
  var info = lineInfo_(), q = quotaOk_(info);
  if (!q.ok && !force) { log_('skip-' + kind, g, q.m, 'เกินเกณฑ์โควต้า'); return { ok: false, skipped: 'quota' }; }
  var text = kind === 'urgent' ? arguments[2] : summaryText_(settings_().office);
  lineApi_('post', '/v2/bot/message/push', { to: g, messages: [{ type: 'text', text: text }] });
  log_(kind, g, q.m, ''); return { ok: true, members: q.m };
}
/* ทุกเช้า: จันทร์ส่งสรุป · ใบด่วนที่เพิ่งค้างครบ urgentDays วัน ส่งรวมเป็นข้อความเดียว (ไม่เกิน urgentCap ครั้ง/เดือน) */
function dailyJob() {
  if (props_().getProperty('DRIVE_FOLDER')) { try { importFromDrive(); } catch (e) { log_('drive-error', '', 0, String(e)); } }
  try { snapshot_(); } catch (e) { log_('error', 'snapshot', 0, String(e)); }
  try { dailyMail_(false); } catch (e) { log_('error', 'mail', 0, String(e)); }
  var s = settings_(); if (!props_().getProperty('LINE_TOKEN') || !props_().getProperty('LINE_GROUP')) return;
  var dow = Number(Utilities.formatDate(new Date(), TZ, 'u'));
  if (s.autoWeekly && dow === 1) { try { pushSummary_('weekly'); } catch (e) { log_('error', '', 0, String(e)); } }
  if (!s.autoUrgent) return;
  var mk = 'URG_' + Utilities.formatDate(new Date(), TZ, 'yyyyMM'), sent = Number(props_().getProperty(mk) || 0);
  if (sent >= s.urgentCap) return;
  var done = JSON.parse(props_().getProperty('URG_DONE') || '[]');
  var hits = stats_(s.office).rows.filter(function (r) { return state_(r[1]) !== 'TECO' && String(r[3]).indexOf(s.urgentWord) >= 0 && age_(r[2]) >= s.urgentDays && age_(r[2]) <= s.urgentDays + 7 && done.indexOf(r[0]) < 0; });
  if (!hits.length) return;
  var text = 'ใบด่วนค้างเกิน ' + s.urgentDays + ' วัน · ' + OFFICES[s.office] + ' ' + hits.length + ' ใบ\n' + hits.slice(0, 15).map(function (r) { return '• ' + r[0] + ' ' + age_(r[2]) + ' วัน · ' + (r[13] || r[6]); }).join('\n') + '\nhttps://aloofpea-aul.github.io/orders/';
  try {
    var res = pushSummary_('urgent', false, text);
    if (res.ok) { props_().setProperty(mk, String(sent + 1)); props_().setProperty('URG_DONE', JSON.stringify(done.concat(hits.map(function (r) { return r[0]; })).slice(-3000))); }
  } catch (e) { log_('error', '', 0, String(e)); }
}

/* ---------- ติดตามตามกำหนดเวลา (SLA) ---------- */
function slaOf_(type, s) { s = s || settings_(); var v = Number((s.sla || {})[type]); return v > 0 ? v : (DEF_TYPES[type] ? DEF_TYPES[type][2] : 30); }
function ownerOf_(type, s) { s = s || settings_(); var u = (s.types || {})[type] || {}; return u.owner || (DEF_TYPES[type] ? DEF_TYPES[type][1] : 'ยังไม่ระบุ'); }
function isCnf_(r) { var c = String(r[1]).trim().split(/\s+/); return c[0] !== 'TECO' && c[0] !== 'CRTD' && c.indexOf('CNF') >= 0; }
/* ใบที่สร้างก่อนปีงบปัจจุบัน = "ยกมา" แยกกลุ่ม ไม่นับสีเตือน/เป้า */
function fyOf_(d, s) { d = String(d).slice(0, 10); var y = +d.slice(0, 4), m = +d.slice(5, 7), st = Number(s.fyStart) || 1; return st > 1 && m >= st ? y + 1 : y; }
function isCarry_(r, s) { s = s || settings_(); return fyOf_(r[2], s) < fyOf_(today_(), s); }
function level_(r, s) { s = s || settings_(); if (!s.carryCount && isCarry_(r, s)) return 'carry'; if (state_(r[1]) === 'TECO') return 'teco'; var a = age_(r[2]), d = slaOf_(r[8], s); return a <= d * 0.7 ? 'g' : a <= d ? 'y' : a <= d * 2 ? 'o' : 'r'; }
function followStats_(office, rows) {
  var s = settings_(); rows = rows || payload_().rows.filter(function (r) { return r[7] === office; });
  var f = { g: 0, y: 0, o: 0, r: 0, cnf: 0, teco: 0, carry: 0, prog: 0, wcRed: {} };
  rows.forEach(function (r) { var l = level_(r, s); f[l]++; if (l === 'teco' || l === 'carry') return; f.prog++; if (isCnf_(r)) f.cnf++; if (l === 'r') f.wcRed[r[6]] = (f.wcRed[r[6]] || 0) + 1; });
  return f;
}
var SNAP_HEAD = ['date', 'office', 'prog', 'g', 'y', 'o', 'r', 'cnf', 'teco', 'wcRed'];
/* บันทึกตัวเลขของวันนี้ทุก กฟฟ. (เขียนทับถ้ามีแล้ว) — ใช้วาดกราฟเทียบเป้า */
function snapshot_() {
  var sh = sheet_('Snapshots', SNAP_HEAD), d = today_(), rows = payload_().rows, by = {};
  rows.forEach(function (r) { (by[r[7]] = by[r[7]] || []).push(r); });
  var dstr = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v); };
  var n = sh.getLastRow() - 1, keep = n > 0 ? sh.getRange(2, 1, n, SNAP_HEAD.length).getValues().filter(function (x) { return dstr(x[0]) !== d; }) : [];
  Object.keys(by).forEach(function (off) { var f = followStats_(off, by[off]); keep.push([d, off, f.prog, f.g, f.y, f.o, f.r, f.cnf, f.teco, JSON.stringify(f.wcRed)]); });
  keep = keep.map(function (x) { x[0] = dstr(x[0]); return x; });
  if (n > 0) sh.getRange(2, 1, n, SNAP_HEAD.length).clearContent();
  if (keep.length) { sh.getRange(2, 1, keep.length, 1).setNumberFormat('@'); sh.getRange(2, 1, keep.length, SNAP_HEAD.length).setValues(keep); }
  return keep.length;
}
function snaps_() {
  var sh = sheet_('Snapshots', SNAP_HEAD), n = sh.getLastRow() - 1; if (n <= 0) return [];
  return sh.getRange(2, 1, n, SNAP_HEAD.length).getValues().slice(-2400).map(function (x) {
    var w = {}; try { w = JSON.parse(x[9] || '{}'); } catch (e) {}
    return { d: x[0] instanceof Date ? Utilities.formatDate(x[0], TZ, 'yyyy-MM-dd') : String(x[0]), off: String(x[1]), prog: +x[2], g: +x[3], y: +x[4], o: +x[5], r: +x[6], cnf: +x[7], teco: +x[8], wc: w };
  });
}
/* อีเมลรายวัน (จ.–ศ.) — ฟรีผ่าน Gmail ของ Apps Script · force = ส่งทดสอบทันที */
function dailyMail_(force) {
  var s = settings_(); if (!force && !s.mailDaily) return { ok: false, skipped: 'off' };
  var dow = Number(Utilities.formatDate(new Date(), TZ, 'u')); if (!force && dow > 5) return { ok: false, skipped: 'weekend' };
  var lines = String(s.mailTo || '').split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean), sent = [];
  var rows = payload_().rows.filter(function (r) { return r[7] === s.office && state_(r[1]) !== 'TECO'; });
  lines.forEach(function (l) {
    var p = l.split('|'), to = p[0].trim(), who = (p[1] || 'ทั้งหมด').trim(); if (!/@/.test(to)) return;
    var owners = /ทั้งหมด|all/i.test(who) ? null : who.split(',').map(function (x) { return x.trim(); });
    var mine = rows.filter(function (r) { return !owners || owners.indexOf(ownerOf_(r[8], s)) >= 0; });
    MailApp.sendEmail({ to: to, name: 'ระบบสถานะใบสั่ง ' + OFFICES[s.office], subject: mailSubject_(mine, s), htmlBody: mailHtml_(mine, s, owners) });
    sent.push(to); log_('mail', to, 1, owners ? owners.join(',') : 'ทั้งหมด');
  });
  return sent.length ? { ok: true, sent: sent } : { error: 'ไม่มีอีเมลผู้รับ (ตั้งในหน้าอัปเดต)' };
}
function mailSubject_(rows, s) {
  var f = followStats_(null, rows);
  return 'ใบสั่งค้าง ' + OFFICES[s.office] + ' ' + Utilities.formatDate(new Date(), TZ, 'd/M') + ' · เกินกำหนด ' + fmt_(f.o + f.r) + ' · ปิดได้ทันที ' + fmt_(f.cnf);
}
function mailHtml_(rows, s, owners) {
  var url = 'https://aloofpea-aul.github.io/orders/', esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var groups = {}; rows.forEach(function (r) { var o = ownerOf_(r[8], s); (groups[o] = groups[o] || []).push(r); });
  var tot = followStats_(null, rows);
  var h = '<div style="font-family:Sarabun,Tahoma,sans-serif;color:#231F29;max-width:680px">' +
    '<h2 style="color:#74045F;margin:0 0 4px">ใบสั่งที่ต้องดำเนินการ · ' + OFFICES[s.office] + '</h2>' +
    '<div style="color:#5E5767;font-size:13px">' + Utilities.formatDate(new Date(), TZ, 'd/M/yyyy') + ' · ข้อมูล SAP ล่าสุด ' + String(props_().getProperty('LAST_IMPORT') || '').slice(0, 10) + (owners ? ' · ' + esc(owners.join(', ')) : ' · ทุกกลุ่ม') + ' · เป้า: เกินกำหนดเป็น 0 ภายใน ' + esc(s.target) + '</div>' +
    mailCharts_(rows, s, groups, tot);
  Object.keys(groups).sort(function (a, b) { return groups[b].length - groups[a].length; }).forEach(function (o) {
    var g = groups[o], f = followStats_(null, g), old = function (a, b) { return String(a[2]).localeCompare(String(b[2])); };
    var line = function (r) { var a = age_(r[2]), d = slaOf_(r[8], s); return '<tr><td style="padding:3px 6px;font-family:monospace">' + r[0] + '</td><td style="padding:3px 6px">' + r[8] + '</td><td style="padding:3px 6px">' + esc(String(r[13] && r[13] !== '-' ? r[13] : r[3]).slice(0, 45)) + '</td><td style="padding:3px 6px;text-align:right;white-space:nowrap">' + a + ' วัน' + (a > d ? ' <span style="color:#B91C1C">(เกิน ' + (a - d) + ')</span>' : ' (เหลือ ' + (d - a) + ')') + '</td></tr>'; };
    var tbl = function (title, list, color, max) { if (!list.length) return ''; return '<div style="margin:10px 0 2px;font-weight:700;color:' + color + '">' + title + ' ' + list.length + ' ใบ' + (list.length > max ? ' (แสดง ' + max + ' ใบเก่าสุด)' : '') + '</div><table style="border-collapse:collapse;font-size:13px;width:100%">' + list.slice(0, max).map(line).join('') + '</table>'; };
    var cnf = g.filter(isCnf_).sort(old), red = g.filter(function (r) { return level_(r, s) === 'r' && !isCnf_(r); }).sort(old), ora = g.filter(function (r) { return level_(r, s) === 'o' && !isCnf_(r); }).sort(old), yel = g.filter(function (r) { return level_(r, s) === 'y' && !isCnf_(r); }).sort(old);
    h += '<div style="border:1px solid #E5E0EA;border-radius:10px;padding:12px 14px;margin:14px 0">' +
      '<div style="font-size:16px;font-weight:700">' + esc(o) + ' <span style="font-weight:400;color:#5E5767;font-size:13px">· ' + g.length + ' ใบ · ' + Object.keys(g.reduce(function (m, r) { m[r[8]] = 1; return m; }, {})).join(', ') + '</span></div>' +
      stackBar_(f, 18) + '<div style="font-size:13px;margin-top:4px">🟢 ' + f.g + ' · 🟡 ' + f.y + ' · 🟠 ' + f.o + ' · 🔴 ' + f.r + ' · 🔵 ปิดได้ทันที ' + f.cnf + '</div>' +
      (cnf.length ? '<div style="margin:10px 0 2px;font-weight:700;color:#1D4ED8">🔵 ยืนยันแล้ว กด TECO ใน SAP ได้เลย ' + cnf.length + ' ใบ (คัดลอกไปวางได้)</div><div style="font-family:monospace;font-size:12.5px;background:#F1F5FF;border-radius:6px;padding:6px 8px;white-space:pre-wrap">' + cnf.slice(0, 300).map(function (r) { return r[0]; }).join('\n') + '</div>' : '') +
      tbl('🔴 เกิน 2 เท่าของกำหนด', red, '#B91C1C', 15) + tbl('🟠 เกินกำหนด', ora, '#C2410C', 10) + tbl('🟡 ใกล้ครบกำหนด', yel, '#92400E', 15) + '</div>';
  });
  return h + '<p><a href="' + url + '#track" style="background:#74045F;color:#fff;padding:8px 16px;border-radius:8px;text-decoration:none">เปิดหน้าติดตาม</a></p><p style="color:#8A8293;font-size:12px">ส่งอัตโนมัติ จ.–ศ. ' + s.sendHour + ':00 น. · แก้รายชื่อ/กำหนดวันได้ที่หน้า “อัปเดต / LINE” ของระบบ</p></div>';
}
/* ---------- กราฟในอีเมล (HTML ล้วน แสดงได้ทุกโปรแกรมอีเมล) ---------- */
var LV_COL = { g: '#2E7D32', y: '#D4A017', o: '#E07020', r: '#C62828', cnf: '#1D4ED8' };
function stackBar_(f, h) {
  var tot = f.g + f.y + f.o + f.r; if (!tot) return '';
  var cells = ['g', 'y', 'o', 'r'].filter(function (k) { return f[k]; }).map(function (k) {
    var w = f[k] / tot * 100;
    return '<td width="' + w.toFixed(1) + '%" style="background:' + LV_COL[k] + ';color:#fff;font-size:12px;font-weight:700;text-align:center;height:' + h + 'px;padding:0">' + (w >= 7 ? f[k] : '') + '</td>';
  }).join('');
  return '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-radius:6px;overflow:hidden;table-layout:fixed"><tr>' + cells + '</tr></table>';
}
function hbar_(label, v, max, color, note) {
  return '<tr><td style="font-size:13px;padding:3px 8px 3px 0;white-space:nowrap;width:1%">' + label + '</td><td style="padding:3px 0"><table width="100%" cellpadding="0" cellspacing="0"><tr><td width="' + Math.max(1, v / max * 100).toFixed(1) + '%" style="background:' + color + ';height:14px;border-radius:3px;font-size:0">&nbsp;</td><td style="font-size:12.5px;padding-left:6px;white-space:nowrap"><b>' + fmt_(v) + '</b>' + (note || '') + '</td></tr></table></td></tr>';
}
function mailCharts_(rows, s, groups, tot) {
  var over = tot.o + tot.r, tg = String(s.target || '2027-01-31'), left = Math.max(0, Math.ceil((new Date(tg + 'T23:59:59+07:00') - new Date()) / 864e5));
  var sn = snaps_().filter(function (x) { return x.off === s.office; }).sort(function (a, b) { return a.d.localeCompare(b.d); });
  var first = sn.length ? sn[0] : null, start = first ? first.o + first.r : over;
  var t0 = first ? new Date(first.d + 'T00:00:00+07:00').getTime() : Date.now(), t1 = new Date(tg + 'T00:00:00+07:00').getTime();
  var elapsed = Math.floor((new Date(today_() + 'T00:00:00+07:00').getTime() - t0) / 864e5) * 864e5;
  var expect = Math.max(0, Math.round(start * (1 - elapsed / Math.max(1, t1 - t0))));
  var done = Math.max(0, start - over), pct = start ? Math.min(100, done / start * 100) : 100;
  var onTrack = over <= expect, perDay = left ? Math.ceil(over / left) : over;
  var box = function (k, label, v, sub) { return '<td width="20%" style="padding:4px"><div style="border-top:5px solid ' + LV_COL[k] + ';background:#F7F5F9;border-radius:8px;padding:8px 6px;text-align:center"><div style="font-size:12px;color:#5E5767">' + label + '</div><div style="font-size:26px;font-weight:700;color:' + LV_COL[k] + ';line-height:1.2">' + fmt_(v) + '</div><div style="font-size:11px;color:#8A8293">' + sub + '</div></div></td>'; };
  var carryAll = payload_().rows.filter(function (r) { return r[7] === s.office && isCarry_(r, s); }).length;
  var h = (carryAll ? '<div style="margin:12px 0 0;padding:10px 12px;border-radius:8px;background:#FDECEA;color:#B71C1C;font-size:14px"><b>⚠️ งานค้างยกมาจากปีงบก่อน ' + fmt_(carryAll) + ' ใบ</b> — ไม่นับในตัวเลขด้านล่าง · ดูในหน้าติดตาม</div>' : '<div style="margin:12px 0 0;padding:8px 12px;border-radius:8px;background:#E8F5E9;color:#1B5E20;font-size:13.5px">✅ ไม่มีงานค้างยกมาจากปีงบก่อน</div>') + '<table width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0 4px"><tr>' +
    box('g', '🟢 ปกติ', tot.g, '&lt;70% ของกำหนด') + box('y', '🟡 ใกล้ครบ', tot.y, '70–100%') + box('o', '🟠 เกินกำหนด', tot.o, '≤ 2 เท่า') + box('r', '🔴 เกิน 2 เท่า', tot.r, 'เร่งด่วน') + box('cnf', '🔵 ปิดได้ทันที', tot.cnf, 'กด TECO ได้เลย') + '</tr></table>';
  h += '<div style="font-size:13px;color:#5E5767;margin:8px 0 3px">สัดส่วนใบสั่งระหว่างทำ ' + fmt_(tot.g + tot.y + tot.o + tot.r) + ' ใบ</div>' + stackBar_(tot, 26);
  // เป้า
  h += '<div style="margin:16px 0 4px;padding:12px 14px;border-radius:10px;background:' + (onTrack ? '#E8F5E9' : '#FDECEA') + '">' +
    '<div style="font-size:15px;font-weight:700;color:' + (onTrack ? '#1B5E20' : '#B71C1C') + '">' + (onTrack ? '✅ ตามเป้า' : '⚠️ ช้ากว่าเป้า ' + fmt_(over - expect) + ' ใบ') + '</div>' +
    '<div style="font-size:13.5px;margin:2px 0 8px">งานเกินกำหนด (🟠+🔴) ตอนนี้ <b>' + fmt_(over) + '</b> ใบ · เป้าวันนี้ไม่เกิน <b>' + fmt_(expect) + '</b> · เป้า 0 ภายใน ' + tg + ' (อีก ' + left + ' วัน → ต้องลดวันละ <b>' + perDay + '</b> ใบ)</div>' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:6px"><tr><td width="' + Math.max(pct, 0.5).toFixed(1) + '%" style="background:#2E7D32;height:16px;border-radius:6px 0 0 6px;font-size:0">&nbsp;</td><td style="font-size:0">&nbsp;</td></tr></table>' +
    '<div style="font-size:12px;color:#5E5767;margin-top:3px">ลดไปแล้ว ' + fmt_(done) + ' จาก ' + fmt_(start) + ' ใบ (' + Math.round(pct) + '%)' + (first ? ' นับตั้งแต่ ' + first.d : '') + '</div></div>';
  // แนวโน้ม 14 ครั้งล่าสุด
  var last = sn.slice(-14); if (!last.length || last[last.length - 1].d !== today_()) last.push({ d: today_(), o: tot.o, r: tot.r });
  if (last.length >= 2) {
    var mx = Math.max.apply(null, last.map(function (x) { return x.o + x.r; }).concat([1]));
    h += '<div style="font-size:13px;color:#5E5767;margin:14px 0 4px">แนวโน้มงานเกินกำหนด (ล่าสุด ' + last.length + ' วันที่บันทึก)</div><table cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed"><tr>' +
      last.map(function (x) { var v = x.o + x.r, hh = Math.max(2, Math.round(v / mx * 70)); return '<td valign="bottom" style="padding:0 2px;text-align:center;height:90px"><div style="font-size:10px;color:#5E5767">' + v + '</div><div style="background:#C62828;height:' + hh + 'px;border-radius:3px 3px 0 0;font-size:0">&nbsp;</div></td>'; }).join('') +
      '</tr><tr>' + last.map(function (x) { return '<td style="font-size:10px;color:#8A8293;text-align:center">' + x.d.slice(8) + '/' + Number(x.d.slice(5, 7)) + '</td>'; }).join('') + '</tr></table>';
  } else h += '<div style="font-size:12px;color:#8A8293;margin-top:10px">กราฟแนวโน้มจะขึ้นตั้งแต่พรุ่งนี้ (ระบบเริ่มบันทึกตัวเลขรายวันแล้ว)</div>';
  // รายกลุ่ม
  var gk = Object.keys(groups).sort(function (a, b) { return groups[b].length - groups[a].length; });
  if (gk.length > 1) {
    h += '<div style="font-size:13px;color:#5E5767;margin:16px 0 4px">แยกตามผู้รับผิดชอบ</div><table width="100%" cellpadding="0" cellspacing="0">';
    gk.forEach(function (o) { var f = followStats_(null, groups[o]); h += '<tr><td style="font-size:13px;padding:4px 8px 4px 0;white-space:nowrap;width:1%">' + o + '</td><td style="padding:4px 0">' + stackBar_(f, 16) + '</td><td style="font-size:12px;padding-left:6px;white-space:nowrap;width:1%">' + groups[o].length + ' ใบ</td></tr>'; });
    h += '</table>';
  }
  // ศูนย์งาน
  var wc = {}; rows.forEach(function (r) { if (level_(r, s) === 'r') wc[r[6]] = (wc[r[6]] || 0) + 1; });
  var wl = Object.keys(wc).sort(function (a, b) { return wc[b] - wc[a]; }).slice(0, 5);
  if (wl.length) {
    var base = sn.filter(function (x) { return x.d <= Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd'); }).pop();
    h += '<div style="font-size:13px;color:#5E5767;margin:16px 0 4px">ศูนย์งานที่ค้างเกิน 2 เท่ามากสุด</div><table width="100%" cellpadding="0" cellspacing="0">' +
      wl.map(function (w) { var dv = base && base.wc ? wc[w] - (base.wc[w] || 0) : null; return hbar_(w, wc[w], wc[wl[0]], '#C62828', dv === null ? '' : ' <span style="color:' + (dv > 0 ? '#C62828' : '#2E7D32') + '">' + (dv > 0 ? '▲' + dv : dv < 0 ? '▼' + (-dv) : '–') + '</span>'); }).join('') + '</table>';
  }
  return h + '<div style="border-top:1px solid #E5E0EA;margin:16px 0 0"></div>';
}
/* กด Run ฟังก์ชันนี้ใน Apps Script 1 ครั้งเพื่ออนุญาตการส่งอีเมล แล้วจะได้อีเมลทดสอบ */
function testMail() { Logger.log(JSON.stringify(dailyMail_(true))); snapshot_(); }
