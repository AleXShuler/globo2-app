/* ГЛОБО 3 — «мост» Google Диск и Gmail, версия 2 (21.12.2026). Работает в ВАШЕМ аккаунте Google, бесплатно.
   Новое в версии 2: заявки Idealista / Milanuncios (op 'leads') и операции банка BBVA из писем (op 'bank'). Только чтение почты.
   Обновить: открыть проект на script.google.com → заменить весь код → 💾 → «Развёртывание» → «Управление развёртываниями» → ✏️ → «Новая версия» → «Развернуть» (адрес не меняется).
   1) script.google.com → «Новый проект» → вставить этот код целиком → 💾.
   2) Слева ⚙️ «Настройки проекта» → внизу «Свойства скрипта» → «Добавить свойство»: KEY = придумайте код-пароль (например 6 цифр) → «Сохранить».
   3) Вверху «Начать развёртывание» → «Новое развёртывание» → ⚙️ «Веб-приложение» → «Запуск от имени: Я», «Доступ: Все» → «Начать развёртывание» → разрешить доступ → скопировать адрес …/exec.
   4) В ГЛОБО 3 (телефон): ☰ Ещё → «Google Диск и почта» → вставить адрес и код-пароль → «Проверить» → «Сохранить».
   Без кода-пароля скрипт ничего не делает. */
function doPost(e) {
  var out;
  try {
    var q = JSON.parse(e.postData.contents);
    var key = PropertiesService.getScriptProperties().getProperty('KEY');
    if (!key || q.key !== key) throw new Error('Неверный код-пароль моста');
    if (q.op === 'ping') out = { ok: true, v: 2, user: Session.getActiveUser().getEmail() };
    else if (q.op === 'upload') out = upload(q);
    else if (q.op === 'gmail') out = gmail(q);
    else if (q.op === 'leads') out = leads(q);
    else if (q.op === 'bank') out = bank(q);
    else throw new Error('Неизвестная команда');
  } catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function child(parent, name) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
// папка клиента: сначала ищем уже существующую «комната · ИМЯ» внутри «Клиенты» (2 уровня), чтобы не плодить дубли
function clientFolder(path) {
  var root = child(DriveApp.getRootFolder(), path[0]);
  var want = String(path[path.length - 1]).toLowerCase();
  var houses = root.getFolders();
  while (houses.hasNext()) { var h = houses.next(); if (h.getName().toLowerCase() === want) return h; var rs = h.getFolders(); while (rs.hasNext()) { var r = rs.next(); if (r.getName().toLowerCase() === want) return r; } }
  var f = root; for (var i = 1; i < path.length; i++) f = child(f, path[i]); return f;
}
function upload(q) {
  var folder = q.folder && q.folder.id ? DriveApp.getFolderById(q.folder.id) : clientFolder(q.folder.path);
  var m = String(q.data).match(/^data:([^;]+);base64,(.*)$/); if (!m) throw new Error('Нет файла');
  var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], q.name));
  return { ok: true, id: file.getId(), url: file.getUrl(), folderId: folder.getId() };
}
// письма банка за N дней: дата, тема, начало текста (только чтение)
function gmail(q) {
  var days = Math.min(Number(q.days) || 30, 120);
  var th = GmailApp.search('(' + (q.q || 'banco') + ') newer_than:' + days + 'd', 0, 50); var items = [];
  th.forEach(function (t) { t.getMessages().forEach(function (m) { items.push({ date: Utilities.formatDate(m.getDate(), 'Atlantic/Canary', 'yyyy-MM-dd'), subject: m.getSubject(), snippet: m.getPlainBody().slice(0, 300) }); }); });
  return { ok: true, items: items };
}

// ---------- заявки на аренду из почты (Idealista, Milanuncios) — только чтение ----------
function plain_(m) { return String(m.getPlainBody() || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
function leads(q) {
  var days = Math.min(Number(q.days) || 7, 60);
  var query = '(from:contactos.milanuncios.com OR from:idealista.com OR from:idealista.es) newer_than:' + days + 'd -in:sent';
  var th = GmailApp.search(query, 0, 60), items = [];
  th.forEach(function (t) {
    var me = String(Session.getActiveUser().getEmail() || '').toLowerCase(), ms = t.getMessages();
    var mine = function (x) { return me && String(x.getFrom()).toLowerCase().indexOf(me) >= 0; };
    var cand = ms.filter(function (x) { return !mine(x); }); if (!cand.length) return;
    var m = cand[cand.length - 1], body = plain_(m), from = m.getFrom(), subj = m.getSubject();
    var answered = mine(ms[ms.length - 1]);
    if (/no-?reply@hola\.milanuncios|no-responder@milanuncios|alerta|newsletter|novedades/i.test(from + ' ' + subj)) return;
    var site = /milanuncios/i.test(from) ? 'Milanuncios' : 'Idealista';
    var name = (from.match(/^"?([^"<]+)"?\s*</) || [])[1] || '';
    name = name.replace(/\s*(a través de|via|vía)\s+(milanuncios|idealista).*/i, '').trim();
    var ad = (body.match(/(?:anuncio|referencia|inmueble)\s*[:\-]?\s*([^\n]{4,90})/i) || [])[1] || subj;
    var phone = (body.match(/(?:\+34[\s.-]?)?[6789]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}/) || [])[0] || '';
    var msg = body.replace(/https?:\/\/\S+/g, '').slice(0, 600);
    items.push({ id: t.getId(), date: Utilities.formatDate(m.getDate(), 'Atlantic/Canary', 'yyyy-MM-dd HH:mm'), site: site, name: name, subject: subj, ad: ad.trim(), phone: phone.replace(/[\s.-]/g, ''), text: msg, answered: !!answered, link: 'https://mail.google.com/mail/u/0/#all/' + t.getId() });
  });
  items.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return { ok: true, items: items };
}
// ---------- операции банка из писем (BBVA и др.) — только чтение ----------
function amount_(s) { var m = String(s).match(/(-?\d{1,3}(?:\.\d{3})*(?:,\d{2})|-?\d+(?:[.,]\d{2}))\s?(?:€|EUR)/); if (!m) return 0; var v = m[1]; v = v.indexOf(',') >= 0 ? v.replace(/\./g, '').replace(',', '.') : v; return Math.abs(parseFloat(v)) || 0; }
function bank(q) {
  var days = Math.min(Number(q.days) || 40, 120);
  var query = '(' + (q.q || 'from:bbva.com OR from:bbva.es') + ') newer_than:' + days + 'd';
  var th = GmailApp.search(query, 0, 100), items = [];
  th.forEach(function (t) { t.getMessages().forEach(function (m) {
    var body = plain_(m), subj = m.getSubject(), all = subj + '\n' + body;
    if (/regalo|sorteo|promoci|tu app|descubre|oferta|TPV/i.test(subj)) return;
    var amt = amount_(all); if (!amt) return;
    var dir = /recibido|ingreso|abono|te han (enviado|transferido)|has recibido|devoluci/i.test(all) ? 'in' : 'out';
    var d = (all.match(/Fecha[^\d]{0,12}(\d{2})\/(\d{2})\/(\d{4})/i) || []);
    var date = d.length ? d[3] + '-' + d[2] + '-' + d[1] : Utilities.formatDate(m.getDate(), 'Atlantic/Canary', 'yyyy-MM-dd');
    var who = (all.match(/(?:Beneficiario|Destinatario|Ordenante|Remitente|Comercio|Emisor|Acreedor|A favor de|De parte de)\s*[:\-]?\s*([^\n]{2,70})/i) || [])[1] || '';
    var concept = (all.match(/Concepto\s*[:\-]?\s*([^\n]{1,90})/i) || [])[1] || subj;
    items.push({ id: m.getId(), date: date, dir: dir, amount: amt, who: who.trim(), concept: concept.trim(), subject: subj });
  }); });
  items.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return { ok: true, items: items };
}
