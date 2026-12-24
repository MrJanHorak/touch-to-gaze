# Setting up Messages (for a helper)

[Deutsch](EMAIL-SETUP.de.md) · [Español](EMAIL-SETUP.es.md) · [Français](EMAIL-SETUP.fr.md)

After this, the person can send what they write as an email, by themselves, to the people they choose. They can also read the emails these people send, and see their photos and videos. **One script does it all.** You set it up once. It takes about 10 minutes and costs nothing.

**You need:** a Gmail account (the person's own is best, so the emails come from them and the answers go to them), and the computer or tablet that runs Touch to Gaze. A computer is easier for this part.

**How it works:** you put a small script into the person's own Google account. When they send a message, the app hands the message to that script, and the script sends it from their Gmail. The other way round, it hands the app new emails from the people you list. No other company is involved.

**Good to know before you start:** on the way, Google shows a warning that it hasn't checked this app. That is expected, and [explained below](#googles-warning-what-it-means), with each click.

> **Not for emergencies.** An email may be read late. For anything urgent, keep using *Help*, a call button or the phone.

## 1. Make the list of people

1. Sign in to the Gmail account the emails should come from.
2. Open [sheets.new](https://sheets.new). A new, empty Google Sheet opens. Give it a name, such as *People I write to*.
3. Write the names in column A and the email addresses in column B, one person per row:

   |   | A | B |
   | --- | --- | --- |
   | 1 | Anna | anna@example.com |
   | 2 | Dad | dad@example.com |

The names are what the person will see on the buttons. **Put your own address in too**, for the first test.

## 2. Put the script in

1. In Touch to Gaze, choose **Messages**, then **Set up messages**, read the page and choose **Turn on messages**.
2. Choose **2. Copy the script**. The app puts a secret key into it, so please copy it from the app and not from anywhere else.
3. Back in the Google Sheet, open the menu **Extensions → Apps Script**. A new tab opens.
4. Delete everything in the large box, and paste.
5. At the top left it says *Untitled project*. Click it and call it **Touch to Gaze**, so you recognize it in Google's questions.
6. Click the **Save** icon (a small disk).

## 3. Switch it on

1. At the top right, click **Deploy → New deployment**.
2. Next to *Select type*, click the gear and choose **Web app**.
3. Set **Execute as** to **Me**, and **Who has access** to **Anyone**.
4. Click **Deploy**, then **Authorize access**, and choose the same Gmail account.
5. Now comes **Google's warning. Don't worry, it is expected**: the next part goes through it click by click. You allow the script to send email, to read this one Sheet, and to open the mailbox. [Why the whole mailbox, and what the script does with it](#read).
6. Copy the **Web app** link. It ends in `/exec`.

## Google's warning: what it means

In step 3, Google shows a page with a warning sign: **"Google hasn't verified this app"**. It looks alarming. **You can expect it, and it doesn't mean that something is wrong.**

**Why it appears:** companies that offer an app to many people can have it checked by Google first. You are not installing a company's app. You are adding a small script to your own account, for your own family, so nobody at Google has checked it, and Google says so. It is a good warning: it protects people who are tricked into this by a stranger.

**Why you can go on here:** you copied the script yourself from Touch to Gaze, and it runs only in your own Google account. Anyone can [read what it does](../src/send/gmailScript.gs). It sends nothing to us or to another company.

**When to stop:** if you did *not* start this yourself, if the script came by email, message or phone instead of from the app, or if somebody is pushing you to hurry. That is what the warning is for.

| What Google shows | What to do |
| --- | --- |
| *Choose an account* | Choose the Gmail account the emails should come from. |
| **"Google hasn't verified this app"** | Click the small word **Advanced** at the bottom left. (The large button *Back to safety* ends the set-up. Nothing breaks: you can start step 3 again.) |
| *Go to Touch to Gaze (unsafe)* | Click it. "Unsafe" here means "not checked by Google". The name is the one you gave the script. |
| *Touch to Gaze wants access to your Google Account* | If there are boxes, tick them all. Then **Allow** or **Continue**. |

**Changed your mind?** You can take the permission back at any time: [your Google Account → Third-party apps and services](https://myaccount.google.com/connections) → *Touch to Gaze* → delete. Messages in the app then stop working.

## 4. Connect the app

1. In Touch to Gaze, choose **3. Connect**. It uses the link you have just copied. The browser may ask whether the app may read the clipboard: allow it.
2. The names appear. Write "hello", choose **Messages**, choose yourself, and **Yes, send**.
3. After a moment choose **Read emails → Look for new emails**. Your own email appears. If it doesn't, look in Gmail's spam folder and mark it as *not spam*.

**Another device too?** For example, you set it up on a computer and the person uses a tablet. In the app, choose **Messages → People and settings… → Use on another device too**. It copies the link together with the key. Email it to yourself, open that email on the other device, copy the link, and there choose **Messages → Set up messages → Turn on messages → 3. Connect**. Then delete that email.

<a name="read"></a>

## What the script may do, and what it does

Google has no permission for "only emails from these people". The script therefore gets access to the whole mailbox, and Google's question sounds alarming: it lists reading, sending and even deleting email.

The script itself does only this: it sends the messages the person confirms, to people in the Sheet, and it hands the app emails, photos and videos from these people, from the last two weeks. It changes and deletes nothing. [You can read it here.](../src/send/gmailScript.gs)

**Good to know**

- The app looks every 5 minutes while it is open, and at once when it starts, when the internet comes back and when *Messages* is opened. A new email shows as a sign on the *Messages* tile. Nothing pops up over what the person is doing.
- Without internet, everything else goes on as usual. Emails that have already arrived stay readable until the app is closed.
- Emails are read aloud in the device's voice, not the person's own, so nobody mistakes them for the person speaking.
- Photos and videos: open the email and choose **See photos** or **See video**. *Help* and *Pause* stay on the screen. Other attachments, such as PDFs, open only in Gmail.
- **Videos: short ones work best.** Email allows about 25 MB, from a phone often only 20 to 30 seconds. Longer ones are sent as a link to Google Drive or iCloud instead, and the app can't open those. Ask the family to send short clips.
- iPhones save photos (HEIC) and videos (HEVC) in a way that some devices can't show. The app says so. It helps if the family sets the iPhone to *Settings → Camera → Formats → Most Compatible*.

## Later

- **Add or remove someone:** change the Google Sheet, then in the app choose **Messages → People and settings… → Get the list again**. Nothing else is needed.
- **Limit:** a normal Gmail account can send to about 100 people a day this way.
- **Answers** arrive in the person's Gmail inbox and in Touch to Gaze.
- **Only send, without showing emails:** *Messages → People and settings… → Stop showing emails here*.
- **Keep the script and the link private.** The link does nothing without the key inside the script. Someone who has both could send emails in the person's name to people in the Sheet, and read recent emails from them. If they get out: in Apps Script, choose **Deploy → Manage deployments** and archive it, then make a new deployment.
- **Stop:** *Messages → People and settings… → Turn messages off*. To undo everything, also archive the deployment and delete the Sheet.

## A newer script

When the app can do something new that needs a newer script, *Messages → People and settings…* shows **A newer script**. The earlier one keeps working until then. The steps are the same as in the beginning, only shorter:

1. Choose **A newer script → 2. Copy the script**.
2. Open the Google Sheet, then **Extensions → Apps Script**. Delete everything in the large box, paste, and click **Save**.
3. Click **Deploy → Manage deployments**, then the **pencil**. Under **Version**, choose **New version**, then **Deploy**. The link stays the same. (Please don't use *New deployment* here: it would make a different link.)
4. In the app, choose **3. Connect**.

*If your first script could only send:* before step 3, choose **allowReading** in the list of functions at the top and click **Run**. Google asks for permission again, with [the same warning](#googles-warning-what-it-means).

## If something does not work

| What you see | What to do |
| --- | --- |
| *Google did not answer* | *Who has access* must be **Anyone** (not "Anyone with Google account"). Change it in **Deploy → Manage deployments → pencil**. |
| *That is not the link from Google* | Copy the link under **Web app**. A link that ends in `/dev` or begins with `docs.google.com` is a different one. |
| *The list is empty* | Names in column A, addresses in column B, on the first tab of the Sheet. |
| *Google still has an earlier script* | [Replace the script](#a-newer-script). |
| A person is missing | Look for a typing mistake or a space in the address. One address per row. |
| *Gmail could not send it* | Open Apps Script → **Executions** to see the reason. |
| "Anyone" is not offered | Some work and school accounts don't allow it. Use a normal Gmail account. |
