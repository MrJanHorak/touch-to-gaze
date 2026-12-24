/**
 * Touch to Gaze: send email from your own Gmail.
 *
 * Paste all of this into Extensions > Apps Script of a Google Sheet that lists the
 * people to write to: names in column A, email addresses in column B.
 * Step by step: https://github.com/MrJanHorak/touch-to-gaze/blob/main/docs/EMAIL-SETUP.md
 *
 * This part can only write to people in that Sheet, and it cannot read your email.
 * Keep the web app link and KEY to yourself.
 *
 * @OnlyCurrentDoc
 */

/** Filled in when the app copies this script. With a key, the link alone is not enough. */
var KEY = '';
var MAX_LENGTH = 10000;
/** 2: photos. The app says so when a newer script would help. */
var VERSION = 2;

/** Opening the link in a browser shows whether it works. No names are shown. */
function doGet() {
  return ContentService.createTextOutput('This works. Copy this page\'s link from the "Deploy" window into Touch to Gaze.');
}

function doPost(e) {
  var answer;
  try {
    var ask = JSON.parse(e.postData.contents);
    if (KEY && ask.key !== KEY) answer = { ok: false, error: 'key' };
    else if (ask.do === 'people') answer = { ok: true, people: people().map(function (p) { return { id: p.id, name: p.name }; }) };
    else if (ask.do === 'send') answer = send(ask);
    else if (ask.do === 'mail' && typeof mail === 'function') answer = mail(ask);
    else if (ask.do === 'photo' && typeof photo === 'function') answer = photo(ask);
    else answer = { ok: false, error: 'old' };
  } catch (err) {
    console.error(err);
    answer = { ok: false, error: 'failed' };
  }
  answer.app = 'touch-to-gaze';
  answer.version = VERSION;
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

/** The Sheet is read every time, so changing it needs nothing else. */
function people() {
  var seen = {};
  return SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getDataRange().getDisplayValues()
    .map(function (row) {
      var email = String(row[1] || '').trim();
      return { name: String(row[0] || '').trim() || email.split('@')[0], email: email, id: idOf(email) };
    })
    .filter(function (p) {
      // Leaves out a heading, empty rows, half-typed addresses and repeats.
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(p.email) || seen[p.id]) return false;
      return (seen[p.id] = true);
    });
}

/** Made from the address, not the row: sorting the Sheet must never send a message to the wrong person. */
function idOf(email) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email.toLowerCase())).slice(0, 16);
}

function send(ask) {
  var text = String(ask.text || '').trim().slice(0, MAX_LENGTH);
  var key = 'sent-' + String(ask.id || '').slice(0, 60);
  var to = people().filter(function (p) { return p.id === ask.to; })[0];
  if (!to) return { ok: false, error: 'person' };
  if (!text || !ask.id) return { ok: false, error: 'failed' };

  // "Try again" after a lost answer must not send the same message twice.
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache();
    if (cache.get(key)) return { ok: true };
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: 'limit' };
    var answered = ask.re && typeof answerMail === 'function' && answerMail(ask.re, to.email, text);
    if (!answered) MailApp.sendEmail({ to: to.email, subject: subjectOf(text), body: text });
    cache.put(key, '1', 21600);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/** The first words of the message, so they can be read in the notification on a phone. */
function subjectOf(text) {
  var line = text.replace(/\s+/g, ' ');
  if (line.length <= 60) return line;
  return line.slice(0, 60).replace(/\s+\S*$/, '') + '…';
}
