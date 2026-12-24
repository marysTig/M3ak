# Guide Administrateur — CRM M3ak

Ce guide couvre l'ensemble des fonctionnalités accessibles à l'**Administrateur** sur `https://m3ak.vercel.app/admin`.

---

## 1. Vue d'ensemble de la plateforme (`/admin`)

**Objectif :** Piloter l'activité globale du réseau (commerces inscrits, clients, points émis, encaissements) et repérer immédiatement les comptes en Mode Gratuit sur le point d'expirer.

![Vue d'ensemble Administrateur](images/admin-overview.png)

### Étapes
1. Connectez-vous sur `https://m3ak.vercel.app/` avec votre compte Administrateur.
2. Consultez les bandeaux d'alerte en haut de page (commerces en Mode Gratuit expirant dans ≤ 2 jours ou expirés).
3. Vérifiez les 4 indicateurs clés : **Businesses**, **Customers**, **Points émis**, **Encaissements**.
4. Analysez le graphique **Network growth**, le fil **Platform activity** et le tableau récapitulatif **Businesses**.

### Erreurs fréquentes
- **Oublier de prolonger ou activer un commerce après son essai** : le compte passe automatiquement en statut `Suspendu`.
- **Confondre les commerces actifs et les prospects** : cette page n'affiche que les commerces ayant déjà créé un compte fidélité (`/business`).

### Exercice pratique
Identifiez dans le tableau **Businesses** un commerce au statut `Suspendu`, cliquez sur **View all →** pour ouvrir `/admin/businesses` et préparez son suivi téléphonique ou WhatsApp.

---

## 2. Commerces & Encaissements (`/admin/businesses`)

**Objectif :** Gérer les comptes commerçants (prolongation d'essai gratuit `+Jours`, activation d'abonnement payant, relance par téléphone/WhatsApp, suppression) et suivre les encaissements.

![Commerces et Encaissements](images/admin-businesses.png)

### Étapes
1. Dans le menu latéral **PLATEFORME**, cliquez sur **Commerces**.
2. Utilisez les bandeaux **Alerte Mode Gratuit** et **Alerte Expiration** pour contacter les commerçants (`Appeler`, `WhatsApp`), accorder des jours gratuits (`+Jours`) ou activer l'abonnement (`Activer` / `Renouveler`).
3. Pour un accès rapide, utilisez la liste déroulante **SÉLECTION RAPIDE D'UN COMMERCE (NOM & TÉLÉPHONE)**.
4. Filtrez la liste via la barre de recherche (nom ou téléphone) ou les onglets de statut (`Tous`, `Mode Gratuit`, `Actifs`, `Désactivés`, `En attente`, `Expirés`).
5. Consultez l'onglet **Suivi Financier & Encaissements** pour vérifier les paiements enregistrés.

### Erreurs fréquentes
- **Cliquer sur « Supprimer définitivement » par erreur** : la suppression est irréversible.
- **Activer un commerce sans avoir encaissé l'abonnement** alors que la règle de commission exige la confirmation du paiement.

### Exercice pratique
Filtrez la liste sur l'onglet **Expirés**, sélectionnez un commerce dans la liste déroulante rapide et vérifiez les boutons disponibles (`Appeler`, `WhatsApp`, `+Jours Gratuits`, `Activer / Prolonger`).

---

## 3. Paramètres de la plateforme (`/admin/settings`)

**Objectif :** Configurer la langue d'affichage, l'identité de la plateforme, les tarifs des forfaits et les options d'intégration.

![Paramètres de la plateforme](images/admin-settings.png)

### Étapes
1. Dans le menu **PLATEFORME**, cliquez sur **Paramètres**.
2. Choisissez la langue d'affichage : **Français (LTR)** ou **العربية (RTL)**.
3. Renseignez l'**Identité de la plateforme** (`Nom de la plateforme`, `Email de support`).
4. Vérifiez les cartes **Forfaits** (`Starter`, `Growth`, `Pro`) et les interrupteurs **Intégration & notifications**.
5. Cliquez sur **Enregistrer** en haut à droite.

### Erreurs fréquentes
- **Quitter la page sans cliquer sur « Enregistrer »** : les modifications de texte ou de forfait ne sont pas sauvegardées.

### Exercice pratique
Basculez la langue sur **العربية (RTL)** pour vérifier le passage en mode droite-à-gauche, puis revenez sur **Français (LTR)**.

---

## 4. Prospection — Vue d'ensemble (`/admin/prospection`)

**Objectif :** Suivre la performance globale des prospecteurs, la répartition du pipeline, les essais gratuits à relancer (≤ 2 jours) et les commissions en attente.

![Vue d'ensemble Prospection](images/admin-prospection.png)

### Étapes
1. Dans le menu **PROSPECTION**, cliquez sur **Prospection → Vue d'ensemble**.
2. Lisez les 4 KPI : **Prospects Enregistrés**, **Essais Gratuits (7j)**, **Clients Convertis**, **Commissions en Attente**.
3. Comparez l'activité des commerciaux sur le graphique **Performance des prospecteurs** et l'état du **Pipeline**.
4. Utilisez le bloc **Essais gratuits à relancer (≤ 2 jours)** pour déclencher une relance rapide.

### Erreurs fréquentes
- **Interpréter l'absence de commission comme un bug** : une commission n'apparaît que lorsqu'un essai est converti en client payant selon la règle configurée dans `/admin/prospection/settings`.

### Exercice pratique
Repérez dans le graphique le prospecteur ayant le plus grand volume de prospects attribués et cliquez sur **Détails équipe →**.

---

## 5. Responsables & Équipes Commerciales (`/admin/responsables`)

**Objectif :** Créer, superviser, réinitialiser le mot de passe, suspendre ou supprimer des Responsables, et leur attribuer des listes de prospects.

![Responsables et Équipes Commerciales](images/admin-responsables.png)

### Étapes
1. Dans le menu **PROSPECTION → Responsables**, ouvrez **Tous les responsables** (`/admin/responsables?tab=all`).
2. Cliquez sur **Nouveau responsable** (ou l'onglet **Ajouter un responsable**) pour créer un compte Responsable.
3. Utilisez les onglets **Équipes commerciales** et **Suivi des équipes** pour voir les prospecteurs rattachés à chaque responsable.
4. Sur chaque ligne, les boutons d'action permettent de voir l'**Équipe**, **Réinitialiser le mot de passe**, **Suspendre le compte** ou **Supprimer ce responsable**.
5. Utilisez l'onglet **Importer des listes** pour affecter des prospects directement à un responsable.

### Erreurs fréquentes
- **Supprimer un responsable avant d'avoir réaffecté son équipe** : vérifiez d'abord les prospecteurs et prospects sous sa gestion.

### Exercice pratique
Ouvrez l'onglet **Équipes commerciales** puis **Suivi des équipes** pour comparer le nombre de prospects confiés à deux responsables.

---

## 6. Équipe Commerciale — Prospecteurs (`/admin/prospection/team`)

**Objectif :** Gérer les comptes des prospecteurs (création, recherche, promotion au rôle de Responsable, accès aux listes, réinitialisation de mot de passe, suspension, suppression).

![Équipe Commerciale](images/admin-team.png)

### Étapes
1. Ouvrez **PROSPECTION → Équipe commerciale → Tous les prospecteurs**.
2. Filtrez par recherche, **Wilaya**, **Statut** ou **Responsable**.
3. Cliquez sur **Ajouter un prospecteur** pour créer un nouveau commercial.
4. Sur une fiche prospecteur, utilisez :
   - **Listes** pour voir les prospects qui lui sont attribués ;
   - **Promouvoir** pour le passer Responsable tout en conservant sa liste existante ;
   - Les icônes de **Réinitialisation du mot de passe**, **Suspension** ou **Suppression définitive**.
5. Consultez l'onglet **Performances** pour suivre les résultats individuels.

### Erreurs fréquentes
- **Créer un doublon de prospecteur** au lieu de réinitialiser le mot de passe d'un compte existant.

### Exercice pratique
Filtrez la liste par un responsable recruteur précis, puis vérifiez le nombre de **Prospects** et d'**Essais 7j** de ses prospecteurs.

---

## 7. Gestion des Prospects & Import Excel (`/admin/prospection/prospects`)

**Objectif :** Centraliser la base de prospects, importer des fichiers Excel, filtrer par zone/statut/commercial et attribuer les listes aux équipes.

![Gestion des Prospects](images/admin-prospects.png)

### Étapes
1. Ouvrez **PROSPECTION → Gestion des prospects → Tous les commerces**.
2. Filtrez rapidement via les pastilles de prospecteurs en haut (**Tous**, **Non attribués**, ou un nom de commercial), puis affinez par **Wilaya**, **Commune**, **Activité**, **Statut** ou **Finale**.
3. Basculez entre **Vue Hiérarchique** et **Vue Tableau Simple** selon votre besoin de lecture.
4. Pour importer ou répartir une nouvelle liste, ouvrez l'onglet **Importer & Attribuer (Excel)** (ou passez par le menu **Importer des prospects** / **Attribution des listes**).
5. Modifiez au besoin le **Statut**, la colonne **Finale** (réservée à l'Admin) ou ajoutez une **Note**.

### Erreurs fréquentes
- **Laisser des prospects « Non attribués »** après un import Excel : pensez à finaliser l'attribution vers un responsable ou un prospecteur.
- **Tenter de modifier la colonne `Finale` depuis un compte Responsable ou Prospecteur** : la base de données bloque toute modification de `Finale` qui ne vient pas d'un Administrateur.

### Exercice pratique
Cliquez sur la pastille **Non attribués** et filtrez sur une wilaya pour isoler les prospects disponibles à répartir.

---

## 8. Suivi Commercial — Pipeline, Essais & Relances (`/admin/prospection/pipeline`)

**Objectif :** Visualiser l'avancement des prospects en tableau Kanban et accéder aux listes filtrées d'essais 7j, relances et conversions.

![Pipeline Commercial](images/admin-pipeline.png)

### Étapes
1. Ouvrez **PROSPECTION → Suivi commercial → Pipeline commercial**.
2. Parcourez les 7 colonnes du Kanban : **Nouveau**, **Contacté**, **Intéressé**, **À rappeler**, **Essai 7j activé**, **Converti (Payé)**, **Refusé**.
3. Utilisez les onglets **Essais 7j**, **Relances** et **Convertis** pour cibler une étape précise.

> **Point constaté sur l'environnement actuel :** Sur la session observée, les 4 onglets du pipeline affichent `0` / *« Aucun prospect »* bien que 5 232 prospects existent dans `/admin/prospection/prospects` (écart d'affichage ou de chargement des statuts à garder à l'esprit).

### Erreurs fréquentes
- **Croire que la base est vide** en voyant `0` sur le Kanban : vérifiez toujours `/admin/prospection/prospects`.

### Exercice pratique
Passez successivement sur les onglets **Pipeline Kanban**, **Essais 7j**, **Relances** et **Convertis** pour vérifier l'état de chaque vue.

---

## 9. Commissions Commerciales (`/admin/prospection/commissions`)

**Objectif :** Calculer, vérifier et régler les commissions dues aux prospecteurs après conversion payante d'un commerce.

![Gestion des Commissions](images/admin-commissions.png)

### Étapes
1. Ouvrez **PROSPECTION → Commissions → Vue générale**.
2. Vérifiez la règle affichée : **1 500 DA fixe** par conversion payée (après confirmation du premier abonnement).
3. Consultez le tableau **Solde des Commissions par Prospecteur** ou l'onglet **À payer**.
4. Lorsqu'un solde est positif, cliquez sur **Payer** et choisissez le mode de règlement (`BaridiMob`, `CCP`, `Virement bancaire`, `Espèces` ou `Autre`).
5. Retrouvez les versements passés dans l'onglet **Historique**.

### Erreurs fréquentes
- **Chercher à payer un essai gratuit** : le bouton `Payer (0 DA)` reste désactivé tant que le commerçant n'a pas payé son abonnement.

### Exercice pratique
Vérifiez dans l'onglet **Historique** si des paiements ont déjà été enregistrés pour votre équipe.

---

## 10. Rapports & Statistiques (`/admin/prospection/reports`)

**Objectif :** Analyser l'entonnoir de conversion commercial, les conversions par prospecteur et le classement par wilaya (Top 10).

![Rapports et Statistiques](images/admin-reports.png)

### Étapes
1. Ouvrez **PROSPECTION → Rapports et statistiques**.
2. Consultez les 4 KPI en haut : **Prospects dans la base**, **Taux de conversion global**, **Transformation Essai -> Payant**, **Commissions totales**.
3. Analysez les graphiques **Entonnoir de Conversion Commercial** et **Conversions par Prospecteur**, puis le tableau **Performance Commerciale par Wilaya (Top 10)**.

> **Point constaté sur l'environnement actuel :** Sur la session observée, cette page affiche `0` prospects et *« Aucune donnée géographique disponible »* malgré la présence de 5 232 prospects dans `/admin/prospection/prospects`.

### Erreurs fréquentes
- **Utiliser ces chiffres pour un bilan officiel** sans croiser avec `/admin/prospection/prospects` tant que le décalage de comptage existe.

### Exercice pratique
Comparez le KPI **Prospects dans la base** de cette page avec le total affiché dans `/admin/prospection/prospects`.

---

## 11. Paramètres de Prospection (`/admin/prospection/settings`)

**Objectif :** Définir les règles automatiques du cycle d'essai gratuit, des commissions et de l'attribution géographique.

![Paramètres de Prospection](images/admin-prospection-settings.png)

### Étapes
1. Ouvrez **PROSPECTION → Paramètres de prospection**.
2. Dans **Période d'Essai Gratuit**, ajustez :
   - **Durée de l'essai gratuit (jours)** (par défaut : `7`) ;
   - **Alerte avant expiration (jours)** (par défaut : `2`) ;
   - **Désactiver automatiquement le compte commerçant à l'échéance**.
3. Dans **Commissions des Prospecteurs**, réglez le **Montant de la commission par conversion (DA)** (par défaut : `1500`) et l'exigence de confirmation du paiement.
4. Dans **Attribution & Distribution**, activez ou non l'**Attribution automatique par Wilaya de résidence**.
5. Cliquez sur **Sauvegarder les paramètres**.

### Erreurs fréquentes
- **Modifier le montant de la commission ou la durée d'essai** sans prévenir les équipes commerciales.

### Exercice pratique
Vérifiez les 3 interrupteurs actifs sur votre environnement sans modifier les valeurs, puis testez la lecture du formulaire.

