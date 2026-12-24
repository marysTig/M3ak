# Guide Responsable Commercial — CRM M3ak

Ce guide couvre l'espace **Responsable** sur `https://m3ak.vercel.app/responsable` (vérifié d'après le code de `responsable.index.tsx` et les règles de sécurité SQL).

> **Note sur les captures :** Les écrans propres à la session `/responsable` (hors vue Administrateur) n'ont pas pu être capturés en direct sans compte de test Responsable. La vue côté Administrateur est visible dans `images/admin-responsables.png`.

---

## 1. Connexion et tableau de bord (`/responsable`)

**Objectif :** Accéder à votre espace d'encadrement pour piloter vos prospecteurs et répartir les listes de commerces confiées à votre équipe.

### Étapes
1. Ouvrez `https://m3ak.vercel.app/` et connectez-vous avec votre nom d'utilisateur et votre mot de passe Responsable.
2. Vous êtes redirigé vers `/responsable`.
3. Utilisez les 4 onglets principaux en haut de l'interface :
   - **Mes prospects** : liste des commerces rattachés à votre équipe (`manager_id = votre compte`).
   - **Mon équipe** : liste des prospecteurs que vous encadrez.
   - **Ajouter un prospecteur** : création d'un nouveau commercial dans votre équipe.
   - **Performances** : suivi des résultats de votre équipe.

### Règles de sécurité et périmètre
- Vous ne voyez et ne modifiez que les commerces confiés à votre équipe.
- La colonne **Finale** (`En attente` / `Payé` / `Impayé`) est **strictement réservée à l'Administrateur** : toute tentative de modification côté Responsable est bloquée par la base de données.
- Vous ne pouvez pas transférer un commerce vers un autre responsable.

### Erreurs fréquentes
- **Ne voir aucun commerce après votre nomination** : l'Administrateur doit vous affecter une liste (ou vous promouvoir depuis votre compte prospecteur pour conserver vos prospects).

### Exercice pratique
Connectez-vous à `/responsable`, passez en revue les 4 onglets et notez le nombre de prospects non attribués dans votre liste.

---

## 2. Attribution des listes et sélection par quantité (Onglet *Prospects*)

**Objectif :** Répartir rapidement des lots de commerces disponibles vers les prospecteurs de votre équipe.

### Étapes
1. Ouvrez le premier onglet (**Prospects**).
2. Utilisez la barre de recherche et les deux menus déroulants pour filtrer :
   - par **commercial** (`Tous les commerces`, `Non attribués`, ou un prospecteur de votre équipe) ;
   - par **statut** (`À rappeler`, `Essai gratuit`, `Refusé`, `Converti`).
3. Pour sélectionner un lot automatiquement :
   - repérez le compteur de commerces disponibles affiché au-dessus du tableau ;
   - saisissez le nombre souhaité dans le champ numérique **« Nombre de commerçants à sélectionner »** (sans dépasser le total disponible) ;
   - cliquez sur **Sélectionner** (ou appuyez sur `Entrée`).
4. Attribuez la sélection au prospecteur choisi dans votre équipe.

### Erreurs fréquentes
- **Saisir un nombre supérieur au total disponible** : vérifiez d'abord le compteur affiché juste à gauche du champ numérique.
- **Tenter d'attribuer à un prospecteur d'une autre équipe** : la base de données vérifie que le prospecteur appartient bien à votre équipe (`manager_id`).

### Exercice pratique
Filtrez votre liste sur **Non attribués**, saisissez `10` dans la sélection par quantité, cliquez sur **Sélectionner** et vérifiez que 10 lignes sont cochées avant d'annuler.

---

## 3. Gestion de votre équipe commerciale (Onglets *Équipe*, *Nouveau* et *Performances*)

**Objectif :** Recruter vos prospecteurs, gérer leurs accès et suivre leurs résultats.

### Étapes
1. Pour créer un commercial, ouvrez l'onglet **Ajouter un prospecteur**, renseignez ses informations (nom, identifiant, wilaya, téléphone, mot de passe) et validez.
2. Dans l'onglet **Équipe**, vous pouvez pour chaque membre :
   - **Réinitialiser le mot de passe** en cas d'oubli ;
   - **Activer / Suspendre** l'accès au compte.
3. Dans l'onglet **Performances**, comparez le volume de prospects attribués, les essais lancés et les conversions de chaque membre.

### Erreurs fréquentes
- **Créer un nouveau compte alors que le prospecteur a seulement perdu son mot de passe** : utilisez **Réinitialiser le mot de passe**.

### Exercice pratique
Ouvrez l'onglet **Performances** et identifiez quel prospecteur de votre équipe a le plus d'essais gratuits en cours.

