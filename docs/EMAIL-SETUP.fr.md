# Configurer l’envoi (pour un aidant)

[Deutsch](EMAIL-SETUP.de.md) · [English](EMAIL-SETUP.md) · [Español](EMAIL-SETUP.es.md)

Ensuite, la personne pourra envoyer elle-même par e-mail ce qu’elle écrit, aux gens que vous choisissez ensemble. Tu le configures une seule fois. Cela prend environ 10 minutes et ne coûte rien.

**Il te faut :** un compte Gmail (de préférence celui de la personne : les e-mails viennent alors d’elle, et les réponses lui arrivent) et l’ordinateur ou la tablette où se trouve Touch to Gaze. Cette partie est plus facile sur un ordinateur.

**Comment ça marche :** tu ajoutes un petit script au compte Google de la personne. Quand elle choisit *Envoyer*, l’application confie le message à ce script, et le script l’envoie depuis son Gmail. Aucune autre entreprise n’intervient.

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

1. Dans Touch to Gaze, choisis **Envoyer**, puis **Configurer l’envoi**, lis la page et choisis **Activer l’envoi**.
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
5. Voici maintenant **l’avertissement de Google. Pas d’inquiétude, il est normal** : la partie suivante te guide clic par clic. Tu autorises le script à envoyer des e-mails et à lire cette seule feuille. Il ne peut pas lire les e-mails de la personne (c’est un choix à part, plus bas).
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

**Tu changes d’avis ?** Tu peux retirer l’autorisation à tout moment : [ton compte Google → Applications et services tiers](https://myaccount.google.com/connections) → *Touch to Gaze* → supprimer. L’application n’envoie alors plus rien.

## 4. Relier l’application

1. Dans Touch to Gaze, choisis **3. Coller le lien**. Le navigateur demande peut-être si l’application peut lire le presse-papiers : accepte.
2. Les noms apparaissent. Écris « bonjour », choisis **Envoyer**, choisis-toi, puis **Oui, envoyer**.
3. Vérifie que l’e-mail est arrivé. S’il est dans les spams, indique que ce n’en est pas un.

**Aussi sur un autre appareil ?** Par exemple, si tu configures sur un ordinateur et que la personne utilise une tablette : dans l’application, choisis **Envoyer → Personnes et réglages… → Utiliser aussi sur un autre appareil**. Cela copie le lien avec la clé. Envoie-le-toi par e-mail, ouvre cet e-mail sur l’autre appareil, copie le lien, et choisis-y **Envoyer → Configurer l’envoi → Activer l’envoi → 3. Coller le lien**. Supprime ensuite cet e-mail.

<a name="read"></a>

## Lire aussi les e-mails dans l’application

C’est facultatif. Les e-mails des personnes de la liste s’affichent alors dans Touch to Gaze, en grand. La personne peut les faire lire à voix haute et y répondre. Fais d’abord les étapes 1 à 4 et vérifie que l’envoi marche.

**Ce que tu autorises :** Google n’a pas d’autorisation « seulement les e-mails de ces personnes ». Le script reçoit donc l’accès à toute la boîte, et la question de Google peut inquiéter : elle parle de lire, d’envoyer et même de supprimer. Le script lui-même ne transmet que les e-mails des personnes de la feuille, des deux dernières semaines, et il ne change ni ne supprime rien. [Tu peux le lire ici](../src/send/gmailReading.gs) (en anglais). Si tu préfères éviter, l’envoi marche sans cela.

1. Dans l’application, choisis **Envoyer → Personnes et réglages… → Lire aussi les e-mails ici**, lis la page et choisis **Montrer les e-mails ici**. Choisis ensuite **2. Copier le script**.
2. Ouvre la feuille Google, puis **Extensions → Apps Script**. Efface tout dans la grande zone, colle, et clique sur **Enregistrer**.
3. En haut, dans la liste des fonctions, choisis **allowReading** et clique sur **Exécuter** (Run). Google redemande l’autorisation, avec [le même avertissement](#avertissement) : ici aussi, il est normal.
4. Clique sur **Déployer → Gérer les déploiements** (Manage deployments), puis sur le **crayon**. Sous **Version**, choisis **Nouvelle version**, puis **Déployer**. Le lien reste le même. (N’utilise pas *Nouveau déploiement* ici : le lien serait différent.)
5. Dans l’application, choisis **3. Essayer**. Les e-mails apparaissent.

**Bon à savoir**

- L’application regarde toutes les 5 minutes tant qu’elle est ouverte, et tout de suite au démarrage, au retour d’internet et à l’ouverture de *Messages*. Un nouvel e-mail se voit sur la touche *Messages*. Rien ne surgit à l’écran.
- Sans internet, tout le reste continue. Les e-mails déjà arrivés restent lisibles jusqu’à la fermeture de l’application.
- La lecture se fait avec la voix de l’appareil, pas avec celle de la personne, pour que personne ne les confonde.
- Les photos et fichiers ne s’affichent pas encore ici. L’e-mail indique combien il y en a.
- Une réponse va seulement à la personne qui a écrit, pas aux autres destinataires.

## Plus tard

- **Ajouter ou retirer quelqu’un :** change la feuille Google, puis dans l’application **Envoyer → Personnes et réglages… → Relire la liste**. C’est tout.
- **Limite :** un compte Gmail ordinaire peut ainsi écrire à environ 100 personnes par jour.
- **Garde le script et le lien secrets.** Le lien ne sert à rien sans la clé qui est dans le script. Quelqu’un qui a les deux pourrait écrire au nom de la personne aux gens de la feuille et, si la lecture est activée, lire leurs e-mails récents. Si cela arrive : dans Apps Script, **Déployer → Gérer les déploiements**, archive-le, puis crée un nouveau déploiement.
- **Arrêter :** *Envoyer → Personnes et réglages… → Désactiver l’envoi*. Pour tout annuler, archive aussi le déploiement et supprime la feuille.

## Si quelque chose ne marche pas

| Ce que tu vois | Ce qu’il faut faire |
| --- | --- |
| *Google n’a pas répondu* | L’accès doit être réglé sur **Tout le monde** (pas « Tous les utilisateurs disposant d’un compte Google »). Change-le dans **Déployer → Gérer les déploiements → crayon**. |
| *Ce n’est pas le lien de Google* | Copie le lien sous **Application Web**. Un lien qui finit par `/dev` ou commence par `docs.google.com` en est un autre. |
| *La liste est vide* | Les noms en colonne A, les adresses en colonne B, sur le premier onglet de la feuille. |
| *Google a encore un ancien script* | Copie à nouveau le script depuis l’application, colle-le à la place de l’ancien, enregistre, puis **Déployer → Gérer les déploiements → crayon → Nouvelle version → Déployer**. |
| Il manque une personne | Cherche une faute de frappe ou un espace dans l’adresse. Une adresse par ligne. |
| *Gmail n’a pas pu envoyer le message* | Dans Apps Script, **Exécutions** (Executions) indique la raison. |
| « Tout le monde » n’est pas proposé | Certains comptes d’entreprise ou d’école ne le permettent pas. Prends un compte Gmail ordinaire. |
