/**
 * Google Apps Script — receives contact-form messages from the portfolio's /api/contact function
 * and appends each one as a row in the Google Sheet this script is attached to.
 * Setup steps: docs/google-sheet-setup.md
 */
const SHEET_NAME = 'Contact messages';
const HEADERS = ['Received at', 'Name', 'Email', 'Message', 'IP', 'Browser', 'Status'];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (secret && data.secret !== secret) return out({ ok: false, error: 'unauthorized' });

    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sh = ss.getSheetByName(SHEET_NAME);
      if (!sh) { sh = ss.insertSheet(SHEET_NAME); }
      if (sh.getLastRow() === 0) {
        sh.appendRow(HEADERS);
        sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#ffd75e');
        sh.setFrozenRows(1);
      }
      sh.appendRow([new Date(), safe(data.name), safe(data.email), safe(data.message), safe(data.ip), safe(data.userAgent), 'New']);
    } finally { lock.releaseLock(); }
    return out({ ok: true });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}

// stops spreadsheet formulas being injected through user input (=, +, -, @ at the start)
function safe(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
