/**
 * subject-content.ts
 *
 * One source of truth for everything that varies by academic discipline:
 *   - Which assets show up in the study menu (`menu`)
 *   - The subject-specific mock data for each specialized asset
 *
 * The workspace renders the same shell for every subject; only the menu and
 * the asset content change. Keeping it data-driven means we add a new
 * subject by adding one entry — no UI rewrites.
 */

// ─── Asset identifiers ───────────────────────────────────────────────────────

export type AssetId =
  // Generic — available to most subjects
  | "transcription"
  | "summary"
  | "mindmap"
  | "quiz"
  | "tasks"
  | "translation"
  // Specialized — only surfaced when relevant
  | "formulas"
  | "exercises"
  | "lab"
  | "flashcards"
  | "vocabulary"
  | "timeline"
  | "cases"
  | "concepts"
  | "references"
  | "anatomy"
  | "drugs"
  | "procedures"
  | "legal_articles"
  | "kpis";

// ─── Specialized data shapes ─────────────────────────────────────────────────

export interface FormulaItem {
  id: string;
  name: string;
  formula: string;                          // monospace-rendered notation
  variables: { symbol: string; meaning: string }[];
  example?: string;
  context?: string;
}

export interface ExerciseItem {
  id: string;
  problem: string;
  steps: string[];
  answer: string;
  difficulty: "easy" | "medium" | "hard";
}

export interface LabItem {
  id: string;
  title: string;
  objective: string;
  materials: string[];
  steps: string[];
  observations?: string;
  safety?: string;
}

export interface FlashcardItem {
  id: string;
  front: string;             // term (in source language)
  back: string;              // translation / definition (in target language)
  category: string;
  example?: string;
  pronunciation?: string;
}

export interface VocabItem {
  id: string;
  word: string;
  translation: string;
  type: string;              // noun / verb / adjective / expression
  example: string;
}

export interface TimelineItem {
  id: string;
  date: string;
  title: string;
  description: string;
  category: string;
  importance: "low" | "med" | "high";
}

export interface CaseItem {
  id: string;
  title: string;
  scenario: string;
  questions: string[];
  keyLearnings: string[];
  tags: string[];
}

export interface ConceptItem {
  id: string;
  term: string;
  definition: string;
  examples?: string[];
  related?: string[];
  category?: string;
}

export interface ReferenceItem {
  id: string;
  title: string;
  author: string;
  year?: string;
  type: string;              // book / paper / artwork / movement / law
  note?: string;
}

export interface AnatomyItem {
  id: string;
  region: string;
  parts: { name: string; role: string }[];
}

export interface DrugItem {
  id: string;
  name: string;
  family: string;
  indication: string;
  posology: string;
  contraindications?: string;
}

export interface ProcedureItem {
  id: string;
  title: string;
  steps: string[];
  warnings?: string;
}

export interface LegalArticleItem {
  id: string;
  ref: string;               // e.g. "Art. 1240 C. civ."
  title: string;
  text: string;
  application?: string;
}

export interface KpiItem {
  id: string;
  name: string;
  formula: string;
  good: string;              // what a healthy value looks like
  example: string;
}

// Aggregated specialized payload
export interface SpecializedData {
  formulas?: FormulaItem[];
  exercises?: ExerciseItem[];
  lab?: LabItem[];
  flashcards?: FlashcardItem[];
  vocabulary?: VocabItem[];
  timeline?: TimelineItem[];
  cases?: CaseItem[];
  concepts?: ConceptItem[];
  references?: ReferenceItem[];
  anatomy?: AnatomyItem[];
  drugs?: DrugItem[];
  procedures?: ProcedureItem[];
  legalArticles?: LegalArticleItem[];
  kpis?: KpiItem[];
}

// ─── Subject profile ─────────────────────────────────────────────────────────

export interface SubjectProfile {
  /** Course subject id (matches the catalog in speech-to-text-page). */
  id: string;
  /** Headline for the workspace card view. */
  tagline: string;
  /** Ordered asset menu — first item is the default opened asset. */
  menu: AssetId[];
  /** Subject-specific suggested tasks (replaces the generic task list). */
  suggestedTasks: string[];
  /** Subject-themed bullet points for the summary view. */
  summaryBullets: { title: string; content: string; tag: string }[];
  /** Subject-themed quiz questions. */
  quiz: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  /** Subject-themed mind-map. */
  mindMap: { label: string; children?: { label: string; children?: { label: string }[] }[] };
  /** Specialized data per asset kind. Only the kinds present in `menu` need data. */
  specialized: SpecializedData;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  PROFILES
// ═══════════════════════════════════════════════════════════════════════════════

const MATH_PROFILE: SubjectProfile = {
  id: "math",
  tagline: "Formules, démonstrations et exercices résolus",
  menu: ["transcription", "summary", "formulas", "exercises", "quiz", "tasks", "mindmap", "translation"],
  suggestedTasks: [
    "Refaire la démonstration sans regarder le cours",
    "Résoudre 5 exercices de niveau medium sur ce chapitre",
    "Mémoriser les 3 formules clés vues en cours",
    "Préparer 2 questions pour le prof la semaine prochaine",
    "Faire le QCM de fin de chapitre avant vendredi",
  ],
  summaryBullets: [
    { title: "Théorème central", content: "Énoncé et conditions d'application du théorème vu en cours.", tag: "Théorème" },
    { title: "Démonstration", content: "Étapes clés de la preuve : hypothèse → lemme → conclusion.", tag: "Méthode" },
    { title: "Cas particuliers", content: "Quand les hypothèses ne sont pas satisfaites, le résultat ne tient plus.", tag: "Pièges" },
    { title: "Applications", content: "Trois domaines où ce résultat est utilisé en pratique.", tag: "Usage" },
  ],
  quiz: [
    { id: "m1", question: "Quel est le domaine de définition de f(x) = ln(x − 2) ?", options: ["x > 0", "x > 2", "x ≥ 2", "x ≠ 2"], correctIndex: 1, explanation: "ln n'est défini que pour un argument strictement positif → x − 2 > 0 ↔ x > 2." },
    { id: "m2", question: "La dérivée de cos(x) est :", options: ["sin(x)", "−sin(x)", "−cos(x)", "tan(x)"], correctIndex: 1, explanation: "(cos x)′ = −sin x — règle de base à ne jamais oublier." },
    { id: "m3", question: "Une fonction continue sur [a, b] est nécessairement :", options: ["dérivable", "bornée", "monotone", "périodique"], correctIndex: 1, explanation: "Théorème des bornes atteintes : continue sur un segment ⇒ bornée et atteint ses bornes." },
    { id: "m4", question: "lim x→0 sin(x)/x = ?", options: ["0", "1", "∞", "n'existe pas"], correctIndex: 1, explanation: "Limite remarquable : sin(x)/x → 1 quand x → 0." },
    { id: "m5", question: "L'intégrale de 1/x est :", options: ["x²/2", "ln|x| + C", "1/x² + C", "x ln(x)"], correctIndex: 1, explanation: "∫ dx/x = ln|x| + C (le | | est important pour x < 0)." },
  ],
  mindMap: {
    label: "Analyse",
    children: [
      { label: "Limites", children: [{ label: "Théorème des gendarmes" }, { label: "Formes indéterminées" }, { label: "Limites usuelles" }] },
      { label: "Dérivation", children: [{ label: "Règles de calcul" }, { label: "Théorème de Rolle" }, { label: "Étude de fonction" }] },
      { label: "Intégration", children: [{ label: "Primitives usuelles" }, { label: "Par parties" }, { label: "Changement de variable" }] },
      { label: "Développement", children: [{ label: "Taylor-Young" }, { label: "DL usuels" }, { label: "Applications" }] },
    ],
  },
  specialized: {
    formulas: [
      { id: "f1", name: "Théorème de Pythagore", formula: "a² + b² = c²", variables: [{ symbol: "a, b", meaning: "côtés de l'angle droit" }, { symbol: "c", meaning: "hypoténuse" }], example: "Triangle 3-4-5 : 9 + 16 = 25 ✓", context: "Triangle rectangle" },
      { id: "f2", name: "Formule du discriminant", formula: "Δ = b² − 4ac", variables: [{ symbol: "a, b, c", meaning: "coefficients de ax² + bx + c = 0" }], example: "x² − 5x + 6 → Δ = 25 − 24 = 1 → 2 racines réelles", context: "Équation du second degré" },
      { id: "f3", name: "Dérivée d'un produit", formula: "(uv)′ = u′v + uv′", variables: [{ symbol: "u, v", meaning: "fonctions dérivables" }], example: "(x² · sin x)′ = 2x sin x + x² cos x", context: "Calcul différentiel" },
      { id: "f4", name: "Intégration par parties", formula: "∫ u′v dx = uv − ∫ uv′ dx", variables: [{ symbol: "u, v", meaning: "fonctions C¹" }], example: "∫ x · e^x dx = (x − 1) e^x + C", context: "Calcul intégral" },
      { id: "f5", name: "Formule d'Euler", formula: "e^(iθ) = cos θ + i·sin θ", variables: [{ symbol: "θ", meaning: "angle en radians" }], example: "e^(iπ) + 1 = 0  (identité d'Euler)", context: "Nombres complexes" },
      { id: "f6", name: "Somme géométrique", formula: "Σ q^k = (1 − q^(n+1))/(1 − q)", variables: [{ symbol: "q", meaning: "raison ≠ 1" }, { symbol: "n", meaning: "indice final" }], example: "1 + 2 + 4 + 8 = (1 − 16)/(1 − 2) = 15", context: "Suites" },
    ],
    exercises: [
      { id: "e1", problem: "Calculer la limite : lim x→+∞ (3x² + 2x) / (x² − 1)", steps: ["Diviser numérateur et dénominateur par x² (terme dominant)", "(3 + 2/x) / (1 − 1/x²)", "Quand x → +∞ : 2/x → 0, 1/x² → 0", "Donc la limite vaut 3/1 = 3"], answer: "3", difficulty: "easy" },
      { id: "e2", problem: "Étudier la dérivabilité de f(x) = |x| en 0", steps: ["Calculer f′(x) à droite : lim h→0⁺ (|h| − 0)/h = lim h/h = 1", "Calculer f′(x) à gauche : lim h→0⁻ (|h| − 0)/h = lim −h/h = −1", "Les deux limites sont différentes"], answer: "f n'est pas dérivable en 0 (point anguleux)", difficulty: "medium" },
      { id: "e3", problem: "Résoudre x² − 4x − 5 = 0", steps: ["Δ = 16 + 20 = 36", "√Δ = 6", "x₁ = (4 − 6)/2 = −1", "x₂ = (4 + 6)/2 = 5"], answer: "S = {−1, 5}", difficulty: "easy" },
    ],
  },
};

const PHYSICS_PROFILE: SubjectProfile = {
  id: "physics",
  tagline: "Lois fondamentales, expériences et schémas",
  menu: ["transcription", "summary", "formulas", "lab", "quiz", "tasks", "mindmap", "translation"],
  suggestedTasks: [
    "Mémoriser les 5 lois fondamentales du chapitre",
    "Refaire le TP avec les valeurs du cours et calculer l'incertitude",
    "Vérifier dimensionnellement les formules",
    "Préparer le compte-rendu du TP pour vendredi",
  ],
  summaryBullets: [
    { title: "Loi principale", content: "Énoncé de la loi physique étudiée et son domaine de validité.", tag: "Loi" },
    { title: "Grandeurs en jeu", content: "Liste des grandeurs avec unités SI et symboles standards.", tag: "Notation" },
    { title: "Expérience clé", content: "Le montage expérimental qui a permis d'établir la loi.", tag: "Manip" },
    { title: "Limites", content: "Quand la loi cesse d'être valable (relativité, quantique, etc.).", tag: "Pièges" },
  ],
  quiz: [
    { id: "p1", question: "L'unité SI de la force est :", options: ["Joule", "Newton", "Watt", "Pascal"], correctIndex: 1, explanation: "1 N = 1 kg·m·s⁻². Joule = énergie, Watt = puissance, Pascal = pression." },
    { id: "p2", question: "Selon la 2e loi de Newton, F = ?", options: ["mv", "ma", "mg·h", "½mv²"], correctIndex: 1, explanation: "F = m·a — la force est proportionnelle à la masse et à l'accélération." },
    { id: "p3", question: "Quelle grandeur est conservée dans un choc élastique ?", options: ["Uniquement l'énergie", "Uniquement la quantité de mouvement", "Les deux", "Ni l'une ni l'autre"], correctIndex: 2, explanation: "Choc élastique = conservation simultanée de l'énergie cinétique et de la quantité de mouvement." },
    { id: "p4", question: "Quelle est la vitesse de la lumière dans le vide ?", options: ["3·10⁵ m/s", "3·10⁸ m/s", "3·10¹⁰ m/s", "Variable"], correctIndex: 1, explanation: "c = 299 792 458 m/s ≈ 3·10⁸ m/s — constante universelle." },
  ],
  mindMap: {
    label: "Mécanique",
    children: [
      { label: "Cinématique", children: [{ label: "Position" }, { label: "Vitesse" }, { label: "Accélération" }] },
      { label: "Dynamique", children: [{ label: "Lois de Newton" }, { label: "Forces" }, { label: "Travail-Énergie" }] },
      { label: "Énergie", children: [{ label: "Cinétique" }, { label: "Potentielle" }, { label: "Conservation" }] },
      { label: "Oscillations", children: [{ label: "Pendule" }, { label: "Ressort" }, { label: "Résonance" }] },
    ],
  },
  specialized: {
    formulas: [
      { id: "p_f1", name: "Deuxième loi de Newton", formula: "F = m · a", variables: [{ symbol: "F", meaning: "force résultante (N)" }, { symbol: "m", meaning: "masse (kg)" }, { symbol: "a", meaning: "accélération (m/s²)" }], example: "Une masse de 2 kg accélérant à 3 m/s² subit F = 6 N", context: "Mécanique classique" },
      { id: "p_f2", name: "Énergie cinétique", formula: "Ec = ½ · m · v²", variables: [{ symbol: "m", meaning: "masse (kg)" }, { symbol: "v", meaning: "vitesse (m/s)" }], example: "Voiture 1000 kg à 20 m/s : Ec = 200 000 J = 200 kJ", context: "Énergie" },
      { id: "p_f3", name: "Loi d'Ohm", formula: "U = R · I", variables: [{ symbol: "U", meaning: "tension (V)" }, { symbol: "R", meaning: "résistance (Ω)" }, { symbol: "I", meaning: "intensité (A)" }], example: "R = 100 Ω, I = 0,5 A → U = 50 V", context: "Électricité" },
      { id: "p_f4", name: "Énergie d'Einstein", formula: "E = m · c²", variables: [{ symbol: "m", meaning: "masse (kg)" }, { symbol: "c", meaning: "vitesse de la lumière (3·10⁸ m/s)" }], example: "1 g de matière ↔ 9·10¹³ J ≈ bombe atomique d'Hiroshima", context: "Relativité" },
      { id: "p_f5", name: "Loi de gravitation", formula: "F = G · m₁·m₂ / r²", variables: [{ symbol: "G", meaning: "constante gravitationnelle 6,67·10⁻¹¹" }, { symbol: "m₁, m₂", meaning: "masses des deux corps" }, { symbol: "r", meaning: "distance entre centres" }], example: "Force Terre-Lune ≈ 2·10²⁰ N", context: "Gravitation" },
    ],
    lab: [
      { id: "p_l1", title: "Mesure de la pesanteur g par chute libre", objective: "Déterminer expérimentalement la valeur de g et estimer l'incertitude", materials: ["Bille métallique", "Capteur photoélectrique", "Chronomètre", "Mètre ruban"], steps: ["Mesurer la hauteur de chute h", "Lâcher la bille sans vitesse initiale", "Chronométrer la durée de chute t (×10 essais)", "Calculer g = 2h/t² pour chaque essai", "Faire la moyenne et calculer l'écart-type"], observations: "Valeur attendue : g ≈ 9,81 m/s². Source d'erreur principale : temps de réaction.", safety: "Attention au rebond de la bille — protéger les pieds." },
      { id: "p_l2", title: "Vérification de la loi d'Ohm", objective: "Tracer U = f(I) pour un conducteur ohmique et déterminer R", materials: ["Générateur DC réglable", "Ampèremètre", "Voltmètre", "Résistance R inconnue", "Fils"], steps: ["Monter le circuit série", "Faire varier U de 0 à 12 V par paliers de 1 V", "Relever I à chaque palier", "Tracer U en fonction de I", "Déterminer R = pente de la droite"], observations: "La courbe doit être une droite passant par l'origine — sinon le conducteur n'est pas ohmique.", safety: "Ne pas dépasser le courant max de la résistance (vérifier le wattage)." },
    ],
  },
};

const CHEMISTRY_PROFILE: SubjectProfile = {
  id: "chemistry",
  tagline: "Réactions, mécanismes et expériences en laboratoire",
  menu: ["transcription", "summary", "formulas", "lab", "concepts", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Apprendre par cœur les 5 réactions vues en cours",
    "Refaire la fiche sécurité avant le TP",
    "Préparer la fiche TP n°4 (objectif, hypothèse, montage)",
    "Réviser le tableau périodique — colonnes 1 et 17",
  ],
  summaryBullets: [
    { title: "Réaction étudiée", content: "Équation bilan de la réaction et conditions opératoires.", tag: "Réaction" },
    { title: "Mécanisme", content: "Étapes intermédiaires : nucléophile, électrophile, état de transition.", tag: "Mécanisme" },
    { title: "Sélectivité", content: "Régiosélectivité et stéréosélectivité de la réaction.", tag: "Méthode" },
    { title: "Sécurité", content: "Risques liés aux réactifs et précautions au laboratoire.", tag: "Sécurité" },
  ],
  quiz: [
    { id: "c1", question: "Le pH d'une solution neutre à 25°C est :", options: ["0", "7", "10", "14"], correctIndex: 1, explanation: "À 25°C, l'eau pure a un pH = 7 (équilibre [H⁺] = [OH⁻] = 10⁻⁷ mol/L)." },
    { id: "c2", question: "Quelle est la formule de l'acide sulfurique ?", options: ["HCl", "H₂SO₄", "HNO₃", "H₃PO₄"], correctIndex: 1, explanation: "H₂SO₄ — diacide fort utilisé en chimie industrielle." },
    { id: "c3", question: "L'oxydation correspond à :", options: ["Un gain d'électrons", "Une perte d'électrons", "Un gain de protons", "Une perte de protons"], correctIndex: 1, explanation: "Oxydation = perte d'e⁻ (mnémo : OIL — Oxidation Is Loss)." },
  ],
  mindMap: {
    label: "Chimie organique",
    children: [
      { label: "Liaisons", children: [{ label: "Covalente" }, { label: "Ionique" }, { label: "Hydrogène" }] },
      { label: "Réactions", children: [{ label: "Substitution" }, { label: "Élimination" }, { label: "Addition" }] },
      { label: "Mécanismes", children: [{ label: "SN1 / SN2" }, { label: "E1 / E2" }, { label: "Radicalaire" }] },
    ],
  },
  specialized: {
    formulas: [
      { id: "c_f1", name: "Loi des gaz parfaits", formula: "PV = nRT", variables: [{ symbol: "P", meaning: "pression (Pa)" }, { symbol: "V", meaning: "volume (m³)" }, { symbol: "n", meaning: "quantité de matière (mol)" }, { symbol: "R", meaning: "8,314 J·mol⁻¹·K⁻¹" }, { symbol: "T", meaning: "température (K)" }], example: "1 mol à 0°C, 1 atm → V = 22,4 L", context: "Thermodynamique" },
      { id: "c_f2", name: "pH d'un acide fort", formula: "pH = −log[H⁺]", variables: [{ symbol: "[H⁺]", meaning: "concentration en ions hydrogène (mol/L)" }], example: "HCl 0,01 mol/L → pH = 2", context: "Acido-basicité" },
      { id: "c_f3", name: "Constante de Henderson", formula: "pH = pKa + log([A⁻]/[AH])", variables: [{ symbol: "pKa", meaning: "constante d'acidité du couple" }, { symbol: "[A⁻]/[AH]", meaning: "rapport base/acide" }], example: "Tampon acétate (pKa 4,76) avec [A⁻]=[AH] → pH = 4,76", context: "Tampons" },
    ],
    lab: [
      { id: "c_l1", title: "Titrage acide-base", objective: "Déterminer la concentration d'une solution d'acide chlorhydrique inconnue", materials: ["Burette graduée", "Bécher", "Solution NaOH 0,1 mol/L", "HCl à doser", "Phénolphtaléine"], steps: ["Prélever 10 mL d'HCl avec une pipette", "Ajouter 2-3 gouttes de phénolphtaléine", "Verser NaOH goutte à goutte jusqu'au virage rose", "Noter le volume V_eq", "Calculer C_HCl = (C_NaOH · V_eq) / V_HCl"], observations: "Le virage doit être net et persister 30s. Si trop progressif, refaire avec NaOH plus dilué.", safety: "Lunettes obligatoires. NaOH = caustique. Rinçage abondant en cas de projection." },
      { id: "c_l2", title: "Synthèse de l'aspirine", objective: "Synthétiser l'acide acétylsalicylique par estérification", materials: ["Acide salicylique", "Anhydride acétique", "H₂SO₄ catalyseur", "Glace", "Filtre Büchner"], steps: ["Peser 5g d'acide salicylique", "Ajouter 7 mL d'anhydride acétique + 5 gouttes H₂SO₄", "Chauffer à 60°C pendant 15 min", "Refroidir dans la glace → cristaux", "Filtrer sous vide et laver à l'eau froide"], observations: "Rendement attendu 80-90%. Vérifier le point de fusion (135°C).", safety: "Anhydride acétique = très irritant. Manipuler sous hotte." },
    ],
  },
};

const BIOLOGY_PROFILE: SubjectProfile = {
  id: "biology",
  tagline: "Schémas, classifications et cycles vitaux",
  menu: ["transcription", "summary", "concepts", "lab", "quiz", "tasks", "mindmap", "translation"],
  suggestedTasks: [
    "Apprendre les 7 niveaux de classification du vivant",
    "Schématiser une cellule eucaryote avec ses organites",
    "Réviser le cycle de Krebs étape par étape",
    "Préparer le compte-rendu du TP microscopie",
  ],
  summaryBullets: [
    { title: "Système étudié", content: "Le système biologique au cœur du chapitre (cellulaire, tissulaire, organique).", tag: "Système" },
    { title: "Mécanismes", content: "Les processus moléculaires en jeu (transcription, traduction, etc.).", tag: "Méca" },
    { title: "Régulation", content: "Comment le système est contrôlé (rétro-action, hormones, signaux).", tag: "Régulation" },
    { title: "Pathologies associées", content: "Quand le système dysfonctionne — maladies typiques.", tag: "Clinique" },
  ],
  quiz: [
    { id: "b1", question: "Quel est l'organite responsable de la respiration cellulaire ?", options: ["Noyau", "Mitochondrie", "Réticulum endoplasmique", "Ribosome"], correctIndex: 1, explanation: "La mitochondrie est le siège de la phosphorylation oxydative produisant l'ATP." },
    { id: "b2", question: "L'ADN est constitué de combien de bases différentes ?", options: ["2", "4", "20", "64"], correctIndex: 1, explanation: "4 bases : A (adénine), T (thymine), G (guanine), C (cytosine). 20 = nb d'acides aminés." },
    { id: "b3", question: "Le sang humain contient combien de groupes sanguins ?", options: ["2", "4", "8", "16"], correctIndex: 1, explanation: "Système ABO : A, B, AB, O — combinés au facteur Rh + ou −." },
  ],
  mindMap: {
    label: "Cellule",
    children: [
      { label: "Membrane", children: [{ label: "Bicouche lipidique" }, { label: "Protéines" }, { label: "Récepteurs" }] },
      { label: "Noyau", children: [{ label: "ADN" }, { label: "Nucléole" }, { label: "Réplication" }] },
      { label: "Cytoplasme", children: [{ label: "Mitochondries" }, { label: "RE" }, { label: "Golgi" }] },
    ],
  },
  specialized: {
    concepts: [
      { id: "b_c1", term: "Mitose", definition: "Division cellulaire produisant 2 cellules filles génétiquement identiques à la mère.", examples: ["Croissance d'un tissu", "Cicatrisation"], related: ["Méiose", "Cycle cellulaire"], category: "Division" },
      { id: "b_c2", term: "Méiose", definition: "Division cellulaire produisant 4 gamètes haploïdes (n chromosomes).", examples: ["Spermatogenèse", "Ovogenèse"], related: ["Mitose", "Brassage génétique"], category: "Division" },
      { id: "b_c3", term: "ATP", definition: "Adénosine triphosphate — molécule énergétique universelle de la cellule.", examples: ["Contraction musculaire", "Synthèse protéique"], related: ["Mitochondrie", "Glycolyse"], category: "Métabolisme" },
      { id: "b_c4", term: "Homéostasie", definition: "Capacité d'un organisme à maintenir un milieu intérieur stable malgré les variations externes.", examples: ["Température corporelle 37°C", "Glycémie 1 g/L"], related: ["Régulation", "Rétro-contrôle"], category: "Physiologie" },
      { id: "b_c5", term: "Photosynthèse", definition: "Conversion de l'énergie lumineuse en énergie chimique par les organismes chlorophylliens.", examples: ["Plantes vertes", "Algues", "Cyanobactéries"], related: ["Chlorophylle", "Cycle de Calvin"], category: "Métabolisme" },
    ],
    lab: [
      { id: "b_l1", title: "Observation au microscope d'une cellule végétale", objective: "Identifier les principaux organites d'une cellule d'oignon", materials: ["Microscope optique", "Lames + lamelles", "Oignon", "Bleu de méthylène", "Pince fine"], steps: ["Prélever une fine pellicule d'épiderme d'oignon", "Déposer sur lame + 1 goutte de bleu de méthylène", "Recouvrir avec lamelle (sans bulle)", "Observer ×100 puis ×400", "Repérer noyau, paroi, vacuole"], observations: "Noyau visible en bleu foncé. Paroi cellulaire bien marquée.", safety: "Manipuler les lames avec précaution (bords coupants)." },
    ],
  },
};

const INFORMATICS_PROFILE: SubjectProfile = {
  id: "informatics",
  tagline: "Concepts, architectures et code",
  menu: ["transcription", "summary", "mindmap", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Réviser la différence Docker vs VM classique",
    "Lire la doc Kubernetes (services, deployments, pods)",
    "Schématiser un système de 3 microservices",
    "Préparer 5 questions sur le service mesh pour la prochaine session",
    "Faire l'exercice TP — exposer une API conteneurisée",
  ],
  summaryBullets: [
    { title: "Définition", content: "Un microservice est une unité de déploiement indépendante avec une responsabilité unique.", tag: "Concept clé" },
    { title: "Docker", content: "Outil de containerisation qui virtualise au niveau OS — bien plus léger qu'une VM.", tag: "Outil" },
    { title: "Kubernetes (K8s)", content: "Orchestrateur de containers en production : scaling, load balancing, self-healing.", tag: "Outil" },
    { title: "Avantages", content: "Déploiement indépendant, scaling ciblé, tolérance aux pannes, équipes autonomes.", tag: "Bénéfices" },
    { title: "Défis", content: "Complexité réseau, latence inter-services, monitoring distribué, transactions multi-services.", tag: "Pièges" },
  ],
  quiz: [
    { id: "i1", question: "Qu'est-ce qu'un microservice ?", options: ["Un container léger", "Une unité de déploiement indépendante", "Une API REST", "Un cloud provider"], correctIndex: 1, explanation: "Un microservice est une unité de déploiement indépendante avec une responsabilité unique." },
    { id: "i2", question: "Quel est le rôle principal de Docker ?", options: ["Orchestrer les containers", "Containeriser les applications", "Monitorer les services", "Gérer les bases de données"], correctIndex: 1, explanation: "Docker empaquette une application + ses dépendances dans un container portable." },
    { id: "i3", question: "Qu'est-ce que Docker ?", options: ["Un container léger", "Un orchestrateur", "Un système de virtualisation", "Un cloud provider"], correctIndex: 2, explanation: "Docker virtualise au niveau du système d'exploitation — pas du hardware comme une VM classique." },
    { id: "i4", question: "Quel outil orchestre les containers en production ?", options: ["Docker", "Git", "Kubernetes", "Jenkins"], correctIndex: 2, explanation: "Kubernetes (K8s) gère le scaling, le load balancing et la résilience." },
    { id: "i5", question: "Quel est un défi des microservices ?", options: ["Code dupliqué", "Complexité réseau", "Performance CPU", "Stockage local"], correctIndex: 1, explanation: "La latence et le monitoring distribué deviennent complexes avec de nombreux services." },
  ],
  mindMap: {
    label: "Microservices",
    children: [
      { label: "Définition", children: [{ label: "Unité indépendante" }, { label: "Responsabilité unique" }] },
      { label: "Outils", children: [{ label: "Docker" }, { label: "Kubernetes" }, { label: "Service Mesh" }] },
      { label: "Avantages", children: [{ label: "Déploiement indép." }, { label: "Scaling ciblé" }, { label: "Résilience" }] },
      { label: "Défis", children: [{ label: "Complexité réseau" }, { label: "Monitoring" }, { label: "Transactions" }] },
    ],
  },
  specialized: {},
};

const LANGUAGES_PROFILE: SubjectProfile = {
  id: "languages",
  tagline: "Vocabulaire, expressions et flashcards bilingues",
  menu: ["transcription", "summary", "flashcards", "vocabulary", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Réviser 20 flashcards par jour pendant 5 jours",
    "Écrire 3 phrases avec chaque expression idiomatique",
    "Écouter un podcast en VO de 10 min",
    "Refaire l'exercice de conjugaison du module 4",
  ],
  summaryBullets: [
    { title: "Thème", content: "Le thème lexical du chapitre (voyage, travail, émotions…).", tag: "Thème" },
    { title: "Vocabulaire clé", content: "Les 15-20 mots à mémoriser absolument.", tag: "Lexique" },
    { title: "Grammaire", content: "Le point de grammaire au programme (temps, accord, etc.).", tag: "Grammaire" },
    { title: "Culture", content: "Aspect culturel lié au thème.", tag: "Culture" },
  ],
  quiz: [
    { id: "l1", question: "How do you say « bonjour » formally in English?", options: ["Hi", "Hello", "Yo", "What's up"], correctIndex: 1, explanation: "« Hello » est neutre/formel. « Hi » est plus informel." },
    { id: "l2", question: "Quelle est la traduction de « rendez-vous » en anglais (contexte business) ?", options: ["Date", "Meeting / appointment", "Reunion", "Conference"], correctIndex: 1, explanation: "« Meeting » (réunion) ou « appointment » (RDV individuel)." },
    { id: "l3", question: "Le passé simple de « to go » est :", options: ["goed", "went", "gone", "going"], correctIndex: 1, explanation: "« Went » — verbe irrégulier." },
  ],
  mindMap: {
    label: "Anglais — Module 3",
    children: [
      { label: "Vocabulaire", children: [{ label: "Au bureau" }, { label: "Téléphone" }, { label: "Email" }] },
      { label: "Grammaire", children: [{ label: "Present perfect" }, { label: "Modaux" }, { label: "Conditionnel" }] },
      { label: "Culture", children: [{ label: "Small talk" }, { label: "Politeness" }] },
    ],
  },
  specialized: {
    flashcards: [
      { id: "fc1", front: "Réunion",      back: "Meeting",            category: "Bureau", example: "We have a meeting at 10 AM.", pronunciation: "/ˈmiːtɪŋ/" },
      { id: "fc2", front: "Échéance",     back: "Deadline",           category: "Bureau", example: "The deadline is Friday.", pronunciation: "/ˈdɛd.laɪn/" },
      { id: "fc3", front: "Présentation", back: "Presentation",       category: "Bureau", example: "I'm giving a presentation tomorrow.", pronunciation: "/ˌprɛz.ənˈteɪ.ʃən/" },
      { id: "fc4", front: "Bordereau",    back: "Slip / receipt",     category: "Bureau", example: "Please sign the slip." },
      { id: "fc5", front: "Embaucher",    back: "To hire",            category: "RH",     example: "We hired three new engineers.", pronunciation: "/haɪər/" },
      { id: "fc6", front: "Démissionner", back: "To resign / quit",   category: "RH",     example: "She resigned last week.", pronunciation: "/rɪˈzaɪn/" },
      { id: "fc7", front: "Promotion",    back: "Promotion",          category: "RH",     example: "He got a promotion.", pronunciation: "/prəˈmoʊ.ʃən/" },
      { id: "fc8", front: "Faire suivre", back: "To forward",         category: "Email",  example: "Could you forward me the email?" },
    ],
    vocabulary: [
      { id: "v1", word: "Coup d'état",      translation: "coup",              type: "expression",  example: "The coup happened overnight." },
      { id: "v2", word: "Déjà vu",          translation: "déjà vu",           type: "expression",  example: "I had a sense of déjà vu." },
      { id: "v3", word: "Faux pas",         translation: "faux pas / mistake", type: "expression", example: "It would be a faux pas to refuse." },
      { id: "v4", word: "Brainstorming",    translation: "brainstorming",     type: "noun",        example: "Let's have a brainstorming session." },
      { id: "v5", word: "Faire un brief",   translation: "to brief someone",  type: "verb",        example: "I'll brief you on the project." },
      { id: "v6", word: "Au fait",          translation: "by the way",        type: "expression",  example: "By the way, did you call John?" },
      { id: "v7", word: "Convaincant",      translation: "compelling",        type: "adjective",   example: "She made a compelling argument." },
    ],
  },
};

const HISTORY_PROFILE: SubjectProfile = {
  id: "history",
  tagline: "Frises chronologiques, personnages et causalités",
  menu: ["transcription", "summary", "timeline", "references", "quiz", "tasks", "mindmap", "translation"],
  suggestedTasks: [
    "Mémoriser les 10 dates clés du chapitre",
    "Préparer une carte annotée des batailles",
    "Lire 30 min d'un livre d'historien sur le sujet",
    "Faire la fiche de synthèse causes / conséquences",
  ],
  summaryBullets: [
    { title: "Période", content: "Bornes chronologiques et contexte général.", tag: "Période" },
    { title: "Acteurs majeurs", content: "Les personnages historiques décisifs.", tag: "Acteurs" },
    { title: "Événements clés", content: "Les 5-7 dates qui ont structuré la période.", tag: "Faits" },
    { title: "Causes & conséquences", content: "Pourquoi cela s'est passé et ce qui a suivi.", tag: "Causalité" },
  ],
  quiz: [
    { id: "h1", question: "En quelle année a eu lieu la Révolution française ?", options: ["1689", "1789", "1815", "1848"], correctIndex: 1, explanation: "1789 : prise de la Bastille le 14 juillet, début de la Révolution." },
    { id: "h2", question: "Qui était l'empereur de France après le Consulat ?", options: ["Louis XVI", "Robespierre", "Napoléon Bonaparte", "Louis-Philippe"], correctIndex: 2, explanation: "Napoléon Bonaparte se sacre empereur en 1804." },
    { id: "h3", question: "Le traité de Versailles a été signé en :", options: ["1914", "1918", "1919", "1939"], correctIndex: 2, explanation: "Signé le 28 juin 1919 — il met fin officiellement à la Première Guerre mondiale." },
  ],
  mindMap: {
    label: "Révolution française",
    children: [
      { label: "Causes", children: [{ label: "Crise financière" }, { label: "Inégalités" }, { label: "Lumières" }] },
      { label: "Étapes", children: [{ label: "1789 États généraux" }, { label: "1791 Constitution" }, { label: "1793 Terreur" }] },
      { label: "Conséquences", children: [{ label: "Fin monarchie" }, { label: "Droits de l'homme" }, { label: "Empire" }] },
    ],
  },
  specialized: {
    timeline: [
      { id: "t1", date: "5 mai 1789",      title: "Ouverture des États généraux",     description: "Louis XVI réunit les trois ordres à Versailles pour résoudre la crise financière.", category: "Politique",  importance: "high" },
      { id: "t2", date: "20 juin 1789",    title: "Serment du Jeu de Paume",          description: "Les députés du Tiers État jurent de ne pas se séparer avant d'avoir donné une constitution à la France.", category: "Politique", importance: "high" },
      { id: "t3", date: "14 juillet 1789", title: "Prise de la Bastille",             description: "Le peuple parisien s'empare de la forteresse symbole de l'arbitraire royal.", category: "Soulèvement", importance: "high" },
      { id: "t4", date: "26 août 1789",    title: "Déclaration des Droits de l'Homme", description: "L'Assemblée nationale adopte le texte fondateur des libertés modernes.", category: "Législation",  importance: "high" },
      { id: "t5", date: "21 sept. 1792",   title: "Proclamation de la République",    description: "La monarchie est abolie. La Convention installe la Première République.", category: "Politique", importance: "high" },
      { id: "t6", date: "21 janv. 1793",   title: "Exécution de Louis XVI",           description: "Le roi déchu est guillotiné place de la Révolution.", category: "Événement", importance: "med" },
      { id: "t7", date: "1793-1794",       title: "La Terreur",                        description: "Robespierre et le Comité de salut public mènent une politique répressive intense.", category: "Période", importance: "med" },
      { id: "t8", date: "9 thermidor an II", title: "Chute de Robespierre",          description: "La Convention met fin à la Terreur, Robespierre est exécuté le lendemain.", category: "Politique", importance: "med" },
    ],
    references: [
      { id: "h_r1", title: "Histoire de la Révolution française", author: "Jules Michelet", year: "1847-1853", type: "book",     note: "Œuvre fondatrice de l'historiographie révolutionnaire." },
      { id: "h_r2", title: "L'Ancien Régime et la Révolution",    author: "Alexis de Tocqueville", year: "1856", type: "book",     note: "Analyse des continuités entre Ancien Régime et Révolution." },
      { id: "h_r3", title: "Du contrat social",                    author: "Jean-Jacques Rousseau", year: "1762", type: "book",     note: "Source intellectuelle majeure des révolutionnaires." },
      { id: "h_r4", title: "La liberté guidant le peuple",         author: "Eugène Delacroix",      year: "1830", type: "artwork",  note: "Allégorie de la révolution de Juillet." },
    ],
  },
};

const PHILOSOPHY_PROFILE: SubjectProfile = {
  id: "philosophy",
  tagline: "Concepts, courants et arguments",
  menu: ["transcription", "summary", "concepts", "references", "quiz", "tasks", "timeline", "translation"],
  suggestedTasks: [
    "Mémoriser la définition exacte des 5 concepts clés",
    "Préparer un plan de dissertation sur la notion étudiée",
    "Lire un extrait de l'auteur principal",
    "Trouver un contre-argument à la thèse présentée",
  ],
  summaryBullets: [
    { title: "Notion centrale", content: "Définition et problématisation de la notion.", tag: "Notion" },
    { title: "Auteurs", content: "Les principaux penseurs de la notion et leurs positions.", tag: "Auteurs" },
    { title: "Arguments", content: "Thèses pour et contre — la dialectique en jeu.", tag: "Arguments" },
    { title: "Exemples", content: "Cas concrets et expériences de pensée.", tag: "Exemples" },
  ],
  quiz: [
    { id: "ph1", question: "« Cogito ergo sum » est de :", options: ["Platon", "Descartes", "Kant", "Sartre"], correctIndex: 1, explanation: "Descartes — Discours de la méthode, 1637. « Je pense donc je suis ». " },
    { id: "ph2", question: "L'impératif catégorique est un concept de :", options: ["Hegel", "Kant", "Nietzsche", "Marx"], correctIndex: 1, explanation: "Kant — Fondements de la métaphysique des mœurs, 1785." },
    { id: "ph3", question: "« L'existence précède l'essence » est une formule de :", options: ["Camus", "Sartre", "Heidegger", "Beauvoir"], correctIndex: 1, explanation: "Sartre — L'existentialisme est un humanisme, 1946." },
  ],
  mindMap: {
    label: "La conscience",
    children: [
      { label: "Approches", children: [{ label: "Phénoménologie" }, { label: "Matérialisme" }, { label: "Dualisme" }] },
      { label: "Auteurs", children: [{ label: "Descartes" }, { label: "Husserl" }, { label: "Sartre" }] },
      { label: "Problèmes", children: [{ label: "Inconscient" }, { label: "Identité" }, { label: "Liberté" }] },
    ],
  },
  specialized: {
    concepts: [
      { id: "ph_c1", term: "Cogito",            definition: "Acte par lequel le sujet pensant prend conscience de lui-même comme certitude première.", examples: ["« Je pense donc je suis »"], related: ["Conscience", "Doute méthodique"], category: "Métaphysique" },
      { id: "ph_c2", term: "Impératif catégorique", definition: "Loi morale absolue qui s'impose à la volonté indépendamment de tout but particulier.", examples: ["« Agis uniquement d'après la maxime qui peut être érigée en loi universelle »"], related: ["Devoir", "Autonomie"], category: "Éthique" },
      { id: "ph_c3", term: "Mauvaise foi",      definition: "Attitude consistant à se mentir à soi-même pour fuir la liberté et la responsabilité.", examples: ["Le serveur jouant au serveur (Sartre)"], related: ["Liberté", "Existentialisme"], category: "Existence" },
      { id: "ph_c4", term: "Aliénation",        definition: "Processus par lequel l'humain devient étranger à lui-même ou au produit de son travail.", examples: ["Travail à la chaîne (Marx)", "Religion comme opium du peuple"], related: ["Travail", "Idéologie"], category: "Politique" },
      { id: "ph_c5", term: "Dasein",            definition: "Mode d'être propre à l'humain : être-au-monde, conscience de sa finitude.", examples: ["L'angoisse face à la mort"], related: ["Phénoménologie", "Heidegger"], category: "Existence" },
    ],
    references: [
      { id: "ph_r1", title: "Méditations métaphysiques",       author: "René Descartes", year: "1641", type: "book", note: "Fondement du rationalisme moderne." },
      { id: "ph_r2", title: "Critique de la raison pure",      author: "Emmanuel Kant",  year: "1781", type: "book", note: "Révolution copernicienne en philosophie." },
      { id: "ph_r3", title: "L'Être et le Néant",             author: "Jean-Paul Sartre", year: "1943", type: "book", note: "Œuvre majeure de l'existentialisme." },
      { id: "ph_r4", title: "Le Deuxième Sexe",                author: "Simone de Beauvoir", year: "1949", type: "book", note: "« On ne naît pas femme, on le devient. »" },
    ],
  },
};

const MEDICINE_PROFILE: SubjectProfile = {
  id: "medicine",
  tagline: "Cas cliniques, diagnostics et médicaments",
  menu: ["transcription", "summary", "cases", "drugs", "concepts", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Réviser les critères diagnostiques de la pathologie vue en cours",
    "Préparer 3 diagnostics différentiels classiques",
    "Mémoriser la posologie des 5 médicaments principaux",
    "Faire 20 QCM type ECN sur le chapitre",
  ],
  summaryBullets: [
    { title: "Pathologie", content: "Définition, épidémiologie et physiopathologie.", tag: "Pathologie" },
    { title: "Clinique", content: "Signes fonctionnels, signes physiques, formes cliniques.", tag: "Clinique" },
    { title: "Examens", content: "Bilan biologique, imagerie, examens spécialisés.", tag: "Bilan" },
    { title: "Traitement", content: "Stratégie thérapeutique, médicaments, surveillance.", tag: "Tt" },
  ],
  quiz: [
    { id: "m1", question: "Le signe pathognomonique de la rougeole est :", options: ["Koplik", "Toux", "Fièvre", "Conjonctivite"], correctIndex: 0, explanation: "Le signe de Koplik (taches blanchâtres sur la muqueuse jugale) est pathognomonique de la rougeole." },
    { id: "m2", question: "Première intention dans une pneumopathie communautaire chez un adulte sain :", options: ["Vancomycine", "Amoxicilline", "Ciprofloxacine", "Méropénème"], correctIndex: 1, explanation: "Amoxicilline 1g x3/j — couverture pneumocoque (germe le plus fréquent)." },
    { id: "m3", question: "L'ECG d'un infarctus aigu antérieur montre :", options: ["Sus-décalage ST en D2-D3", "Sus-décalage ST en V1-V4", "Onde T négative diffuse", "Bloc de branche droit"], correctIndex: 1, explanation: "Territoire antérieur = V1 à V4-V6 (artère IVA)." },
  ],
  mindMap: {
    label: "Insuffisance cardiaque",
    children: [
      { label: "Étiologies", children: [{ label: "HTA" }, { label: "IDM" }, { label: "Valvulopathie" }] },
      { label: "Clinique", children: [{ label: "Dyspnée" }, { label: "Œdèmes" }, { label: "Hépatalgie" }] },
      { label: "Bilan", children: [{ label: "BNP" }, { label: "Échographie" }, { label: "Coronarographie" }] },
      { label: "Traitement", children: [{ label: "IEC" }, { label: "Bêta-bloquants" }, { label: "Diurétiques" }] },
    ],
  },
  specialized: {
    cases: [
      { id: "m_c1", title: "Cas clinique : douleur thoracique aiguë",
        scenario: "Homme 58 ans, antécédents : HTA, tabagisme actif (40 PA). Douleur thoracique constrictive depuis 2h, irradiant vers le bras gauche, sueurs profuses. Pression artérielle 110/70, pouls 95/min régulier.",
        questions: ["Quel diagnostic principal ?", "Quels examens demander en urgence ?", "Quelle prise en charge dans la première heure ?"],
        keyLearnings: ["IDM ST+ jusqu'à preuve du contraire", "ECG dans les 10 min, troponine, coronarographie en urgence", "Aspirine + clopidogrel + héparine + PCI dans les 90 min"],
        tags: ["Cardio", "Urgence", "ECN"] },
      { id: "m_c2", title: "Cas clinique : céphalée brutale",
        scenario: "Femme 42 ans, sans antécédent. Céphalée brutale (« coup de tonnerre ») il y a 3h, intensité maximale d'emblée. Raideur de nuque, photophobie. Glasgow 15.",
        questions: ["Quel diagnostic redouter ?", "Quel examen en urgence ?", "Quel risque évolutif ?"],
        keyLearnings: ["Hémorragie sous-arachnoïdienne (rupture d'anévrisme)", "TDM cérébral non injecté en urgence — si négatif, ponction lombaire", "Risque de re-saignement et de vasospasme"],
        tags: ["Neuro", "Urgence", "ECN"] },
      { id: "m_c3", title: "Cas clinique : asthénie chronique",
        scenario: "Femme 35 ans, asthénie depuis 6 mois, prise de poids 8 kg, frilosité, constipation. Bradycardie 52/min. TSH 12 mUI/L (N : 0,4-4).",
        questions: ["Quel diagnostic ?", "Quel autre examen pour préciser l'étiologie ?", "Quel traitement ?"],
        keyLearnings: ["Hypothyroïdie périphérique", "Dosage des Ac anti-TPO (recherche thyroïdite de Hashimoto)", "Lévothyroxine 1,6 µg/kg/j à doser progressivement"],
        tags: ["Endocrino", "ECN"] },
    ],
    drugs: [
      { id: "m_d1", name: "Amoxicilline",   family: "Bêta-lactamine (pénicilline A)", indication: "Infections ORL, pneumopathie, otite, sinusite",        posology: "1g x 3/j PO pendant 7-10j (adulte)",            contraindications: "Allergie pénicillines" },
      { id: "m_d2", name: "Paracétamol",    family: "Antalgique non opiacé",          indication: "Douleur, fièvre",                                       posology: "1g x 4/j max (adulte) — espacer de 6h",         contraindications: "Insuffisance hépatique sévère" },
      { id: "m_d3", name: "Lévothyroxine",  family: "Hormone thyroïdienne",           indication: "Hypothyroïdie",                                          posology: "1,6 µg/kg/j PO le matin à jeun",                contraindications: "Cardiopathie ischémique non équilibrée" },
      { id: "m_d4", name: "Ramipril",       family: "IEC",                            indication: "HTA, insuffisance cardiaque, post-IDM",                  posology: "5 à 10 mg/j en 1 prise",                        contraindications: "Grossesse, sténose bilatérale art. rénales" },
      { id: "m_d5", name: "Métoprolol",     family: "Bêta-bloquant cardio-sélectif",  indication: "HTA, angor, post-IDM, IC",                              posology: "50 à 200 mg/j en 2 prises",                     contraindications: "Asthme sévère, BAV 2/3 non appareillé" },
      { id: "m_d6", name: "Furosémide",     family: "Diurétique de l'anse",           indication: "OAP, œdèmes, IC, HTA résistante",                       posology: "20 à 80 mg/j PO ou IV",                         contraindications: "Hypokaliémie sévère non corrigée" },
    ],
    concepts: [
      { id: "m_c1c", term: "Diagnostic différentiel", definition: "Liste des pathologies pouvant expliquer le tableau clinique, à éliminer pour confirmer le diagnostic principal.", related: ["Sémiologie", "Anamnèse"], category: "Méthode" },
      { id: "m_c2c", term: "Pathognomonique",         definition: "Signe clinique dont la présence affirme un diagnostic précis, sans ambiguïté.", examples: ["Signe de Koplik → rougeole"], category: "Sémiologie" },
      { id: "m_c3c", term: "Évidence-Based Medicine", definition: "Approche médicale fondée sur les preuves : combiner expertise clinique, données scientifiques et préférences patient.", category: "Méthode" },
    ],
  },
};

const LAW_PROFILE: SubjectProfile = {
  id: "law",
  tagline: "Articles, jurisprudence et cas pratiques",
  menu: ["transcription", "summary", "legal_articles", "cases", "concepts", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Apprendre les 3 articles clés du chapitre",
    "Lire l'arrêt de jurisprudence et identifier la solution",
    "Préparer un cas pratique : qualification + règle + solution",
    "Réviser les définitions juridiques avec flashcards",
  ],
  summaryBullets: [
    { title: "Notion juridique", content: "Définition légale et place dans la hiérarchie des normes.", tag: "Notion" },
    { title: "Règle de droit", content: "Texte applicable et conditions de mise en œuvre.", tag: "Règle" },
    { title: "Jurisprudence", content: "Évolution de l'interprétation par les juges.", tag: "JP" },
    { title: "Sanctions", content: "Conséquences juridiques de la violation de la règle.", tag: "Sanction" },
  ],
  quiz: [
    { id: "lw1", question: "L'article 1240 du Code civil concerne :", options: ["Le contrat", "La responsabilité civile délictuelle", "Le mariage", "La propriété"], correctIndex: 1, explanation: "Art. 1240 C. civ. : « Tout fait quelconque de l'homme, qui cause à autrui un dommage, oblige celui par la faute duquel il est arrivé à le réparer. »" },
    { id: "lw2", question: "La cassation est rendue par :", options: ["Le tribunal judiciaire", "La cour d'appel", "La Cour de cassation", "Le Conseil constitutionnel"], correctIndex: 2, explanation: "La Cour de cassation est la juridiction suprême de l'ordre judiciaire." },
    { id: "lw3", question: "Le délai de prescription de l'action en responsabilité civile est de :", options: ["2 ans", "5 ans", "10 ans", "30 ans"], correctIndex: 1, explanation: "Art. 2224 C. civ. : 5 ans à compter du jour où le titulaire a connu (ou aurait dû connaître) les faits." },
  ],
  mindMap: {
    label: "Responsabilité civile",
    children: [
      { label: "Conditions", children: [{ label: "Faute" }, { label: "Dommage" }, { label: "Lien de causalité" }] },
      { label: "Régimes", children: [{ label: "Délictuelle" }, { label: "Contractuelle" }, { label: "Du fait des choses" }] },
      { label: "Réparation", children: [{ label: "En nature" }, { label: "Par équivalent" }, { label: "Préjudice moral" }] },
    ],
  },
  specialized: {
    legalArticles: [
      { id: "la1", ref: "Art. 1240 C. civ.",   title: "Responsabilité du fait personnel",
        text: "Tout fait quelconque de l'homme, qui cause à autrui un dommage, oblige celui par la faute duquel il est arrivé à le réparer.",
        application: "Article matriciel de la responsabilité civile délictuelle." },
      { id: "la2", ref: "Art. 1242 al. 1 C. civ.", title: "Responsabilité du fait des choses",
        text: "On est responsable non seulement du dommage que l'on cause par son propre fait, mais encore de celui qui est causé par le fait des personnes dont on doit répondre, ou des choses que l'on a sous sa garde.",
        application: "Régime objectif — pas besoin de prouver la faute du gardien." },
      { id: "la3", ref: "Art. 1101 C. civ.",   title: "Définition du contrat",
        text: "Le contrat est un accord de volontés entre deux ou plusieurs personnes destiné à créer, modifier, transmettre ou éteindre des obligations.",
        application: "Source des obligations — élément central du droit civil." },
      { id: "la4", ref: "Art. 1128 C. civ.",   title: "Conditions de validité du contrat",
        text: "Sont nécessaires à la validité d'un contrat : 1° Le consentement des parties ; 2° Leur capacité de contracter ; 3° Un contenu licite et certain.",
        application: "Trois conditions cumulatives — leur absence entraîne la nullité." },
      { id: "la5", ref: "Art. 9 C. civ.",      title: "Vie privée",
        text: "Chacun a droit au respect de sa vie privée. Les juges peuvent prescrire toutes mesures propres à empêcher ou faire cesser une atteinte à l'intimité de la vie privée.",
        application: "Fondement de la protection de la vie privée — y compris contre les médias." },
    ],
    cases: [
      { id: "lw_c1", title: "Cas pratique : accident de stationnement",
        scenario: "M. Dupont gare sa voiture sur un parking de supermarché. En sortant, la portière, mal fermée, s'ouvre sous l'effet du vent et endommage le véhicule voisin.",
        questions: ["Quelle est la qualification juridique ?", "Quel article fonde l'action ?", "M. Dupont peut-il s'exonérer ?"],
        keyLearnings: ["Responsabilité du fait des choses (la portière sous garde)", "Art. 1242 al. 1 C. civ.", "Force majeure si vent exceptionnel et imprévisible — sinon non"],
        tags: ["RC délictuelle", "Fait des choses"] },
      { id: "lw_c2", title: "Cas pratique : rupture de pourparlers",
        scenario: "Société A négocie depuis 18 mois avec société B pour une fusion. À 3 jours de la signature, A retire brutalement son offre sans motif, alors que B a déjà engagé 200K€ de frais d'audit.",
        questions: ["B peut-elle agir contre A ?", "Sur quel fondement ?", "Quel préjudice indemnisable ?"],
        keyLearnings: ["Oui — rupture brutale et abusive de pourparlers", "Art. 1112 C. civ. (bonne foi en pré-contractuel)", "Frais engagés — mais pas la perte du gain attendu (Cass. com. 26/11/2003, Manoukian)"],
        tags: ["Contrat", "Pourparlers"] },
    ],
    concepts: [
      { id: "lw_c1c", term: "Faute",            definition: "Manquement à un devoir préexistant, soit conventionnel, soit légal.", category: "RC" },
      { id: "lw_c2c", term: "Lien de causalité", definition: "Rapport de cause à effet entre la faute (ou le fait) et le dommage subi.", category: "RC" },
      { id: "lw_c3c", term: "Force majeure",     definition: "Événement extérieur, imprévisible et irrésistible, qui exonère le responsable.", examples: ["Catastrophe naturelle exceptionnelle"], category: "Exonération" },
    ],
  },
};

const PSYCHOLOGY_PROFILE: SubjectProfile = {
  id: "psychology",
  tagline: "Théories, vignettes cliniques et concepts",
  menu: ["transcription", "summary", "concepts", "cases", "references", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Réviser les 5 concepts clés des théories cognitivistes",
    "Lire un article récent sur la pathologie étudiée",
    "Préparer une vignette clinique avec ses pairs",
    "Faire la fiche de lecture du chapitre 3",
  ],
  summaryBullets: [
    { title: "Théorie", content: "Le cadre théorique principal présenté dans le chapitre.", tag: "Théorie" },
    { title: "Auteurs", content: "Les chercheurs majeurs et leur apport.", tag: "Auteurs" },
    { title: "Méthodes", content: "Outils d'évaluation et protocoles de recherche.", tag: "Méthode" },
    { title: "Applications", content: "Implications cliniques et thérapeutiques.", tag: "Clinique" },
  ],
  quiz: [
    { id: "ps1", question: "La théorie de l'attachement est de :", options: ["Freud", "Bowlby", "Piaget", "Skinner"], correctIndex: 1, explanation: "John Bowlby, psychanalyste britannique — années 1950." },
    { id: "ps2", question: "Le conditionnement opérant est associé à :", options: ["Pavlov", "Watson", "Skinner", "Bandura"], correctIndex: 2, explanation: "B.F. Skinner — apprentissage par renforcement et punition." },
    { id: "ps3", question: "Le stade opératoire concret de Piaget concerne :", options: ["0-2 ans", "2-7 ans", "7-11 ans", "11+ ans"], correctIndex: 2, explanation: "7-11 ans — l'enfant raisonne logiquement sur des objets concrets." },
  ],
  mindMap: {
    label: "Psychologie cognitive",
    children: [
      { label: "Mémoire", children: [{ label: "Sensorielle" }, { label: "Travail" }, { label: "Long terme" }] },
      { label: "Attention", children: [{ label: "Sélective" }, { label: "Divisée" }, { label: "Soutenue" }] },
      { label: "Apprentissage", children: [{ label: "Implicite" }, { label: "Explicite" }] },
    ],
  },
  specialized: {
    concepts: [
      { id: "ps_c1", term: "Attachement",          definition: "Lien affectif durable et privilégié liant l'enfant à sa figure de soin.", examples: ["Sécure", "Anxieux-évitant", "Désorganisé"], related: ["Bowlby", "Strange Situation"], category: "Développement" },
      { id: "ps_c2", term: "Dissonance cognitive", definition: "Inconfort psychologique ressenti lors d'un conflit entre cognitions ou entre cognition et comportement.", examples: ["Fumeur qui sait que c'est nocif"], related: ["Festinger", "Réduction de dissonance"], category: "Sociale" },
      { id: "ps_c3", term: "Renforcement",         definition: "Toute conséquence augmentant la probabilité d'apparition d'un comportement.", examples: ["Renforcement positif (récompense)", "Négatif (suppression d'aversif)"], related: ["Skinner", "Conditionnement opérant"], category: "Comportemental" },
      { id: "ps_c4", term: "Métacognition",        definition: "Connaissance et contrôle qu'a une personne de ses propres processus cognitifs.", examples: ["Savoir qu'on a oublié quelque chose"], related: ["Métamémoire", "Stratégies"], category: "Cognitive" },
    ],
    cases: [
      { id: "ps_cs1", title: "Vignette : trouble anxieux généralisé",
        scenario: "Femme 32 ans, consulte pour anxiété quotidienne depuis 8 mois — inquiétudes incontrôlables (travail, santé, famille), insomnie, fatigue, irritabilité.",
        questions: ["Quel diagnostic DSM-5 envisager ?", "Quels critères doivent être remplis ?", "Quelle approche thérapeutique recommandée ?"],
        keyLearnings: ["Trouble anxieux généralisé (TAG)", "Anxiété excessive >6 mois sur la majorité des jours, ≥3 symptômes physiques", "TCC + ISRS si sévère"],
        tags: ["Clinique", "TCC", "Anxiété"] },
    ],
    references: [
      { id: "ps_r1", title: "Au-delà du principe de plaisir", author: "Sigmund Freud",  year: "1920", type: "book", note: "Pulsion de vie / pulsion de mort." },
      { id: "ps_r2", title: "Attachement et perte",            author: "John Bowlby",     year: "1969-1980", type: "book", note: "Trilogie fondatrice." },
      { id: "ps_r3", title: "La construction du réel chez l'enfant", author: "Jean Piaget", year: "1937", type: "book", note: "Constructivisme cognitif." },
    ],
  },
};

const ECONOMY_PROFILE: SubjectProfile = {
  id: "economy",
  tagline: "Concepts, indicateurs et études de cas",
  menu: ["transcription", "summary", "concepts", "kpis", "cases", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Mémoriser les 5 indicateurs macro vus en cours",
    "Lire un article récent du Monde Économie",
    "Refaire les graphiques offre/demande",
    "Préparer une dissertation sur la croissance",
  ],
  summaryBullets: [
    { title: "Concept central", content: "Le concept économique étudié et ses définitions concurrentes.", tag: "Concept" },
    { title: "Modèle théorique", content: "Le modèle qui formalise le concept (graphique, équations).", tag: "Modèle" },
    { title: "Données empiriques", content: "Chiffres récents qui illustrent le concept.", tag: "Empirique" },
    { title: "Débats", content: "Controverses entre écoles de pensée.", tag: "Débat" },
  ],
  quiz: [
    { id: "e1", question: "Le PIB mesure :", options: ["Le revenu des ménages", "La richesse créée dans un pays", "La masse monétaire", "Les exportations"], correctIndex: 1, explanation: "PIB = somme des valeurs ajoutées produites sur le territoire." },
    { id: "e2", question: "L'inflation à 2% signifie :", options: ["Le PIB augmente de 2%", "Les prix augmentent de 2%", "Le chômage baisse de 2%", "La masse monétaire augmente de 2%"], correctIndex: 1, explanation: "Hausse moyenne des prix de 2% sur 12 mois (cible de la BCE)." },
    { id: "e3", question: "L'effet Veblen décrit :", options: ["Une demande qui augmente avec le prix", "L'inflation importée", "L'effet boule de neige", "L'aléa moral"], correctIndex: 0, explanation: "Pour les biens de luxe, la demande peut augmenter avec le prix (signal de statut)." },
  ],
  mindMap: {
    label: "Macroéconomie",
    children: [
      { label: "Croissance", children: [{ label: "PIB" }, { label: "Productivité" }, { label: "Investissement" }] },
      { label: "Inflation", children: [{ label: "Demande" }, { label: "Coûts" }, { label: "Importée" }] },
      { label: "Politique", children: [{ label: "Monétaire" }, { label: "Budgétaire" }] },
    ],
  },
  specialized: {
    concepts: [
      { id: "ec_c1", term: "PIB",            definition: "Valeur monétaire de tous les biens et services produits dans un pays sur une période donnée.", examples: ["PIB France 2024 ≈ 2 800 Md€"], related: ["Croissance", "Productivité"], category: "Macro" },
      { id: "ec_c2", term: "Inflation",      definition: "Hausse générale et durable du niveau des prix.", examples: ["Inflation zone euro 2024 ≈ 2,4%"], related: ["IPC", "Pouvoir d'achat"], category: "Macro" },
      { id: "ec_c3", term: "Externalité",    definition: "Effet d'une activité économique sur un tiers, non pris en compte par le marché.", examples: ["Pollution (négative)", "Apiculture (positive)"], related: ["Défaillance de marché", "Taxe pigouvienne"], category: "Micro" },
      { id: "ec_c4", term: "Aléa moral",     definition: "Comportement risqué adopté par un agent assuré contre les conséquences de ce risque.", examples: ["Conduite imprudente avec assurance auto"], related: ["Asymétrie d'info", "Sélection adverse"], category: "Micro" },
    ],
    kpis: [
      { id: "k1", name: "PIB",              formula: "Σ Valeurs Ajoutées",                          good: "Croissance >1% par an",         example: "PIB France 2024 : +1,1%" },
      { id: "k2", name: "Taux de chômage",  formula: "Chômeurs / Population active",                good: "<5% considéré faible",          example: "France T4 2024 : 7,3%" },
      { id: "k3", name: "Inflation (IPC)",  formula: "(IPC_t − IPC_t−1) / IPC_t−1",                 good: "Cible BCE : 2%",                example: "Zone euro nov. 2024 : 2,3%" },
      { id: "k4", name: "Dette/PIB",        formula: "Dette publique / PIB",                        good: "Critère Maastricht : <60%",     example: "France 2024 : 112%" },
      { id: "k5", name: "Balance commerciale", formula: "Exports − Imports",                        good: "Excédent = positif",            example: "France 2024 : déficit −80 Md€" },
    ],
    cases: [
      { id: "ec_cs1", title: "Étude de cas : la stagflation des années 1970",
        scenario: "Choc pétrolier de 1973 : prix du brut x4 en quelques mois. Économies occidentales : forte inflation (>10%) + chômage élevé.",
        questions: ["Pourquoi la courbe de Phillips ne s'applique-t-elle plus ?", "Quelle réponse de politique monétaire ?", "Quelle leçon pour les banques centrales ?"],
        keyLearnings: ["Inflation par les coûts → l'arbitrage inflation/chômage classique disparaît", "Volcker (Fed 1979) : remontée massive des taux", "Indépendance des banques centrales et cible d'inflation"],
        tags: ["Macro", "Histoire éco"] },
    ],
  },
};

const ARTS_PROFILE: SubjectProfile = {
  id: "arts",
  tagline: "Œuvres, artistes et mouvements",
  menu: ["transcription", "summary", "references", "concepts", "timeline", "quiz", "tasks", "translation"],
  suggestedTasks: [
    "Mémoriser 10 œuvres majeures de la période étudiée",
    "Visiter virtuellement le musée du Louvre / Orsay",
    "Préparer une analyse d'œuvre (description + contexte + interprétation)",
    "Lire le chapitre du manuel sur le mouvement",
  ],
  summaryBullets: [
    { title: "Mouvement", content: "Le courant artistique étudié — bornes et caractéristiques.", tag: "Mouvement" },
    { title: "Artistes", content: "Les figures majeures et leurs apports.", tag: "Artistes" },
    { title: "Techniques", content: "Innovations techniques et matériaux utilisés.", tag: "Technique" },
    { title: "Contexte", content: "Contexte historique, social et intellectuel.", tag: "Contexte" },
  ],
  quiz: [
    { id: "a1", question: "Le mouvement impressionniste se développe :", options: ["1820-1850", "1860-1890", "1900-1920", "1950-1970"], correctIndex: 1, explanation: "1860-1890 — Monet, Renoir, Degas, Pissarro." },
    { id: "a2", question: "« Les Demoiselles d'Avignon » est de :", options: ["Picasso", "Matisse", "Braque", "Cézanne"], correctIndex: 0, explanation: "Pablo Picasso, 1907 — œuvre fondatrice du cubisme." },
    { id: "a3", question: "Le ready-made est un concept de :", options: ["Warhol", "Duchamp", "Dali", "Pollock"], correctIndex: 1, explanation: "Marcel Duchamp — Fontaine (1917). Objet manufacturé promu au statut d'œuvre d'art." },
  ],
  mindMap: {
    label: "Art moderne",
    children: [
      { label: "Avant-gardes", children: [{ label: "Cubisme" }, { label: "Futurisme" }, { label: "Expressionnisme" }] },
      { label: "Abstraction", children: [{ label: "Lyrique" }, { label: "Géométrique" }, { label: "Suprématisme" }] },
      { label: "Dada / Surréalisme", children: [{ label: "Duchamp" }, { label: "Breton" }, { label: "Dali" }] },
    ],
  },
  specialized: {
    references: [
      { id: "ar_r1", title: "Impression, soleil levant",       author: "Claude Monet",            year: "1872", type: "artwork", note: "Œuvre qui a donné son nom à l'impressionnisme." },
      { id: "ar_r2", title: "Les Demoiselles d'Avignon",       author: "Pablo Picasso",           year: "1907", type: "artwork", note: "Naissance du cubisme — rupture avec la perspective Renaissance." },
      { id: "ar_r3", title: "Composition VIII",                 author: "Vassily Kandinsky",       year: "1923", type: "artwork", note: "Abstraction géométrique au Bauhaus." },
      { id: "ar_r4", title: "Fontaine",                         author: "Marcel Duchamp",          year: "1917", type: "artwork", note: "Premier ready-made — urinoir signé R. Mutt." },
      { id: "ar_r5", title: "La Persistance de la mémoire",     author: "Salvador Dalí",           year: "1931", type: "artwork", note: "Icône surréaliste — montres molles." },
      { id: "ar_r6", title: "Number 1A",                        author: "Jackson Pollock",         year: "1948", type: "artwork", note: "Drip painting, expressionnisme abstrait américain." },
    ],
    concepts: [
      { id: "ar_c1", term: "Cubisme",       definition: "Mouvement décomposant les objets en formes géométriques vues sous plusieurs angles simultanément.", examples: ["Picasso", "Braque"], category: "Mouvement" },
      { id: "ar_c2", term: "Ready-made",    definition: "Objet manufacturé sélectionné par l'artiste et présenté comme œuvre d'art.", examples: ["Duchamp Fontaine"], category: "Concept" },
      { id: "ar_c3", term: "Sfumato",       definition: "Technique picturale créant des contours fondus, sans lignes nettes.", examples: ["Léonard de Vinci — La Joconde"], category: "Technique" },
    ],
    timeline: [
      { id: "ar_t1", date: "1874",     title: "Première exposition impressionniste", description: "Boulevard des Capucines, Paris — l'avant-garde se constitue.", category: "Mouvement", importance: "high" },
      { id: "ar_t2", date: "1907",     title: "Les Demoiselles d'Avignon",            description: "Picasso fonde le cubisme.", category: "Œuvre", importance: "high" },
      { id: "ar_t3", date: "1916",     title: "Cabaret Voltaire",                      description: "Naissance de Dada à Zurich (Tristan Tzara).", category: "Mouvement", importance: "med" },
      { id: "ar_t4", date: "1924",     title: "Manifeste du surréalisme",             description: "André Breton publie le manifeste fondateur.", category: "Manifeste", importance: "high" },
      { id: "ar_t5", date: "1947-1956", title: "Expressionnisme abstrait",             description: "École de New York — Pollock, Rothko, De Kooning.", category: "Mouvement", importance: "med" },
    ],
  },
};

const LITERATURE_PROFILE: SubjectProfile = {
  id: "literature",
  tagline: "Œuvres, auteurs et analyses stylistiques",
  menu: ["transcription", "summary", "references", "concepts", "quiz", "tasks", "timeline", "translation"],
  suggestedTasks: [
    "Lire 30 pages de l'œuvre étudiée",
    "Mémoriser 5 citations clés",
    "Préparer une dissertation sur le thème",
    "Identifier les figures de style du chapitre",
  ],
  summaryBullets: [
    { title: "Œuvre", content: "Présentation de l'œuvre — auteur, date, genre.", tag: "Œuvre" },
    { title: "Thèmes", content: "Les thèmes principaux abordés par l'auteur.", tag: "Thèmes" },
    { title: "Style", content: "Procédés stylistiques marquants.", tag: "Style" },
    { title: "Réception", content: "Comment l'œuvre a été reçue à son époque et aujourd'hui.", tag: "Réception" },
  ],
  quiz: [
    { id: "li1", question: "« Madame Bovary » est de :", options: ["Stendhal", "Flaubert", "Balzac", "Zola"], correctIndex: 1, explanation: "Gustave Flaubert, 1857. Procès pour outrage aux bonnes mœurs." },
    { id: "li2", question: "Le naturalisme est un mouvement du :", options: ["XVIIe", "XVIIIe", "XIXe", "XXe"], correctIndex: 2, explanation: "Fin XIXe — Émile Zola en est le théoricien (Le Roman expérimental, 1880)." },
    { id: "li3", question: "« Notre-Dame de Paris » est de :", options: ["Dumas", "Hugo", "Mérimée", "Vigny"], correctIndex: 1, explanation: "Victor Hugo, 1831. Roman historique." },
  ],
  mindMap: {
    label: "Le roman au XIXe",
    children: [
      { label: "Romantisme", children: [{ label: "Hugo" }, { label: "Chateaubriand" }, { label: "Lamartine" }] },
      { label: "Réalisme", children: [{ label: "Balzac" }, { label: "Flaubert" }, { label: "Stendhal" }] },
      { label: "Naturalisme", children: [{ label: "Zola" }, { label: "Maupassant" }] },
    ],
  },
  specialized: {
    references: [
      { id: "li_r1", title: "Les Misérables",        author: "Victor Hugo",           year: "1862", type: "book", note: "Fresque romantique de la France post-révolutionnaire." },
      { id: "li_r2", title: "Madame Bovary",         author: "Gustave Flaubert",      year: "1857", type: "book", note: "Réalisme — étude clinique de l'ennui provincial." },
      { id: "li_r3", title: "Le Père Goriot",        author: "Honoré de Balzac",      year: "1835", type: "book", note: "La Comédie humaine — Vautrin, Rastignac." },
      { id: "li_r4", title: "Germinal",              author: "Émile Zola",            year: "1885", type: "book", note: "Naturalisme — la condition ouvrière dans les mines." },
      { id: "li_r5", title: "À la recherche du temps perdu", author: "Marcel Proust", year: "1913-1927", type: "book", note: "Modernité — la madeleine, le temps." },
    ],
    concepts: [
      { id: "li_c1", term: "Réalisme",          definition: "Mouvement littéraire visant à représenter la réalité de manière objective et documentée.", examples: ["Balzac", "Flaubert"], category: "Mouvement" },
      { id: "li_c2", term: "Style indirect libre", definition: "Procédé qui mêle les paroles/pensées d'un personnage au récit du narrateur.", examples: ["Madame Bovary"], category: "Procédé" },
      { id: "li_c3", term: "Roman expérimental",  definition: "Roman qui applique une démarche scientifique à l'observation des comportements humains.", examples: ["Zola — Les Rougon-Macquart"], category: "Théorie" },
    ],
  },
};

// Subjects that share menu structure (lighter profiles)
const SOCIOLOGY_PROFILE: SubjectProfile = {
  ...PSYCHOLOGY_PROFILE,
  id: "sociology",
  tagline: "Théories sociales, auteurs et études empiriques",
  mindMap: {
    label: "Sociologie",
    children: [
      { label: "Théories", children: [{ label: "Fonctionnalisme" }, { label: "Conflit" }, { label: "Interactionnisme" }] },
      { label: "Auteurs", children: [{ label: "Durkheim" }, { label: "Weber" }, { label: "Bourdieu" }] },
      { label: "Méthodes", children: [{ label: "Quantitatif" }, { label: "Qualitatif" }] },
    ],
  },
};

const ENGINEERING_PROFILE: SubjectProfile = { ...PHYSICS_PROFILE, id: "engineering", tagline: "Calculs, normes et études techniques" };
const STATS_PROFILE: SubjectProfile = { ...MATH_PROFILE, id: "stats", tagline: "Tests, distributions et inférence" };
const MANAGEMENT_PROFILE: SubjectProfile = { ...ECONOMY_PROFILE, id: "management", tagline: "Frameworks, KPIs et études de cas" };
const NURSING_PROFILE: SubjectProfile = { ...MEDICINE_PROFILE, id: "nursing", tagline: "Procédures, soins et cas pratiques", menu: ["transcription", "summary", "procedures", "drugs", "cases", "quiz", "tasks", "translation"], specialized: { ...MEDICINE_PROFILE.specialized, procedures: [
  { id: "n_p1", title: "Pose de voie veineuse périphérique",  steps: ["Hygiène des mains + gants stériles", "Pose du garrot 10 cm au-dessus du site", "Désinfection en spirale du centre vers l'extérieur", "Insertion biseau vers le haut, angle 15-30°", "Ablation du mandrin, fixation du cathéter", "Rinçage NaCl 0,9%"], warnings: "Vérifier le retour veineux. Ne jamais piquer 2 fois sur la même veine." },
  { id: "n_p2", title: "Sondage urinaire chez la femme",       steps: ["Position décubitus dorsal, jambes fléchies", "Asepsie de la vulve (haut→bas)", "Lubrification de la sonde", "Introduction douce dans le méat urinaire", "Gonfler le ballonnet 10 mL après écoulement", "Fixation et collecteur"], warnings: "Stériliser à chaque tentative. Si résistance, ne pas forcer." },
] } };
const PHARMACY_PROFILE: SubjectProfile = { ...MEDICINE_PROFILE, id: "pharmacy", tagline: "Molécules, posologies et interactions" };

// ─── Registry & helpers ──────────────────────────────────────────────────────

const PROFILES: Record<string, SubjectProfile> = {
  math:        MATH_PROFILE,
  physics:     PHYSICS_PROFILE,
  chemistry:   CHEMISTRY_PROFILE,
  biology:     BIOLOGY_PROFILE,
  informatics: INFORMATICS_PROFILE,
  engineering: ENGINEERING_PROFILE,
  stats:       STATS_PROFILE,

  literature:  LITERATURE_PROFILE,
  languages:   LANGUAGES_PROFILE,
  philosophy:  PHILOSOPHY_PROFILE,
  history:     HISTORY_PROFILE,
  arts:        ARTS_PROFILE,

  economy:     ECONOMY_PROFILE,
  management:  MANAGEMENT_PROFILE,
  law:         LAW_PROFILE,
  psychology:  PSYCHOLOGY_PROFILE,
  sociology:   SOCIOLOGY_PROFILE,

  medicine:    MEDICINE_PROFILE,
  nursing:     NURSING_PROFILE,
  pharmacy:    PHARMACY_PROFILE,
};

/** Default profile when no subject is set or the subject is unknown. */
export const DEFAULT_PROFILE: SubjectProfile = INFORMATICS_PROFILE;

/** Look up a profile by subject id; falls back to the default. */
export function getSubjectProfile(subjectId?: string | null): SubjectProfile {
  if (!subjectId) return DEFAULT_PROFILE;
  return PROFILES[subjectId] ?? DEFAULT_PROFILE;
}
