# Setting up Send and Read (for a helper)

[Deutsch](EMAIL-SETUP.de.md) · [Español](EMAIL-SETUP.es.md) · [Français](EMAIL-SETUP.fr.md)

After this, the person can send what they write as an email, by themselves, to the people they choose. If you like, they can also read the emails and see the photos these people send. **One script does it all.** You set it up once. It takes about 10 minutes and costs nothing.

**You need:** a Gmail account (the person's own is best, so the emails come from them and the answers go to them), and the computer or tablet that runs Touch to Gaze. A computer is easier for this part.

**How it works:** you put a small script into the person's own Google account. When they choose *Send*, the app hands the message to that script, and the script sends it from their Gmail. No other company is involved.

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

1. In Touch to Gaze, choose **Send**, then **Set up sending**, read the page and choose **Turn on sending**.
2. Choose **Only send**, or **Send and read** to see emails and photos in the app too. [What reading allows](#read) is explained below. You can change this later.
3. Choose **2. Copy the script**. The app puts a secret key into it, so please copy it from the app and not from anywhere else.
4. Back in the Google Sheet, open the menu **Extensions → Apps Script**. A new tab opens.
5. Delete everything in the large box, and paste.
6. At the top left it says *Untitled project*. Click it and call it **Touch to Gaze**, so you recognize it in Google's questions.
7. Click the **Save** icon (a small disk).

## 3. Switch it on

1. At the top right, click **Deploy → New deployment**.
2. Next to *Select type*, click the gear and choose **Web app**.
3. Set **Execute as** to **Me**, and **Who has access** to **Anyone**.
4. Click **Deploy**, then **Authorize access**, and choose the same Gmail account.
5. Now comes **Google's warning. Don't worry, it is expected**: the next part goes through it click by click. With *Only send* you allow the script to send email and to read this one Sheet, and it cannot read the person's email. With *Send and read*, Google asks for the whole mailbox: [why, and what the script does with it](#read).
6. Copy the **Web app** link. It ends in `/exec`.

## Google's warning: what it means

In step 3, Google shows a page with a warning sign: **"Google hasn't verified this app"**. It looks alarming. **You can expect it, and it doesn't mean that something is wrong.**

**Why it appears:** companies that offer an app to many people can have it checked by Google first. You are not installing a company's app. You are adding a small script to your own account, for your own family, so nobody at Google has checked it, and Google says so. It is a good warning: it protects people who are tricked into this by a stranger.

**Why you can go on here:** you copied the script yourself from Touch to Gaze, and it runs only in your own Google account. Anyone can [read what it does](../src/send/gmailScript.gs). It has no way to send anything to us or to another company.

**When to stop:** if you did *not* start this yourself, if the script came by email, message or phone instead of from the app, or if somebody is pushing you to hurry. That is what the warning is for.

| What Google shows | What to do |
| --- | --- |
| *Choose an account* | Choose the Gmail account the emails should come from. |
| **"Google hasn't verified this app"** | Click the small word **Advanced** at the bottom left. (The large button *Back to safety* ends the set-up. Nothing breaks: you can start step 3 again.) |
| *Go to Touch to Gaze (unsafe)* | Click it. "Unsafe" here means "not checked by Google". The name is the one you gave the script. |
| *Touch to Gaze wants access to your Google Account* | If there are boxes, tick them all. Then **Allow** or **Continue**. |

**Changed your mind?** You can take the permission back at any time: [your Google Account → Third-party apps and services](https://myaccount.google.com/connections) → *Touch to Gaze* → delete. Sending from the app then stops.

## 4. Connect the app

1. In Touch to Gaze, choose **3. Paste the link**. The browser may ask whether the app may read the clipboard: allow it.
2. The names appear. Write "hello", choose **Send**, choose yourself, and **Yes, send**.
3. Check that the email arrived. If it is in the spam folder, mark it as *not spam*.

**Another device too?** For example, you set it up on a computer and the person uses a tablet. In the app, choose **Send → People and settings… → Use on another device too**. It copies the link together with the key. Email it to yourself, open that email on the other device, copy the link, and there choose **Send → Set up sending → Turn on sending → 3. Paste the link**. Then delete that email.

<a name="read"></a>

## Read emails in the app too

Optional. Emails from the people on the list appear in Touch to Gaze, in large text, and their photos as large as the screen allows. The person can have the emails read aloud and answer them.

**What this allows:** Google has no permission for "only emails from these people". The script therefore gets access to the whole mailbox, and Google's question sounds alarming: it lists reading, sending and even deleting email. The script itself only passes on emails and photos from people in the Sheet, from the last two weeks, and it changes and deletes nothing. [You can read it here.](../src/send/gmailReading.gs) If you would rather not, sending works without it.

**You chose *Send and read* in step 2?** Then there is nothing more to do.

**You only send so far, or you set up reading before there were photos?** Then the script needs to be replaced once:

1. In the app, choose **Messages** (or **Send**) **→ People and settings…**, then **Read emails here too** or **Show photos too**. If the app asks, choose **Show emails here**. Then choose **2. Copy the script**.
2. Open the Google Sheet, then **Extensions → Apps Script**. Delete everything in the large box, paste, and click **Save**.
3. Only if reading is new: at the top, choose **allowReading** in the list of functions and click **Run**. Google asks for permission again, with [the same warning](#googles-warning-what-it-means): it is expected here too.
4. Click **Deploy → Manage deployments**, then the **pencil**. Under **Version**, choose **New version**, then **Deploy**. The link stays the same. (Please don't use *New deployment* here: it would make a different link.)
5. Back in the app, choose **3. Try it**. The emails appear.

**Good to know**

- The app looks every 5 minutes while it is open, and at once when it starts, when the internet comes back and when *Messages* is opened. A new email shows as a sign on the *Messages* tile. Nothing pops up over what the person is doing.
- Without internet, everything else goes on as usual. Emails that have already arrived stay readable until the app is closed.
- Emails are read aloud in the device's voice, not the person's own, so nobody mistakes them for the person speaking.
- Photos: open the email and choose **See photos**. *Help* and *Pause* stay on the screen. Other attachments, such as PDFs, open only in Gmail.
- Some photos from iPhones (HEIC) and very large ones can't be shown here. They can be seen in Gmail.
- An answer goes only to the person who wrote, not to others who got the same email.

## Later

- **Add or remove someone:** change the Google Sheet, then in the app choose **Send → People and settings… → Get the list again**. Nothing else is needed.
- **Limit:** a normal Gmail account can send to about 100 people a day this way.
- **Answers** arrive in the person's Gmail inbox, and in Touch to Gaze if you turned on reading.
- **Keep the script and the link private.** The link does nothing without the key inside the script. Someone who has both could send emails in the person's name to people in the Sheet, and read recent emails from them if reading is on. If they get out: in Apps Script, choose **Deploy → Manage deployments** and archive it, then make a new deployment.
- **Stop:** *Send → People and settings… → Turn sending off*. To undo everything, also archive the deployment and delete the Sheet.

## If something does not work

| What you see | What to do |
| --- | --- |
| *Google did not answer* | *Who has access* must be **Anyone** (not "Anyone with Google account"). Change it in **Deploy → Manage deployments → pencil**. |
| *That is not the link from Google* | Copy the link under **Web app**. A link that ends in `/dev` or begins with `docs.google.com` is a different one. |
| *The list is empty* | Names in column A, addresses in column B, on the first tab of the Sheet. |
| *Google still has an earlier script* | Copy the script from the app again, paste it over the old one, save, then **Deploy → Manage deployments → pencil → New version → Deploy**. |
| A person is missing | Look for a typing mistake or a space in the address. One address per row. |
| *Gmail could not send it* | Open Apps Script → **Executions** to see the reason. |
| "Anyone" is not offered | Some work and school accounts don't allow it. Use a normal Gmail account. |
