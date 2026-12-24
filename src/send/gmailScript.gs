/**
 * Touch to Gaze: write to your people from your own Gmail, and read what they send.
 *
 * Paste all of this into Extensions > Apps Script of a Google Sheet that lists the
 * people to write to: names in column A, email addresses in column B.
 * Step by step: https://github.com/MrJanHorak/touch-to-gaze/blob/main/docs/EMAIL-SETUP.md
 *
 * It can only write to people in that Sheet, and it passes on only their emails, from the
 * last two weeks. It changes and deletes nothing. Keep the web app link and KEY to yourself.
 *
 * @OnlyCurrentDoc
 */

/** Filled in when the app copies this script. With a key, the link alone is not enough. */
var KEY = '';
var MAX_LENGTH = 10000;
/** The app says so when a newer script would help. */
var VERSION = 3;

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
    else if (ask.do === 'mail') answer = mail(ask);
    else if (ask.do === 'piece') answer = piece(ask);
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
    var answered = ask.re && answerMail(ask.re, to.email, text);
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

/* ───── Reading ───── */

var DAYS = 14;
var MOST = 20;
/** Attachments are handed over in pieces of this many bytes: large answers fail. */
var PIECE = 9000000;

/** Run this once in the editor (choose it at the top, then Run), so Google asks for permission. */
function allowReading() {
  GmailApp.getInboxUnreadCount();
  MailApp.getRemainingDailyQuota();
  people();
}

/** Recent emails in the inbox, only from people in the Sheet. Nothing in the mailbox is changed. */
function mail(ask) {
  if (!KEY) return { ok: false, error: 'key' };
  var known = {};
  people().forEach(function (p) { known[p.email.toLowerCase()] = p; });
  var from = Object.keys(known);
  if (!from.length) return { ok: true, mails: [] };
  var have = {};
  (ask.have || []).forEach(function (id) { have[id] = true; });

  var found = [];
  var since = Date.now() - DAYS * 24 * 3600 * 1000;
  GmailApp.search('in:inbox newer_than:' + DAYS + 'd {' + from.map(function (a) { return 'from:' + a; }).join(' ') + '}', 0, MOST)
    .forEach(function (thread) {
      thread.getMessages().forEach(function (m) {
        var person = known[addressOf(m.getFrom())];
        if (person && !m.isDraft() && !m.isInTrash() && m.getDate().getTime() > since) found.push({ m: m, p: person });
      });
    });
  found.sort(function (a, b) { return b.m.getDate() - a.m.getDate(); });
  return {
    ok: true,
    mails: found.slice(0, MOST).map(function (x) {
      var m = x.m;
      var out = { id: m.getId(), unread: m.isUnread() };
      if (have[out.id]) return out;
      out.from = x.p.id;
      out.name = x.p.name;
      out.at = m.getDate().getTime();
      out.subject = String(m.getSubject() || '').slice(0, 200);
      out.text = String(m.getPlainBody() || '').slice(0, MAX_LENGTH);
      // The app decides what it can show, so new kinds of files need no new script.
      out.attachments = m.getAttachments().map(function (a, i) {
        return { i: i, type: a.getContentType(), name: String(a.getName() || '').slice(0, 100), size: a.getSize() };
      });
      return out;
    }),
  };
}

/** One piece of an attachment, from byte `at`, only from an email by someone in the Sheet. */
function piece(ask) {
  if (!KEY) return { ok: false, error: 'key' };
  var m = GmailApp.getMessageById(String(ask.id));
  var from = addressOf(m.getFrom());
  if (!people().some(function (p) { return p.email.toLowerCase() === from; })) return { ok: false, error: 'person' };
  var a = m.getAttachments()[Number(ask.i)];
  if (!a) return { ok: false, error: 'failed' };
  var at = Math.max(0, Number(ask.at) || 0);
  return { ok: true, size: a.getSize(), data: Utilities.base64Encode(a.getBytes().slice(at, at + PIECE)) };
}

/** "Anna <anna@example.com>" or just the address. */
function addressOf(from) {
  var m = /<([^<>]+)>\s*$/.exec(from);
  return (m ? m[1] : from).trim().toLowerCase();
}

/** Answer in the same conversation, but only if the answer goes to that person and nobody else. */
function answerMail(id, email, text) {
  try {
    var m = GmailApp.getMessageById(id);
    var to = email.toLowerCase();
    if (addressOf(m.getFrom()) !== to || addressOf(m.getReplyTo() || to) !== to) return false;
    m.reply(text);
    return true;
  } catch (err) {
    console.error(err);
    return false; // the email is gone: it is sent as a new one
  }
}
