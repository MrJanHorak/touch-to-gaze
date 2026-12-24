# Configurer les messages (pour un aidant)

[Deutsch](EMAIL-SETUP.de.md) · [English](EMAIL-SETUP.md) · [Español](EMAIL-SETUP.es.md)

Ensuite, la personne pourra envoyer elle-même par e-mail ce qu’elle écrit, aux gens que vous choisissez ensemble. Elle pourra aussi lire leurs e-mails et voir leurs photos et vidéos. **Un seul script fait tout cela.** Tu le configures une seule fois. Cela prend environ 10 minutes et ne coûte rien.

**Il te faut :** un compte Gmail (de préférence celui de la personne : les e-mails viennent alors d’elle, et les réponses lui arrivent) et l’ordinateur ou la tablette où se trouve Touch to Gaze. Cette partie est plus facile sur un ordinateur.

**Comment ça marche :** tu ajoutes un petit script au compte Google de la personne. Quand elle envoie un message, l’application confie le message à ce script, et le script l’envoie depuis son Gmail. Dans l’autre sens, il transmet à l’application les nouveaux e-mails des personnes de ta liste. Aucune autre entreprise n’intervient.

**À savoir avant de commencer :** en chemin, Google affiche un avertissement disant qu’il n’a pas validé cette application. C’est normal, et c’est [expliqué plus bas](#avertissement), clic par clic.

> **Pas pour les urgences.** Un e-mail est parfois lu tard. Pour tout ce qui presse, garde *À l’aide*, la sonnette ou le téléphone.

*Chez Google, le nom des boutons peut varier un peu. Le nom anglais est entre parenthèses.*

## 1. La liste des personnes

1. Connecte-toi au compte Gmail d’où partiront les e-mails.
2. Ouvre [sheets.new](https://sheets.new). Une feuille de calcul Google vide apparaît. Donne-lui un nom, par exemple *Mes proches*.
3. Écris les noms dans la colonne A et les adresses e-mail dans la colonne B, une personne par ligne :

   |   | A | B |
   | --- | --- | --- |
   | 1 | Anna | anna@example.com |
   | 2 | Papa | papa@example.com |

Ces noms seront écrits sur les touches. **Ajoute aussi ta propre adresse**, pour le premier essai.

## 2. Coller le script

1. Dans Touch to Gaze, choisis **Messages**, puis **Configurer les messages**, lis la page et choisis **Activer les messages**.
2. Choisis **2. Copier le script**. L’application y met une clé secrète : copie donc le script uniquement depuis l’application.
3. Dans la feuille Google, ouvre le menu **Extensions → Apps Script**. Un nouvel onglet s’ouvre.
4. Efface tout ce qui se trouve dans la grande zone, et colle.
5. En haut à gauche, il est écrit *Projet sans titre* (Untitled project). Clique dessus et appelle-le **Touch to Gaze**, pour le reconnaître dans les questions de Google.
6. Clique sur l’icône **Enregistrer** (une petite disquette).

## 3. L’activer

1. En haut à droite, clique sur **Déployer → Nouveau déploiement** (Deploy → New deployment).
2. À côté de *Sélectionner le type*, clique sur la roue dentée et choisis **Application Web** (Web app).
3. Règle **Exécuter en tant que** (Execute as) sur **Moi**, et l’**accès** (Who has access) sur **Tout le monde** (Anyone).
4. Clique sur **Déployer**, puis sur **Autoriser l’accès** (Authorize access), et choisis le même compte Gmail.
5. Voici maintenant **l’avertissement de Google. Pas d’inquiétude, il est normal** : la partie suivante te guide clic par clic. Tu autorises le script à envoyer des e-mails, à lire cette seule feuille et à ouvrir la boîte. [Pourquoi toute la boîte, et ce qu’en fait le script](#read).
6. Copie le lien sous **Application Web**. Il finit par `/exec`.

<a name="avertissement"></a>

## L’avertissement de Google : ce qu’il veut dire

À l’étape 3, Google montre une page avec un signe d’avertissement : **« Google n’a pas validé cette application »**. C’est impressionnant. **Mais c’est normal, et cela ne veut pas dire que quelque chose ne va pas.**

**Pourquoi il apparaît :** les entreprises qui proposent une application à beaucoup de gens peuvent la faire vérifier par Google. Toi, tu n’installes pas l’application d’une entreprise. Tu ajoutes un petit script à ton propre compte, pour ta propre famille. Personne chez Google ne l’a donc vérifié, et Google le dit. C’est un bon avertissement : il protège ceux qu’un inconnu essaie de tromper.

**Pourquoi tu peux continuer ici :** tu as copié le script toi-même depuis Touch to Gaze, et il ne fonctionne que dans ton propre compte Google. Tout le monde peut [lire ce qu’il fait](../src/send/gmailScript.gs) (en anglais). Il n’envoie rien ni à nous, ni à une autre entreprise.

**Quand t’arrêter :** si tu n’as *pas* commencé cela toi-même, si le script est arrivé par e-mail, message ou téléphone au lieu de venir de l’application, ou si quelqu’un te presse. C’est à cela que sert l’avertissement.

| Ce que Google affiche | Ce que tu fais |
| --- | --- |
| *Choisir un compte* | Choisis le compte Gmail d’où partiront les e-mails. |
| **« Google n’a pas validé cette application »** | En bas à gauche, clique sur les petits mots **Paramètres avancés** ou **Avancé** (Advanced). (Le grand bouton pour revenir en arrière arrête la configuration. Rien n’est cassé : tu peux reprendre l’étape 3.) |
| *Accéder à Touch to Gaze (non sécurisé)* | Clique dessus. « Non sécurisé » veut dire ici « non vérifié par Google ». Le nom est celui que tu as donné au script. |
| *Touch to Gaze souhaite accéder à ton compte Google* | S’il y a des cases, coche-les toutes. Puis **Autoriser** ou **Continuer** (Allow / Continue). |

**Tu changes d’avis ?** Tu peux retirer l’autorisation à tout moment : [ton compte Google → Applications et services tiers](https://myaccount.google.com/connections) → *Touch to Gaze* → supprimer. Les messages ne marchent alors plus dans l’application.

## 4. Relier l’application

1. Dans Touch to Gaze, choisis **3. Relier**. L’application prend le lien que tu viens de copier. Le navigateur demande peut-être si l’application peut lire le presse-papiers : accepte.
2. Les noms apparaissent. Écris « bonjour », choisis **Messages**, choisis-toi, puis **Oui, envoyer**.
3. Après un moment, choisis **Lire les e-mails → Chercher de nouveaux e-mails**. Ton propre e-mail apparaît. Sinon, regarde dans les spams de Gmail et indique que ce n’en est pas un.

**Aussi sur un autre appareil ?** Par exemple, si tu configures sur un ordinateur et que la personne utilise une tablette : dans l’application, choisis **Messages → Personnes et réglages… → Utiliser aussi sur un autre appareil**. Cela copie le lien avec la clé. Envoie-le-toi par e-mail, ouvre cet e-mail sur l’autre appareil, copie le lien, et choisis-y **Messages → Configurer les messages → Activer les messages → 3. Relier**. Supprime ensuite cet e-mail.

<a name="read"></a>

## Ce que le script peut faire, et ce qu’il fait

Google n’a pas d’autorisation « seulement les e-mails de ces personnes ». Le script reçoit donc l’accès à toute la boîte, et la question de Google peut inquiéter : elle parle de lire, d’envoyer et même de supprimer.

Le script lui-même fait seulement ceci : il envoie les messages que la personne confirme, aux personnes de la feuille, et il transmet à l’application les e-mails, photos et vidéos de ces personnes, des deux dernières semaines. Il ne change ni ne supprime rien. [Tu peux le lire ici](../src/send/gmailScript.gs) (en anglais).

**Bon à savoir**

- L’application regarde toutes les 5 minutes tant qu’elle est ouverte, et tout de suite au démarrage, au retour d’internet et à l’ouverture de *Messages*. Un nouvel e-mail se voit sur la touche *Messages*. Rien ne surgit à l’écran.
- Sans internet, tout le reste continue. Les e-mails déjà arrivés restent lisibles jusqu’à la fermeture de l’application.
- La lecture se fait avec la voix de l’appareil, pas avec celle de la personne, pour que personne ne les confonde.
- Photos et vidéos : ouvre l’e-mail et choisis **Voir les photos** ou **Voir la vidéo**. *À l’aide* et *Pause du regard* restent à l’écran. Les autres pièces jointes, comme les PDF, s’ouvrent seulement dans Gmail.
- **Vidéos : les courtes marchent le mieux.** L’e-mail accepte environ 25 Mo, soit souvent 20 à 30 secondes filmées au téléphone. Les plus longues partent sous forme de lien vers Google Drive ou iCloud, que l’application ne peut pas ouvrir. Demande à la famille de courtes vidéos.
- Les iPhones enregistrent les photos (HEIC) et vidéos (HEVC) d’une façon que certains appareils ne peuvent pas montrer. L’application le dit. Cela aide de choisir sur l’iPhone *Réglages → Appareil photo → Formats → Le plus compatible*.

## Plus tard

- **Ajouter ou retirer quelqu’un :** change la feuille Google, puis dans l’application **Messages → Personnes et réglages… → Relire la liste**. C’est tout.
- **Seulement envoyer, sans montrer les e-mails :** *Messages → Personnes et réglages… → Ne plus montrer les e-mails ici*.
- **Limite :** un compte Gmail ordinaire peut ainsi écrire à environ 100 personnes par jour.
- **Garde le script et le lien secrets.** Le lien ne sert à rien sans la clé qui est dans le script. Quelqu’un qui a les deux pourrait écrire au nom de la personne aux gens de la feuille et lire leurs e-mails récents. Si cela arrive : dans Apps Script, **Déployer → Gérer les déploiements**, archive-le, puis crée un nouveau déploiement.
- **Arrêter :** *Messages → Personnes et réglages… → Désactiver les messages*. Pour tout annuler, archive aussi le déploiement et supprime la feuille.

<a name="script-plus-recent"></a>

## Un script plus récent

Quand l’application sait faire quelque chose de nouveau qui demande un script plus récent, *Messages → Personnes et réglages…* montre **Script plus récent**. L’ancien continue de marcher jusque-là. Les étapes sont les mêmes qu’au début, en plus court :

1. Choisis **Script plus récent → 2. Copier le script**.
2. Ouvre la feuille Google, puis **Extensions → Apps Script**. Efface tout dans la grande zone, colle, et clique sur **Enregistrer**.
3. Clique sur **Déployer → Gérer les déploiements** (Manage deployments), puis sur le **crayon**. Sous **Version**, choisis **Nouvelle version**, puis **Déployer**. Le lien reste le même. (N’utilise pas *Nouveau déploiement* ici : le lien serait différent.)
4. Dans l’application, choisis **3. Relier**.

*Ton premier script savait seulement envoyer ?* Avant l’étape 3, choisis en haut, dans la liste des fonctions, **allowReading** et clique sur **Exécuter** (Run). Google redemande l’autorisation, avec [le même avertissement](#avertissement).

## Si quelque chose ne marche pas

| Ce que tu vois | Ce qu’il faut faire |
| --- | --- |
| *Google n’a pas répondu* | L’accès doit être réglé sur **Tout le monde** (pas « Tous les utilisateurs disposant d’un compte Google »). Change-le dans **Déployer → Gérer les déploiements → crayon**. |
| *Ce n’est pas le lien de Google* | Copie le lien sous **Application Web**. Un lien qui finit par `/dev` ou commence par `docs.google.com` en est un autre. |
| *La liste est vide* | Les noms en colonne A, les adresses en colonne B, sur le premier onglet de la feuille. |
| *Google a encore un ancien script* | [Remplace le script](#script-plus-recent). |
| Il manque une personne | Cherche une faute de frappe ou un espace dans l’adresse. Une adresse par ligne. |
| *Gmail n’a pas pu envoyer le message* | Dans Apps Script, **Exécutions** (Executions) indique la raison. |
| « Tout le monde » n’est pas proposé | Certains comptes d’entreprise ou d’école ne le permettent pas. Prends un compte Gmail ordinaire. |
