# Senden und Lesen einrichten (für eine Hilfsperson)

[English](EMAIL-SETUP.md) · [Español](EMAIL-SETUP.es.md) · [Français](EMAIL-SETUP.fr.md)

Danach kann die Person selbst als E-Mail senden, was sie schreibt, und zwar an Menschen, die ihr auswählt. Wenn du möchtest, kann sie auch deren E-Mails lesen und ihre Fotos sehen. **Ein einziges Skript macht das alles.** Du richtest es einmal ein. Das dauert etwa 10 Minuten und kostet nichts.

**Du brauchst:** ein Gmail-Konto (am besten das der Person selbst: Dann kommen die E-Mails von ihr, und die Antworten gehen an sie) und den Computer oder das Tablet, auf dem Touch to Gaze läuft. Am Computer geht dieser Teil leichter.

**So funktioniert es:** Du fügst ein kleines Skript in das Google-Konto der Person ein. Wählt sie *Senden*, übergibt die App die Nachricht an dieses Skript, und das Skript verschickt sie über ihr Gmail. Keine andere Firma ist beteiligt.

**Gut zu wissen, bevor du anfängst:** Unterwegs zeigt Google eine Warnung, dass es diese App nicht überprüft hat. Das ist zu erwarten und wird [weiter unten erklärt](#warnung), Klick für Klick.

> **Nicht für Notfälle.** Eine E-Mail wird vielleicht erst spät gelesen. Für alles Dringende bleibt es bei *Hilfe*, der Klingel oder dem Telefon.

*Die Namen der Tasten bei Google können etwas anders lauten. In Klammern steht der englische Name.*

## 1. Die Liste der Personen

1. Melde dich in dem Gmail-Konto an, von dem die E-Mails kommen sollen.
2. Öffne [sheets.new](https://sheets.new). Es erscheint eine neue, leere Google-Tabelle. Gib ihr einen Namen, zum Beispiel *Meine Leute*.
3. Schreibe die Namen in Spalte A und die E-Mail-Adressen in Spalte B, eine Person pro Zeile:

   |   | A | B |
   | --- | --- | --- |
   | 1 | Anna | anna@example.com |
   | 2 | Papa | papa@example.com |

Die Namen stehen später auf den Tasten. **Trage auch deine eigene Adresse ein**, für den ersten Versuch.

## 2. Das Skript einfügen

1. Wähle in Touch to Gaze **Senden**, dann **Senden einrichten**, lies die Seite und wähle **Senden einschalten**.
2. Wähle **Nur senden** oder **Senden und lesen**, wenn E-Mails und Fotos auch in der App erscheinen sollen. [Was du damit erlaubst](#read), steht weiter unten. Du kannst es später ändern.
3. Wähle **2. Skript kopieren**. Die App setzt einen geheimen Schlüssel ein. Kopiere das Skript deshalb bitte nur aus der App.
4. Öffne in der Google-Tabelle das Menü **Erweiterungen → Apps Script** (Extensions). Ein neuer Tab geht auf.
5. Lösche alles, was im großen Feld steht, und füge das Kopierte ein.
6. Oben links steht *Unbenanntes Projekt* (Untitled project). Klicke darauf und nenne es **Touch to Gaze**, damit du es in Googles Fragen wiedererkennst.
7. Klicke auf das Symbol **Speichern** (eine kleine Diskette).

## 3. Einschalten

1. Klicke oben rechts auf **Bereitstellen → Neue Bereitstellung** (Deploy → New deployment).
2. Klicke neben *Typ auswählen* auf das Zahnrad und wähle **Web-App** oder **Webanwendung** (Web app).
3. Stelle **Ausführen als** (Execute as) auf **Ich** und **Zugriff** (Who has access) auf **Jeder** (Anyone).
4. Klicke auf **Bereitstellen**, dann auf **Zugriff autorisieren** (Authorize access), und wähle dasselbe Gmail-Konto.
5. Jetzt kommt **Googles Warnung. Keine Sorge, sie ist zu erwarten:** Der nächste Abschnitt führt dich Klick für Klick hindurch. Bei *Nur senden* erlaubst du dem Skript, E-Mails zu senden und diese eine Tabelle zu lesen; die E-Mails der Person kann es nicht lesen. Bei *Senden und lesen* fragt Google nach dem ganzen Postfach: [warum, und was das Skript damit tut](#read).
6. Kopiere den Link unter **Web-App**. Er endet mit `/exec`.

<a name="warnung"></a>

## Googles Warnung: was sie bedeutet

In Schritt 3 zeigt Google eine Seite mit einem Warnzeichen: **„Google hat diese App nicht überprüft“**. Das sieht bedrohlich aus. **Es ist zu erwarten und bedeutet nicht, dass etwas nicht stimmt.**

**Warum sie erscheint:** Firmen, die eine App vielen Menschen anbieten, können sie vorher von Google prüfen lassen. Du installierst aber keine App einer Firma. Du fügst ein kleines Skript in dein eigenes Konto ein, für deine eigene Familie. Bei Google hat es also niemand geprüft, und das sagt Google. Die Warnung ist sinnvoll: Sie schützt Menschen, die von Fremden dazu überredet werden.

**Warum du hier weitermachen kannst:** Du hast das Skript selbst aus Touch to Gaze kopiert, und es läuft nur in deinem eigenen Google-Konto. Jeder kann [nachlesen, was es tut](../src/send/gmailScript.gs) (auf Englisch). Es sendet nichts an uns oder an eine andere Firma.

**Wann du aufhören solltest:** wenn du das hier *nicht* selbst angefangen hast, wenn das Skript per E-Mail, Nachricht oder Telefon kam statt aus der App, oder wenn dich jemand drängt. Genau dafür gibt es die Warnung.

| Was Google zeigt | Was du tust |
| --- | --- |
| *Konto auswählen* | Wähle das Gmail-Konto, von dem die E-Mails kommen sollen. |
| **„Google hat diese App nicht überprüft“** | Klicke unten links auf das kleine Wort **Erweitert** (Advanced). (Die große Taste *Zurück zu sicherer Website* beendet das Einrichten. Dabei geht nichts kaputt: Du kannst Schritt 3 neu beginnen.) |
| *Touch to Gaze öffnen (unsicher)* | Klicke darauf. „Unsicher“ heißt hier „nicht von Google geprüft“. Der Name ist der, den du dem Skript gegeben hast. |
| *Touch to Gaze möchte auf dein Google-Konto zugreifen* | Gibt es Kästchen, setze überall ein Häkchen. Dann **Zulassen** oder **Weiter** (Allow / Continue). |

**Anders überlegt?** Du kannst die Erlaubnis jederzeit zurücknehmen: [dein Google-Konto → Drittanbieter-Apps und -Dienste](https://myaccount.google.com/connections) → *Touch to Gaze* → löschen. Dann sendet die App nicht mehr.

## 4. Die App verbinden

1. Wähle in Touch to Gaze **3. Link einfügen**. Vielleicht fragt der Browser, ob die App die Zwischenablage lesen darf: Erlaube es.
2. Die Namen erscheinen. Schreibe „Hallo“, wähle **Senden**, wähle dich selbst und **Ja, senden**.
3. Sieh nach, ob die E-Mail angekommen ist. Liegt sie im Spam-Ordner, markiere sie als *Kein Spam*.

**Auch auf einem anderen Gerät?** Zum Beispiel, wenn du am Computer einrichtest und die Person ein Tablet benutzt: Wähle in der App **Senden → Personen und Einstellungen … → Auch auf einem anderen Gerät**. Das kopiert den Link mit dem Schlüssel. Schicke ihn dir selbst per E-Mail, öffne sie auf dem anderen Gerät, kopiere den Link und wähle dort **Senden → Senden einrichten → Senden einschalten → 3. Link einfügen**. Lösche danach diese E-Mail.

<a name="read"></a>

## E-Mails auch in der App lesen

Wenn du möchtest: E-Mails von den Personen auf der Liste erscheinen in Touch to Gaze, in großer Schrift, und ihre Fotos so groß wie möglich. Die Person kann sich die E-Mails vorlesen lassen und sie beantworten.

**Was du damit erlaubst:** Google kennt keine Erlaubnis „nur E-Mails von diesen Personen“. Das Skript bekommt deshalb Zugriff auf das ganze Postfach, und Googles Frage klingt beunruhigend: Sie nennt Lesen, Senden und sogar Löschen. Das Skript selbst gibt nur E-Mails und Fotos von Personen aus der Tabelle weiter, aus den letzten zwei Wochen, und es ändert und löscht nichts. [Hier steht, was es tut](../src/send/gmailReading.gs) (auf Englisch). Wenn du das nicht möchtest: Senden geht auch ohne.

**Du hast in Schritt 2 *Senden und lesen* gewählt?** Dann ist nichts weiter zu tun.

**Bisher wird nur gesendet, oder das Lesen wurde eingerichtet, bevor es Fotos gab?** Dann muss das Skript einmal ersetzt werden:

1. Wähle in der App **Senden** (oder **Nachrichten**) **→ Personen und Einstellungen …**, dann **E-Mails auch hier lesen** oder **Auch Fotos zeigen**. Fragt die App nach, wähle **E-Mails hier zeigen**. Wähle dann **2. Skript kopieren**.
2. Öffne die Google-Tabelle, dann **Erweiterungen → Apps Script**. Lösche alles im großen Feld, füge das Kopierte ein und klicke auf **Speichern**.
3. Nur wenn das Lesen neu ist: Wähle oben in der Liste der Funktionen **allowReading** und klicke auf **Ausführen** (Run). Google fragt noch einmal um Erlaubnis, mit [derselben Warnung](#warnung): Sie ist auch hier zu erwarten.
4. Klicke auf **Bereitstellen → Bereitstellungen verwalten** (Manage deployments), dann auf den **Stift**. Wähle bei **Version** die Option **Neue Version** und dann **Bereitstellen**. Der Link bleibt gleich. (Bitte nicht *Neue Bereitstellung*: Das ergäbe einen anderen Link.)
5. Wähle in der App **3. Ausprobieren**. Die E-Mails erscheinen.

**Gut zu wissen**

- Die App sieht alle 5 Minuten nach, solange sie offen ist, und sofort beim Start, wenn das Internet wieder da ist und wenn *Nachrichten* geöffnet wird. Eine neue E-Mail zeigt sich auf der Taste *Nachrichten*. Nichts springt ins Bild.
- Ohne Internet läuft alles andere weiter. Schon angekommene E-Mails bleiben lesbar, bis die App geschlossen wird.
- Vorgelesen wird mit der Stimme des Geräts, nicht mit der eigenen Stimme der Person, damit niemand sie verwechselt.
- Fotos: E-Mail öffnen und **Fotos ansehen** wählen. *Hilfe* und *Blickpause* bleiben auf dem Bildschirm. Andere Anhänge, zum Beispiel PDFs, lassen sich nur in Gmail öffnen.
- Manche Fotos von iPhones (HEIC) und sehr große Fotos lassen sich hier nicht zeigen. In Gmail sind sie zu sehen.
- Eine Antwort geht nur an die Person, die geschrieben hat, nicht an andere Empfänger.

## Später

- **Jemanden hinzufügen oder entfernen:** Ändere die Google-Tabelle, dann in der App **Senden → Personen und Einstellungen … → Liste neu holen**. Mehr ist nicht nötig.
- **Grenze:** Ein normales Gmail-Konto kann so an etwa 100 Personen am Tag senden.
- **Halte Skript und Link geheim.** Der Link allein, ohne den Schlüssel im Skript, bewirkt nichts. Wer beides hat, könnte im Namen der Person an die Leute in der Tabelle schreiben und, wenn das Lesen an ist, deren neuere E-Mails lesen. Falls beides bekannt wird: In Apps Script **Bereitstellen → Bereitstellungen verwalten** wählen, archivieren und eine neue Bereitstellung anlegen.
- **Ausschalten:** *Senden → Personen und Einstellungen … → Senden ausschalten*. Um alles rückgängig zu machen, archiviere auch die Bereitstellung und lösche die Tabelle.

## Wenn etwas nicht klappt

| Was du siehst | Was hilft |
| --- | --- |
| *Google hat nicht geantwortet* | Der Zugriff muss auf **Jeder** stehen (nicht „Jeder mit Google-Konto“). Ändere es unter **Bereitstellen → Bereitstellungen verwalten → Stift**. |
| *Das ist nicht der Link von Google* | Kopiere den Link unter **Web-App**. Ein Link, der mit `/dev` endet oder mit `docs.google.com` beginnt, ist ein anderer. |
| *Die Liste ist leer* | Namen in Spalte A, Adressen in Spalte B, auf dem ersten Tabellenblatt. |
| *Bei Google liegt noch ein früheres Skript* | Skript noch einmal aus der App kopieren, über das alte einfügen, speichern, dann **Bereitstellen → Bereitstellungen verwalten → Stift → Neue Version → Bereitstellen**. |
| Eine Person fehlt | Suche nach einem Tippfehler oder Leerzeichen in der Adresse. Eine Adresse pro Zeile. |
| *Gmail konnte die Nachricht nicht senden* | In Apps Script unter **Ausführungen** (Executions) steht der Grund. |
| „Jeder“ gibt es nicht zur Auswahl | Manche Firmen- und Schulkonten erlauben das nicht. Nimm ein normales Gmail-Konto. |
