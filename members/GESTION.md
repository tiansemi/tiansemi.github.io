# Inscriptions TianSemi par WhatsApp et Wave

## Répondre et activer un membre

1. Depuis chacun des deux accueils, le visiteur choisit **Demander mon inscription**. Il peut ouvrir directement la discussion avec TianSemi ou remplir son nom, son e-mail et son WhatsApp, puis choisir **Continuer sur WhatsApp**.
2. WhatsApp prépare la demande au **+225 07 77 36 66 87**. Le visiteur vérifie le message et appuie sur **Envoyer**. La demande précise que le règlement se fait par Wave. La conversation WhatsApp sert de registre de demande.
3. Répondre avec le tarif et les coordonnées Wave appropriées. Vérifier le paiement reçu dans Wave avant d’activer le compte. Le numéro WhatsApp du club est uniquement le destinataire des messages du formulaire.
4. Dans **Firebase Authentication → Utilisateurs**, créer ou retrouver le compte correspondant à l’adresse confirmée. Pour un nouveau compte, définir un code personnel long et unique comme mot de passe. Le communiquer individuellement au membre. Pour un compte existant, vérifier l’identité avant de réinitialiser son accès.
5. Copier l’UID du compte. Dans la base Firestore **(default)**, créer **membres/{uid}** avec le champ booléen **actif** égal à **true**. Pour suspendre l’accès, passer ce champ à **false**. Le code est géré uniquement par Firebase Authentication.

## Fonctionnement sur le forfait Spark

Les deux accueils et les écrans de connexion sont publics. GitHub Pages distribue les fichiers réservés chiffrés individuellement en AES-256-GCM. Les documents texte sont compressés. À chaque lecture, Firebase Authentication et les règles de Firestore contrôlent l’accès à la clé du fichier. Une suspension prend effet pour la prochaine demande de clé. Un fichier ou une clé déjà enregistré par un membre reste en sa possession. Les dépôts sources sont publics par choix du projet.

Le formulaire ouvre WhatsApp et le règlement est vérifié manuellement. L’envoi du message, la réception d’un paiement et l’activation du membre sont trois actions distinctes. Le site n’envoie pas de notification automatique et ne demande jamais de code secret Wave.

## Publication et recette

- Utiliser le projet **tiansemi-github-io-ef0f9**, sa base Firestore Standard gratuite **(default)** en **europe-west1** et le fournisseur **E-mail/Mot de passe**. Les règles de ce répertoire permettent uniquement la lecture individuelle du statut actif et des clés par un membre actif connecté par mot de passe. Les écritures sont administratives. Préserver les éventuelles autres règles de la base si elle est partagée ultérieurement.
- Construire les fichiers MkDocs du cours, puis exécuter dans ce répertoire `npm ci`, `npm ci --prefix backend`, `node build.mjs portal <racine-portail> <sortie-portail>` et `node build.mjs course <cours-généré> <sortie-cours>`. Chaque sortie doit être vide. Exécuter `node check-build.mjs <portal-ou-course> <sortie>`. Le contrôle déchiffre chaque fichier et le compare à l’original.
- Pour chaque sortie, `node backend/publish.js <sortie>/cles-privees.json` publie les clés dans Firestore avec une identité de publication autorisée. **Seul le répertoire public de la sortie est déployable.** Les originaux et le manifeste des clés restent hors de l’artefact. Les clés des versions en service doivent être conservées durant les déploiements et retours arrière. Lors du retrait définitif d’une version, ses clés peuvent être supprimées après validation des versions encore utilisées.
- Pour la recette sur une origine commune, placer la sortie publique du portail à la racine, et celle du cours dans **hcia-datacom-fr/**. Tester le lien WhatsApp, un visiteur, un compte en attente, un membre actif et un membre suspendu, avec des liens profonds vers les deux sites.
- En production, chaque dépôt GitHub Pages sert la racine de sa branche **publication-membres**. La branche **main** contient les sources. Pour une mise à jour, construire et vérifier la sortie, enregistrer ses clés dans Firestore, puis remplacer le contenu de la branche de diffusion par la sortie **public** correspondante dans un nouveau commit. Conserver le fichier **.nojekyll** et retirer du nouvel instantané les chemins obsolètes. Un retour arrière se fait en rétablissant le contenu du commit de diffusion précédent, dont les clés restent dans Firestore. Le workflow GitHub Actions de publication automatisée est disponible pour une migration ultérieure avec **MEMBERS_WIF_PROVIDER** et **MEMBERS_DEPLOY**.
- Suivre les lectures, écritures et l’espace de Firestore dans l’onglet Utilisation. Les plafonds du forfait Spark s’appliquent. La configuration n’active ni compte de facturation, ni Cloud Functions, ni bucket Cloud Storage.
