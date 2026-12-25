/**
 * v12.3 (15.12.2026) — договор на подпись в цветном виде (картинки страниц из ГЛОБО 2).
 * Новый файл проекта. Старые функции не меняются: getInvite2 / submitSign2 добавляют страницы.
 */
function getInvite2(tok) {
  var o = getInvite(tok);
  if (o && !o.error) {
    var r = readJson_(app_(), 'inv-' + tok + '.json');
    o.pages = (r && r.data && r.data.mode === 'sign' && r.data.pages) ? r.data.pages : [];
    o.sigBoxes = (r && r.data && r.data.sigBoxes) || [];
  }
  return o;
}
function submitSign2(tok, d) {
  if (!tokOk_(tok)) throw new Error('bad token');
  var r0 = readJson_(app_(), 'inv-' + tok + '.json');
  var pages = r0 && r0.data && r0.data.pages;
  if (!pages || !pages.length) return submitSign(tok, d);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var app = app_();
    var r = readJson_(app, 'inv-' + tok + '.json');
    var inv = r.data;
    if (inv.mode !== 'sign') throw new Error('not a signing link');
    if (inv.status === 'done' && inv.signed) return { ok: true, contract: inv.signed };
    if (!d || !d.sig) throw new Error('signature missing');
    var name = safe_(String(d.name || inv.name || '').toUpperCase()).slice(0, 80) || 'SIN NOMBRE';
    var folder;
    if (inv.folderId) { try { folder = DriveApp.getFolderById(inv.folderId); } catch (e) { folder = null; } }
    if (!folder) folder = sub_(root_(), safe_(inv.room + ' ' + name));
    var now = Utilities.formatDate(new Date(), 'Atlantic/Canary', 'dd/MM/yyyy HH:mm');
    var placed = !!(d.signed && d.signed.length === pages.length && inv.sigBoxes && inv.sigBoxes.length);
    if (placed) pages = d.signed;
    var body = pages.map(function (p, i) { return '<div style="' + (i ? 'page-break-before:always;' : '') + '"><img src="data:image/jpeg;base64,' + p + '" style="width:100%"></div>'; }).join('');
    var box = function (lab, img, line) { return '<td style="width:50%;vertical-align:top;padding:6px"><div style="border:1px solid #999;height:110px;text-align:center">' + (img ? '<img src="data:image/png;base64,' + img + '" style="height:100px;max-width:100%">' : '') + '</div><b>' + esc_(lab) + '</b><br><span style="font-size:9pt;color:#555">' + esc_(line) + '</span></td>'; };
    var html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:9pt;margin:10px}table{width:100%;border-collapse:collapse;margin-top:10px}</style></head><body>' + body +
      (placed ? '' : '<div style="page-break-before:always"></div><h3 style="color:#17365d">FIRMAS / SIGNATURES</h3><table><tr>' +
      box('EL ARRENDADOR: ' + (inv.landlord || ''), inv.ownerSig, inv.ownerSig ? 'Firmado electrónicamente el ' + (inv.ownerDate ? inv.ownerDate.split('-').reverse().join('/') : '') : 'Pendiente de firma') +
      box('EL ARRENDATARIO: ' + name, d.sig, 'Firmado electrónicamente el ' + now) + '</tr></table>') + '</body></html>';
    var day = Utilities.formatDate(new Date(), 'Atlantic/Canary', 'yyyy-MM-dd');
    var pdf = Utilities.newBlob(html, 'text/html', 'c.html').getAs('application/pdf').setName(safe_(day + ' ' + inv.room + ' ' + (inv.house || '') + (inv.ownerSig ? ' - Contrato firmado por ambas partes - ' : ' - Contrato firmado por el arrendatario - ') + name) + '.pdf');
    var cf = sub_(folder, SUBS.ct).createFile(pdf);
    try { cf.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    var contract = { id: cf.getId(), url: cf.getUrl(), name: cf.getName() };
    var docs = (inv.docs && inv.docs.length) ? inv.docs : [{ title: '', text: inv.contract || '' }];
    var res = { kind: 'sign', tok: tok, ts: Date.now(), bookingId: inv.bookingId, roomId: inv.roomId, room: inv.room, name: name, contract: contract,
      tenantSig: String(d.sig), both: !!inv.ownerSig, tplRu: inv.tplRu || '', contractText: docs.map(function (x) { return x.text; }).join('\n\n— — —\n\n'),
      folderId: folder.getId(), folderName: folder.getName(), folderUrl: folder.getUrl(), color: true };
    writeJson_(app, 'res-' + tok + '.json', res);
    inv.status = 'done'; inv.signed = contract; inv.folderId = folder.getId(); inv.doneTs = res.ts;
    writeJson_(app, 'inv-' + tok + '.json', inv);
    return { ok: true, contract: contract, both: !!inv.ownerSig, cabinet: cabinet_(inv) };
  } finally { lock.releaseLock(); }
}