# Setting up Send (for a helper)

After this, the person can send what they write as an email, by themselves, to the people they choose. You set it up once. It takes about 10 minutes and costs nothing.

**You need:** a Gmail account (the person's own is best, so the emails come from them and the answers go to them), and the computer or tablet that runs Touch to Gaze. A computer is easier for this part.

**How it works:** you put a small script into the person's own Google account. When they choose *Send*, the app hands the message to that script, and the script sends it from their Gmail. No other company is involved.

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
2. Choose **2. Copy the script**. (Or copy it from [here](../src/send/gmailScript.gs).)
3. Back in the Google Sheet, open the menu **Extensions → Apps Script**. A new tab opens.
4. Delete everything in the large box, and paste.
5. Click the **Save** icon (a small disk).

## 3. Switch it on

1. At the top right, click **Deploy → New deployment**.
2. Next to *Select type*, click the gear and choose **Web app**.
3. Set **Execute as** to **Me**, and **Who has access** to **Anyone**.
4. Click **Deploy**, then **Authorize access**, and choose the same Gmail account.
5. Google may warn that it **hasn't verified this app**. It says this about every script people add for themselves. Go on only if this is the script you have just pasted: click **Advanced**, then **Go to … (unsafe)**, then **Allow**. You are allowing the script to send email and to read this one Sheet. It cannot read the person's email.
6. Copy the **Web app** link. It ends in `/exec`.

## 4. Connect the app

1. In Touch to Gaze, choose **3. Paste the link**. The browser may ask whether the app may read the clipboard: allow it.
2. The names appear. Write "hello", choose **Send**, choose yourself, and **Yes, send**.
3. Check that the email arrived. If it is in the spam folder, mark it as *not spam*.

If Touch to Gaze runs on another device, email yourself the link, open the email there, copy the link and do step 4 on that device.

## Later

- **Add or remove someone:** change the Google Sheet, then in the app choose **Send → Change the list… → Get the list again**. Nothing else is needed.
- **Limit:** a normal Gmail account can send to about 100 people a day this way.
- **Answers** arrive in the person's Gmail inbox, not in Touch to Gaze.
- **Keep the link private, like a key.** Someone who has it could send emails in the person's name, but only to people in the Sheet. If it gets out: in Apps Script, choose **Deploy → Manage deployments** and archive it, then make a new deployment.
- **Stop:** *Send → Change the list… → Turn sending off*. To undo everything, also archive the deployment and delete the Sheet.

## If something does not work

| What you see | What to do |
| --- | --- |
| *Google did not answer* | *Who has access* must be **Anyone** (not "Anyone with Google account"). Change it in **Deploy → Manage deployments → pencil**. |
| *That is not the link from Google* | Copy the link under **Web app**. A link that ends in `/dev` or begins with `docs.google.com` is a different one. |
| *The list is empty* | Names in column A, addresses in column B, on the first tab of the Sheet. |
| A person is missing | Look for a typing mistake or a space in the address. One address per row. |
| *Gmail could not send it* | Open Apps Script → **Executions** to see the reason. |
| "Anyone" is not offered | Some work and school accounts don't allow it. Use a normal Gmail account. |
