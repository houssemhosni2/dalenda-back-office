# Spécification Fonctionnelle — Transcription Multi-Speakers
## Jaido Back-Office — Module Speech-to-Text

**Version** : 1.0  
**Date** : 14 Avril 2026  
**Auteur** : Équipe Développement  
**Statut** : Proposition fonctionnelle

---

## 1. Vue d'ensemble

### 1.1 Objectif
Permettre la détection, l'identification et l'analyse de **plusieurs interlocuteurs** (2 à N voix) dans une même transcription audio. L'IA détecte automatiquement les changements de voix et attribue chaque segment au bon speaker.

### 1.2 Cas d'usage
| Cas d'usage | Nombre de speakers | Exemple |
|---|---|---|
| Entretien d'embauche | 2 | Recruteur + Candidat |
| Réunion d'équipe | 3-6 | Sofia, Karim, Nadia, Mattias... |
| Appel client | 2 | Commercial + Client |
| Consultation médicale | 2-3 | Médecin + Patient (+ Accompagnant) |
| Cours / Formation | 1-2 | Formateur (+ Questions étudiants) |
| Panel / Conférence | 4+ | Modérateur + Panelistes |
| Audience juridique | 3+ | Juge + Avocat défense + Avocat partie civile |

---

## 2. Intégration dans l'interface existante

### 2.1 Page principale — Onglet "Enregistrer"

#### 2.1.1 Carte "Contexte pour l'IA" (colonne gauche)

**Nouveau champ : "Nombre de participants"**  
- Position : entre le champ "Dossier" et le champ "Sujet"
- Type : sélecteur visuel (pills cliquables)
- Valeurs : `Auto-détection` | `2 personnes` | `3 personnes` | `4+ personnes`
- Défaut : `Auto-détection`
- Comportement :
  - `Auto-détection` : l'IA analyse l'audio et détecte seule le nombre de voix
  - `2/3/4+` : aide l'IA en lui indiquant combien de personnes sont attendues — améliore la précision

**Nouveau champ : "Participants" (optionnel, affiché si ≠ Auto)**  
- Position : juste en dessous du sélecteur de nombre
- Type : champs de noms pré-renseignables
- Comportement :
  - Si l'utilisateur choisit "3 personnes", 3 champs apparaissent : `Participant 1`, `Participant 2`, `Participant 3`
  - Chaque champ a un **sélecteur de couleur** automatique (violet, bleu, emerald, rose, amber, cyan...)
  - **Bouton "Lier à un membre"** à côté de chaque champ : ouvre un dropdown des membres d'équipe existants (Toby Belhome, Sofia Martin, Karim Benzaoui, etc.) — si sélectionné, le nom et l'avatar sont pré-remplis
  - Si laissé vide : l'IA nommera "Speaker 1", "Speaker 2", etc.
- Validation : ce champ n'est PAS obligatoire — le Dossier et le Sujet restent les seuls champs requis

#### 2.1.2 Zone d'enregistrement (colonne droite, fond sombre)

**Pendant l'enregistrement — Détection en temps réel :**
- Sous l'indicateur "Transcription active | Auto-détection", ajouter une **barre de speakers détectés**
- Design : pills horizontales, chaque speaker détecté apparaît progressivement
  - Exemple : `[🟣 Speaker 1 — 0:42]` `[🔵 Speaker 2 — 0:31]`
  - Le speaker actif (celui qui parle en ce moment) a un **anneau pulsant** autour de sa pill
  - Le temps affiché est le temps de parole cumulé
- Animation : quand un nouveau speaker est détecté, sa pill apparaît avec une animation `scale(0 → 1)` + toast "Nouveau speaker détecté"

**Pendant l'enregistrement — Transcription live :**
- Le texte qui apparaît en direct dans la zone sous le micro affiche maintenant le **nom/couleur du speaker** avant chaque phrase
- Format : `[Sofia] Bonjour à tous, on commence la réunion.`
- Le nom est coloré selon la couleur attribuée au speaker

---

### 2.2 Page principale — Onglet "Upload"

**Carte "Contexte pour l'IA" :**
- Mêmes ajouts que l'onglet Enregistrer : sélecteur "Nombre de participants" + champs "Participants"
- Comportement identique

**Zone de drop :**
- Aucun changement visuel
- Après l'upload, pendant la transcription (barre de progression), ajouter une étape supplémentaire visible :
  - `Étape 1/3 : Transcription audio... 45%`
  - `Étape 2/3 : Détection des speakers... 78%`
  - `Étape 3/3 : Attribution des segments... 95%`
- Ces étapes s'affichent sous la barre de progression existante en texte petit (10px)

---

### 2.3 Page principale — Onglet "Historique"

**Carte de chaque transcription :**
- Ajouter un **badge speakers** à côté des badges existants (langue, durée, highlights, fichier)
- Format : `👥 3 speakers` — avec les couleurs des speakers en petits dots
- Design : `[🟣🔵🟢 3 speakers]`

**Filtre :**
- Ajouter un filtre par speaker dans la barre de recherche
- Dropdown "Filtrer par speaker" : liste tous les speakers détectés dans l'historique
- Permet de trouver "toutes les transcriptions où Sofia a parlé"

---

## 3. Intégration dans le TranscriptionViewer

### 3.1 Onglet "Transcription"

#### 3.1.1 Barre de speakers (nouveau composant)
- Position : entre l'audio player et la liste des segments
- Design : barre horizontale avec les speakers détectés
- Contenu par speaker :
  - **Dot coloré** + **Nom** (ou "Speaker 1" si non nommé)
  - **Temps de parole** en petit
  - **Bouton filtre** : cliquer sur un speaker filtre la transcription pour ne montrer que ses segments
  - **Bouton éditer nom** : crayon pour renommer le speaker
- Exemple visuel :
  ```
  ┌─────────────────────────────────────────────────────────┐
  │  🟣 Sofia Martin (2:15)  🔵 Karim B. (1:48)  🟢 Nadia (0:52)  │
  │  [Tous]  [Filtrer ▾]                                     │
  └─────────────────────────────────────────────────────────┘
  ```

#### 3.1.2 Segments enrichis
- Chaque segment existant reçoit un **indicateur de speaker** :
  - **Avatar/initiales** coloré à gauche du timestamp (cercle 24x24)
  - **Nom du speaker** en petit (10px) au-dessus du texte, coloré
- Si deux segments consécutifs sont du même speaker, le nom n'est pas répété (seulement le dot coloré)
- **Clic droit / menu contextuel** sur un segment : "Réattribuer à..." → dropdown des speakers
- Design actuel conservé, ajout uniquement de l'avatar à gauche et du nom en label

#### 3.1.3 Timeline visuelle (nouveau composant)
- Position : entre la barre de speakers et les segments (collapsible, fermé par défaut)
- Design : barre horizontale de la longueur totale de l'audio
- Chaque speaker a sa couleur sur la timeline
- L'utilisateur voit d'un coup d'oeil qui parle quand et pendant combien de temps
- Exemple :
  ```
  |████████░░░░████░░████████████░░░░░░████|
  |Sofia    Karim  Sofia          Nadia   |
  0:00                                 4:20
  ```
- Cliquer sur une zone de la timeline scrolle vers le segment correspondant

#### 3.1.4 Compteur de mots
- Le compteur existant "X mots · Y segments" devient :
- `X mots · Y segments · Z speakers`

---

### 3.2 Onglet "Résumé"

#### 3.2.1 Header du template actif
- Aucun changement — le header du template (SOAP, Réunion, etc.) reste identique

#### 3.2.2 Nouveau bloc : "Résumé par speaker"
- Position : entre le header template et les chapitres
- Design : cards collapsibles, une par speaker
- Contenu par card :
  ```
  ┌──────────────────────────────────────────────┐
  │ 🟣 Sofia Martin                    ▾ 2:15   │
  │────────────────────────────────────────────── │
  │ • A présenté les résultats de la campagne    │
  │   email (34% ouverture, 8.5% conversion)     │
  │ • Responsable de coordonner avec l'agence PR │
  │ • Mots-clés : marketing, campagne, ROI       │
  └──────────────────────────────────────────────┘
  ```
- Chaque card montre :
  - **Résumé IA** de ce que le speaker a dit (3-5 bullet points)
  - **Mots-clés** extraits des interventions du speaker
  - **Tâches assignées** automatiquement depuis ses propos
  - **Sentiment global** : badge (Positif 😊 / Neutre 😐 / Négatif 😟)

#### 3.2.3 Sections template enrichies
- Dans les sections existantes du template (ex: "Décisions prises", "Actions à suivre"), chaque bullet point est enrichi :
  - `• [Sofia] Augmenter le budget pub de 5K` — le nom coloré du speaker qui a dit/décidé cela
- Permet de savoir qui a dit quoi dans chaque section

#### 3.2.4 Nouveau bloc : "Statistiques speakers"
- Position : après les sections template
- Design : card avec graphiques
- Contenu :
  - **Pie chart** : répartition du temps de parole (ex: Sofia 48%, Karim 32%, Nadia 20%)
  - **Bar chart horizontal** : nombre de mots par speaker
  - **Stat cards** en ligne :
    - `Interventions` : nombre de fois que chaque speaker prend la parole
    - `Mots/minute` : vitesse de parole
    - `Ratio parole/écoute` : % du temps où le speaker parle vs écoute
  - **Dynamique d'échange** : qui répond à qui le plus souvent (mini-matrice)
    ```
    Sofia → Karim : 5 échanges
    Karim → Sofia : 3 échanges
    Sofia → Nadia : 2 échanges
    ```

---

### 3.3 Onglet "Templates"

#### 3.3.1 Templates multi-speakers
- Ajouter dans les données de chaque template un flag `multiSpeaker: true/false`
- Les templates qui sont `multiSpeaker: true` affichent un badge `👥 Multi-speakers` sur leur card
- Exemples de templates spécifiquement multi-speakers :
  - **Réunion** : multi-speaker par défaut → résumé par participant
  - **Entretien** : 2 speakers → Questions (Recruteur) / Réponses (Candidat)
  - **Appel commercial** : 2 speakers → Besoins (Client) / Propositions (Commercial)
  - **Panel** : N speakers → Résumé par intervenant

#### 3.3.2 Sections template adaptées
- Quand un template multi-speaker est appliqué, les sections du résumé incluent automatiquement :
  - Une section "Par speaker" qui décompose les informations par personne
  - Ex: Template "Entretien" avec 2 speakers :
    - Section "Questions posées" → filtrées par Speaker 1 (Recruteur)
    - Section "Réponses" → filtrées par Speaker 2 (Candidat)

---

## 4. Nouveaux composants UI à créer

### 4.1 `SpeakerBadge`
- Props : `name`, `color`, `initials`, `duration`, `isActive`, `onClick`
- Usage : partout où un speaker est affiché (barre, segments, résumé)
- Design : pill arrondie avec dot coloré + nom + durée optionnelle

### 4.2 `SpeakerTimeline`
- Props : `speakers[]`, `totalDuration`, `segments[]`, `onSegmentClick`
- Usage : dans l'onglet Transcription (collapsible)
- Design : barre horizontale colorée par speaker

### 4.3 `SpeakerStats`
- Props : `speakers[]`, `segments[]`
- Usage : dans l'onglet Résumé
- Design : pie chart + bar chart + stat cards

### 4.4 `SpeakerFilter`
- Props : `speakers[]`, `activeSpeaker`, `onFilter`
- Usage : dans la barre de speakers de l'onglet Transcription
- Design : dropdown multi-select avec checkboxes colorées

### 4.5 `SpeakerSelector`
- Props : `count`, `speakers[]`, `teamMembers[]`, `onChange`
- Usage : dans la carte Contexte IA (Enregistrer + Upload)
- Design : champs dynamiques avec sélecteur de couleur + lien membre

---

## 5. Modèle de données

### 5.1 Type `Speaker`
```typescript
interface Speaker {
  id: string;           // "spk-1", "spk-2", ...
  name: string;         // "Sofia Martin" ou "Speaker 1"
  initials: string;     // "SM" ou "S1"
  color: string;        // "violet", "blue", "emerald", ...
  linkedMemberId?: string; // ID du membre d'équipe lié (optionnel)
}
```

### 5.2 Modification de `TranscriptionSegment`
```typescript
interface TranscriptionSegment {
  timestamp: string;
  text: string;
  isHighlight?: boolean;
  speakerId?: string;   // NOUVEAU — ID du speaker qui parle dans ce segment
}
```

### 5.3 Modification de `Transcription` (historique)
```typescript
interface Transcription {
  id: string;
  text: string;
  language: string;
  duration: string;
  date: string;
  source: "mic" | "file";
  fileName?: string;
  highlights?: Highlight[];
  folderId?: string;
  subject?: string;
  speakers?: Speaker[];      // NOUVEAU — liste des speakers détectés
  speakerCount?: number;     // NOUVEAU — nombre de speakers
}
```

### 5.4 Type `SpeakerAnalytics`
```typescript
interface SpeakerAnalytics {
  speakerId: string;
  totalDuration: number;      // secondes
  wordCount: number;
  interventionCount: number;  // nombre de prises de parole
  wordsPerMinute: number;
  sentiment: "positive" | "neutral" | "negative";
  keywords: string[];
  summary: string[];          // bullet points résumé IA
  tasksAssigned: string[];    // tâches extraites de ses propos
}
```

---

## 6. Comportement détaillé — Flow utilisateur

### 6.1 Scénario : Réunion d'équipe (3 personnes)

**Étape 1 — Configuration**
1. L'utilisateur est sur l'onglet "Enregistrer"
2. Il sélectionne le dossier "Réunions"
3. Il saisit le sujet "Réunion marketing Q2"
4. Il sélectionne "3 personnes" dans le sélecteur de participants
5. 3 champs apparaissent — il tape "Sofia", "Karim", "Nadia"
6. Il clique "Lier à un membre" sur Sofia → sélectionne Sofia Martin → l'avatar et le nom complet s'affichent
7. Le micro devient actif (vert), il clique pour enregistrer

**Étape 2 — Enregistrement**
1. L'IA transcrit en temps réel
2. Après 5 secondes, le premier speaker est détecté → pill `[🟣 Sofia — 0:05]` apparaît
3. À 0:31, un changement de voix est détecté → pill `[🔵 Karim — 0:00]` apparaît + toast "Speaker 2 détecté"
4. Le texte live affiche : `[Sofia] Premier point : le budget marketing...` puis `[Karim] Les chiffres sont bons...`
5. La pill du speaker actif pulse
6. L'utilisateur clique "Marquer" sur un passage important de Sofia

**Étape 3 — Fin d'enregistrement**
1. L'utilisateur arrête l'enregistrement
2. Le TranscriptionViewer s'affiche avec les segments enrichis (avatar + couleur par speaker)
3. La barre de speakers montre : `Sofia (2:15) | Karim (1:48) | Nadia (0:52)`

**Étape 4 — Résumé**
1. L'utilisateur va dans l'onglet "Résumé"
2. Sans template : résumé générique + bloc "Résumé par speaker" + stats
3. Il clique "Appliquer un template" → choisit "Résumé de réunion"
4. Le résumé se régénère avec les sections du template, enrichies par speaker :
   - "Décisions prises" → `[Sofia] Augmenter budget +5K` / `[Karim] Lancer TikTok`
   - "Actions à suivre" → `[Karim] Contacter l'agence` (auto-assigné à Karim)
5. Le bloc stats montre le pie chart de répartition

**Étape 5 — Export / Actions**
1. L'utilisateur exporte en PDF → le PDF inclut les noms colorés par speaker
2. Il extrait les tâches → chaque tâche est pré-assignée au speaker qui l'a mentionnée
3. Il envoie au Kanban → les cards ont déjà le bon assignee

---

### 6.2 Scénario : Entretien d'embauche (2 personnes)

**Configuration** : Dossier "Entretiens", 2 personnes : "Recruteur" + "Candidat"  
**Template** : "Analyse d'entretien"  
**Résumé généré** :
- Section "Profil candidat" → extraite des propos du Speaker 2 (Candidat)
- Section "Questions posées" → extraite des propos du Speaker 1 (Recruteur)
- Section "Compétences" → analyse croisée des deux speakers
- Section "Recommandation" → générée par l'IA à partir de l'ensemble

---

### 6.3 Scénario : Consultation médicale (2 personnes)

**Configuration** : Dossier "Médical", 2 personnes : "Médecin" + "Patient"  
**Template** : "Note SOAP"  
**Résumé généré** :
- Section "Subjectif" → extraite des propos du Patient (ce qu'il ressent)
- Section "Objectif" → extraite des propos du Médecin (observations cliniques)
- Section "Analyse" → croisement IA des deux speakers
- Section "Plan" → extraite des propos du Médecin (prescriptions)

---

## 7. Règles métier

### 7.1 Détection des speakers
- Minimum : 1 speaker (monologue)
- Maximum : pas de limite technique, mais l'UI est optimisée pour 2-8 speakers
- Au-delà de 8 : les speakers sont regroupés dans un menu déroulant au lieu de pills

### 7.2 Précision
- L'indicateur de nombre de participants aide l'IA mais n'est pas contraignant
- Si l'IA détecte 4 speakers alors que l'utilisateur a indiqué 3, elle crée un 4ème speaker
- L'utilisateur peut toujours corriger manuellement (réattribuer un segment, fusionner 2 speakers)

### 7.3 Fusion de speakers
- Si l'IA sépare par erreur une même personne en 2 speakers :
  - Bouton "Fusionner" dans la barre de speakers
  - Sélectionner 2 speakers → les fusionner en un seul
  - Tous les segments sont réattribués

### 7.4 Séparation de speakers
- Si l'IA met 2 personnes différentes dans le même speaker :
  - Sélectionner un segment → "Réattribuer à..." → choisir ou créer un nouveau speaker

### 7.5 Couleurs
- Attribution automatique dans l'ordre : violet, blue, emerald, rose, amber, cyan, indigo, orange
- L'utilisateur peut changer la couleur d'un speaker
- Les couleurs sont cohérentes partout (transcription, résumé, stats, export)

---

## 8. Exports enrichis

### 8.1 PDF
- Chaque segment préfixé par le nom du speaker (coloré)
- Section "Participants" en haut du document avec le temps de parole
- Pie chart de répartition si plus de 2 speakers

### 8.2 TXT
- Format : `[Sofia - 00:00:31] Le budget marketing...`
- Option : exporter uniquement les propos d'un speaker spécifique

### 8.3 SRT (sous-titres)
- Format standard SRT avec le nom du speaker :
  ```
  1
  00:00:00,000 --> 00:00:31,000
  [Sofia] Bonjour à tous, on commence la réunion.
  ```

### 8.4 CSV
- Colonnes : `Timestamp | Speaker | Texte | Durée segment`
- Filtrable par speaker

---

## 9. Résumé des modifications par fichier

| Fichier | Modifications |
|---|---|
| `speech-to-text-page.tsx` | Ajout sélecteur participants + champs noms dans carte Contexte IA (Enregistrer + Upload). Badge speakers dans historique. Filtre par speaker dans historique. Étapes de progression enrichies lors de l'upload. |
| `transcription-viewer.tsx` | Barre de speakers (nouveau). Avatars/couleurs dans les segments. Timeline visuelle (nouveau, collapsible). Filtre par speaker. Bloc "Résumé par speaker" dans onglet Résumé. Bloc "Statistiques speakers" avec charts. Sections template enrichies avec attribution speaker. |
| Types/Interfaces | `Speaker`, `SpeakerAnalytics` (nouveaux). `TranscriptionSegment.speakerId` (nouveau champ). `Transcription.speakers` et `.speakerCount` (nouveaux champs). |
| Nouveaux composants | `SpeakerBadge`, `SpeakerTimeline`, `SpeakerStats`, `SpeakerFilter`, `SpeakerSelector` |

---

## 10. Priorité d'implémentation suggérée

| Phase | Fonctionnalités | Complexité |
|---|---|---|
| **Phase 1** | Modèle de données + segments avec speakerId + couleurs/noms dans la transcription + barre de speakers | Moyenne |
| **Phase 2** | Sélecteur de participants dans Contexte IA + détection live pendant enregistrement | Moyenne |
| **Phase 3** | Résumé par speaker + sections template enrichies par speaker | Moyenne |
| **Phase 4** | Timeline visuelle + filtres par speaker | Moyenne |
| **Phase 5** | Statistiques speakers (charts) + analytics avancés | Haute |
| **Phase 6** | Exports enrichis (PDF/TXT/SRT/CSV avec speakers) + fusion/séparation speakers | Haute |

---

*Document généré pour l'équipe Jaido — Module Speech-to-Text Multi-Speakers*
