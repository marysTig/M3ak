# Formation Complète M3ak — CRM & Espace Commerçant

Bienvenue dans la documentation de formation officielle pour la plateforme **M3ak** (`https://m3ak.vercel.app`).  
Tous les guides reposent exclusivement sur les fonctionnalités vérifiées dans le code source et sur la plateforme en ligne.

---

## Sommaire des guides

| Rôle | Fichier | Public cible | Contenu principal |
|---|---|---|---|
| **Administrateur** | [admin.md](admin.md) | Direction / Super-admin | Vue plateforme, commerces & encaissements, responsables, équipe, prospects & import Excel, pipeline, commissions, rapports, paramètres |
| **Responsable** | [responsable.md](responsable.md) | Chef d'équipe commerciale | Gestion d'équipe, attribution par quantité, création de prospecteurs, suivi des performances |
| **Prospecteur** | [prospector.md](prospector.md) | Commercial terrain / téléprospection | Connexion, suivi des KPI, mise à jour des statuts et des notes, lecture du statut final |
| **Commerçant** | [commercant.md](commercant.md) | Gérant / Caissier en boutique | Guide simple sans jargon + **Fiche Comptoir « Démarrer en 5 minutes » à imprimer** |

---

## Matrice des rôles et permissions

| Fonction / Module | Administrateur | Responsable | Prospecteur | Commerçant |
|---|:---:|:---:|:---:|:---:|
| Vue globale plateforme & encaissements (`/admin`, `/admin/businesses`) | ✅ Complet | ❌ | ❌ | ❌ |
| Paramètres plateforme & prospection (`/admin/settings`, `/admin/prospection/settings`) | ✅ Complet | ❌ | ❌ | ❌ |
| Gestion des Responsables (`/admin/responsables`) | ✅ Complet | ❌ | ❌ | ❌ |
| Gestion des Prospecteurs (`/admin/prospection/team`) | ✅ Tous | ✅ Son équipe uniquement | ❌ | ❌ |
| Import Excel de prospects (`/admin/prospection/prospects`) | ✅ Complet | ❌ | ❌ | ❌ |
| Attribution de prospects | ✅ À tous | ✅ Son équipe uniquement | ❌ | ❌ |
| Modification du **Statut** et des **Notes** d'un prospect | ✅ Tous | ✅ Son équipe uniquement | ✅ Ses prospects uniquement | ❌ |
| Modification de la colonne **Finale** (`Payé` / `Impayé`) | ✅ Exclusif | ❌ Lecture seule | ❌ Lecture seule | ❌ |
| Validation & paiement des commissions (`/admin/prospection/commissions`) | ✅ Complet | ❌ | ❌ | ❌ |
| Tableau de bord boutique, thème carte & paramètres (`/business/*`) | ❌ *(supervisé via `/admin/businesses`)* | ❌ | ❌ | ✅ Son commerce |
| Création cartes clients, ajout points / tampons / achats VIP (`/business/customers`) | ❌ | ❌ | ❌ | ✅ Son commerce |
| Catalogue récompenses & historique (`/business/rewards`, `/business/transactions`) | ❌ | ❌ | ❌ | ✅ Accès URL directe |

---

## Scénario complet de bout en bout

Ce scénario illustre le cycle complet d'un commerce, depuis son import dans le CRM jusqu'au versement de la commission au prospecteur :

1. **Import des prospects (Administrateur)**  
   L'Administrateur ouvre `/admin/prospection/prospects?tab=import`, importe le fichier Excel des commerces ciblés et attribue les listes aux Responsables (ou directement aux Prospecteurs).
2. **Attribution à l'équipe (Responsable)**  
   Le Responsable se connecte sur `/responsable`, filtre ses prospects **Non attribués**, utilise la sélection par quantité (*« Nombre de commerçants à sélectionner »*) et affecte un lot à un Prospecteur de son équipe.
3. **Visite / Appel et qualification (Prospecteur)**  
   Le Prospecteur consulte sa liste sur `/prospector`, contacte le commerçant, ajoute ses notes commerciales et passe le statut à **À rappeler** puis **Essai gratuit** lorsque le commerçant est convaincu.
4. **Activation du commerce en Mode Gratuit (Commerçant)**  
   Le commerçant crée son compte via `https://m3ak.vercel.app/` (onglet **Inscription**). Il bénéficie automatiquement de **1 mois gratuit (30 jours)** (durée configurable dans `/admin/prospection/settings`), personnalise sa carte (`/business/program`), crée les premières cartes clients (`/business/customers`) et distribue points, tampons ou paliers VIP.
5. **Abonnement et encaissement (Administrateur)**  
   Avant ou à l'échéance de la période gratuite (signalée dans `/admin/businesses` et `/admin/prospection`), le commerçant règle son abonnement (**15 000 DA / an** par défaut). L'Administrateur clique sur **Activer** dans `/admin/businesses` (durée par défaut : **1 an / 365 jours**), enregistre l'encaissement et passe la colonne **Finale** du prospect à **Payé**.
6. **Commission (Administrateur → Prospecteur)**  
   Une fois le premier abonnement réglé et confirmé (selon la règle de `/admin/prospection/settings`), la commission fixe (**1 500 DA** par défaut) apparaît dans `/admin/prospection/commissions`. L'Administrateur clique sur **Payer**, choisit le mode de règlement (`BaridiMob`, `CCP`, `Virement bancaire`, `Espèces`, `Autre`) et valide le versement.

---

## Points d'attention / anomalies relevés lors de l'audit

- **Espace Commerçant (`/business`) :** Les pages `/business/rewards`, `/business/transactions`, `/business/analytics` et `/business/qr` ne sont pas encore reliées au menu principal du tableau de bord (accès par URL directe uniquement).
- **Espace Commerçant (`/business/analytics`) :** Les filtres de période (`7 days`, `30 days`, `90 days`, `12 months`) n'actualisent pas encore les requêtes de données.
- **Espace Commerçant (`/business/qr`) :** Permet le partage du lien `/join/...` (copie, WhatsApp, SMS) mais n'affiche pas d'image QR code.
- **Espace Commerçant (`/business/rewards`, `/business/transactions`, `/business/analytics`) :** Plusieurs intitulés d'interface restent en anglais en mode FR.
- **Espace Admin (`/admin/prospection/pipeline` et `/admin/prospection/reports`) :** Affichent `0` sur la session auditée malgré 5 232 prospects présents dans `/admin/prospection/prospects`.
- **Captures manquantes :** Les écrans propres à `/responsable` et `/prospector` n'ont pas de capture dédiée faute de comptes de test pour ces deux rôles.

