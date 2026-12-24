import type { LanguagePack } from '../types';
import messages from './messages.json';

/*
 * French: France, Belgium, Switzerland, Canada. FIRST DRAFT, to be checked by native
 * speakers and speech therapists (docs/LANGUAGES.md has the checklist).
 *
 * "s'il {te|vous} plaît" follows the person's choice of tu or vous. [fatigué|fatiguée]
 * follows the person's own gender. Straight apostrophes here, so typed words match.
 */
export const fr: LanguagePack = {
  code: 'fr',
  messages,
  address: { informal: 'tu', formal: 'vous' },
  gendered: true,
  regions: {
    'fr-FR': { name: 'France', keys: ['azertyuiop', 'qsdfghjklm', 'wxcvbnéèàç'], extra: "'-.?" },
    'fr-BE': {
      name: 'Belgique',
      keys: ['azertyuiop', 'qsdfghjklm', 'wxcvbnéèàç'],
      extra: "'-.?",
      swaps: [
        ['aux toilettes', 'à la toilette'],
        ['mon portable', 'mon GSM'],
        // In this order: each meal's name moves along by one.
        ['dîner', 'souper'],
        ['déjeuner', 'dîner'],
        ['petit dîner', 'déjeuner'],
        ['soixante-dix', 'septante'],
        ['quatre-vingt-dix', 'nonante'],
      ],
    },
    'fr-CH': {
      name: 'Suisse',
      keys: ['qwertzuiop', 'asdfghjkl', 'yxcvbnméèàç'],
      extra: "'-.?",
      swaps: [
        ['mon portable', 'mon natel'],
        ['dîner', 'souper'],
        ['déjeuner', 'dîner'],
        ['petit dîner', 'déjeuner'],
        ['kiné', 'physio'],
        ['soixante-dix', 'septante'],
        ['quatre-vingt-dix', 'nonante'],
      ],
    },
    'fr-CA': {
      name: 'Canada',
      keys: ['qwertyuiop', 'asdfghjkl', 'zxcvbnméèàç'],
      extra: "'-.?",
      swaps: [
        ['aux toilettes', 'à la toilette'],
        ['mon portable', 'mon cellulaire'],
        ['dîner', 'souper'],
        ['déjeuner', 'dîner'],
        ['petit dîner', 'déjeuner'],
        ['kiné', 'physio'],
        ['week-end', 'fin de semaine'],
        ['Bon anniversaire', 'Bonne fête'],
        ['Bonne fête maman', 'Bonne fête des Mères'],
        ['e-mail', 'courriel'],
        // Canadian typography: no space before these marks.
        ['\u00a0?', '?'],
        ['\u00a0!', '!'],
        ['\u00a0;', ';'],
      ],
    },
  },
  care: {
    yes: 'Oui',
    no: 'Non',
    help: ['À l\'aide', "J'ai besoin d'aide tout de suite, s'il {te|vous} plaît."],
    suction: ['Aspiration', "J'ai besoin d'une aspiration, s'il {te|vous} plaît."],
    pain: ['Mal', "J'ai mal."],
    reposition: ['Position', "J'ai besoin de changer de position."],
    water: ['Eau', "Je voudrais de l'eau, s'il {te|vous} plaît."],
    breathe: ['Mal à respirer', "J'ai du mal à respirer."],
    'hot-cold': ['Trop chaud / froid', "J'ai trop chaud ou trop froid."],
    toilet: ['Toilettes', "J'ai besoin d'aller aux toilettes."],
    wait: ['Un instant', "Un instant, s'il {te|vous} plaît, je suis en train d'écrire."],
    family: 'Famille…',
    thanks: 'Merci',
    love: "Je t'aime",
    snooze: 'Pause regard',
    speak: 'Parler',
  },
  family: {
    'f-yes': 'Oui',
    'f-no': 'Non',
    'f-love': "Je t'aime",
    'f-proud': 'Je suis [fier|fière] de toi',
    'f-day': 'Ta journée était bien\u00a0?',
    'f-tired': ['Je suis [fatigué|fatiguée]', 'Je suis [fatigué|fatiguée]. On peut parler plus tard\u00a0?'],
    'f-laugh': ['Rire', 'Ha ha\u00a0!'],
    'f-sit': ['Viens près de moi', "Viens t'asseoir près de moi."],
    'f-funny': "C'est drôle",
    'f-miss': "Tu m'as manqué",
    'f-tv': ['Télé / musique', 'Tu peux mettre la télé ou de la musique\u00a0?'],
    'f-back': 'Retour',
    'f-goodnight': 'Bonne nuit',
    'f-wait': ['Un instant', "Un instant, s'il te plaît, je suis en train d'écrire."],
    'f-snooze': 'Pause regard',
    'f-speak': 'Parler',
  },
  phrases: [
    // Needs
    "J'ai besoin d'eau", "J'ai besoin d'aide", "J'ai besoin d'une aspiration", "J'ai besoin d'aller aux toilettes", "J'ai besoin de mes lunettes", "J'ai besoin de mes médicaments", "J'ai besoin de me reposer",
    "J'ai besoin d'un mouchoir", "J'ai besoin de mon portable", "J'ai besoin d'une couverture", "J'ai besoin de plus d'air", "J'ai besoin de changer de position", "J'ai besoin de tousser", "J'ai besoin du médecin",
    "J'ai mal", "J'ai mal au dos", "J'ai mal à la tête", "J'ai mal au cou", "J'ai mal aux jambes", "J'ai trop chaud", "J'ai trop froid", "J'ai faim", "J'ai soif", "J'ai peur", "J'ai une crampe", "J'ai du mal à respirer", "J'ai la tête qui tourne", "J'ai envie de vomir",
    'Je suis [fatigué|fatiguée]', 'Je suis bien', 'Je suis mal [installé|installée]', 'Je me sens mieux', 'Je ne me sens pas bien', 'Ça va', 'Ça va mieux', "J'ai la bouche sèche", "J'ai les yeux secs", 'Mon bras est mal placé', 'Mon nez me gratte', 'Mon masque est mal mis',
    "{Attends|Attendez} un instant", '{Arrête|Arrêtez}', 'Doucement', '{Aide|Aidez}-moi', '{Appelle|Appelez} le médecin', "{Appelle|Appelez} l'infirmière", '{Soulève|Soulevez}-moi la tête', '{Remonte|Remontez} le dossier du lit', '{Baisse|Baissez} le dossier du lit', '{Replace|Replacez} mon oreiller',
    '{Ferme|Fermez} la porte', '{Ouvre|Ouvrez} la fenêtre', '{Ferme|Fermez} la fenêtre', '{Éteins|Éteignez} la lumière', '{Allume|Allumez} la lumière', '{Gratte|Grattez}-moi le nez', '{Essuie|Essuyez}-moi les yeux', '{Essuie|Essuyez}-moi la bouche', '{Bouge|Bougez} mon bras', '{Bouge|Bougez} mes jambes', '{Nettoie|Nettoyez} mes lunettes', '{Mets|Mettez}-moi mes lunettes', '{Enlève|Enlevez}-moi mes lunettes',
    '{Tu peux|Vous pouvez} allumer la télé', '{Tu peux|Vous pouvez} éteindre la télé', '{Tu peux|Vous pouvez} monter le son', '{Tu peux|Vous pouvez} baisser le son', '{Tu peux|Vous pouvez} mettre de la musique', '{Tu peux|Vous pouvez} me lire ça', '{Tu peux|Vous pouvez} venir', '{Tu peux|Vous pouvez} rester avec moi', '{Tu peux|Vous pouvez} appeler ma famille', '{Tu peux|Vous pouvez} vérifier la sonde', '{Tu peux|Vous pouvez} replacer mon masque', "{Tu peux|Vous pouvez} charger l'appareil", '{Tu peux|Vous pouvez} répéter', '{Tu peux|Vous pouvez} parler plus lentement',
    // Social
    "Je t'aime", "Je t'aime aussi", 'Merci', 'Merci beaucoup', "Merci pour {ton|votre} aide", "Merci d'être là", 'De rien', 'Bonjour', 'Bonsoir', 'Bonne nuit', 'Dors bien', 'Bonne journée', 'Au revoir', 'À demain', 'À bientôt', 'À plus tard', 'Comment {vas-tu|allez-vous}', 'Comment était ta journée', 'Comment vont les enfants',
    "Tu m'as manqué", 'Je suis [fier|fière] de toi', 'Je suis [content|contente] de {te|vous} voir', "C'est drôle", "C'est une bonne nouvelle", "Viens t'asseoir près de moi", 'Raconte-moi ta journée', 'Quoi de neuf', "Qu'est-ce que tu as fait aujourd'hui", 'Quelle heure est-il', "Qu'est-ce qu'on mange au dîner", "Qui vient aujourd'hui", 'Quand est mon rendez-vous', 'Quand vient le kiné', 'Où sont mes lunettes', "On sort aujourd'hui", 'On fait quoi ce week-end',
    // Conversation repair
    'Oui', 'Non', 'Peut-être', 'Je ne sais pas', 'Je ne suis pas [sûr|sûre]', "Je suis d'accord", "Je ne suis pas d'accord", "Ce n'est pas ce que je voulais dire", '{Laisse|Laissez}-moi finir', '{Donne|Donnez}-moi un moment', "J'ai quelque chose à dire", "J'écris encore", "{Tu m'as|Vous m'avez} bien compris", "{Tu m'as|Vous m'avez} mal compris", 'Pas maintenant', 'Pas encore', 'Plus tard', 'Presque', 'Exactement', 'Ce n\'est pas grave',
    'Je veux aller dehors', 'Je veux regarder la télé', 'Je veux écouter de la musique', 'Je veux aller au lit', 'Je veux me lever', "Je veux m'asseoir", 'Je veux être [seul|seule]', 'Je veux {te|vous} parler', 'Je voudrais un thé', 'Je voudrais un café', 'Je voudrais une glace', 'Je voudrais me reposer maintenant', 'Je vais y réfléchir', "Ne {t'inquiète|vous inquiétez} pas", 'Ne {touche|touchez} pas à ça',
  ],
  words: (
    "je tu il elle on nous vous ils elles me te se le la les un une des du de et ou mais pas ne oui non s'il plaît merci j'ai c'est qu'est-ce " +
    "est sont suis es était ai as a avons avez ont peux peut pouvez voudrais veux veut faut besoin d'eau d'aide faire fait aller va vais viens venir dire voir écouter manger boire dormir " +
    "à au aux dans sur sous pour par avec sans chez en y que qui quoi où quand comment pourquoi si parce plus moins très trop bien mal ici là aussi encore déjà toujours jamais maintenant aujourd'hui demain hier bientôt tard " +
    'tout rien quelque chose un peu beaucoup bon bonne mieux chaud froid fatigué fatiguée douleur aide eau toilettes lit fauteuil chaise oreiller couverture lunettes téléphone portable télé musique ' +
    "famille femme mari fille fils maman papa mère père mamie papi frère sœur ami amie amis enfants médecin infirmier infirmière kiné masque aspiration position tourner lever asseoir allonger " +
    "bras jambe jambes dos cou tête yeux bouche nez pied pieds main mains matin midi soir nuit journée semaine faim soif thé café jus petit déjeuner dîner dehors dedans maison chambre porte fenêtre lumière " +
    'ouvrir fermer allumer éteindre essuyer gratter rendez-vous visite oublier comprendre désolé désolée drôle super merveilleux heureux heureuse triste fier fière amour'
  ).split(' '),
  say: {
    essentials: [
      ['Oui', 'Comme vous le dites le plus souvent. Pour un « Oui ! » plus ferme, utilisez « Vos propres mots ».'], ['Non', 'Comme vous le dites le plus souvent. Un « Non ! » plus ferme pourra venir après.'],
      ['Peut-être'], ['Je ne sais pas'], ["S'il te plaît"], ["S'il vous plaît"], ['Merci'], ['Merci beaucoup'], ['De rien'], ['Pardon'], ["D'accord"], ['Bien sûr'], ['Pas maintenant'], ['Plus tard'], ['Attends'], ['Stop'], ["C'est ça"], ["Ce n'est pas ça"], ["Ce n'est pas grave"], ['Ça va'], ['Je ne suis pas [sûr|sûre]'], ['Encore une fois'], ["C'est fini"],
    ],
    needs: [
      ["J'ai besoin d'aide", undefined, ["J'ai besoin d'aide tout de suite, s'il {te|vous} plaît", "À l'aide"]], ["Viens, s'il te plaît"], ["J'ai besoin de toi maintenant", "Dites-le avec urgence."], ["J'ai mal", undefined, ['Mal']],
      ["J'ai du mal à respirer", 'Comme vous le diriez si cela arrivait vraiment.', ['Mal à respirer']], ["J'ai besoin d'une aspiration", undefined, ["J'ai besoin d'une aspiration, s'il {te|vous} plaît", 'Aspiration']], ["Je voudrais de l'eau", undefined, ["Je voudrais de l'eau, s'il {te|vous} plaît", 'Eau']],
      ["J'ai soif"], ["J'ai faim"], ["J'ai besoin d'aller aux toilettes", undefined, ['Toilettes']], ["J'ai besoin de changer de position", undefined, ['Position']], ['{Soulève|Soulevez}-moi la tête'], ['{Bouge|Bougez} mon bras'], ['{Bouge|Bougez} mes jambes'], ['Je suis mal [installé|installée]'],
      ["J'ai trop chaud"], ["J'ai trop froid"], ["J'ai trop chaud ou trop froid", 'Pour la touche « Trop chaud / froid ».', ['Trop chaud / froid']], ['{Couvre|Couvrez}-moi'], ['{Enlève|Enlevez} la couverture'], ['Mon nez me gratte'], ['{Gratte|Grattez}-moi le dos'], ['{Essuie|Essuyez}-moi les yeux'], ["J'ai les yeux secs"], ['{Essuie|Essuyez}-moi la bouche'],
      ["J'ai besoin de mes médicaments"], ['{Éteins|Éteignez} la lumière'], ['{Allume|Allumez} la lumière'], ['{Ouvre|Ouvrez} la fenêtre'], ['{Ferme|Fermez} la porte'], ["Je veux m'asseoir"], ["Je veux m'allonger"], ['Je suis [fatigué|fatiguée]', undefined, ['Je suis [fatigué|fatiguée]. On peut parler plus tard']], ['Je veux me reposer'], ['Je veux dormir'],
      ["{Appelle|Appelez} l'infirmière"], ['{Appelle|Appelez} le médecin'], ['{Vérifie|Vérifiez} mon masque'], ['Mon masque fuit'], ['{Replace|Replacez} mon oreiller'], ["{Mets|Mettez} l'appareil en charge"],
    ],
    love: [
      ["Je t'aime", 'À la personne à qui vous le dites le plus. Avec un prénom, utilisez « Vos propres mots ».'], ["Je t'aime aussi"], ["Je t'aime fort"], ['Je suis [fier|fière] de toi'], ['Je suis si [fier|fière] de toi'], ['Tu me manques'], ["Tu m'as manqué"], ["Viens t'asseoir près de moi", undefined, ['Viens près de moi']], ['Je suis [content|contente] que tu sois là'],
      ['Merci de prendre soin de moi'], ['Tu me rends [heureux|heureuse]'], ["Tu es un amour"], ['Viens me faire un câlin'], ['Fais-moi un bisou'], ['Fais de beaux rêves'], ['Bonne nuit, dors bien'], ['Je pense à toi'], ['Prenez soin les uns des autres'], ["Ne t'inquiète pas pour moi"], ['On va y arriver'], ['Tu as très bien fait'], ['Je crois en toi'],
    ],
    reactions: [
      ['Ah bon\u00a0?'], ['Oh là là'], ['Oh non'], ['Super'], ["C'est drôle"], ["C'est intéressant"], ['Tant mieux pour toi'], ['Félicitations'], ['Pas possible'], ['Tu plaisantes'], ["Je suis d'accord"], ["Je ne suis pas d'accord"], ['Exactement'], ['Tout à fait'], ['Moi aussi'], ['Moi non plus'], ['Bon, d\'accord'], ['Bonne idée'], ['Génial'], ['Aïe'], ['Zut'], ['Bof'], ['Bravo'], ['Bonne chance'],
    ],
    sounds: [
      ['(un rire)', "Votre vrai rire. Pensez à quelque chose de drôle, ou demandez à quelqu'un de vous faire rire.", ['Ha ha\u00a0!', 'Rire']], ['(un grand rire)'], ['(un petit rire)'], ['(un soupir)'], ["(mm-mm, d'accord)"], ['(hum hum, non)'], ['(euh, en réfléchissant)'], ['(oh !, impressionné)'], ['(oh, attendri)'], ['(pff)'], ['(chut)'], ['(un bâillement)'], ['(fredonner un air que vous aimez)'], ["(se racler la gorge pour attirer l'attention)"], ['(un bisou envoyé)'],
    ],
    greetings: [
      ['Bonjour'], ['Salut'], ['Bonsoir'], ['Bonne nuit'], ['[Content|Contente] de te revoir'], ['Entre'], ['Entrez'], ['Je suis [content|contente] de {te|vous} voir'], ['Comment ça va\u00a0?'], ['Comment était ta journée\u00a0?', undefined, ['Ta journée était bien\u00a0?']], ["Comment ça s'est passé\u00a0?"], ['Au revoir'], ['À bientôt'], ['À demain'], ['Prends soin de toi'], ['Bonne route'], ['Merci de {ta|votre} visite'], ['Bonne journée'],
    ],
    feelings: [
      ['Je suis [heureux|heureuse]'], ['Je suis triste'], ['Je suis en colère'], ['Je suis [frustré|frustrée]'], ['Je suis [inquiet|inquiète]'], ["J'ai peur"], ["Je m'ennuie"], ['Je me sens [seul|seule]'], ["J'ai hâte"], ['Je me sens mieux'], ["Je me sens moins bien aujourd'hui"], ['Je passe une mauvaise journée'], ['Je passe une bonne journée'], ["J'ai besoin d'un moment"], ['Je voudrais être un peu [seul|seule]'], ['Reste avec moi'], ['Je suis [reconnaissant|reconnaissante]'], ['Ça va, vraiment'], ["Ça m'a fait de la peine"], ["Tu as illuminé ma journée"],
    ],
    body: [
      ["J'ai mal ici"], ["J'ai très mal"], ["J'ai un peu mal"], ["J'ai mal à la tête"], ["J'ai mal au dos"], ["J'ai mal au cou"], ["J'ai une crampe"], ["J'ai mal aux jambes"], ["J'ai la nausée"], ["J'ai la tête qui tourne"], ['Je me sens faible'], ['Je suis à bout de souffle'], ["J'ai besoin de tousser"], ["Je m'étouffe", 'Dites-le avec urgence.'], ["Je n'arrive pas à avaler"], ["J'ai la bouche sèche"], ['Ça me gratte'], ["C'est mieux comme ça"], ['Un peu plus haut'], ['Un peu plus bas'], ['Un peu plus à gauche'], ['Un peu plus à droite'], ['Juste là'], ['Je suis bien'],
    ],
    conversation: [
      ["Un instant, j'écris", undefined, ["Un instant, s'il {te|vous} plaît, je suis en train d'écrire", "Un instant, s'il te plaît, je suis en train d'écrire", 'Un instant']], ['Laisse-moi finir'], ["Je n'ai pas fini"], ["J'ai quelque chose à dire"], ["Ce n'est pas ce que je voulais dire"], ["Tu m'as mal compris"], ["Oui, c'est ce que je voulais dire"], ['Pose-moi une question par oui ou non'], ['Tu peux répéter\u00a0?'], ['Parle plus lentement'], ['Ne réponds pas à ma place'], ['Regarde-moi quand tu me parles'], ["Je t'entends bien"], ['Je comprends tout'], ['On peut changer de sujet\u00a0?'], ['On en reparle plus tard'], ["Qu'est-ce que tu en penses\u00a0?"], ["Raconte-moi"], ['Tu te souviens\u00a0?'], ['Au fait'],
    ],
    humour: [
      ['Je plaisante'], ['Très drôle'], ["J'ai entendu"], ["Je te l'avais bien dit"], ['Mon œil'], ['Pas mal, non\u00a0?'], ["Ce n'est pas moi qui l'ai dit"], ['Je suis [lent, pas sourd|lente, pas sourde]'], ['Je ne vais pas me sauver'], ['Ça se fête'], ["C'est encore moi qui commande ici"], ["C'est bien toi, ça"],
    ],
    questions: [
      ['Quelle heure est-il\u00a0?'], ['Quel jour on est\u00a0?'], ["Qui vient aujourd'hui\u00a0?"], ["Qu'est-ce qu'on mange\u00a0?"], ['Tu rentres quand\u00a0?'], ['Où es-tu\u00a0?'], ["Qu'est-ce qui se passe\u00a0?"], ['Tu vas bien\u00a0?'], ['Tu as mangé\u00a0?'], ['Quel temps fait-il\u00a0?'], ["On fait quoi aujourd'hui\u00a0?"], ["Tu peux m'aider\u00a0?"], ["Qu'est-ce qu'il y a à la télé\u00a0?"], ['Qui a appelé\u00a0?'], ['Pourquoi\u00a0?'],
    ],
    helpers: [
      ["{Dis|Dites}-moi d'abord ce que {tu vas|vous allez} faire"], ["Doucement, s'il {te|vous} plaît"], ['Attention'], ['Stop, ça fait mal'], ["{Soutiens|Soutenez} ma tête"], ["Les jambes d'abord, puis le haut du corps"], ['{Pose|Posez} ma main à plat'], ["{Vérifie|Vérifiez} que la sonnette est à ma portée"], ["{Place|Placez} l'écran pour que je le voie"], ['{Mets|Mettez}-moi mes lunettes'], ['{Laisse|Laissez} la porte ouverte'], ["C'est bien comme ça, merci"], ['Merci, {tu fais|vous faites} ça très bien'],
    ],
    phone: [
      ["Bonjour, je parle avec un ordinateur. Merci de patienter un peu.", 'Pour les appels à des personnes que vous ne connaissez pas.'], ['Ne raccrochez pas'], ['Il me faut un peu plus de temps pour répondre'], ["Un instant, j'appelle quelqu'un"], ['Pouvez-vous rappeler plus tard\u00a0?'], ['Envoyez-moi un e-mail'], ['Qui est là\u00a0?'], ['Entrez, je vous en prie'], ['Laissez le colis devant la porte'], ['Non merci, ça ne m\'intéresse pas'],
    ],
    outings: [
      ["Une table pour deux, s'il vous plaît"], ['Je voudrais un café'], ["L'addition, s'il vous plaît"], ['Où sont les toilettes\u00a0?'], ['Y a-t-il une entrée sans marches\u00a0?'], ["Où est l'ascenseur\u00a0?"], ["Pouvez-vous m'aider\u00a0?"], ['Combien ça coûte\u00a0?'], ['Je regarde seulement'], ["J'ai un rendez-vous"], ["Parlez-moi directement, s'il vous plaît"], ['On peut rentrer à la maison\u00a0?'], ["C'est beau ici"],
    ],
    occasions: [
      ['Bon anniversaire'], ['Toutes mes félicitations'], ['Joyeux Noël'], ['Bonne année'], ['Bonne année, bonne santé'], ['Joyeuses Pâques'], ['Joyeux anniversaire de mariage'], ['Bonne fête maman'], ['Santé', 'Pour trinquer.'], ['Bon appétit'], ['Bon rétablissement'], ['Toutes mes condoléances'], ['Bonnes vacances'], ['Bon voyage'],
    ],
  },
  yours: {
    names: [['Le prénom de la personne qui partage votre vie'], ['Les prénoms de vos enfants, un par un'], ['Les prénoms de vos petits-enfants, un par un'], ['Les petits noms que vous seul utilisez'], ['Votre propre nom', "Par exemple\u00a0: «\u00a0Je m'appelle…\u00a0»"], ['Les prénoms de vos amis'], ['Le nom de votre animal', "Comme vous l'appelez."], ['Les prénoms des soignants'], ['Votre ville et votre adresse']],
    humour: [['Votre expression favorite'], ["Ce que votre famille dit quand elle vous imite"], ['Une blague que vous racontez toujours'], ["Comment vous taquinez quelqu'un"], ['Comment vous râlez gentiment'], ['Une phrase avec votre accent et les mots de votre région', "Aucune voix d'ordinateur ne le fait aussi bien que vous."]],
    love: [['«\u00a0Je t\'aime\u00a0» avec chaque prénom, un par un'], ['Ce que vous dites à vos enfants au moment de dormir'], ['Une chose que vous aimez chez la personne qui partage votre vie']],
    feelings: [['Ce que vous dites quand vous êtes vraiment [content|contente]'], ['Ce que vous dites quand vous en avez assez']],
    greetings: [['Comment vous répondez au téléphone'], ['Comment vous saluez votre meilleur ami ou votre meilleure amie'], ['Votre salut, comme on le dit chez vous']],
    occasions: [["Un message d'anniversaire pour chaque personne, avec son prénom"], ['Quelques mots pour un mariage'], ['Votre façon de trinquer'], ['Ce que vous dites le soir de Noël']],
    legacy: [['Comment vous avez rencontré votre grand amour'], ["Un souvenir d'enfance"], ['Le meilleur conseil que vous ayez reçu'], ['Ce que vous souhaitez à vos enfants ou petits-enfants'], ['Ce dont vous êtes fier ou fière'], ["Une recette de famille, comme vous l'expliquez"], ['Une histoire du soir'], ['Quelques mots pour un jour difficile'], ['Merci aux personnes qui comptent pour vous'], ['Une prière, un poème ou une bénédiction qui compte pour vous']],
  },
  quadrants: ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyz.?'],
  zones: "esaitnrulodcpmévqfbghjàxèyzçkw.?'-",
};
