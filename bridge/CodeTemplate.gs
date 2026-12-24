/* ГЛОБО 2 — «Мой Google» для приложения ГЛОБО 2 в телефоне (шаблон, 24.12.2026). Работает в ВАШЕМ аккаунте Google, бесплатно.
   Установка (один раз, на компьютере):
   1. Откройте этот проект по ссылке из приложения → вверху «Создать копию» (значок двух листков) — копия станет вашей.
   2. Вверху выберите функцию setup → «Выполнить» → «Проверить разрешения» → ваш аккаунт → «Дополнительные настройки» →
      «Перейти на страницу…» → «Выбрать все» → «Продолжить».
   3. «Начать развёртывание» → «Новое развёртывание» → тип «Веб-приложение» → «Выполнять как: я», «Доступ: все» → «Начать развёртывание».
   4. Выберите функцию connect → «Выполнить». На вашу почту придёт письмо «ГЛОБО 2 — код подключения».
   5. В телефоне: ГЛОБО 2 → Меню → «🚀 Мой бизнес» → шаг «Google» → вставьте код → «Подключить».

   1) Синхронизация: телефон получает данные из Claude (globo2-sync-claude.json) и отдаёт свои (globo2-sync-phone.json).
   2) Google Диск и Gmail для приложения в телефоне: те же команды, что у ГЛОБО 2 в Claude
      (папки, файлы, ссылки, письма) — файлы ложатся в те же папки.
   Доступ только по секретному ключу (Script Properties → KEY). Ключ в чат не присылать. */
var FOLDER = 'ГЛОБО 2 синхронизация', FROM_CLAUDE = 'globo2-sync-claude.json', FROM_PHONE = 'globo2-sync-phone.json';
var PHONE_ID = '';

function connect() {
  var k = PropertiesService.getScriptProperties().getProperty('KEY'); if (!k) { setup(); k = PropertiesService.getScriptProperties().getProperty('KEY'); }
  var u = ScriptApp.getService().getUrl();
  if (!u || !/\/exec$/.test(u)) throw new Error('Сначала: «Начать развёртывание» → «Новое развёртывание» → Веб-приложение (шаг 3)');
  var code = Utilities.base64EncodeWebSafe(JSON.stringify({ u: u, k: k }));
  var me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, 'ГЛОБО 2 — код подключения', 'Код подключения для приложения ГЛОБО 2 (никому не пересылайте):\n\n' + code + '\n\nВ телефоне: ГЛОБО 2 → Меню → «🚀 Мой бизнес» → шаг «Google» → вставьте код → «Подключить».');
  Logger.log('Письмо с кодом подключения отправлено на ' + me);
}
function setup() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('KEY');
  if (!k) { k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8); p.setProperty('KEY', k); }
  folder_(); try { GmailApp.getAliases(); } catch (e) {}
  Logger.log('Мост готов. Ключ хранится в настройках скрипта (Script Properties → KEY).');
}
function folder_() { var it = DriveApp.getFoldersByName(FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER); }
function newest_(name) { var it = DriveApp.getFilesByName(name), best = null; while (it.hasNext()) { var f = it.next(); if (f.isTrashed()) continue; if (!best || f.getLastUpdated() > best.getLastUpdated()) best = f; } return best; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ok_(key) { var k = PropertiesService.getScriptProperties().getProperty('KEY'); return !!k && key === k; }

function doGet(e) {
  var q = (e && e.parameter) || {};
  if (!ok_(q.key)) return out_({ ok: false, error: 'Неверный ключ' });
  if (q.op === 'ping') return out_({ ok: true, v: 2 });
  var f = newest_(FROM_CLAUDE);
  if (!f) return out_({ ok: false, error: 'Файла из Claude пока нет — подождите задачу синхронизации (раз в час)' });
  var j = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
  j.ok = true; j.file = f.getLastUpdated().toISOString();
  return out_(j);
}
function doPost(e) {
  var q = {}; try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Плохие данные' }); }
  if (!ok_(q.key)) return out_({ ok: false, error: 'Неверный ключ' });
  if (q.op === 'put' && q.docs) {
    var body = JSON.stringify({ from: 'phone', at: q.at || Date.now(), docs: q.docs }), f = null;
    try { if (PHONE_ID) { f = DriveApp.getFileById(PHONE_ID); if (f.isTrashed()) f = null; } } catch (x) { f = null; }
    if (!f) f = newest_(FROM_PHONE);
    if (f) f.setContent(body); else folder_().createFile(FROM_PHONE, body, 'application/json');
    return out_({ ok: true, n: Object.keys(q.docs).length });
  }
  if (q.op === 'dedupe') { try { return out_(dedupe_(q)); } catch (x) { return out_({ ok: false, error: String(x && x.message || x) }); } }
  if (q.op === 'mcp') {
    try { return out_({ ok: true, payload: mcp_(String(q.server || ''), String(q.tool || ''), q.args || {}) }); }
    catch (x) { return out_({ ok: false, error: String(x && x.message || x) }); }
  }
  return out_({ ok: false, error: 'Неизвестная команда' });
}

/* ---------- Google Диск и Gmail для телефона: ответы в том же виде, что у коннекторов Claude ---------- */
function fileObj_(f, isFolder) {
  var p = null; try { var it = f.getParents(); if (it.hasNext()) p = it.next().getId(); } catch (e) {}
  return { id: f.getId(), title: f.getName(), mimeType: isFolder ? 'application/vnd.google-apps.folder' : f.getMimeType(),
    viewUrl: f.getUrl(), parentId: p, createdTime: f.getDateCreated().toISOString(), modifiedTime: f.getLastUpdated().toISOString(),
    fileSize: isFolder ? undefined : String(f.getSize()), trashed: f.isTrashed() };
}
function q2_(q) {
  return String(q || '')
    .replace(/parentId\s*!=\s*'([^']+)'/g, "not '$1' in parents")
    .replace(/parentId\s*=\s*'([^']+)'/g, "'$1' in parents")
    .replace(/'([^']+)'\s+in\s+ancestors/g, "'$1' in parents")
    .replace(/modifiedTime/g, 'modifiedDate').replace(/createdTime/g, 'createdDate');
}
function mcp_(server, tool, a) {
  if (server === 'Google Drive') {
    if (tool === 'search_files') {
      var q = q2_(a.query), n = Math.min(+a.pageSize || 50, 200), out = [];
      var onlyFolders = /mimeType\s*=\s*'application\/vnd\.google-apps\.folder'/.test(q);
      var noFolders = /mimeType\s*(=|contains)\s*'(?!application\/vnd\.google-apps\.folder)/.test(q) && !onlyFolders;
      if (!noFolders) { var fi = DriveApp.searchFolders(q || 'trashed = false'); while (fi.hasNext() && out.length < n) out.push(fileObj_(fi.next(), true)); }
      if (!onlyFolders) { var it = DriveApp.searchFiles(q || 'trashed = false'); while (it.hasNext() && out.length < n) out.push(fileObj_(it.next(), false)); }
      out.sort(function (x, y) { return x.modifiedTime < y.modifiedTime ? 1 : -1; });
      return { files: out };
    }
    if (tool === 'create_file') {
      var parent = a.parentId ? DriveApp.getFolderById(a.parentId) : DriveApp.getRootFolder();
      var mt = a.contentMimeType || a.mimeType || 'application/octet-stream';
      if (mt === 'application/vnd.google-apps.folder') { var ex = parent.getFoldersByName(a.title); while (ex.hasNext()) { var fo = ex.next(); if (!fo.isTrashed()) return fileObj_(fo, true); } return fileObj_(parent.createFolder(a.title), true); }
      var blob = a.base64Content || a.content ? Utilities.newBlob(Utilities.base64Decode(a.base64Content || a.content), mt, a.title)
        : Utilities.newBlob(String(a.textContent || ''), mt, a.title);
      var same = parent.getFilesByName(a.title), sz = blob.getBytes().length;   // тот же файл уже есть — не создавать второй
      while (same.hasNext()) { var sf = same.next(); if (!sf.isTrashed() && sf.getSize() === sz) return fileObj_(sf, false); }
      return fileObj_(parent.createFile(blob), false);
    }
    if (tool === 'update_file') {
      var f; var isF = false; try { f = DriveApp.getFileById(a.fileId); } catch (e) { f = DriveApp.getFolderById(a.fileId); isF = true; }
      if (a.title) f.setName(a.title);
      if (a.parentId) f.moveTo(DriveApp.getFolderById(a.parentId));
      return fileObj_(f, isF);
    }
    if (tool === 'share_file') {
      var g; try { g = DriveApp.getFileById(a.fileId); } catch (e) { g = DriveApp.getFolderById(a.fileId); }
      g.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return { shareableLink: g.getUrl(), id: a.fileId };
    }
    if (tool === 'download_file_content') {
      var d = DriveApp.getFileById(a.fileId), b = d.getBlob(), s = Utilities.base64Encode(b.getBytes());
      return { content: s, base64Content: s, mimeType: b.getContentType(), title: d.getName() };
    }
    if (tool === 'read_file_content') {
      var r = DriveApp.getFileById(a.fileId), mt2 = r.getMimeType(), txt = '';
      if (/^text\/|json|csv|xml|javascript/.test(mt2)) txt = r.getBlob().getDataAsString('UTF-8');
      else if (mt2 === 'application/vnd.google-apps.document') txt = DocumentApp.openById(a.fileId).getBody().getText();
      return { fileContent: txt, content: txt, title: r.getName(), mimeType: mt2 };
    }
    if (tool === 'trash_file') { var t; try { t = DriveApp.getFileById(a.fileId); } catch (e) { t = DriveApp.getFolderById(a.fileId); } t.setTrashed(true); return { id: a.fileId, trashed: true }; }
    if (tool === 'get_file_metadata') { try { return fileObj_(DriveApp.getFileById(a.fileId), false); } catch (e) { return fileObj_(DriveApp.getFolderById(a.fileId), true); } }
  }
  if (server === 'Gmail') {
    if (tool === 'send_message') {
      var to = [].concat(a.to || []).join(','), att = (a.attachments || []).map(function (x) { return Utilities.newBlob(Utilities.base64Decode(x.content), x.mimeType || 'application/octet-stream', x.filename || 'file'); });
      GmailApp.sendEmail(to, a.subject || '', a.body || '', att.length ? { attachments: att } : {});
      return { sent: true };
    }
    if (tool === 'search_threads') {
      var th = GmailApp.search(String(a.query || ''), 0, Math.min(+a.pageSize || 20, 100));
      return { threads: th.map(function (t) { return { id: t.getId(), messages: t.getMessages().map(msg_) }; }) };
    }
    if (tool === 'get_thread') { var tt = GmailApp.getThreadById(a.threadId); return { id: a.threadId, messages: tt.getMessages().map(function (x) { return msg_(x, true); }) }; }
    if (tool === 'get_message') {
      var mm = GmailApp.getMessageById(a.messageId);
      if (a.messageFormat === 'RAW') return { id: a.messageId, raw: Utilities.base64EncodeWebSafe(mm.getRawContent()) };
      return msg_(mm, true);
    }
  }
  throw new Error('Команда не поддерживается в телефоне: ' + server + ' / ' + tool);
}
function msg_(m, full) {
  var o = { id: m.getId(), threadId: m.getThread().getId(), subject: m.getSubject(), from: m.getFrom(), to: m.getTo(), date: m.getDate().toISOString(),
    snippet: m.getPlainBody().replace(/\s+/g, ' ').slice(0, 300), viewUrl: 'https://mail.google.com/mail/u/0/#all/' + m.getThread().getId() };
  if (full) { o.body = m.getPlainBody().slice(0, 20000); o.attachments = m.getAttachments().map(function (x) { return { filename: x.getName(), mimeType: x.getContentType(), size: x.getSize() }; }); }
  return o;
}

/* ---------- повторы на Диске: в одной папке одинаковые файлы (то же имя и размер, или то же содержимое) — лишние в корзину ---------- */
function dedupe_(q) {
  var t0 = Date.now(), budget = Math.min(+q.budgetMs || 240000, 300000), queue = (q.queue || []).slice(), out = { ok: true, trashed: 0, folders: 0, names: [] };
  if (!queue.length) (q.roots || []).forEach(function (r) { try { queue.push(DriveApp.getFolderById(r).getId()); } catch (e) { var it = DriveApp.getFoldersByName(r); while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) queue.push(f.getId()); } } });
  while (queue.length && Date.now() - t0 < budget) {
    var fo; try { fo = DriveApp.getFolderById(queue.shift()); } catch (e) { continue; }
    out.folders++;
    var sub = fo.getFolders(); while (sub.hasNext()) { var s = sub.next(); if (!s.isTrashed()) queue.push(s.getId()); }
    var files = [], it2 = fo.getFiles(); while (it2.hasNext()) { var x = it2.next(); if (!x.isTrashed() && !/google-apps/.test(x.getMimeType())) files.push(x); }
    files.sort(function (a, b) { return a.getDateCreated() - b.getDateCreated(); });
    var byName = {}, bySize = {};
    files.forEach(function (f) { var k = f.getName() + '|' + f.getSize(); if (byName[k]) { f.setTrashed(true); out.trashed++; if (out.names.length < 200) out.names.push(fo.getName() + ' / ' + f.getName()); } else { byName[k] = 1; (bySize[f.getSize()] = bySize[f.getSize()] || []).push(f); } });
    for (var sz in bySize) { var L = bySize[sz]; if (L.length < 2 || +sz > 15000000) continue; var seen = {};
      L.forEach(function (f) { var h; try { h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, f.getBlob().getBytes())); } catch (e) { return; }
        if (seen[h]) { f.setTrashed(true); out.trashed++; if (out.names.length < 200) out.names.push(fo.getName() + ' / ' + f.getName() + ' (= ' + seen[h] + ')'); } else seen[h] = f.getName(); }); }
  }
  out.queue = queue; out.done = !queue.length; return out;
}
