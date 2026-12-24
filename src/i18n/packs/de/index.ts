import type { LanguagePack } from '../types';
import messages from './messages.json';

/*
 * German: Germany, Austria, Switzerland. FIRST DRAFT, to be checked by native speakers
 * and speech therapists (docs/LANGUAGES.md has the checklist).
 *
 * Boards never need du or Sie: care requests use the infinitive ("Bitte absaugen"), short, polite
 * and right for everyone. Elsewhere du comes first and Sie is one tile away (D-031).
 */
export const de: LanguagePack = {
  code: 'de',
  messages,
  address: { familiar: 'du', polite: 'Sie' },
  gendered: false,
  regions: {
    'de-DE': { name: 'Deutschland', keys: ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnm,.?ß'], extra: '-' },
    'de-AT': {
      name: 'Österreich',
      keys: ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnm,.?ß'],
      extra: '-',
      swaps: [
        ['Guten Tag', 'Grüß Gott'],
        ['Tschüss', 'Baba'],
        ['das Kissen', 'den Polster'],
        ['Kissen', 'Polster'],
        ['Sessel', 'Fauteuil'],
        ['Stuhl', 'Sessel'],
        ['Januar', 'Jänner'],
        ['Brötchen', 'Semmel'],
      ],
    },
    'de-CH': {
      name: 'Schweiz',
      keys: ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnm,.?'],
      extra: "-'",
      swaps: [
        ['ß', 'ss'],
        ['Guten Tag', 'Grüezi'],
        ['Tschüss', 'Tschau'],
        ['ein Eis', 'eine Glace'],
        ['Abendessen', 'Nachtessen'],
        ['Frühstück', 'Morgenessen'],
        ['Krankenhaus', 'Spital'],
        ['die Pflegekraft', 'die Pflegefachperson'],
        ['Fahrrad', 'Velo'],
        ['Brötchen', 'Brötli'],
        ['Oma', 'Grosi'],
        ['Opa', 'Grosspapi'],
      ],
    },
  },
  care: {
    yes: 'Ja',
    no: 'Nein',
    help: ['Hilfe', 'Ich brauche bitte sofort Hilfe.'],
    suction: ['Absaugen', 'Bitte absaugen.'],
    pain: ['Schmerzen', 'Ich habe Schmerzen.'],
    reposition: ['Umlagern', 'Bitte umlagern.'],
    water: ['Wasser', 'Ich möchte bitte etwas Wasser.'],
    breathe: ['Atemnot', 'Ich bekomme schlecht Luft.'],
    'hot-cold': ['Zu warm / kalt', 'Mir ist zu warm oder zu kalt.'],
    toilet: ['Toilette', 'Ich muss auf die Toilette.'],
    wait: ['Moment', 'Einen Moment bitte, ich schreibe gerade.'],
    family: 'Familie…',
    thanks: 'Danke',
    love: 'Ich liebe dich',
    snooze: 'Blickpause',
    speak: 'Sprechen',
  },
  family: {
    'f-yes': 'Ja',
    'f-no': 'Nein',
    // "Ich liebe dich" is for a partner; to children, parents and friends one says this.
    'f-love': 'Ich hab dich lieb',
    'f-proud': 'Ich bin stolz auf dich',
    'f-day': 'Wie war dein Tag?',
    'f-tired': ['Ich bin müde', 'Ich bin müde. Können wir später reden?'],
    'f-laugh': ['Lachen', 'Haha!'],
    'f-sit': ['Setz dich zu mir', 'Komm, setz dich zu mir.'],
    'f-funny': 'Das ist lustig',
    'f-miss': 'Du hast mir gefehlt',
    'f-tv': ['TV / Musik', 'Kannst du den Fernseher oder etwas Musik anmachen?'],
    'f-back': 'Zurück',
    'f-goodnight': 'Gute Nacht',
    'f-wait': ['Moment', 'Einen Moment bitte, ich schreibe gerade.'],
    'f-snooze': 'Blickpause',
    'f-speak': 'Sprechen',
  },
  phrases: [
    // Needs
    'Ich brauche Wasser', 'Ich brauche Hilfe', 'Ich brauche meine Brille', 'Ich brauche meine Medikamente', 'Ich brauche eine Pause',
    'Ich brauche ein Taschentuch', 'Ich brauche mein Handy', 'Ich brauche eine Decke', 'Ich brauche mehr Luft', 'Ich brauche den Arzt', 'Ich brauche die Pflegekraft',
    'Ich muss auf die Toilette', 'Ich muss husten', 'Ich muss abgesaugt werden', 'Ich habe Schmerzen', 'Ich habe Hunger', 'Ich habe Durst', 'Ich habe Angst',
    'Ich habe Kopfschmerzen', 'Ich habe Rückenschmerzen', 'Ich habe einen Krampf', 'Mir ist zu warm', 'Mir ist zu kalt', 'Mir ist schlecht', 'Mir ist schwindlig',
    'Mir geht es gut', 'Mir geht es besser', 'Mir geht es nicht gut', 'Ich bin müde', 'Ich bekomme schlecht Luft', 'Ich liege gut', 'Ich liege unbequem', 'Ich sitze unbequem',
    'Mein Mund ist trocken', 'Meine Augen sind trocken', 'Meine Beine tun weh', 'Mein Nacken tut weh', 'Mein Arm liegt nicht gut', 'Meine Nase juckt', 'Meine Maske sitzt nicht richtig',
    'Bitte absaugen', 'Bitte umlagern', 'Bitte warten', 'Bitte aufhören', 'Bitte langsam', 'Bitte vorsichtig', 'Bitte den Kopf anheben', 'Bitte das Kopfteil höher stellen', 'Bitte das Kopfteil tiefer stellen',
    'Bitte das Kissen zurechtrücken', 'Bitte die Tür zumachen', 'Bitte das Fenster aufmachen', 'Bitte das Fenster zumachen', 'Bitte das Licht ausmachen', 'Bitte das Licht anmachen',
    'Bitte an der Nase kratzen', 'Bitte die Augen abwischen', 'Bitte den Mund abwischen', 'Bitte den Arm bewegen', 'Bitte die Beine bewegen', 'Bitte die Brille putzen', 'Bitte die Brille aufsetzen', 'Bitte die Brille abnehmen',
    'Bitte die Maske zurechtrücken', 'Bitte die Sonde prüfen', 'Bitte das Gerät aufladen', 'Bitte den Arzt rufen',
    '{Kannst du|Können Sie} mir helfen', '{Kannst du|Können Sie} herkommen', '{Kannst du|Können Sie} den Fernseher anmachen', '{Kannst du|Können Sie} den Fernseher ausmachen',
    '{Kannst du|Können Sie} es lauter machen', '{Kannst du|Können Sie} es leiser machen', '{Kannst du|Können Sie} Musik anmachen', '{Kannst du|Können Sie} mir das vorlesen', '{Kannst du|Können Sie} meine Familie anrufen',
    '{Kannst du|Können Sie} das bitte wiederholen', '{Kannst du|Können Sie} bitte langsamer sprechen', '{Bleib|Bleiben Sie} bitte bei mir',
    // Social
    'Ich liebe dich', 'Ich dich auch', 'Ich hab dich lieb', 'Ich hab dich auch lieb', 'Danke', 'Vielen Dank', 'Danke für {deine|Ihre} Hilfe', 'Danke, dass {du da bist|Sie da sind}', 'Gern geschehen',
    'Guten Morgen', 'Guten Tag', 'Guten Abend', 'Gute Nacht', 'Schlaf gut', 'Tschüss', 'Bis morgen', 'Bis später', 'Bis bald', 'Wie geht es {dir|Ihnen}', 'Wie war dein Tag', 'Wie geht es den Kindern',
    'Du hast mir gefehlt', 'Ich bin stolz auf dich', 'Ich freue mich, {dich|Sie} zu sehen', 'Das ist lustig', 'Das ist eine gute Nachricht', 'Schönen Tag noch', 'Setz dich zu mir', 'Erzähl mir von deinem Tag',
    'Was gibt es Neues', 'Was hast du heute gemacht', 'Wie spät ist es', 'Was gibt es zum Abendessen', 'Wer kommt heute', 'Wann ist mein Termin', 'Wo ist meine Brille', 'Gehen wir heute raus',
    // Conversation repair
    'Ja', 'Nein', 'Vielleicht', 'Ich weiß nicht', 'Ich bin nicht sicher', 'Das stimmt', 'Das sehe ich anders', 'Das meinte ich nicht', '{Lass|Lassen Sie} mich bitte ausreden', 'Einen Moment bitte',
    'Ich möchte etwas sagen', 'Ich schreibe noch', '{Du hast|Sie haben} mich richtig verstanden', '{Du hast|Sie haben} mich falsch verstanden', 'Jetzt nicht', 'Noch nicht', 'Später bitte', 'Fast', 'Genau', 'Egal',
    'Ich möchte nach draußen', 'Ich möchte fernsehen', 'Ich möchte Musik hören', 'Ich möchte ins Bett', 'Ich möchte aufstehen', 'Ich möchte mich aufsetzen', 'Ich möchte allein sein', 'Ich möchte mit {dir|Ihnen} reden',
    'Ich hätte gern einen Tee', 'Ich hätte gern einen Kaffee', 'Ich hätte gern ein Eis', 'Ich möchte mich jetzt ausruhen', 'Ich denke darüber nach', '{Mach dir|Machen Sie sich} keine Sorgen', 'Bitte nicht anfassen',
  ],
  words: (
    'ich du er sie es wir ihr Sie mir mich dir dich ihm ihn uns euch der die das den dem ein eine einen einem und oder aber nicht kein keine ja nein bitte danke ' +
    'ist sind war bin bist habe hast hat haben kann kannst können könnte möchte will muss soll brauche gibt geht komm kommen machen mach sagen sehen hören essen trinken schlafen ' +
    'mit von zu in im auf an für bei nach vor aus um bis wenn dass weil auch noch schon nur sehr so jetzt heute morgen gestern später bald gleich immer wieder mehr weniger ' +
    'was wer wie wo wann warum hier da dort alles nichts etwas viel ein bisschen gut besser schlecht schön müde warm kalt heiß Schmerzen Hilfe Wasser Toilette Bett Rollstuhl Stuhl Kissen Decke Brille Handy Fernseher Musik ' +
    'Familie Frau Mann Tochter Sohn Mama Papa Mutter Vater Oma Opa Bruder Schwester Freund Freundin Freunde Kinder Arzt Ärztin Pflege Maske Absaugen umlagern drehen aufsetzen hinlegen ' +
    'Arm Arme Bein Beine Rücken Nacken Kopf Augen Mund Nase Fuß Füße Hand Hände Tag Abend Nacht Woche Hunger Durst Tee Kaffee Saft Frühstück Mittagessen Abendessen draußen drinnen Haus Zimmer Tür Fenster Licht ' +
    'aufmachen zumachen anmachen ausmachen wischen kratzen Termin Besuch vergessen verstehen meinen Entschuldigung lustig toll wunderbar glücklich traurig stolz Liebe lieb'
  ).split(' '),
  say: {
    essentials: [
      ['Ja', 'So, wie Sie es meistens sagen. Für ein festeres „Ja!“ nehmen Sie „Eigene Worte“.'], ['Nein', 'So, wie Sie es meistens sagen. Ein festeres „Nein!“ geht später mit „Eigene Worte“.'],
      ['Vielleicht'], ['Ich weiß nicht'], ['Bitte'], ['Danke'], ['Vielen Dank'], ['Gern geschehen'], ['Entschuldigung'], ['Okay'], ['Natürlich'], ['Jetzt nicht'], ['Später'],
      ['Moment', undefined, ['Einen Moment bitte, ich schreibe gerade']], ['Stopp'], ['Genau'], ['Das stimmt nicht'], ['Egal'], ['Mir geht’s gut'], ['Ich bin nicht sicher'], ['Gut'], ['Noch einmal, bitte'], ['Fertig'],
    ],
    needs: [
      ['Ich brauche Hilfe', undefined, ['Ich brauche bitte sofort Hilfe', 'Hilfe']], ['Komm bitte her'], ['Ich brauche dich jetzt', 'Sagen Sie es dringend.'], ['Ich habe Schmerzen', undefined, ['Schmerzen']],
      ['Ich bekomme schlecht Luft', 'So, wie Sie es sagen würden, wenn es wirklich so wäre.', ['Atemnot']], ['Bitte absaugen', undefined, ['Absaugen']],
      ['Ich möchte etwas Wasser', undefined, ['Ich möchte bitte etwas Wasser', 'Wasser']], ['Ich habe Durst'], ['Ich habe Hunger'], ['Ich muss auf die Toilette', undefined, ['Toilette']],
      ['Bitte umlagern', undefined, ['Umlagern']], ['Bitte den Kopf anheben'], ['Bitte den Arm bewegen'], ['Bitte die Beine bewegen'], ['Ich liege unbequem'], ['Mir ist zu warm'], ['Mir ist zu kalt'],
      ['Mir ist zu warm oder zu kalt', 'Für die Taste „Zu warm / kalt“.', ['Zu warm / kalt']], ['Bitte zudecken'], ['Bitte die Decke wegnehmen'], ['Meine Nase juckt'], ['Bitte am Rücken kratzen'], ['Bitte die Augen abwischen'],
      ['Meine Augen sind trocken'], ['Bitte den Mund abwischen'], ['Ich brauche meine Medikamente'], ['Bitte das Licht ausmachen'], ['Bitte das Licht anmachen'], ['Bitte das Fenster aufmachen'], ['Bitte die Tür zumachen'],
      ['Ich möchte mich aufsetzen'], ['Ich möchte mich hinlegen'], ['Ich bin müde', undefined, ['Ich bin müde. Können wir später reden']], ['Ich möchte mich ausruhen'], ['Ich möchte schlafen'], ['Bitte den Arzt rufen'],
      ['Bitte die Maske prüfen'], ['Meine Maske ist undicht'], ['Bitte das Kissen zurechtrücken'], ['Bitte das Gerät aufladen'],
    ],
    love: [
      ['Ich liebe dich', 'Zu der Person, zu der Sie es am häufigsten sagen.'], ['Ich dich auch'], ['Ich hab dich lieb', 'Für Kinder, Enkel, Eltern, Freunde. Mit Namen klingt es noch persönlicher: „Eigene Worte“.'], ['Ich hab dich auch lieb'],
      ['Ich hab dich so lieb'], ['Ich bin stolz auf dich'], ['Ich bin so stolz auf dich'], ['Du fehlst mir'], ['Du hast mir gefehlt'], ['Komm, setz dich zu mir', undefined, ['Setz dich zu mir']], ['Schön, dass du da bist'],
      ['Danke, dass du dich um mich kümmerst'], ['Du machst mich glücklich'], ['Du bist ein Schatz'], ['Komm, lass dich drücken'], ['Gib mir einen Kuss'], ['Träum was Schönes'], ['Gute Nacht, schlaf gut'], ['Ich denk an dich'],
      ['Seid lieb zueinander'], ['Mach dir keine Sorgen um mich'], ['Wir schaffen das'], ['Das hast du toll gemacht'], ['Ich glaube an dich'],
    ],
    reactions: [
      ['Echt?'], ['Wow'], ['Oh nein'], ['Ach du liebe Zeit'], ['Super'], ['Das ist lustig'], ['Das ist interessant'], ['Das freut mich für dich'], ['Glückwunsch'], ['Quatsch'], ['Das gibt’s doch nicht'], ['Das finde ich auch'],
      ['Das sehe ich anders'], ['Genau'], ['Auf jeden Fall'], ['Ich auch'], ['Na gut'], ['Klingt gut'], ['Wie schön'], ['Toll'], ['Aua'], ['Ach so'], ['Na ja'], ['Gut gemacht'], ['Viel Glück'],
    ],
    sounds: [
      ['(Lachen)', 'Ihr echtes Lachen. Denken Sie an etwas Lustiges, oder lassen Sie sich zum Lachen bringen.', ['Haha!', 'Lachen']], ['(lautes Lachen)'], ['(Kichern)'], ['(Seufzen)'], ['(mhm, zustimmend)'], ['(mm-mm, ablehnend)'],
      ['(hm, nachdenklich)'], ['(oh!, beeindruckt)'], ['(ach!, gerührt)'], ['(puh)'], ['(psst)'], ['(Gähnen)'], ['(ein Lieblingslied summen)'], ['(Räuspern, um sich bemerkbar zu machen)'], ['(ein Luftkuss)'],
    ],
    greetings: [
      ['Hallo'], ['Guten Morgen'], ['Guten Tag'], ['Guten Abend'], ['Gute Nacht'], ['Schön, dass du wieder da bist'], ['Komm rein'], ['Schön, {dich|Sie} zu sehen'], ['Wie geht’s?'], ['Wie war dein Tag?'], ['Wie ist es gelaufen?'],
      ['Auf Wiedersehen'], ['Tschüss'], ['Bis bald'], ['Bis morgen'], ['Mach’s gut'], ['Komm gut heim'], ['Danke für {deinen|Ihren} Besuch'], ['Schönen Tag noch'],
    ],
    feelings: [
      ['Ich bin glücklich'], ['Ich bin traurig'], ['Ich bin wütend'], ['Ich bin frustriert'], ['Ich mache mir Sorgen'], ['Ich habe Angst'], ['Mir ist langweilig'], ['Ich fühle mich einsam'], ['Ich freue mich so'], ['Mir geht es besser'],
      ['Heute geht es mir schlechter'], ['Ich habe einen schlechten Tag'], ['Ich habe einen guten Tag'], ['Ich brauche einen Moment'], ['Ich möchte ein bisschen allein sein'], ['Bleib bitte bei mir'], ['Ich bin dankbar'], ['Es ist gut, wirklich'], ['Das hat mich verletzt'], ['Du hast mir den Tag gerettet'],
    ],
    body: [
      ['Hier tut es weh'], ['Es tut sehr weh'], ['Es tut ein bisschen weh'], ['Ich habe Kopfschmerzen'], ['Mein Rücken tut weh'], ['Mein Nacken tut weh'], ['Ich habe einen Krampf'], ['Meine Beine tun weh'], ['Mir ist schlecht'], ['Mir ist schwindlig'],
      ['Ich fühle mich schwach'], ['Ich bin außer Atem'], ['Ich muss husten'], ['Ich habe mich verschluckt', 'Sagen Sie es dringend.'], ['Ich kann nicht schlucken'], ['Mein Mund ist trocken'], ['Es juckt'], ['So ist es besser'], ['Etwas höher'], ['Etwas tiefer'], ['Etwas weiter links'], ['Etwas weiter rechts'], ['Genau da'], ['Ich liege gut'],
    ],
    conversation: [
      ['Einen Moment bitte, ich schreibe gerade', undefined, ['Moment']], ['Lass mich bitte ausreden'], ['Ich bin noch nicht fertig'], ['Ich möchte etwas sagen'], ['Das meinte ich nicht'], ['Du hast mich falsch verstanden'], ['Ja, genau das meinte ich'],
      ['Frag mich mit Ja oder Nein'], ['Sag das bitte noch einmal'], ['Sprich bitte langsamer'], ['Bitte nicht für mich antworten'], ['Schau mich an, wenn du mit mir sprichst'], ['Ich höre dich gut'], ['Ich verstehe alles'], ['Können wir das Thema wechseln?'], ['Reden wir später weiter'], ['Was meinst du?'], ['Erzähl mir mehr'], ['Weißt du noch?'], ['Übrigens'],
    ],
    humour: [
      ['War nur Spaß'], ['Sehr witzig'], ['Das hab ich gehört'], ['Ich hab’s dir ja gesagt'], ['Wer’s glaubt'], ['Nicht schlecht, oder?'], ['Von mir hast du das nicht'], ['Ich bin nicht taub, ich bin langsam'], ['Ich laufe nicht weg'], ['Darauf trinken wir'], ['Hier bestimme immer noch ich'], ['Typisch'],
    ],
    questions: [
      ['Wie spät ist es?'], ['Welcher Tag ist heute?'], ['Wer kommt heute?'], ['Was gibt es zu essen?'], ['Wann kommst du nach Hause?'], ['Wo bist du?'], ['Was ist los?'], ['Geht es dir gut?'], ['Hast du schon gegessen?'], ['Wie ist das Wetter?'], ['Was machen wir heute?'], ['Kannst du mir helfen?'], ['Was kommt im Fernsehen?'], ['Wer hat angerufen?'], ['Warum?'],
    ],
    helpers: [
      ['Bitte erst sagen, was {du machst|Sie machen}'], ['Bitte langsam'], ['Bitte vorsichtig'], ['Stopp, das tut weh'], ['Bitte den Kopf stützen'], ['Zuerst die Beine, dann der Oberkörper'], ['Bitte die Hand flach hinlegen'], ['Bitte prüfen, ob die Klingel erreichbar ist'], ['Bitte den Bildschirm so stellen, dass ich ihn sehe'], ['Bitte die Brille aufsetzen'], ['Bitte die Tür offen lassen'], ['So ist es gut, danke'], ['Danke, {du machst|Sie machen} das sehr gut'],
    ],
    phone: [
      ['Hallo, ich spreche mit einem Computer. Bitte haben Sie etwas Geduld.', 'Für Anrufe bei Leuten, die Sie nicht kennen.'], ['Bitte legen Sie nicht auf'], ['Ich brauche etwas länger zum Antworten'], ['Einen Moment, ich hole jemanden'], ['Können Sie später noch einmal anrufen?'], ['Bitte schicken Sie mir eine E-Mail'], ['Wer ist da?'], ['Kommen Sie bitte herein'], ['Bitte stellen Sie das Paket vor die Tür'], ['Nein danke, kein Interesse'],
    ],
    outings: [
      ['Einen Tisch für zwei, bitte'], ['Ich hätte gern einen Kaffee'], ['Die Rechnung, bitte'], ['Wo ist die Toilette?'], ['Gibt es einen Eingang ohne Stufen?'], ['Wo ist der Aufzug?'], ['Könnten Sie mir bitte helfen?'], ['Was kostet das?'], ['Ich schaue mich nur um'], ['Ich habe einen Termin'], ['Bitte sprechen Sie direkt mit mir'], ['Können wir nach Hause fahren?'], ['Hier ist es schön'],
    ],
    occasions: [
      ['Alles Gute zum Geburtstag'], ['Herzlichen Glückwunsch'], ['Frohe Weihnachten'], ['Einen guten Rutsch', 'Vor Silvester.'], ['Ein gutes neues Jahr'], ['Frohe Ostern'], ['Alles Gute zum Hochzeitstag'], ['Alles Gute zum Muttertag'], ['Prost', 'Auch als „Zum Wohl“.'], ['Guten Appetit'], ['Gute Besserung'], ['Herzliches Beileid'], ['Schöne Ferien'], ['Gute Reise'],
    ],
  },
  yours: {
    names: [['Der Name Ihres Partners oder Ihrer Partnerin'], ['Die Namen Ihrer Kinder, jeder einzeln'], ['Die Namen Ihrer Enkel, jeder einzeln'], ['Kosenamen, die nur Sie benutzen'], ['Ihr eigener Name', 'Zum Beispiel: „Ich heiße …“'], ['Namen Ihrer Freunde'], ['Der Name Ihres Haustiers', 'So, wie Sie es rufen.'], ['Namen der Pflegekräfte'], ['Ihr Wohnort und Ihre Adresse']],
    humour: [['Ihr Lieblingsspruch'], ['Was Ihre Familie nachmacht, wenn sie Sie nachmacht'], ['Ein Witz, den Sie immer erzählen'], ['Womit Sie jemanden gern aufziehen'], ['Wie Sie freundlich schimpfen'], ['Ein Satz im Dialekt, wie Sie ihn wirklich sprechen', 'Dialekt kann keine Computerstimme so gut wie Sie.']],
    love: [['„Ich hab dich lieb“ mit jedem Namen einzeln'], ['Was Sie Ihren Kindern vor dem Schlafengehen sagen'], ['Etwas, das Sie an Ihrem Partner oder Ihrer Partnerin lieben']],
    feelings: [['Was Sie sagen, wenn Sie sich richtig freuen'], ['Was Sie sagen, wenn es Ihnen reicht']],
    greetings: [['Wie Sie sich am Telefon melden'], ['Wie Sie Ihren besten Freund oder Ihre beste Freundin begrüßen'], ['Ihr Gruß, wie man ihn bei Ihnen sagt', 'Moin, Servus, Grüß Gott, Grüezi …']],
    occasions: [['Ein Geburtstagsgruß für jede Person, mit Namen'], ['Ein paar Worte für eine Hochzeit'], ['Ihr Trinkspruch'], ['Was Sie an Heiligabend sagen']],
    legacy: [['Wie Sie Ihre große Liebe kennengelernt haben'], ['Eine Erinnerung aus Ihrer Kindheit'], ['Der beste Rat, den Sie bekommen haben'], ['Was Sie Ihren Kindern oder Enkeln wünschen'], ['Worauf Sie stolz sind'], ['Ein Familienrezept, wie Sie es erklären'], ['Eine Gutenachtgeschichte'], ['Etwas für einen schweren Tag'], ['Danke an die Menschen, die Ihnen wichtig sind'], ['Ein Gebet, ein Gedicht oder ein Segen, der Ihnen etwas bedeutet']],
  },
  quadrants: ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyz.?'],
  zones: "enisratdhulcgmobwfkzüväpößjyxq.?-'",
};
