# Guide du Commerçant — M3ak Fidélité

Ce guide explique simplement comment utiliser votre espace commerçant **M3ak** au comptoir, étape par étape, sans aucun terme technique.

---

## 1. Connexion et découverte du tableau de bord

**Objectif :** Se connecter à votre boutique et repérer les boutons principaux de votre écran d'accueil.

![Tableau de bord du commerçant](images/commercant-dashboard.png)

### Étapes
1. Ouvrez `https://m3ak.vercel.app/` sur votre téléphone, tablette ou ordinateur.
2. Saisissez votre **Nom d'utilisateur** et votre **Mot de passe**, puis appuyez sur **Se connecter**.
   *(Si vous n'avez pas encore de compte, appuyez sur l'onglet **Inscription** et remplissez le nom du commerce, le téléphone obligatoire, le nom d'utilisateur et le mot de passe pour démarrer 1 mois gratuit.)*
3. Sur votre tableau de bord, repérez les 5 zones principales :
   - **1 — Créer une carte** : ajouter rapidement un nouveau client.
   - **2 — Mes clients** : ouvrir la liste de vos clients ou scanner une carte.
   - **3 — Modifier ma carte** : choisir les couleurs et le style de votre carte.
   - **4 — Paramètres** : modifier la langue, les coordonnées du magasin et vos réseaux sociaux.
   - **5 — Mode Gratuit Actif / Abonnement** : voir le temps qu'il reste sur votre essai gratuit ou votre abonnement.

### Erreurs fréquentes
- **Chercher les boutons « Récompenses » ou « Historique » dans le menu d'accueil** : actuellement, seules les 3 rubriques **Modifier ma carte**, **Mes clients** et **Paramètres** apparaissent dans le menu principal. Les autres pages existent uniquement par accès direct (voir sections 4 et 5).

### Exercice pratique
Connectez-vous, vérifiez votre nom de commerce en haut de l'écran, puis cliquez sur **Paramètres** et revenez à l'accueil avec la flèche en haut à gauche.

---

## 2. Configuration du commerce et apparence de la carte

**Objectif :** Mettre à jour vos informations, ajouter vos réseaux sociaux et personnaliser le visuel de votre carte de fidélité.

### A. Régler vos informations et réseaux sociaux (`/business/settings`)

![Paramètres du commerce](images/commercant-parametres.png)

1. Depuis l'accueil, appuyez sur **Paramètres** (`4` sur l'accueil).
2. **1 — Langue** : choisissez **Français** ou **العربية**.
3. **2 — Informations du commerce** : vérifiez ou modifiez le nom du commerce, la catégorie, l'email, le téléphone et l'adresse.
4. **3 — Réseaux sociaux & Site internet (optionnel)** : ajoutez vos liens TikTok, Facebook, Instagram ou site web pour qu'ils s'affichent en icônes cliquables sur la carte de vos clients.
5. **4 — Enregistrer** : appuyez sur le bouton vert **Enregistrer** en haut à droite.

### B. Personnaliser les couleurs de votre carte (`/business/program`)

![Modifier ma carte](images/commercant-modifier-carte.png)

1. Depuis l'accueil, appuyez sur **Modifier ma carte**.
2. **2 — Choisir un thème** : appuyez sur l'un des 8 thèmes proposés (*Aurora*, *Sunset*, *Ocean*, *Rose Gold*, *Forest*, *Candy*, *Fire*, *Midnight*) et regardez l'aperçu en direct en haut.
3. **1 — Sauvegarder** : appuyez sur le bouton vert **Sauvegarder** en haut à droite.

### Erreurs fréquentes
- **Oublier d'appuyer sur « Enregistrer » ou « Sauvegarder »** avant de quitter la page.

### Exercice pratique
Ajoutez votre adresse de boutique dans **Paramètres**, enregistrez, puis testez deux thèmes différents dans **Modifier ma carte** avant de sauvegarder votre préféré.

---

## 3. Ajout d'un client (`/business/customers` et création de carte)

**Objectif :** Créer la carte de fidélité d'un client en quelques secondes au comptoir.

![Mes clients](images/commercant-clients.png)

![Choisir le type de carte](images/commercant-nouvelle-carte.png)

### Étapes
1. Depuis l'accueil, appuyez sur **Créer une carte** (ou ouvrez **Mes clients** puis appuyez sur **2 — Nouveau client**).
2. À l'**Étape 1 sur 3**, choisissez le type de carte adapté à votre client :
   - **1 — Carte VIP** : paliers *Bronze*, *Silver*, *Gold* selon le montant total des achats en DA.
   - **2 — Carte à Points** : le client cumule des points à chaque passage.
   - **3 — Carte à Tampons** : le client reçoit 1 tampon par achat jusqu'au cadeau final.
3. Remplissez les informations demandées pour le client (nom, téléphone, valeur initiale selon le type de carte) et validez.
4. Partagez ensuite le lien de la carte au client par **WhatsApp** ou **SMS** depuis sa fiche.

> **Astuce partage :** La page directe `/business/qr` permet aussi de copier votre lien d'inscription client (`/join/...`) et de l'envoyer par WhatsApp ou SMS (note : cette page partage un lien texte et n'affiche pas d'image de QR code à imprimer).

![Partager mon lien](images/commercant-partage.png)

### Erreurs fréquentes
- **Saisir un mauvais numéro de téléphone** : le client ne pourra pas retrouver sa carte facilement. Vous pouvez toutefois corriger son numéro depuis sa fiche client.
- **Confondre « Scanner un QR Code » (`1`) et « Nouveau client » (`2`)** : utilisez **Scanner un QR Code** uniquement pour un client qui a déjà sa carte.

### Exercice pratique
Ouvrez **Mes clients**, vérifiez le bouton **Scanner un QR Code**, puis ouvrez **Nouveau client** et lisez les trois choix de cartes avant de fermer avec **Annuler**.

---

## 4. Attribution et utilisation des points, tampons, VIP et récompenses

**Objectif :** Récompenser vos clients à chaque passage en caisse et valider leurs cadeaux.

### A. Au comptoir depuis la fiche client (`/business/customers`)
1. Ouvrez **Mes clients**.
2. Scannez le QR code du client avec **Scanner un QR Code** (`1`), ou cherchez-le par nom / téléphone dans la barre de recherche (`3`).
3. Ouvrez sa fiche et utilisez les boutons selon son type de carte :
   - **Carte à Points** : ajoutez des points après son achat, ou utilisez **Mettre à 0** si vous devez réinitialiser son compteur.
   - **Carte à Tampons** : appuyez sur **+1** (ou **+2**, **-1 Tampon** en cas d'erreur). Quand l'objectif est atteint, appuyez sur **Valider la remise du cadeau**.
   - **Carte VIP** : ajoutez le montant de l'achat en **DA** (boutons rapides `+1 000`, `+3 000`, `+5 000`, `+10 000` ou montant libre) ; le niveau *Bronze / Silver / Gold* se met à jour automatiquement.

### B. Gérer votre catalogue de récompenses (`/business/rewards`)

> **Attention :** Cette page n'a pas encore de bouton dans le menu d'accueil. Pour l'ouvrir, saisissez `https://m3ak.vercel.app/business/rewards` dans votre navigateur.

![Catalogue des récompenses](images/commercant-recompenses.png)

1. Ouvrez `https://m3ak.vercel.app/business/rewards`.
2. Appuyez sur **1 — Create Reward** (ou **Créer une récompense** si la liste est vide).
3. Indiquez le nom du cadeau, sa description, le nombre de points nécessaires et activez la récompense.

### Points importants à connaître
- **Utilisation des points pour un cadeau** : côté commerçant, vous pouvez ajouter des points ou remettre à 0 (`Mettre à 0`). L'échange d'une récompense contre des points s'effectue depuis l'espace client (`/customer/rewards`).
- **Libellés en anglais** : certains titres de la page Récompenses (*« Rewards »*, *« Create Reward »*) apparaissent encore en anglais.

### Exercice pratique
Recherchez un client dans **Mes clients**, vérifiez comment s'affiche sa fiche, puis ouvrez `/business/rewards` pour consulter l'écran de création de récompense.

---

## 5. Consultation de l'historique (`/business/transactions`)

**Objectif :** Retrouver la liste des passages enregistrés (points ajoutés ou utilisés).

> **Attention :** Cette page n'est pas encore liée au menu d'accueil. Ouvrez directement `https://m3ak.vercel.app/business/transactions`.

![Historique des transactions](images/commercant-transactions.png)

### Étapes
1. Rendez-vous sur `https://m3ak.vercel.app/business/transactions`.
2. Utilisez la barre de recherche pour filtrer par nom de client ou description.
3. Utilisez les onglets **2** (**All** / **Earned** / **Redeemed**) pour afficher toutes les opérations, uniquement les gains ou uniquement les échanges.
4. Consultez chaque ligne : date, description, type, points et nouveau solde.

### Notes constatées
- Les boutons de filtre (`All`, `Earned`, `Redeemed`) sont actuellement affichés en anglais.
- Une page de graphiques existe aussi à l'adresse directe `/business/analytics`, mais ses boutons de période (`7 days`, `30 days`, `90 days`, `12 months`) ne filtrent pas encore les données affichées.

![Statistiques](images/commercant-statistiques.png)

### Exercice pratique
Ouvrez `/business/transactions`, testez les trois onglets de filtre, puis revenez au tableau de bord avec la flèche retour.

---

## 6. Mode Gratuit, abonnement, expiration et suspension

**Objectif :** Comprendre comment fonctionne votre période d'essai, votre abonnement mensuel et ce qui se passe à l'échéance.

### Comment fonctionne votre compte ?
- **Mode Gratuit (`0 DA / Gratuit`)** : à l'inscription, vous bénéficiez d'une période d'essai gratuite (1 mois / 30 jours par défaut) avec un compte à rebours en direct sur l'accueil.
- **Compte activé (`15 000 DA / an`)** : après règlement de votre abonnement annuel auprès de l'équipe M3ak, votre carte d'accueil affiche votre formule et le nombre de jours restants.
- **Expiration et suspension** : lorsque la date de fin arrive à zéro sans renouvellement, le compte passe automatiquement en statut **Suspendu**.
  - Un bandeau rouge/orange vous prévient en haut de l'écran.
  - Le bouton **Créer une carte** est bloqué avec le message *« Compte désactivé ou expiré »*.

### Que faire si votre compte est expiré ou suspendu ?
Contactez votre commercial ou l'équipe M3ak pour prolonger votre essai ou activer votre abonnement annuel.

### Exercice pratique
Regardez l'encart en bas de votre tableau de bord (`/business`) et notez la date exacte de fin de votre Mode Gratuit ou abonnement.

---

## 7. Erreurs fréquentes et exercices récapitulatifs

| Problème rencontré | Cause probable | Solution simple |
|---|---|---|
| Le bouton **Créer une carte** affiche *« Compte désactivé ou expiré »* | Le Mode Gratuit ou l'abonnement est arrivé à expiration | Contactez votre commercial / l'équipe M3ak pour réactiver le compte |
| Je ne trouve pas **Récompenses** ou **Transactions** dans le menu | Ces pages ne sont pas encore affichées dans le menu d'accueil | Ouvrez directement `/business/rewards` ou `/business/transactions` |
| Mes réseaux sociaux n'apparaissent pas sur la carte client | Le lien n'a pas été enregistré dans **Paramètres** | Allez dans **Paramètres**, collez les liens et cliquez sur **Enregistrer** |
| La page `/business/qr` n'affiche pas d'image QR à imprimer | Cette page sert uniquement à partager le lien d'inscription client | Utilisez **Copier le lien**, **WhatsApp** ou **SMS** |

### Exercice pratique complet (mise en situation comptoir)
1. Vérifiez votre nom et numéro dans **Paramètres**.
2. Choisissez un thème de carte dans **Modifier ma carte** et sauvegardez.
3. Créez une carte de test pour un client fictif, puis ouvrez sa fiche dans **Mes clients** pour simuler un ajout de points ou de tampon.

---

# Fiche Comptoir — Démarrer en 5 minutes *(à imprimer)*

> **Mémo rapide M3ak — À garder près de la caisse**

### 1. Se connecter (30 sec)
- Adresse : **`https://m3ak.vercel.app/`**
- Entrez votre **Nom d'utilisateur** et votre **Mot de passe** → **Se connecter**.

### 2. Régler votre boutique (1 min)
- Accueil → **Paramètres** → vérifiez nom, téléphone, adresse et réseaux sociaux → **Enregistrer**.
- Accueil → **Modifier ma carte** → choisissez votre couleur → **Sauvegarder**.

### 3. Créer la carte d'un nouveau client (1 min)
- Accueil → **Créer une carte** (ou **Mes clients → Nouveau client**).
- Choisissez **Carte à Points**, **Carte à Tampons** ou **Carte VIP**.
- Saisissez les infos du client, validez, puis envoyez-lui son lien par **WhatsApp** ou **SMS**.

### 4. Quand un client revient en caisse (30 sec)
- Accueil → **Mes clients** → **Scanner un QR Code** (ou cherchez son nom / téléphone).
- **Points** : ajoutez les points de son achat.
- **Tampons** : appuyez sur **+1** (et **Valider la remise du cadeau** quand la carte est pleine).
- **VIP** : ajoutez le montant payé en **DA**.

### 5. Surveiller son compte (10 sec)
- Regardez toujours le bandeau en haut et la carte en bas de l'accueil (**Mode Gratuit** ou **jours restants**).
- Si le compte expire, la création de nouvelles cartes est bloquée : contactez votre commercial M3ak pour renouveler.

### Liens directs utiles (hors menu)
- Récompenses : `https://m3ak.vercel.app/business/rewards`
- Historique des opérations : `https://m3ak.vercel.app/business/transactions`
- Lien d'inscription client : `https://m3ak.vercel.app/business/qr`

