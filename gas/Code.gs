/**
* ระบบติดตามแผนเงินบำรุง ปีงบประมาณ 2570 — โรงพยาบาลร้องกวาง
* งานยุทธศาสตร์บันทึกผลใช้จ่ายรายเดือน · ผอ./กกบ. ดู dashboard
* เวอร์ชัน v2.0 (29 พ.ย. 69) — งานยุทธศาสตร์ชี้แจงเหตุผลรายการผิดปกติรายเดือน (ชีต Reasons)
* v1.9 — ผู้ดูแลระบบแก้ไขกิจกรรม/นอกแผน/หน่วยงาน/ผู้ใช้ ได้ทุกอย่างผ่านเว็บ — หน้าเว็บอยู่บน GitHub Pages (repo PlanFinn70) ไฟล์นี้เป็น API
* เข้าใช้ด้วย Gmail + OTP (จำเครื่องได้ 30 วัน) · PIN 6 หลักใช้งานได้ครั้งละ 8 ชั่วโมง
* วิธีติดตั้ง: ดู README.md
*/
const APP_VERSION = 'v2.0';
const FY = 2570;
const SH = { plan: 'Plan', act: 'Actual', off: 'OffPlan', note: 'MonthNote', why: 'Reasons', log: 'Log', imp: 'นำเข้าแผน', unit: 'Units', user: 'Users' };
const MONTHS = ['ต.ค.', 'พ.ย.', 'ธ.ค.', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.'];
const PLAN_H = ['plan_id', 'หน่วยงาน', 'รหัสกิจกรรม', 'กิจกรรม', 'ประเภท', 'งบทั้งปี']
.concat(MONTHS.map(m => 'แผน ' + m)).concat(['ผู้รับผิดชอบ'])
.concat(MONTHS.map(m => 'แผนเดิม ' + m)).concat(['เหตุผลปรับแผน', 'ความสำคัญ']);
const UNIT_H = ['รหัสหน่วยงาน', 'ชื่อหน่วยงาน'];
const DEFAULT_UNITS = [["U01", "บริการทางการแพทย์"], ["U02", "งานห้องผ่าตัดและวิสัญญี"], ["U03", "งานอุบัติเหตุฉุกเฉิน"], ["U04", "งานผู้ป่วยนอก"], ["U06", "ห้องคลอด"], ["U07", "งานผู้ป่วยใน"], ["U08", "งานจ่ายกลาง"], ["U09", "งานควบคุมโรคติดต่อ"], ["U11", "งานทันตกรรม"], ["U12", "งานเภสัชกรรมและการคุ้มครองผู้บริโภค"], ["U13", "งานแพทย์แผนไทย"], ["U14", "งานชันสูตร"], ["U15", "งานรังสีการแพทย์"], ["U16", "งานโภชนาการ"], ["U17", "กลุ่มงานบริการด้านปฐมภูมิและองค์รวม"], ["U18", "งานสนับสนุนบริการปฐมภูมิ"], ["U19", "งานธุรการ/บริหาร"], ["U20", "งานการเงินและบัญชี"], ["U21", "ศูนย์เปล"], ["U22", "งานซ่อมบำรุง"], ["U23", "งานยานยนต์"], ["U24", "งานพัสดุ"], ["U25", "งานสารสนเทศ"], ["U26", "งานประกันสุขภาพ"], ["U27", "งานเวชระเบียน"], ["U28", "งานให้คำปรึกษาสุขภาพจิตและยาเสพติด"], ["U29", "งานไตเทียม"], ["U30", "งานคุณภาพ"], ["U31", "งานกายภาพบำบัด"], ["U32", "งานซักฟอก"], ["U32-2", "งบคปสอ."], ["R01", "กรรมการบริหาร"], ["R03", "กลุ่มการพยาบาล"], ["R04", "ทีมโรงพยาบาลส่งเสริมสุขภาพ (HPH)"], ["R05", "ทีมพัฒนาบุคลากร(HRD)"], ["R06", "ทีมบริหารความเสี่ยง(RM)"], ["R07", "ทีมสิ่งแวดล้อม อาชีวอนามัยและความปลอดภัย(ENV)"], ["R08", "ทีมสารสนเทศ(IM)"], ["R09", "ทีมควบคุมการติดเชื้อ( IC)"], ["R10", "ทีมพัฒนาคลีนิคบริการ(PCT)"], ["R11", "ทีมประสานงานคุณภาพ( Fa)"], ["U05", "งานผู้ป่วยนอก 2"], ["U10", "งานประชาสัมพันธ์และคัดกรอง"], ["U33", "สลายนิ่ว."], ["U34", "งบคปสอ."]];
/** รายการจ่ายเป็นก้อน — ต้องระบุเดือนเอง ไม่เฉลี่ยให้ */
const LUMPY = /ครุภัณฑ์|โครงการ|อบรม|ซ่อม|ก่อสร้าง|ปรับปรุง/;
const ACT_H = ['plan_id', 'เดือน(1-12)', 'ใช้จริง', 'สถานะ', 'หมายเหตุ', 'ผู้บันทึก', 'แก้ไขล่าสุด'];
const OFF_H = ['id', 'เดือน(1-12)', 'หน่วยงาน', 'รายการ', 'จำนวนเงิน', 'เหตุผล', 'ผู้บันทึก', 'บันทึกเมื่อ', 'สถานะ'];
const NOTE_H = ['เดือน(1-12)', 'ประเด็นเสนอ กกบ.', 'มติ/ข้อสั่งการ', 'ผู้บันทึก', 'แก้ไขล่าสุด'];
const WHY_H = ['เดือน(1-12)', 'plan_id', 'เหตุผลชี้แจง', 'ผู้บันทึก', 'แก้ไขล่าสุด'];
const LOG_H = ['เวลา', 'ผู้ใช้', 'การกระทำ', 'รายละเอียด', 'ผล'];
// คอลัมน์ 5 เดิมคือ pw_hash — v1.8 ใช้เป็น "token_ver" (เปลี่ยนค่า = ยกเลิกเครื่องที่จำไว้และ session ทั้งหมดของผู้ใช้นั้น)
const USER_H = ['username', 'ชื่อ', 'บทบาท', 'ผู้ดูแลระบบ', 'token_ver', 'salt', 'pin_hash', 'ใช้งาน', 'ต้องตั้ง PIN', 'PIN ผิดติดกัน', 'ล็อกถึง', 'เข้าใช้ล่าสุด'];
const ROLES = { strategy: 'งานยุทธศาสตร์และแผน', director: 'ผู้อำนวยการ' };
const SEC = {
  deviceDays: 30,   // จำเครื่องหลังยืนยัน OTP
  pinHours: 8,      // ใส่ PIN 1 ครั้ง ใช้งานได้ 8 ชั่วโมง
  otpMin: 10, otpTry: 5, otpPerHour: 5, otpGapSec: 45,
  freshMin: 15,     // ตั้ง/ลืม PIN ได้ภายใน 15 นาทีหลังยืนยัน OTP
  pinFail: 5        // PIN ผิดติดกัน 5 ครั้ง → ยกเลิกเครื่องที่จำไว้ ต้องยืนยัน OTP ใหม่
};
const IMP_H = ['หน่วยงาน', 'รหัสกิจกรรม', 'กิจกรรม', 'ประเภท', 'งบทั้งปี'].concat(MONTHS).concat(['ผู้รับผิดชอบ']);
/* ================= ติดตั้ง ================= */
function onOpen() {
SpreadsheetApp.getUi().createMenu('แผนเงินบำรุง 2570')
.addItem('1) ตั้งค่าครั้งแรก', 'setup')
.addItem('2) นำเข้าแผนจากชีต "นำเข้าแผน"', 'importPlan')
.addToUi();
}
function setup() {
const ss = SpreadsheetApp.getActiveSpreadsheet();
[[SH.plan, PLAN_H], [SH.act, ACT_H], [SH.off, OFF_H], [SH.note, NOTE_H], [SH.why, WHY_H], [SH.log, LOG_H], [SH.imp, IMP_H], [SH.unit, UNIT_H], [SH.user, USER_H]]
.forEach(([n, h]) => {
let s = ss.getSheetByName(n);
if (!s) s = ss.insertSheet(n);
if (s.getLastRow() === 0) { s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold'); s.setFrozenRows(1); }
});
const us = ss.getSheetByName(SH.unit);
if (us.getLastRow() < 2) us.getRange(2, 1, DEFAULT_UNITS.length, 2).setValues(DEFAULT_UNITS);
// บัญชีแรก = ผู้ดูแลระบบ (บัญชี Google ที่รัน setup) — เข้าเว็บด้วย Gmail นี้ รับ OTP แล้วตั้ง PIN เอง
const uS = ss.getSheetByName(SH.user);
key_(); // สร้างกุญแจเซ็น token
MailApp.getRemainingDailyQuota(); // ขอสิทธิ์ส่งอีเมล OTP
if (uS.getLastRow() < 2) {
const email = (Session.getEffectiveUser().getEmail() || 'admin').toLowerCase();
uS.appendRow([email, 'ผู้อำนวยการ', 'director', true, newVer_(), '', '', true, true, 0, '', '']);
uS.getRange('E:G').setNumberFormat('@');
uS.hideColumns(5, 3);
log_(email, 'สร้างบัญชีผู้ดูแลระบบ', '', 'ok');
try { SpreadsheetApp.getUi().alert('ตั้งค่าเรียบร้อย\n\nผู้ดูแลระบบ: ' + email + '\nเข้าเว็บ → ใส่ Gmail นี้ → รับ OTP ทางอีเมล → ตั้ง PIN 6 หลัก'); } catch (e) {}
} else { try { SpreadsheetApp.getUi().alert('ตั้งค่าเรียบร้อย'); } catch (e) {} }
}
/** นำเข้าแผน — วางข้อมูลในชีต "นำเข้าแผน" แล้วเรียกเมนู รองรับ 2 รูปแบบ
* ก. ส่งออกจากระบบแผนเงินบำรุง (ชีต Activities2570: unitCode, actCode, actName, category, priority, amount, m1..m12, keep, cfoDecision, cfoAmount)
* - เอาเฉพาะ keep = TRUE และ cfoDecision = อนุมัติ / ปรับลด (ไม่อนุมัติ และ ถ้ามีงบ ไม่นำเข้า — ถ้าใช้จริงให้บันทึกเป็นนอกแผน)
* - วงเงิน = cfoAmount (ถ้าปรับลด ระบบย่อแผนรายเดือนตามสัดส่วนให้)
* ข. แบบตาราง: หน่วยงาน | รหัสกิจกรรม | กิจกรรม | ประเภท | งบทั้งปี | ต.ค.…ก.ย. | ผู้รับผิดชอบ
* - ไม่มีแผนรายเดือน: รายการต่อเนื่อง → เฉลี่ย 12 เดือน · รายการก้อน (LUMPY) → ไม่เฉลี่ย แจ้งให้ระบุเดือน
* - แผนที่นำเข้าเป็น "แผนเดิม" สำหรับเทียบ การนำเข้าซ้ำจะตั้งแผนเดิมใหม่ ผลใช้จริงที่บันทึกแล้วไม่หาย */
/** เมนูใน Google Sheet (สำหรับเจ้าของไฟล์) — งานยุทธศาสตร์ใช้เมนู "นำเข้าไฟล์" ในเว็บแอปแทน */
function importPlan() {
const all = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.imp).getDataRange().getValues();
SpreadsheetApp.getUi().alert(importRows_(all, Session.getActiveUser().getEmail() || 'sheet'));
}
function importRows_(all, who) {
const ss = SpreadsheetApp.getActiveSpreadsheet(), ps = ss.getSheetByName(SH.plan);
const h = all[0].map(x => String(x).trim()), body = all.slice(1);
const warn = [], need = [], skip = {};
let items = [];
if (h.indexOf('unitCode') >= 0 && h.indexOf('m1') >= 0) {
const c = k => h.indexOf(k);
body.forEach(r => {
const code = String(r[c('actCode')] || '').trim(); if (!code) return;
if (c('keep') >= 0 && String(r[c('keep')]).toUpperCase() !== 'TRUE') { skip['ลบออก (keep=FALSE)'] = (skip['ลบออก (keep=FALSE)'] || 0) + 1; return; }
const dec = c('cfoDecision') >= 0 ? String(r[c('cfoDecision')]).trim() : 'อนุมัติ';
if (dec !== 'อนุมัติ' && dec !== 'ปรับลด') { const k = dec || 'ยังไม่พิจารณา'; skip[k] = (skip[k] || 0) + 1; return; }
const amt = num(r[c('amount')]), cfo = c('cfoAmount') >= 0 && String(r[c('cfoAmount')]) !== '' ? num(r[c('cfoAmount')]) : amt;
let m = []; for (let i = 1; i <= 12; i++) m.push(num(r[c('m' + i)]));
const sm = m.reduce((x, y) => x + y, 0);
if (sm > 0 && Math.abs(sm - cfo) > 1) m = scale_(m, cfo);
items.push({ dept: String(r[c('unitCode')]).trim(), code, name: String(r[c('actName')]).trim(), type: String(r[c('category')] || '').trim(),
budget: cfo, m, owner: '', prio: c('priority') >= 0 ? String(r[c('priority')]).trim() : '' });
});
} else {
items = body.filter(r => String(r[0]).trim() && String(r[2]).trim()).map((r, k) => ({
dept: String(r[0]).trim(), code: String(r[1]).trim() || ('A' + (k + 1)), name: String(r[2]).trim(), type: String(r[3]).trim(),
budget: num(r[4]), m: r.slice(5, 17).map(num), owner: String(r[17] || '').trim(), prio: '' }));
}
const cur = ps.getDataRange().getValues(), idx = {}; let maxN = 0;
cur.slice(1).forEach((r, i) => { idx[r[1] + '|' + r[2]] = i + 2; const n = +String(r[0]).replace(/\D/g, ''); if (n > maxN) maxN = n; });
let added = 0, updated = 0; const newRows = [];
items.forEach(it => {
it.type = it.type || 'อื่น ๆ';
let m = it.m; const sm = m.reduce((a, b) => a + b, 0);
if (sm === 0 && it.budget > 0 && LUMPY.test(it.type + ' ' + it.name)) need.push(it.dept + ' / ' + it.name);
else if (sm === 0 && it.budget > 0) { const e = Math.floor(it.budget / 12); m = m.map((_, i) => i === 11 ? it.budget - e * 11 : e); }
else if (Math.abs(sm - it.budget) > 1) warn.push(it.dept + ' / ' + it.name + ': แผนรายเดือนรวม ' + sm + ' ≠ งบ ' + it.budget);
const tail = [it.dept, it.code, it.name, it.type, it.budget].concat(m).concat([it.owner]).concat(m).concat(['', it.prio]);
const key = it.dept + '|' + it.code;
if (idx[key]) { ps.getRange(idx[key], 2, 1, tail.length).setValues([tail]); updated++; }
else { maxN++; newRows.push(['P' + ('000' + maxN).slice(-4)].concat(tail)); idx[key] = -1; added++; }
});
if (newRows.length) ps.getRange(ps.getLastRow() + 1, 1, newRows.length, newRows[0].length).setValues(newRows);
// เพิ่มรหัสหน่วยงานที่ยังไม่มีในชีต Units (ให้เติมชื่อเอง)
const us = ss.getSheetByName(SH.unit), have = {};
if (us) {
us.getDataRange().getValues().slice(1).forEach(r => have[String(r[0]).trim()] = 1);
const add = [...new Set(items.map(x => x.dept))].filter(d => !have[d]).sort().map(d => [d, '']);
if (add.length) us.getRange(us.getLastRow() + 1, 1, add.length, 2).setValues(add);
}
const total = items.reduce((a, b) => a + b.budget, 0);
log_(who, 'นำเข้าแผน', 'เพิ่ม ' + added + ' แก้ ' + updated + ' รวม ' + total, 'ok');
const sk = Object.keys(skip).map(k => k + ' ' + skip[k]).join(', ');
return ('นำเข้าแล้ว ' + items.length + ' กิจกรรม (เพิ่ม ' + added + ' · อัปเดต ' + updated + ')\nวงเงินรวม ' + total.toLocaleString() + ' บาท' +
(sk ? '\nไม่นำเข้า: ' + sk : '') +
(need.length ? '\n\nรายการก้อนที่ยังไม่ระบุเดือน ' + need.length + ' รายการ (ระบุในหน้า "บันทึกผลรายเดือน" › ปรับเดือน):\n' + need.slice(0, 15).join('\n') : '') +
(warn.length ? '\n\nตรวจสอบ:\n' + warn.slice(0, 15).join('\n') : '') +
(us && us.getDataRange().getValues().slice(1).some(r => r[0] && !r[1]) ? '\n\nมีรหัสหน่วยงานที่ยังไม่มีชื่อ — เติมได้ที่ ตั้งค่า › หน่วยงาน' : ''));
}
/** ย่อ/ขยายแผนรายเดือนตามสัดส่วนให้รวมเท่ากับ total (เศษไปเดือนสุดท้ายที่มีแผน) */
function scale_(m, total) {
const s = m.reduce((a, b) => a + b, 0); if (!s) return m;
const out = m.map(v => Math.round(v * total / s));
let last = 11; while (last > 0 && !out[last]) last--;
out[last] += total - out.reduce((a, b) => a + b, 0);
return out;
}
/** รันครั้งเดียวในหน้า Apps Script เพื่ออนุญาตสิทธิ์ส่งอีเมล OTP (แล้ว Deploy → New version) */
function authorizeMail() { Logger.log('ส่ง OTP ได้วันนี้อีก ' + MailApp.getRemainingDailyQuota() + ' ฉบับ'); }
/* ================= Web API (หน้าเว็บอยู่บน GitHub Pages) ================= */
function doGet() {
return json_({ ok: true, app: 'planfinn70-api', version: APP_VERSION });
}
/** หน้าเว็บส่ง POST {fn, args} — เรียกได้เฉพาะฟังก์ชันในรายการนี้ */
function doPost(e) {
const API = {
ping: () => ({ version: APP_VERSION }),
requestOtp, verifyOtp, pinLogin, setMyPin,
logout, lockNow, changePin, revokeAll,
listUsers, saveUser, resetUser, getLog,
importFile, listUnits, saveUnit, logPrint,
getData, saveMonth, savePlanMonths, savePlanPatterns, addOff, voidOff, saveNote, saveReasons,
savePlanItem, deletePlanItem, saveOff, deleteUnit, deleteUser
};
try {
const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
const f = API[req.fn];
if (!f) throw new Error('ไม่รู้จักคำสั่ง ' + req.fn);
return json_({ ok: true, data: f.apply(null, Array.isArray(req.args) ? req.args : []) });
} catch (err) {
return json_({ ok: false, error: String((err && err.message) || err) });
}
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* ================= ความปลอดภัย: Gmail + OTP · จำเครื่อง 30 วัน · PIN 8 ชั่วโมง =================
* 1) ใส่ Gmail → ระบบส่ง OTP 6 หลักทางอีเมล (อายุ 10 นาที ผิดได้ 5 ครั้ง)
* 2) ยืนยัน OTP → ได้ "device token" (เลือกจำเครื่อง = 30 วัน, ไม่จำ = 15 นาที)
* 3) ใส่ PIN → ได้ "session token" ใช้งานได้ 8 ชั่วโมง ครบแล้วใส่ PIN ใหม่ (ไม่ต้อง OTP จนกว่าครบ 30 วัน)
* token เซ็นด้วย HMAC-SHA256 กุญแจเก็บใน Script Properties — admin รีเซ็ต = เปลี่ยน token_ver ทำให้ token เดิมใช้ไม่ได้ */
function hash_(v, salt) {
let h = salt + '|' + v;
for (let i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
return h;
}
function sha_(v) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(v), Utilities.Charset.UTF_8)); }
function newVer_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function key_() {
const p = PropertiesService.getScriptProperties();
let k = p.getProperty('TOKEN_KEY');
if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('TOKEN_KEY', k); }
return k;
}
function sign_(o) {
const b = Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8);
return b + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(b, key_()));
}
/** คืน payload ถ้าลายเซ็นถูกและชนิดตรง (ยังไม่ตรวจวันหมดอายุ) */
function unsign_(t, kind) {
const p = String(t || '').split('.');
if (p.length !== 2) return null;
if (Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(p[0], key_())) !== p[1]) return null;
try { const o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString('UTF-8')); return o && o.k === kind ? o : null; } catch (e) { return null; }
}
const cache_ = () => CacheService.getScriptCache();
function users_() {
let raw = cache_().get('users');
let rows;
if (raw) rows = JSON.parse(raw);
else {
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.user);
rows = s.getDataRange().getValues().slice(1).map(r => r.map(v => v instanceof Date ? v.toISOString() : v));
try { cache_().put('users', JSON.stringify(rows), 120); } catch (e) {}
}
return rows.map((r, i) => ({ row: i + 2, u: String(r[0]).trim().toLowerCase(), name: String(r[1]), role: String(r[2]),
admin: String(r[2]) === 'director' || r[3] === true || String(r[3]).toUpperCase() === 'TRUE', ver: String(r[4] || ''), salt: String(r[5] || ''), pin: String(r[6] || ''),
active: r[7] === true || String(r[7]).toUpperCase() === 'TRUE', must: r[8] === true || String(r[8]).toUpperCase() === 'TRUE',
fail: +r[9] || 0, lock: r[10] ? new Date(r[10]) : null, last: r[11] }));
}
function user_(u) { u = String(u || '').trim().toLowerCase(); return users_().find(r => r.u === u) || null; }
function setUser_(row, col, v) { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.user).getRange(row, col).setValue(v); cache_().remove('users'); }
function setUserCols_(row, col, vals) { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.user).getRange(row, col, 1, vals.length).setValues([vals]); cache_().remove('users'); }
const validEmail_ = u => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u);
const okPin_ = p => /^\d{6}$/.test(p) && !/^(\d)\1{5}$|^123456$|^654321$/.test(p);
/* ----- ขั้นที่ 1: ขอ OTP ----- */
function requestOtp(email) {
const u = String(email || '').trim().toLowerCase();
if (!validEmail_(u)) throw new Error('กรุณาใส่ Gmail ให้ถูกต้อง');
const c = cache_(), res = { msg: 'ถ้าอีเมลนี้มีสิทธิ์ใช้งาน ระบบได้ส่งรหัส OTP ไปแล้ว (อายุ ' + SEC.otpMin + ' นาที) — ตรวจกล่องจดหมายและโฟลเดอร์สแปม', minutes: SEC.otpMin };
if (c.get('otpw_' + u)) throw new Error('เพิ่งส่งรหัสไป กรุณารอสักครู่แล้วลองใหม่');
const n = +(c.get('otpn_' + u) || 0);
if (n >= SEC.otpPerHour) { log_(u, 'ขอ OTP', 'เกิน ' + SEC.otpPerHour + ' ครั้ง/ชม.', 'lock'); throw new Error('ขอรหัสบ่อยเกินไป กรุณารอ 1 ชั่วโมง'); }
c.put('otpw_' + u, '1', SEC.otpGapSec); c.put('otpn_' + u, String(n + 1), 3600);
const x = user_(u);
if (!x || !x.active) { log_(u, 'ขอ OTP', 'ไม่พบผู้ใช้/ถูกระงับ', 'fail'); Utilities.sleep(600); return res; }
if (x.lock && x.lock > new Date()) throw new Error('บัญชีถูกล็อกชั่วคราว ลองใหม่หลัง ' + Utilities.formatDate(x.lock, 'Asia/Bangkok', 'HH:mm') + ' น.');
const code = String(Math.floor(100000 + Math.random() * 900000));
c.put('otp_' + u, JSON.stringify({ h: sha_(u + '|' + code), n: 0 }), SEC.otpMin * 60);
MailApp.sendEmail({
to: u, name: 'แผนเงินบำรุง 2570 รพ.ร้องกวาง',
subject: 'รหัส OTP เข้าระบบติดตามแผนเงินบำรุง 2570: ' + code,
htmlBody: '<div style="font-family:Sarabun,Tahoma,sans-serif;font-size:15px">รหัส OTP สำหรับเข้าระบบติดตามแผนเงินบำรุง ปีงบประมาณ 2570 โรงพยาบาลร้องกวาง' +
'<div style="font-size:30px;font-weight:700;letter-spacing:6px;color:#123f7e;margin:14px 0">' + code + '</div>' +
'รหัสใช้ได้ ' + SEC.otpMin + ' นาที · ห้ามบอกรหัสนี้แก่ผู้อื่น — หากไม่ได้ขอรหัสนี้ ไม่ต้องดำเนินการใด ๆ</div>'
});
log_(u, 'ขอ OTP', '', 'ok');
return res;
}
/* ----- ขั้นที่ 2: ยืนยัน OTP → device token ----- */
function verifyOtp(email, code, remember) {
const u = String(email || '').trim().toLowerCase(), c = cache_();
const raw = c.get('otp_' + u);
if (!raw) throw new Error('รหัสหมดอายุหรือยังไม่ได้ขอรหัส กรุณาขอรหัสใหม่');
const o = JSON.parse(raw);
if (sha_(u + '|' + String(code || '').trim()) !== o.h) {
o.n++;
if (o.n >= SEC.otpTry) { c.remove('otp_' + u); log_(u, 'ยืนยัน OTP', 'ผิด ' + o.n + ' ครั้ง', 'lock'); throw new Error('ใส่รหัสผิด ' + o.n + ' ครั้ง กรุณาขอรหัสใหม่'); }
c.put('otp_' + u, JSON.stringify(o), SEC.otpMin * 60); log_(u, 'ยืนยัน OTP', 'รหัสผิด (' + o.n + '/' + SEC.otpTry + ')', 'fail');
throw new Error('รหัสไม่ถูกต้อง (เหลือ ' + (SEC.otpTry - o.n) + ' ครั้ง)');
}
c.remove('otp_' + u);
const x = user_(u);
if (!x || !x.active) throw new Error('บัญชีนี้ไม่มีสิทธิ์ใช้งาน');
let ver = x.ver;
if (!ver) { ver = newVer_(); setUser_(x.row, 5, ver); }
const now = Date.now(), exp = now + (remember ? SEC.deviceDays * 86400000 : SEC.freshMin * 60000);
setUser_(x.row, 12, new Date());
log_(u, 'ยืนยัน OTP', remember ? 'จำเครื่อง ' + SEC.deviceDays + ' วัน' : 'ไม่จำเครื่อง', 'ok');
return { dev: sign_({ k: 'd', u, v: ver, e: exp, o: now }), exp, u, name: x.name, needPin: !x.pin || x.must };
}
function dev_(dev) {
const o = unsign_(dev, 'd');
if (!o || !(o.e > Date.now())) throw new Error('SESSION: กรุณายืนยันตัวตนด้วย OTP ใหม่');
const x = user_(o.u);
if (!x || !x.active || x.ver !== o.v) throw new Error('SESSION: สิทธิ์ของเครื่องนี้ถูกยกเลิก กรุณายืนยันตัวตนด้วย OTP ใหม่');
return { o, x };
}
function issueSess_(x) {
const exp = Date.now() + SEC.pinHours * 3600000;
cleanRevoked_();
return { token: sign_({ k: 's', u: x.u, v: x.ver, sid: Utilities.getUuid().slice(0, 12), e: exp }), exp, u: x.u, name: x.name, role: x.role, admin: x.admin, hours: SEC.pinHours };
}
/** PIN ผิด: นับต่อผู้ใช้ ครบกำหนด → ยกเลิกเครื่องที่จำไว้ทั้งหมด */
function pinFail_(x, where) {
const f = x.fail + 1;
if (f >= SEC.pinFail) {
setUserCols_(x.row, 9, [x.must, 0]); setUser_(x.row, 5, newVer_());
log_(x.u, where, 'PIN ผิด ' + f + ' ครั้ง → ยกเลิกเครื่อง ต้องยืนยัน OTP ใหม่', 'lock');
throw new Error('SESSION: PIN ผิด ' + f + ' ครั้ง กรุณายืนยันตัวตนด้วย OTP ใหม่');
}
setUser_(x.row, 10, f); log_(x.u, where, 'PIN ผิด (' + f + '/' + SEC.pinFail + ')', 'fail'); Utilities.sleep(500);
throw new Error('PIN ไม่ถูกต้อง (เหลือ ' + (SEC.pinFail - f) + ' ครั้ง)');
}
/* ----- ขั้นที่ 3: ใส่ PIN → session 8 ชั่วโมง ----- */
function pinLogin(dev, pin) {
const { x } = dev_(dev);
if (!x.pin || x.must) throw new Error('NEEDPIN: กรุณายืนยัน OTP เพื่อตั้ง PIN');
if (hash_(String(pin || ''), x.salt + 'pin') !== x.pin) pinFail_(x, 'เข้าใช้ด้วย PIN');
if (x.fail) setUser_(x.row, 10, 0);
log_(x.u, 'เข้าใช้ด้วย PIN', SEC.pinHours + ' ชั่วโมง', 'ok');
return issueSess_(x);
}
/** ตั้ง PIN ครั้งแรก / ลืม PIN — ทำได้ภายใน 15 นาทีหลังยืนยัน OTP */
function setMyPin(dev, pin) {
const { o, x } = dev_(dev);
if (!(Date.now() - (o.o || 0) < SEC.freshMin * 60000)) throw new Error('NEEDOTP: กรุณายืนยัน OTP ใหม่ก่อนตั้ง PIN');
pin = String(pin || '');
if (!/^\d{6}$/.test(pin)) throw new Error('PIN ต้องเป็นตัวเลข 6 หลัก');
if (!okPin_(pin)) throw new Error('PIN ง่ายเกินไป');
const salt = Utilities.getUuid();
setUserCols_(x.row, 6, [salt, hash_(pin, salt + 'pin'), x.active, false, 0, '']);
log_(x.u, 'ตั้ง PIN', x.pin ? 'ลืม PIN (ยืนยัน OTP)' : 'ครั้งแรก', 'ok');
return issueSess_(user_(x.u));
}
function revoked_(sid) { return !!PropertiesService.getScriptProperties().getProperty('rv_' + sid); }
function cleanRevoked_() {
const p = PropertiesService.getScriptProperties(), all = p.getProperties(), now = Date.now();
Object.keys(all).forEach(k => { if (k.indexOf('rv_') === 0 && +all[k] < now) p.deleteProperty(k); });
}
/** ตรวจ session ทุกคำขอ: ครบ 8 ชม./ล็อกหน้าจอ → LOCKED (ใส่ PIN) · token ใช้ไม่ได้ → SESSION */
function sess_(t) {
const o = unsign_(t, 's');
if (!o) throw new Error('SESSION: กรุณาเข้าสู่ระบบใหม่');
const x = user_(o.u);
if (!x || !x.active || x.ver !== o.v) throw new Error('SESSION: สิทธิ์ถูกยกเลิก กรุณาเข้าสู่ระบบใหม่');
if (!(o.e > Date.now())) throw new Error('LOCKED: ครบ ' + SEC.pinHours + ' ชั่วโมง กรุณาใส่ PIN');
if (revoked_(o.sid)) throw new Error('LOCKED: หน้าจอถูกล็อก กรุณาใส่ PIN');
return { u: x.u, name: x.name, role: x.role, admin: x.admin, sid: o.sid, e: o.e, row: x.row };
}
function need_(t, what) {
const s = sess_(t);
if (what === 'write' && s.role !== 'strategy' && s.role !== 'director') throw new Error('การแก้ไขข้อมูลทำได้เฉพาะงานยุทธศาสตร์และผู้อำนวยการ');
if (what === 'admin' && !s.admin) throw new Error('เฉพาะผู้ดูแลระบบ');
return s;
}
/** ยืนยันรายการสำคัญด้วย PIN */
function checkPin_(t, s, pin) {
const x = user_(s.u);
if (x && hash_(String(pin || ''), x.salt + 'pin') === x.pin) { if (x.fail) setUser_(x.row, 10, 0); return true; }
pinFail_(x, 'ยืนยันด้วย PIN');
}
function endSess_(t, what) {
const o = unsign_(t, 's'); if (!o) return true;
if (o.e > Date.now()) PropertiesService.getScriptProperties().setProperty('rv_' + o.sid, String(o.e));
log_(o.u, what, '', 'ok'); return true;
}
function logout(t) { return endSess_(t, 'ออกจากระบบ'); }
function lockNow(t) { return endSess_(t, 'ล็อกหน้าจอ'); }
/** เปลี่ยน PIN ของตัวเอง */
function changePin(t, oldPin, newPin) {
const s = sess_(t), x = user_(s.u);
if (hash_(String(oldPin || ''), x.salt + 'pin') !== x.pin) pinFail_(x, 'เปลี่ยน PIN');
newPin = String(newPin || '');
if (!/^\d{6}$/.test(newPin)) throw new Error('PIN ต้องเป็นตัวเลข 6 หลัก');
if (!okPin_(newPin)) throw new Error('PIN ง่ายเกินไป');
if (newPin === oldPin) throw new Error('PIN ใหม่ต้องไม่ซ้ำ PIN เดิม');
const salt = Utilities.getUuid();
setUserCols_(x.row, 6, [salt, hash_(newPin, salt + 'pin')]); setUser_(x.row, 10, 0);
log_(s.u, 'เปลี่ยน PIN', '', 'ok');
return true;
}
/** ออกจากระบบทุกเครื่อง (ยกเลิกเครื่องที่จำไว้ทั้งหมดของตัวเอง) */
function revokeAll(t) { const s = sess_(t); setUser_(s.row, 5, newVer_()); log_(s.u, 'ออกจากระบบทุกเครื่อง', '', 'ok'); return true; }
/* ----- ผู้ดูแลระบบ: จัดการผู้ใช้และดู log ----- */
function listUsers(t) { need_(t, 'admin'); return users_().map(x => ({ u: x.u, name: x.name, role: x.role, admin: x.admin, active: x.active, must: x.must || !x.pin, locked: !!(x.lock && x.lock > new Date()), last: x.last ? new Date(x.last).toISOString() : '' })); }
/** เพิ่ม/แก้ผู้ใช้ — ผู้ใช้ใหม่เข้าเว็บด้วย Gmail รับ OTP แล้วตั้ง PIN เอง · ต้องยืนยันด้วย PIN ของผู้ดูแล */
function saveUser(t, o, pin) {
const s = need_(t, 'admin'); checkPin_(t, s, pin);
const u = String(o.u || '').trim().toLowerCase();
if (!validEmail_(u)) throw new Error('username ต้องเป็นอีเมล (Gmail)');
if (!ROLES[o.role]) throw new Error('บทบาทไม่ถูกต้อง');
const x = user_(u);
if (x) {
if (x.u === s.u && (!o.active || (!o.admin && o.role !== 'director'))) throw new Error('ไม่สามารถถอดสิทธิ์หรือระงับบัญชีตัวเอง');
setUserCols_(x.row, 2, [String(o.name || '').slice(0, 80), o.role, !!o.admin]);
setUser_(x.row, 8, !!o.active);
if (!o.active) setUser_(x.row, 5, newVer_()); // ระงับ = ตัดทุก session ทันที
log_(s.u, 'แก้ไขผู้ใช้', u + ' ' + o.role + (o.admin ? ' admin' : '') + (o.active ? '' : ' (ระงับ)'), 'ok');
return { ok: true };
}
SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.user).appendRow([u, String(o.name || '').slice(0, 80), o.role, !!o.admin, newVer_(), '', '', true, true, 0, '', '']);
cache_().remove('users');
log_(s.u, 'เพิ่มผู้ใช้', u + ' ' + o.role, 'ok');
return { ok: true, added: u };
}
/** รีเซ็ต PIN + ยกเลิกเครื่องที่จำไว้ + ปลดล็อก — ผู้ใช้ต้องยืนยัน OTP แล้วตั้ง PIN ใหม่ */
function resetUser(t, username, pin) {
const s = need_(t, 'admin'); checkPin_(t, s, pin);
const x = user_(username); if (!x) throw new Error('ไม่พบผู้ใช้');
setUserCols_(x.row, 5, [newVer_(), '', '', x.active, true, 0, '']);
log_(s.u, 'รีเซ็ต PIN ผู้ใช้', x.u, 'ok');
return { u: x.u };
}
function getLog(t, limit) {
need_(t, 'admin');
const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.log), n = sh.getLastRow() - 1;
if (n < 1) return [];
const k = Math.min(n, Math.max(50, Math.min(+limit || 500, 3000)));
return sh.getRange(sh.getLastRow() - k + 1, 1, k, 5).getValues().reverse()
.map(r => ({ at: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), u: String(r[1]), a: String(r[2]), d: String(r[3]), r: String(r[4] || '') }));
}
/* ----- นำเข้าไฟล์ผ่านเว็บ (งานยุทธศาสตร์ไม่ต้องเข้า Google Sheet) ----- */
/** rows = ตาราง 2 มิติจากไฟล์ CSV ที่อ่านในเบราว์เซอร์ · รองรับ Activities2570 / Units / แบบตาราง */
function importFile(t, rows, fname, pin) {
const me = need_(t, 'write'); checkPin_(t, me, pin);
if (!Array.isArray(rows) || rows.length < 2) throw new Error('ไฟล์ว่างหรืออ่านไม่ได้');
if (rows.length > 5000) throw new Error('ไฟล์ใหญ่เกิน 5,000 แถว');
const h = rows[0].map(x => String(x).trim());
const lock = LockService.getScriptLock(); lock.waitLock(30000);
try {
if (h.indexOf('unitCode') >= 0 && h.indexOf('unitName') >= 0 && h.indexOf('actCode') < 0) {
const c = h.indexOf('unitCode'), n = h.indexOf('unitName'); let k = 0;
rows.slice(1).forEach(r => { if (String(r[c] || '').trim()) { upsertUnit_(String(r[c]).trim(), String(r[n] || '').trim()); k++; } });
log_(me.u, 'นำเข้ารายชื่อหน่วยงาน', (fname || '') + ' ' + k + ' หน่วย', 'ok');
return 'นำเข้ารายชื่อหน่วยงาน ' + k + ' หน่วยแล้ว';
}
// ไฟล์ผลใช้จ่ายจริงรายเดือน (รูปแบบชีต "งบปี2570": รหัสกิจกรรม | หน่วยงาน | กิจกรรม | งบประมาณปี 70 | … | ต.ค. … ก.ย)
const hi = rows.slice(0, 6).findIndex(r => r.map(x => String(x).trim()).indexOf('รหัสกิจกรรม') >= 0 && r.map(x => String(x).trim()).indexOf('ต.ค.') >= 0);
if (hi >= 0) return importActuals_(rows, hi, me, fname);
const w = Math.max.apply(null, rows.map(r => r.length));
const imp = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.imp);
imp.clearContents(); // เก็บสำเนาไฟล์ล่าสุดไว้ตรวจสอบย้อนหลัง
imp.getRange(1, 1, rows.length, w).setValues(rows.map(r => { const x = r.map(v => String(v)); while (x.length < w) x.push(''); return x; }));
return importRows_(imp.getDataRange().getValues(), me.u + ' (' + (fname || 'ไฟล์') + ')');
} finally { lock.releaseLock(); }
}
/** นำเข้าผลใช้จ่ายจริง: ช่องเดือนที่มีตัวเลขจะเขียนทับยอดใช้จริงของเดือนนั้น ช่องว่างไม่แตะ */
function importActuals_(rows, hi, me, fname) {
const h = rows[hi].map(x => String(x).trim()), cCode = h.indexOf('รหัสกิจกรรม');
const mcol = MONTHS.map(m => { let i = h.indexOf(m); if (i < 0) i = h.indexOf(m.replace(/\.$/, '')); return i; });
const ss = SpreadsheetApp.getActiveSpreadsheet();
const idOf = {}; rows_(ss, SH.plan).forEach(r => { if (r[0]) idOf[String(r[2]).trim()] = String(r[0]); });
const s = ss.getSheetByName(SH.act), data = s.getDataRange().getValues(), map = {};
data.slice(1).forEach((r, i) => { map[r[0] + '|' + r[1]] = i + 2; });
const now = new Date(), app = [], miss = {}; let n = 0, upd = 0; const perMo = {};
rows.slice(hi + 1).forEach(r => {
const code = String(r[cCode] || '').trim(); if (!code) return;
mcol.forEach((c, k) => {
if (c < 0) return; const raw = String(r[c] == null ? '' : r[c]).trim(); if (raw === '' || raw === '-') return;
if (!/^-?[\d,]+(\.\d+)?$/.test(raw.replace(/\s/g, ''))) return; // ข้ามข้อความ เช่น หมายเหตุ
const v = num(raw);
const id = idOf[code]; if (!id) { miss[code] = 1; return; }
const mo = k + 1, at = map[id + '|' + mo];
if (at) { s.getRange(at, 3).setValue(v); s.getRange(at, 6, 1, 2).setValues([[me.u, now]]); upd++; }
else { app.push([id, mo, v, v > 0 ? 'ดำเนินการแล้ว' : '', 'นำเข้าจากไฟล์', me.u, now]); map[id + '|' + mo] = -1; }
n++; perMo[mo] = (perMo[mo] || 0) + v;
});
});
if (app.length) s.getRange(s.getLastRow() + 1, 1, app.length, app[0].length).setValues(app);
const sm = Object.keys(perMo).map(k => MONTHS[k - 1] + ' ' + Math.round(perMo[k]).toLocaleString()).join(', ');
log_(me.u, 'นำเข้าผลใช้จ่ายจริง', (fname || '') + ' ' + n + ' ช่อง · ' + sm, 'ok');
const ms = Object.keys(miss);
return 'นำเข้าผลใช้จ่ายจริง ' + n + ' รายการ (ใหม่ ' + app.length + ' · เขียนทับ ' + upd + ')' + (sm ? '\nยอดรวม: ' + sm + ' บาท' : '\nไม่พบตัวเลขในช่องเดือน') +
(ms.length ? '\n\nรหัสกิจกรรมที่ไม่พบในแผน ' + ms.length + ' รายการ: ' + ms.slice(0, 20).join(', ') : '');
}
function upsertUnit_(code, name) {
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.unit), d = s.getDataRange().getValues();
for (let i = 1; i < d.length; i++) if (String(d[i][0]).trim() === code) { if (name) s.getRange(i + 1, 2).setValue(name); return; }
s.appendRow([code, name]);
}
function listUnits(t) { need_(t, 'read'); return rows_(SpreadsheetApp.getActiveSpreadsheet(), SH.unit).filter(r => r[0]).map(r => ({ code: String(r[0]), name: String(r[1] || '') })); }
function saveUnit(t, code, name) {
const me = need_(t, 'write'); code = String(code || '').trim(); name = String(name || '').trim().slice(0, 120);
if (!/^[A-Za-z0-9-]{2,12}$/.test(code)) throw new Error('รหัสหน่วยงานไม่ถูกต้อง'); if (!name) throw new Error('กรุณาใส่ชื่อหน่วยงาน');
upsertUnit_(code, name); log_(me.u, 'แก้ไขหน่วยงาน', code + ' = ' + name, 'ok'); return true;
}
/** บันทึกการพิมพ์/ส่งออกรายงาน */
function logPrint(t, what) { const me = need_(t, 'read'); log_(me.u, 'พิมพ์รายงาน PDF', String(what || '').slice(0, 200), 'ok'); return true; }
function getData(code) {
const me = need_(code, 'read'), role = me.role;
const ss = SpreadsheetApp.getActiveSpreadsheet();
const uname = {}; rows_(ss, SH.unit).forEach(r => { if (r[0] && r[1]) uname[String(r[0]).trim()] = String(r[1]).trim(); });
const plan = rows_(ss, SH.plan).filter(r => r[0]).map(r => ({
id: String(r[0]), unit: String(r[1]), dept: uname[String(r[1]).trim()] || String(r[1]), code: String(r[2]), name: String(r[3]), type: String(r[4] || 'อื่น ๆ'),
budget: num(r[5]), m: r.slice(6, 18).map(num), owner: String(r[18] || ''),
orig: r.length > 30 && r.slice(19, 31).some(v => v !== '') ? r.slice(19, 31).map(num) : r.slice(6, 18).map(num),
adj: String(r[31] || ''), prio: String(r[32] || '')
}));
const act = rows_(ss, SH.act).filter(r => r[0]).map(r => ({ id: String(r[0]), mo: +r[1], amt: num(r[2]), st: String(r[3] || ''), note: String(r[4] || '') }));
const off = rows_(ss, SH.off).filter(r => r[0] && r[8] !== 'ยกเลิก').map(r => ({
id: String(r[0]), mo: +r[1], dept: uname[String(r[2]).trim()] || String(r[2]), item: String(r[3]), amt: num(r[4]), why: String(r[5] || '')
}));
const reasons = rows_(ss, SH.why).filter(r => r[1] && r[2]).map(r => ({ mo: +r[0], id: String(r[1]), why: String(r[2]), by: String(r[3] || ''), at: r[4] instanceof Date ? r[4].toISOString() : String(r[4] || '') }));
const notes = rows_(ss, SH.note).filter(r => r[0]).map(r => ({ mo: +r[0], issue: String(r[1] || ''), order: String(r[2] || '') }));
log_(me.u, 'เปิดดูข้อมูล', '', 'ok');
return { role, admin: me.admin, name: me.name, ver: APP_VERSION, fy: FY, months: MONTHS, plan, act, off, notes, reasons, at: new Date().toISOString() };
}
/** บันทึกผลรายเดือนของ 1 หน่วยงาน: rows = [{id, amt, st, note}] */
function saveMonth(code, mo, rows) {
const me = need_(code, 'write'); mo = +mo;
if (!(mo >= 1 && mo <= 12)) throw new Error('เดือนไม่ถูกต้อง');
const lock = LockService.getScriptLock(); lock.waitLock(20000);
try {
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.act);
const data = s.getDataRange().getValues(); const map = {};
data.slice(1).forEach((r, i) => { map[r[0] + '|' + r[1]] = i + 2; });
const now = new Date(), app = [];
rows.forEach(x => {
const v = [x.id, mo, num(x.amt), String(x.st || ''), String(x.note || '').slice(0, 300), me.u, now];
const at = map[x.id + '|' + mo];
if (at) s.getRange(at, 1, 1, v.length).setValues([v]); else app.push(v);
});
if (app.length) s.getRange(s.getLastRow() + 1, 1, app.length, app[0].length).setValues(app);
log_(me.u, 'บันทึกผล', MONTHS[mo - 1] + ' ' + rows.length + ' กิจกรรม: ' + rows.map(x => x.id + '=' + num(x.amt)).join(', ').slice(0, 1500), 'ok');
} finally { lock.releaseLock(); }
return true;
}
/** ปรับ (ย้ายเดือน) แผนรายเดือนของ 1 กิจกรรม — งบทั้งปีคงเดิม แผนเดิมเก็บไว้เทียบ */
function savePlanMonths(code, id, m, reason, pin) {
const me = need_(code, 'write'); checkPin_(code, me, pin);
if (!Array.isArray(m) || m.length !== 12) throw new Error('ข้อมูลแผนไม่ครบ 12 เดือน');
m = m.map(num);
if (m.some(v => v < 0)) throw new Error('แผนรายเดือนต้องไม่ติดลบ');
if (!String(reason || '').trim()) throw new Error('กรุณาระบุเหตุผลการปรับแผน');
const lock = LockService.getScriptLock(); lock.waitLock(20000);
try {
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.plan);
const d = s.getDataRange().getValues();
for (let i = 1; i < d.length; i++) if (String(d[i][0]) === id) {
const budget = num(d[i][5]), total = m.reduce((a, b) => a + b, 0);
if (Math.abs(total - budget) > 1) throw new Error('แผนรายเดือนรวม ' + total + ' ต้องเท่ากับงบทั้งปี ' + budget);
const hasOrig = d[i].length > 30 && d[i].slice(19, 31).some(v => v !== '');
if (!hasOrig) s.getRange(i + 1, 20, 1, 12).setValues([d[i].slice(6, 18)]); // เก็บแผนเดิมก่อนปรับครั้งแรก
s.getRange(i + 1, 7, 1, 12).setValues([m]);
const note = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/') + (new Date().getFullYear() + 543) + ' ' + String(reason).trim().slice(0, 200);
s.getRange(i + 1, 32).setValue(note);
log_(me.u, 'ปรับแผนรายเดือน', id + ' ' + note + ' → ' + m.join('/'), 'ok');
return true;
}
throw new Error('ไม่พบกิจกรรม');
} finally { lock.releaseLock(); }
}
/** บันทึกรูปแบบการจ่ายหลายกิจกรรมในครั้งเดียว: items = [{id, m:[12], label}] (เฉลี่ย 12 เดือน / ครั้งเดียว เดือน …) */
function savePlanPatterns(code, items, pin) {
const me = need_(code, 'write'); checkPin_(code, me, pin);
if (!Array.isArray(items) || !items.length) throw new Error('ไม่มีรายการที่เปลี่ยน');
const lock = LockService.getScriptLock(); lock.waitLock(20000);
try {
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.plan), d = s.getDataRange().getValues(), row = {};
d.forEach((r, i) => { if (i) row[String(r[0])] = i; });
const tag = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/') + (new Date().getFullYear() + 543);
const done = [];
items.forEach(it => {
const i = row[it.id]; if (i == null) throw new Error('ไม่พบกิจกรรม ' + it.id);
const m = (it.m || []).map(num); if (m.length !== 12 || m.some(v => v < 0)) throw new Error('ข้อมูลแผนไม่ถูกต้อง ' + it.id);
const budget = num(d[i][5]); if (Math.abs(m.reduce((a, b) => a + b, 0) - budget) > 1) throw new Error('แผนรายเดือนรวมไม่เท่างบทั้งปี: ' + d[i][2]);
if (!(d[i].length > 30 && d[i].slice(19, 31).some(v => v !== ''))) s.getRange(i + 1, 20, 1, 12).setValues([d[i].slice(6, 18)]);
s.getRange(i + 1, 7, 1, 12).setValues([m]);
s.getRange(i + 1, 32).setValue(tag + ' ตั้งรูปแบบ: ' + String(it.label || '').slice(0, 60));
done.push(d[i][2] + '=' + String(it.label || ''));
});
log_(me.u, 'ตั้งรูปแบบการจ่าย', items.length + ' กิจกรรม: ' + done.join(', ').slice(0, 1500), 'ok');
return items.length;
} finally { lock.releaseLock(); }
}
function addOff(code, o) {
const me = need_(code, 'write');
if (!o.dept || !o.item || !(num(o.amt) > 0)) throw new Error('กรอกหน่วยงาน รายการ และจำนวนเงิน');
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.off);
const id = 'X' + Date.now();
s.appendRow([id, +o.mo, o.dept, String(o.item).slice(0, 200), num(o.amt), String(o.why || '').slice(0, 300), me.u, new Date(), 'ใช้งาน']);
log_(me.u, 'เพิ่มนอกแผน', o.dept + ' ' + o.item + ' ' + o.amt, 'ok');
return id;
}
function voidOff(code, id, pin) {
const me = need_(code, 'write'); checkPin_(code, me, pin);
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.off);
const d = s.getDataRange().getValues();
for (let i = 1; i < d.length; i++) if (String(d[i][0]) === id) { s.getRange(i + 1, 9).setValue('ยกเลิก'); log_(me.u, 'ยกเลิกนอกแผน', id, 'ok'); return true; }
throw new Error('ไม่พบรายการ');
}
/** งานยุทธศาสตร์ชี้แจงเหตุผลรายการผิดปกติของเดือน: rows = [{id, why}] (why ว่าง = ลบ) */
function saveReasons(code, mo, rows) {
const me = need_(code, 'write'); mo = +mo;
if (!(mo >= 1 && mo <= 12)) throw new Error('เดือนไม่ถูกต้อง');
if (!Array.isArray(rows) || !rows.length) return true;
const ss = SpreadsheetApp.getActiveSpreadsheet();
let s = ss.getSheetByName(SH.why);
if (!s) { s = ss.insertSheet(SH.why); s.getRange(1, 1, 1, WHY_H.length).setValues([WHY_H]).setFontWeight('bold'); s.setFrozenRows(1); }
const lock = LockService.getScriptLock(); lock.waitLock(20000);
try {
const d = s.getDataRange().getValues(), at = {}, del = [], app = [], now = new Date();
d.forEach((r, i) => { if (i) at[String(r[1]) + '|' + (+r[0])] = i + 1; });
rows.forEach(x => {
const id = String(x.id || ''), why = String(x.why || '').trim().slice(0, 500), k = id + '|' + mo;
if (!id) return;
if (at[k]) { if (why) s.getRange(at[k], 1, 1, 5).setValues([[mo, id, why, me.name || me.u, now]]); else del.push(at[k]); }
else if (why) app.push([mo, id, why, me.name || me.u, now]);
});
del.sort((a, b) => b - a).forEach(r => s.deleteRow(r));
if (app.length) s.getRange(s.getLastRow() + 1, 1, app.length, 5).setValues(app);
log_(me.u, 'ชี้แจงเหตุผลรายการผิดปกติ', MONTHS[mo - 1] + ' ' + rows.length + ' รายการ: ' + rows.map(x => x.id + '=' + String(x.why || '').slice(0, 60)).join(' | ').slice(0, 1500), 'ok');
} finally { lock.releaseLock(); }
return true;
}
function saveNote(code, mo, issue, order) {
const me = need_(code, 'read'); mo = +mo;
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.note);
const d = s.getDataRange().getValues();
const v = [mo, String(issue || '').slice(0, 3000), String(order || '').slice(0, 3000), me.u, new Date()];
log_(me.u, 'บันทึกประเด็น/ข้อสั่งการ', MONTHS[mo - 1], 'ok');
for (let i = 1; i < d.length; i++) if (+d[i][0] === mo) { s.getRange(i + 1, 1, 1, v.length).setValues([v]); return true; }
s.appendRow(v); return true;
}
/* ================= ผู้ดูแลระบบ: แก้ไขข้อมูลทุกอย่างผ่านหน้าเว็บ ================= */
const thDate_ = () => Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/') + (new Date().getFullYear() + 543);
/** เพิ่ม/แก้กิจกรรมในแผน: o = {id?, unit, code, name, type, prio, budget, m:[12], owner, reason} */
function savePlanItem(t, o, pin) {
const me = need_(t, 'admin'); checkPin_(t, me, pin);
const unit = String(o.unit || '').trim(), code = String(o.code || '').trim(), name = String(o.name || '').trim().slice(0, 300);
if (!unit) throw new Error('กรุณาเลือกหน่วยงาน');
if (!code) throw new Error('กรุณาใส่รหัสกิจกรรม');
if (!name) throw new Error('กรุณาใส่ชื่อกิจกรรม');
const budget = num(o.budget); if (budget < 0) throw new Error('งบทั้งปีต้องไม่ติดลบ');
const m = (o.m || []).map(num);
if (m.length !== 12 || m.some(v => v < 0)) throw new Error('แผนรายเดือนต้องครบ 12 เดือนและไม่ติดลบ');
if (Math.abs(m.reduce((a, b) => a + b, 0) - budget) > 1) throw new Error('แผนรายเดือนรวม ' + m.reduce((a, b) => a + b, 0).toLocaleString() + ' ต้องเท่ากับงบทั้งปี ' + budget.toLocaleString());
const type = String(o.type || '').trim().slice(0, 80) || 'อื่น ๆ', prio = String(o.prio || '').trim().slice(0, 40), owner = String(o.owner || '').trim().slice(0, 120);
const reason = String(o.reason || '').trim().slice(0, 200);
const lock = LockService.getScriptLock(); lock.waitLock(20000);
try {
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.plan), d = s.getDataRange().getValues();
let at = -1, maxN = 0;
for (let i = 1; i < d.length; i++) {
const n = +String(d[i][0]).replace(/\D/g, ''); if (n > maxN) maxN = n;
if (o.id && String(d[i][0]) === String(o.id)) at = i;
else if (String(d[i][1]).trim() === unit && String(d[i][2]).trim() === code) throw new Error('หน่วยงานนี้มีรหัสกิจกรรม ' + code + ' แล้ว');
}
if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.unit).getDataRange().getValues().slice(1).some(r => String(r[0]).trim() === unit)) upsertUnit_(unit, '');
if (o.id) {
if (at < 0) throw new Error('ไม่พบกิจกรรม');
if (!reason) throw new Error('กรุณาระบุเหตุผลการแก้ไข');
const r = d[at], old = r.slice(6, 18).map(num);
const hasOrig = r.length > 30 && r.slice(19, 31).some(v => v !== '');
if (!hasOrig) s.getRange(at + 1, 20, 1, 12).setValues([r.slice(6, 18)]);
s.getRange(at + 1, 2, 1, 18).setValues([[unit, code, name, type, budget].concat(m).concat([owner])]);
s.getRange(at + 1, 32, 1, 2).setValues([[thDate_() + ' แก้ไขโดยผู้ดูแล: ' + reason, prio]]);
const chg = [];
if (String(r[1]).trim() !== unit) chg.push('หน่วยงาน ' + r[1] + '→' + unit);
if (String(r[2]).trim() !== code) chg.push('รหัส ' + r[2] + '→' + code);
if (String(r[3]) !== name) chg.push('ชื่อ');
if (String(r[4]) !== type) chg.push('ประเภท ' + r[4] + '→' + type);
if (num(r[5]) !== budget) chg.push('งบ ' + num(r[5]) + '→' + budget);
if (old.join() !== m.join()) chg.push('แผนรายเดือน');
if (String(r[18] || '') !== owner) chg.push('ผู้รับผิดชอบ');
if (String(r[32] || '') !== prio) chg.push('ความสำคัญ ' + (r[32] || '-') + '→' + (prio || '-'));
log_(me.u, 'แก้ไขกิจกรรม', r[0] + ' ' + code + ' ' + name + ' · ' + (chg.join(', ') || 'ไม่มีการเปลี่ยนแปลง') + ' · เหตุผล: ' + reason, 'ok');
return String(r[0]);
}
const id = 'P' + ('000' + (maxN + 1)).slice(-4);
s.appendRow([id, unit, code, name, type, budget].concat(m).concat([owner]).concat(m).concat([reason ? thDate_() + ' เพิ่มโดยผู้ดูแล: ' + reason : '', prio]));
log_(me.u, 'เพิ่มกิจกรรม', id + ' ' + unit + ' ' + code + ' ' + name + ' งบ ' + budget, 'ok');
return id;
} finally { lock.releaseLock(); }
}
/** ลบกิจกรรม (พร้อมผลใช้จ่ายของกิจกรรมนั้น) */
function deletePlanItem(t, id, pin) {
const me = need_(t, 'admin'); checkPin_(t, me, pin);
const lock = LockService.getScriptLock(); lock.waitLock(20000);
try {
const ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(SH.plan), d = s.getDataRange().getValues();
const at = d.findIndex((r, i) => i > 0 && String(r[0]) === String(id)); if (at < 0) throw new Error('ไม่พบกิจกรรม');
const r = d[at];
const a = ss.getSheetByName(SH.act), ad = a.getDataRange().getValues(); let n = 0, tot = 0;
for (let i = ad.length - 1; i >= 1; i--) if (String(ad[i][0]) === String(id)) { tot += num(ad[i][2]); a.deleteRow(i + 1); n++; }
s.deleteRow(at + 1);
log_(me.u, 'ลบกิจกรรม', id + ' ' + r[1] + ' ' + r[2] + ' ' + r[3] + ' งบ ' + num(r[5]) + ' · ลบผลใช้จ่าย ' + n + ' รายการ รวม ' + tot, 'ok');
return true;
} finally { lock.releaseLock(); }
}
/** แก้รายจ่ายนอกแผน: o = {id, mo, dept, item, amt, why} */
function saveOff(t, o, pin) {
const me = need_(t, 'admin'); checkPin_(t, me, pin);
if (!o.dept || !o.item || !(num(o.amt) > 0) || !(+o.mo >= 1 && +o.mo <= 12)) throw new Error('กรอกเดือน หน่วยงาน รายการ และจำนวนเงิน');
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.off), d = s.getDataRange().getValues();
for (let i = 1; i < d.length; i++) if (String(d[i][0]) === String(o.id)) {
s.getRange(i + 1, 2, 1, 5).setValues([[+o.mo, String(o.dept), String(o.item).slice(0, 200), num(o.amt), String(o.why || '').slice(0, 300)]]);
log_(me.u, 'แก้ไขนอกแผน', o.id + ' ' + d[i][3] + ' ' + num(d[i][4]) + ' → ' + o.item + ' ' + num(o.amt), 'ok');
return true;
}
throw new Error('ไม่พบรายการ');
}
/** ลบหน่วยงาน (ต้องไม่มีกิจกรรมในแผน) */
function deleteUnit(t, code, pin) {
const me = need_(t, 'admin'); checkPin_(t, me, pin);
code = String(code || '').trim();
if (rows_(SpreadsheetApp.getActiveSpreadsheet(), SH.plan).some(r => String(r[1]).trim() === code)) throw new Error('ลบไม่ได้ — หน่วยงานนี้ยังมีกิจกรรมในแผน');
const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.unit), d = s.getDataRange().getValues();
for (let i = d.length - 1; i >= 1; i--) if (String(d[i][0]).trim() === code) { s.deleteRow(i + 1); log_(me.u, 'ลบหน่วยงาน', code + ' ' + d[i][1], 'ok'); return true; }
throw new Error('ไม่พบหน่วยงาน');
}
/** ลบผู้ใช้ (ลบตัวเองไม่ได้) */
function deleteUser(t, username, pin) {
const s = need_(t, 'admin'); checkPin_(t, s, pin);
const x = user_(username); if (!x) throw new Error('ไม่พบผู้ใช้');
if (x.u === s.u) throw new Error('ไม่สามารถลบบัญชีตัวเอง');
SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.user).deleteRow(x.row); cache_().remove('users');
log_(s.u, 'ลบผู้ใช้', x.u + ' ' + x.role, 'ok');
return true;
}
/* ================= helpers ================= */
function rows_(ss, n) { const s = ss.getSheetByName(n); if (!s || s.getLastRow() < 2) return []; return s.getDataRange().getValues().slice(1); }
function num(v) { const n = Number(String(v).replace(/[, ]/g, '')); return isFinite(n) ? n : 0; }
function log_(u, a, d, r) { try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.log).appendRow([new Date(), u, a, String(d || '').slice(0, 2000), r || '']); } catch (e) {} }
