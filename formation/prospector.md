# Guide Prospecteur — CRM M3ak

Ce guide décrit l'utilisation de l'espace **Prospecteur** sur `https://m3ak.vercel.app/prospector` (vérifié d'après `prospector.login.tsx`, `prospector.index.tsx` et les règles SQL).

> **Note sur les captures :** Les écrans propres à la session `/prospector` n'ont pas pu être capturés en direct sans compte de test Prospecteur.

---

## 1. Connexion à votre espace (`/prospector/login`)

**Objectif :** Accéder à votre portefeuille de commerces attribués depuis votre téléphone ou ordinateur.

### Étapes
1. Ouvrez `https://m3ak.vercel.app/prospector/login` (ou la page de connexion principale).
2. Saisissez votre **Nom d'utilisateur** (ou email) et votre **Mot de passe** fournis par votre Responsable ou l'Administrateur.
3. Validez la connexion. Vous arrivez sur `/prospector`.

### Erreurs fréquentes
- **Message de compte suspendu** : votre accès a été suspendu par votre Responsable ou l'Administrateur. Contactez votre Responsable pour le réactiver.
- **Mot de passe oublié** : demandez à votre Responsable ou à l'Administrateur de réinitialiser votre mot de passe.

### Exercice pratique
Connectez-vous sur votre téléphone et vérifiez l'affichage compact des 6 indicateurs en haut de l'écran.

---

## 2. Lecture de vos indicateurs de suivi

**Objectif :** Suivre votre activité quotidienne en un coup d'œil.

### Les 6 compteurs affichés
1. **Total attribués** : nombre total de commerces dans votre liste.
2. **À rappeler** : commerces à recontacter.
3. **Essais 7j** : commerces ayant démarré un essai gratuit.
4. **Clients payés** : commerces convertis (`finale = paid` ou statut `converted`).
5. **Refusés** : commerces ayant décliné l'offre.
6. **Impayés** : dossiers marqués impayés (`finale = unpaid`).

### Erreurs fréquentes
- **Penser que le compteur « Clients payés » augmente dès la création de l'essai** : un essai gratuit reste compté dans **Essais 7j** jusqu'à la confirmation du paiement.

### Exercice pratique
Appuyez sur le bouton **Actualiser** en haut de la page pour recharger vos compteurs en temps réel.

---

## 3. Qualification des prospects, statuts et notes (`/prospector`)

**Objectif :** Mettre à jour vos appels et visites terrain directement dans votre liste.

### Étapes
1. Parcourez le tableau de vos commerces attribués (tri ou recherche selon vos besoins).
2. Après un appel ou une visite :
   - modifiez le **Statut** du prospect (`À rappeler`, `Essai gratuit`, `Refusé`, etc.) ;
   - ajoutez ou mettez à jour votre **Note** commerciale (date de rappel, nom du gérant, objection, remarque terrain).
3. Consultez la colonne **Finale** pour savoir si l'Administrateur a validé le paiement du commerçant.

### Règles importantes
- Vous pouvez modifier le **Statut** et les **Notes** de vos propres prospects.
- La colonne **Finale** est en **lecture seule** pour le prospecteur : seul l'Administrateur peut la modifier après encaissement.
- Vous ne pouvez ni réattribuer un prospect à un autre commercial, ni voir les listes de vos collègues.

### Erreurs fréquentes
- **Oublier de noter la date de rappel** dans les notes après un premier contact favorable.
- **Tenter de modifier la colonne `Finale`** : la modification est bloquée par la base de données.

### Exercice pratique
Ouvrez un prospect de test ou un dossier à rappeler, mettez à jour sa note avec la date du jour et vérifiez que le changement reste enregistré après actualisation.

