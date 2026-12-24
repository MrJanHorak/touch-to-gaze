
/* ───── Reading: only copied when "Read emails here" is turned on in the app ───── */

var DAYS = 14;
var MOST = 20;
/** Smaller pictures are mostly logos in signatures. */
var SMALLEST_PHOTO = 6000;
var LARGEST_PHOTO = 20000000;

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
      out.photos = [];
      out.files = 0;
      m.getAttachments().forEach(function (a, i) {
        if (!isPicture(a)) out.files++;
        else if (a.getSize() >= SMALLEST_PHOTO) out.photos.push({ i: i, type: a.getContentType(), size: a.getSize() });
      });
      return out;
    }),
  };
}

function isPicture(a) {
  return /^image\//.test(a.getContentType());
}

/** One photo, only from an email by someone in the Sheet. */
function photo(ask) {
  if (!KEY) return { ok: false, error: 'key' };
  var m = GmailApp.getMessageById(String(ask.id));
  var from = addressOf(m.getFrom());
  if (!people().some(function (p) { return p.email.toLowerCase() === from; })) return { ok: false, error: 'person' };
  var a = m.getAttachments()[Number(ask.i)];
  if (!a || !isPicture(a) || a.getSize() > LARGEST_PHOTO) return { ok: false, error: 'failed' };
  return { ok: true, type: a.getContentType(), data: Utilities.base64Encode(a.getBytes()) };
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
