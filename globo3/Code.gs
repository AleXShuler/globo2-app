/* ГЛОБО 3 — «мост» Google Диск и Gmail. Работает в ВАШЕМ аккаунте Google, бесплатно.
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
    if (q.op === 'ping') out = { ok: true, user: Session.getActiveUser().getEmail() };
    else if (q.op === 'upload') out = upload(q);
    else if (q.op === 'gmail') out = gmail(q);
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
