// PharmaOS curriculum — training content for Québec pharmacy technical
// assistants (ATP). French first, English toggle.
//
// Quizzes are scenario-based: "spot" questions render a document (label,
// register, invoice, pill organizer) and the trainee taps the faulty row;
// "timed" questions are counter situations with a decision countdown;
// "count" questions render a counting tray; "mcq" questions are written
// case scenarios. Quiz answer keys and explanations live ONLY server-side
// (server/src/quizData.ts) — the client bundle never ships them. Grading,
// per-question reveal, and shuffling are all driven by server actions
// (startQuizAttempt / revealQuizAnswer / submitQuiz).

export type Lang = "fr" | "en";

export const MODULE_IDS = [
  "accueil",
  "decomptage",
  "inventaire",
  "substances",
  "confidentialite",
  "service",
  "preparations",
  "ramq",
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

export type Localized = { fr: string; en: string };

export type DiagramId = "counting" | "fefo" | "fridge";

export interface Lesson {
  title: Localized;
  body: { fr: string[]; en: string[] };
  diagram?: DiagramId;
}

export interface CardRow {
  label: Localized;
  value: string;
}

export type VisualSpec =
  | { type: "card"; heading: Localized; rows: CardRow[] }
  | {
      type: "register";
      heading: Localized;
      rows: { time: string; text: Localized; balance: string }[];
    }
  | {
      type: "pilulier";
      heading: Localized;
      cells: { moment: Localized; items: string[] }[];
    }
  | { type: "tray"; pills: number }
  | { type: "scene"; patient: Localized; context: Localized };

export type QuizKind = "mcq" | "spot" | "timed" | "count";

export interface QuizQuestion {
  kind: QuizKind;
  /** Scene-setting text shown above the visual/question. */
  scenario?: Localized;
  q: Localized;
  visual?: VisualSpec;
  options: { fr: string[]; en: string[] };
  /** Seconds allowed before the question auto-fails (timed kind). */
  timeLimit?: number;
}

export type CoverId = "counter" | "counting" | "inventory" | "hero" | "safe" | "shield" | "service" | "preparations" | "ramq";

export type KnowledgeArea =
  | "medicaments"
  | "comptage"
  | "calculs"
  | "ordonnances"
  | "inventaire"
  | "procedures";

export interface KnowledgeAreaInfo {
  id: KnowledgeArea;
  title: Localized;
  examples: Localized;
}


export interface Module {
  id: ModuleId;
  minutes: number;
  area: KnowledgeArea;
  cover: CoverId;
  title: Localized;
  summary: Localized;
  lessons: Lesson[];
  quiz: QuizQuestion[];
}

const L = (fr: string, en: string): Localized => ({ fr, en });

/** The six knowledge areas that structure all PharmaOS training content. */
export const KNOWLEDGE_AREAS: KnowledgeAreaInfo[] = [
  {
    id: "medicaments",
    title: L("Médicaments", "Medications"),
    examples: L(
      "Capsules, comprimés, formes pharmaceutiques",
      "Capsules, tablets, pharmaceutical forms",
    ),
  },
  {
    id: "comptage",
    title: L("Comptage", "Counting"),
    examples: L(
      "Exercices de comptage et procédures de décompte",
      "Counting exercises and procedures",
    ),
  },
  {
    id: "calculs",
    title: L("Calculs", "Calculations"),
    examples: L(
      "Quantités, unités et calculs éducatifs",
      "Quantities, units and educational calculations",
    ),
  },
  {
    id: "ordonnances",
    title: L("Ordonnances", "Prescriptions"),
    examples: L(
      "Comprendre la terminologie des ordonnances",
      "Understanding prescription terminology",
    ),
  },
  {
    id: "inventaire",
    title: L("Inventaire", "Inventory"),
    examples: L(
      "Dates de péremption, entreposage et rappels",
      "Expiry dates, storage and recalls",
    ),
  },
  {
    id: "procedures",
    title: L("Procédures", "Procedures"),
    examples: L(
      "Procédures normalisées (SOP) approuvées par la pharmacie",
      "Pharmacy-approved workplace SOPs",
    ),
  },
];

export const MODULES: Module[] = [
  {
    id: "accueil",
    minutes: 16,
    area: "ordonnances",
    cover: "counter",
    title: L("Accueil et saisie des ordonnances", "Reception & prescription intake"),
    summary: L(
      "Recevoir le patient, vérifier son identité et saisir l'ordonnance sans erreur dans le dossier.",
      "Greet the patient, verify identity, and enter the prescription into the file without errors.",
    ),
    lessons: [
      {
        title: L("L'accueil : les deux identifiants", "Intake: the two identifiers"),
        body: {
          fr: [
            "À l'accueil, avant toute chose, on confirme l'identité du patient avec deux identifiants : son nom complet et sa date de naissance. On vérifie aussi le numéro de carte d'assurance maladie (NAM) pour la facturation RAMQ.",
            "On met à jour le dossier à chaque visite : adresse, téléphone, allergies et intolérances, autres médicaments pris, et assurance privée s'il y en a une. Une allergie non notée est un risque réel pour le patient.",
            "Attention aux dossiers qui se ressemblent : deux patients peuvent porter le même nom. La date de naissance est ce qui les distingue — on la demande à voix haute et on la compare à l'écran, jamais l'inverse (ne jamais « suggérer » la date au patient, qui répondra oui par politesse).",
          ],
          en: [
            "At intake, before anything else, confirm the patient's identity with two identifiers: full name and date of birth. Also check the health insurance number (NAM) for RAMQ billing.",
            "Update the file at every visit: address, phone, allergies and intolerances, other medications, and private insurance if any. An allergy that isn't recorded is a real risk to the patient.",
            "Watch for look-alike files: two patients can share the same name. Date of birth is what tells them apart — ask for it out loud and compare it to the screen, never the reverse (never 'suggest' the date to the patient, who will politely say yes).",
          ],
        },
      },
      {
        title: L("Saisir l'ordonnance : lire deux fois", "Entering the prescription: read it twice"),
        body: {
          fr: [
            "L'ATP informatise l'ordonnance : patient, prescripteur, médicament, concentration, forme, quantité, posologie (sig) et nombre de renouvellements autorisés. Chaque champ compte — une concentration mal saisie (10 mg au lieu de 100 mg) peut avoir de graves conséquences.",
            "Règle d'or : on relit l'étiquette produite contre l'ordonnance originale, champ par champ, avant de passer à la préparation. Les erreurs les plus fréquentes : la concentration (0,088 mg saisi 0,88 mg), la quantité (30 au lieu de 90) et les renouvellements.",
            "Si un élément est illisible ou ambigu, on ne devine jamais : on demande au pharmacien. Une écriture qui ressemble à « 1 co » peut être « ½ co » — le doute arrête la saisie.",
          ],
          en: [
            "The ATP enters the prescription: patient, prescriber, drug, strength, form, quantity, directions (sig), and authorized refills. Every field matters — a wrong strength (10 mg instead of 100 mg) can have serious consequences.",
            "Golden rule: proofread the printed label against the original prescription, field by field, before moving to preparation. The most common errors: strength (0.088 mg entered as 0.88 mg), quantity (30 instead of 90), and refills.",
            "If anything is illegible or ambiguous, never guess: ask the pharmacist. Handwriting that looks like '1 tab' might be '½ tab' — doubt stops data entry.",
          ],
        },
      },
      {
        title: L("Le rôle de l'ATP, les limites du rôle", "The ATP role — and its limits"),
        body: {
          fr: [
            "Au Québec, le pharmacien demeure responsable de l'ensemble des activités de la pharmacie. L'ATP assiste le pharmacien dans les tâches techniques : accueil, saisie, préparation, décompte, inventaire.",
            "L'ATP ne donne jamais de conseils cliniques : choix d'un médicament en vente libre pour un symptôme, interprétation d'un résultat, ajustement de dose. Ces questions vont toujours au pharmacien — c'est la délégation prévue par l'Ordre des pharmaciens du Québec.",
            "Référer n'est pas un échec : c'est le geste professionnel attendu. La bonne formule est simple et chaleureuse : « C'est une excellente question pour le pharmacien, je vais le chercher, un instant. »",
          ],
          en: [
            "In Québec, the pharmacist remains responsible for all pharmacy activities. The ATP assists with technical tasks: intake, data entry, preparation, counting, inventory.",
            "The ATP never gives clinical advice: choosing an OTC product for a symptom, interpreting a result, adjusting a dose. Those questions always go to the pharmacist — that is the delegation framework of the Ordre des pharmaciens du Québec.",
            "Referring is not a failure: it's the expected professional move. The right formula is simple and warm: 'That's a great question for the pharmacist — let me get them for you, one moment.'",
          ],
        },
      },
      {
        title: L(
          "Renouvellements épuisés : la demande au prescripteur",
          "No refills left: the prescriber request",
        ),
        body: {
          fr: [
            "Quand les renouvellements autorisés sont épuisés, la pharmacie peut envoyer une demande de renouvellement au prescripteur (souvent par télécopieur ou via le système). L'ATP prépare la demande : patient, médicament, dernière ordonnance, date de fin de traitement.",
            "On documente chaque étape au dossier : date d'envoi, réponse reçue, relances. Un patient dont le traitement se termine vendredi ne doit pas découvrir lundi que personne n'a envoyé la demande.",
            "On ne promet jamais au patient que le renouvellement sera accordé : on promet une démarche et un délai de réponse. Le pharmacien peut aussi, dans certaines situations prévues par la loi, prolonger ou ajuster une ordonnance — c'est sa décision clinique, pas celle de l'ATP.",
          ],
          en: [
            "When authorized refills run out, the pharmacy can send a renewal request to the prescriber (often by fax or through the system). The ATP prepares the request: patient, medication, last prescription, treatment end date.",
            "Document every step in the file: send date, reply received, follow-ups. A patient whose treatment ends Friday must not find out on Monday that nobody sent the request.",
            "Never promise the patient the renewal will be granted: promise a process and a response timeline. In certain situations set out by law, the pharmacist may also extend or adjust a prescription — that is their clinical decision, not the ATP's.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "spot",
        scenario: L(
          "Ordonnance originale du Dre Roy : Lévothyroxine 0,088 mg — 1 comprimé par jour — quantité 90 — 3 renouvellements. Voici l'étiquette produite après votre saisie.",
          "Original prescription from Dr. Roy: Levothyroxine 0.088 mg — 1 tablet daily — quantity 90 — 3 refills. Here is the label produced after your data entry.",
        ),
        q: L(
          "Touchez la ligne de l'étiquette qui contient une erreur.",
          "Tap the label line that contains an error.",
        ),
        visual: {
          type: "card",
          heading: L("Étiquette produite", "Printed label"),
          rows: [
            { label: L("Patiente", "Patient"), value: "L. Gagnon" },
            { label: L("Médicament", "Medication"), value: "Lévothyroxine" },
            { label: L("Concentration", "Strength"), value: "0,88 mg" },
            { label: L("Quantité", "Quantity"), value: "90" },
            { label: L("Posologie", "Directions"), value: "1 co par jour" },
            { label: L("Renouvellements", "Refills"), value: "3" },
          ],
        },
        options: {
          fr: ["Patiente", "Médicament", "Concentration", "Quantité", "Posologie", "Renouvellements"],
          en: ["Patient", "Medication", "Strength", "Quantity", "Directions", "Refills"],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Samedi, 11 h 40. La pharmacie est pleine. Une patiente vient chercher un médicament commencé hier.",
          "Saturday, 11:40 a.m. The pharmacy is packed. A patient is picking up a medication she started yesterday.",
        ),
        q: L("Que faites-vous ?", "What do you do?"),
        visual: {
          type: "scene",
          patient: L(
            "« Depuis que je prends ce médicament, j'ai des étourdissements quand je me lève. C'est normal, ça ? »",
            "\"Ever since I started this medication, I get dizzy when I stand up. Is that normal?\"",
          ),
          context: L("Comptoir de remise, file de 4 patients derrière elle.", "Pick-up counter, 4 patients waiting behind her."),
        },
        options: {
          fr: [
            "La rassurer : c'est un effet fréquent et sans gravité",
            "Référer immédiatement la question au pharmacien",
            "Lui conseiller d'arrêter le traitement deux jours",
            "Chercher la réponse sur Internet avec elle",
          ],
          en: [
            "Reassure her: it's a common, harmless effect",
            "Refer the question to the pharmacist right away",
            "Advise her to stop the treatment for two days",
            "Look up the answer online with her",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Deux patients portent le nom « André Côté » : l'un né en 1962, l'autre en 1989. Un homme se présente au comptoir et dit : « Je viens chercher mes médicaments, André Côté. »",
          "Two patients are named 'André Côté': one born in 1962, the other in 1989. A man comes to the counter and says: 'I'm picking up my medications, André Côté.'",
        ),
        q: L("Quelle est la bonne façon de l'identifier ?", "What is the right way to identify him?"),
        options: {
          fr: [
            "Lui demander sa date de naissance et la comparer au dossier",
            "Lui demander : « Celui de 1962 ? » et attendre son oui",
            "Ouvrir le dossier le plus récent des deux",
            "Lui demander le nom de son médecin",
          ],
          en: [
            "Ask his date of birth and compare it to the file",
            "Ask: 'The 1962 one?' and wait for his yes",
            "Open the most recent of the two files",
            "Ask for his doctor's name",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous saisissez une ordonnance manuscrite. La posologie semble dire « 1 co » mais pourrait être « ½ co ». Le reste de l'ordonnance est clair.",
          "You're entering a handwritten prescription. The directions seem to say '1 tab' but might be '½ tab'. The rest of the prescription is clear.",
        ),
        q: L("Que faites-vous de ce champ ?", "What do you do with that field?"),
        options: {
          fr: [
            "Saisir « 1 co », c'est le plus fréquent",
            "Saisir « ½ co » par prudence",
            "Arrêter la saisie de ce champ et demander au pharmacien",
            "Regarder l'historique du patient et copier l'ancienne posologie",
          ],
          en: [
            "Enter '1 tab' — it's the most common",
            "Enter '½ tab' to be safe",
            "Stop on that field and ask the pharmacist",
            "Check the patient's history and copy the old directions",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "En mettant à jour le dossier de Mme Fortin, elle mentionne : « Ah oui, je suis allergique aux sulfamides, ça m'a rendue très malade. » Son dossier n'indique aucune allergie.",
          "While updating Mrs. Fortin's file, she mentions: 'Oh yes, I'm allergic to sulfa drugs, they made me very sick.' Her file shows no allergies.",
        ),
        q: L("Quelle est la conduite complète et correcte ?", "What is the complete, correct course of action?"),
        options: {
          fr: [
            "Inscrire l'allergie au dossier et aviser le pharmacien avant toute préparation pour cette patiente",
            "L'inscrire seulement si elle vous le demande par écrit",
            "Lui dire de le rappeler au pharmacien elle-même à la remise",
            "Le noter sur un papier près du poste, pour ne pas ralentir la file",
          ],
          en: [
            "Record the allergy in the file and notify the pharmacist before any preparation for this patient",
            "Record it only if she asks in writing",
            "Tell her to mention it to the pharmacist herself at pick-up",
            "Note it on a sticky note at the workstation so the line keeps moving",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Un patient sans assurance privée vous demande pourquoi la pharmacie a besoin de sa carte d'assurance maladie pour ses médicaments.",
          "A patient with no private insurance asks why the pharmacy needs his health insurance card for his medications.",
        ),
        q: L("Quelle explication est juste ?", "Which explanation is correct?"),
        options: {
          fr: [
            "La carte sert à vérifier son identité seulement",
            "Le numéro (NAM) sert à facturer ses médicaments au régime public de la RAMQ",
            "La carte est exigée pour commander ses médicaments",
            "La carte sert à vérifier ses allergies",
          ],
          en: [
            "The card is only used to verify his identity",
            "The number (NAM) is used to bill his medications to the RAMQ public plan",
            "The card is required to order his medications",
            "The card is used to check his allergies",
          ],
        },
      },
    ],
  },
  {
    id: "decomptage",
    minutes: 18,
    area: "comptage",
    cover: "counting",
    title: L("Décompte et conditionnement", "Counting & packaging"),
    summary: L(
      "Compter juste à chaque fois : plateau, spatule, double décompte et étiquetage conforme.",
      "Count right every time: tray, spatula, double counts, and compliant labelling.",
    ),
    lessons: [
      {
        title: L("La technique du décompte par 5", "Counting by fives"),
        diagram: "counting",
        body: {
          fr: [
            "On verse une petite quantité de comprimés sur le plateau de décompte et on les déplace avec la spatule par groupes de 5, en comptant les groupes de façon rythmée : 5, 10, 15, 20… C'est la méthode standard parce qu'elle est rapide et vérifiable d'un coup d'œil.",
            "On ne compte jamais directement de la bouteille au contenant du patient, et on ne rajoute jamais de comprimés « à l'œil ». L'excédent retourne dans la bouteille de stock seulement après le décompte complet.",
            "Si le compte est interrompu — téléphone, patient, question — on recommence le décompte depuis le début. Toujours. Un compte « repris où on était » est la première cause d'erreurs de quantité.",
          ],
          en: [
            "Pour a small quantity of tablets onto the counting tray and move them with the spatula in groups of 5, counting the groups in a steady rhythm: 5, 10, 15, 20… It's the standard method because it's fast and verifiable at a glance.",
            "Never count directly from the stock bottle into the patient's vial, and never top up 'by eye'. The excess goes back into the stock bottle only after the count is complete.",
            "If a count is interrupted — phone, patient, a question — restart the count from the beginning. Always. A count 'resumed where you left off' is the number one cause of quantity errors.",
          ],
        },
      },
      {
        title: L("Hygiène et contamination croisée", "Hygiene & cross-contamination"),
        body: {
          fr: [
            "On ne touche jamais les médicaments avec les mains nues : spatule et plateau seulement. Le plateau et la spatule sont nettoyés régulièrement, et systématiquement après un produit qui laisse des résidus (poudres, comprimés enrobés qui s'effritent).",
            "Attention aux produits à risque de contamination croisée, comme les pénicillines : certaines pharmacies utilisent un plateau dédié. Les comprimés tombés au sol ou sur le comptoir sont détruits selon la procédure — jamais remis dans une bouteille.",
            "Les gants ne remplacent pas la spatule : ils donnent une fausse impression de propreté et rendent la manipulation moins précise.",
          ],
          en: [
            "Never touch medication with bare hands: spatula and tray only. Clean the tray and spatula regularly, and always after a product that leaves residue (powders, crumbly coated tablets).",
            "Watch for cross-contamination risks like penicillins: some pharmacies use a dedicated tray. Tablets dropped on the floor or counter are destroyed per procedure — never returned to a bottle.",
            "Gloves don't replace the spatula: they give a false sense of cleanliness and make handling less precise.",
          ],
        },
      },
      {
        title: L("Étiquetage et vérification finale", "Labelling & the final check"),
        body: {
          fr: [
            "L'étiquette du contenant doit correspondre à l'ordonnance : nom du patient, médicament, concentration, quantité, posologie, date, numéro d'ordonnance et nom de la pharmacie. On compare aussi le DIN du produit en main avec celui de l'étiquette — deux produits peuvent se ressembler (look-alike) sans être interchangeables.",
            "Avant la vérification du pharmacien, on laisse la bouteille de stock avec le produit préparé : le pharmacien doit pouvoir comparer le produit, le DIN et le numéro de lot. On ne scelle rien avant sa vérification.",
            "Les étiquettes auxiliaires comptent aussi : « À prendre avec de la nourriture », « Peut causer de la somnolence », « Réfrigérer » — on applique celles que le système propose et que la situation exige.",
          ],
          en: [
            "The vial label must match the prescription: patient name, drug, strength, quantity, directions, date, prescription number, and pharmacy name. Also compare the DIN of the product in hand with the label — look-alike products are not interchangeable.",
            "Before the pharmacist's check, keep the stock bottle with the prepared product: the pharmacist must be able to compare the product, DIN, and lot number. Seal nothing before that check.",
            "Auxiliary labels matter too: 'Take with food', 'May cause drowsiness', 'Refrigerate' — apply the ones the system suggests and the situation requires.",
          ],
        },
      },
      {
        title: L(
          "Formes particulières : liquides, crèmes, inhalateurs",
          "Special forms: liquids, creams, inhalers",
        ),
        body: {
          fr: [
            "Les liquides se mesurent à hauteur des yeux, sur une surface plane, avec le contenant gradué approprié — jamais « à peu près » dans une cuillère de cuisine. Les suspensions se secouent avant la mesure, et l'étiquette « Bien agiter » est apposée.",
            "Les crèmes et onguents prescrits en quantité précise se pèsent ou se mesurent selon la procédure de la pharmacie; les préparations magistrales suivent la fiche de préparation et sont toujours vérifiées par le pharmacien.",
            "Pour les inhalateurs et les produits avec compteur de doses, on vérifie que le compteur indique le bon nombre de doses restantes avant la remise, et on signale au pharmacien tout produit dont le compteur semble défectueux.",
          ],
          en: [
            "Liquids are measured at eye level, on a flat surface, with the proper graduated container — never 'roughly' in a kitchen spoon. Suspensions are shaken before measuring, and the 'Shake well' label is applied.",
            "Creams and ointments prescribed in precise quantities are weighed or measured per pharmacy procedure; compounded preparations follow the compounding worksheet and are always checked by the pharmacist.",
            "For inhalers and dose-counter products, verify the counter shows the right number of remaining doses before hand-over, and flag any product whose counter seems defective to the pharmacist.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "count",
        scenario: L(
          "Ordonnance : Métformine 500 mg, quantité 30. Vous avez versé des comprimés sur le plateau et terminé votre décompte par groupes de 5.",
          "Prescription: Metformin 500 mg, quantity 30. You poured tablets onto the tray and finished your count in groups of 5.",
        ),
        q: L(
          "Le plateau montre le résultat de votre versement. Combien de comprimés doivent retourner dans la bouteille de stock ?",
          "The tray shows what you poured. How many tablets must go back into the stock bottle?",
        ),
        visual: { type: "tray", pills: 35 },
        options: {
          fr: ["0 — le compte est exact", "5 comprimés", "10 comprimés", "15 comprimés"],
          en: ["0 — the count is exact", "5 tablets", "10 tablets", "15 tablets"],
        },
      },
      {
        kind: "spot",
        scenario: L(
          "Ordonnance originale : Atorvastatine 20 mg — quantité 90 — 1 comprimé au coucher. Voici l'étiquette du contenant préparé, avant la vérification du pharmacien.",
          "Original prescription: Atorvastatin 20 mg — quantity 90 — 1 tablet at bedtime. Here is the label of the prepared vial, before the pharmacist's check.",
        ),
        q: L("Touchez la ligne qui ne correspond pas à l'ordonnance.", "Tap the line that doesn't match the prescription."),
        visual: {
          type: "card",
          heading: L("Étiquette du contenant", "Vial label"),
          rows: [
            { label: L("Patient", "Patient"), value: "M. J. Bélanger" },
            { label: L("Médicament", "Medication"), value: "Atorvastatine" },
            { label: L("Concentration", "Strength"), value: "20 mg" },
            { label: L("Quantité", "Quantity"), value: "30" },
            { label: L("Posologie", "Directions"), value: "1 co au coucher" },
          ],
        },
        options: {
          fr: ["Patient", "Médicament", "Concentration", "Quantité", "Posologie"],
          en: ["Patient", "Medication", "Strength", "Quantity", "Directions"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous comptez 90 comprimés de Gabapentine. À 55, une collègue vous pose une question urgente; vous répondez, puis revenez à votre plateau.",
          "You're counting 90 Gabapentin capsules. At 55, a colleague asks you an urgent question; you answer, then come back to your tray.",
        ),
        q: L("Que faites-vous du décompte en cours ?", "What do you do with the count in progress?"),
        options: {
          fr: [
            "Vous continuez à partir de 55, vous vous en souvenez bien",
            "Vous demandez à votre collègue de finir le compte",
            "Vous recommencez le décompte depuis le début",
            "Vous ajoutez 5 comprimés de plus par sécurité",
          ],
          en: [
            "Continue from 55 — you remember it clearly",
            "Ask your colleague to finish the count",
            "Restart the count from the beginning",
            "Add 5 extra capsules to be safe",
          ],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Vous êtes à 45 comprimés sur 90. Le téléphone sonne, un patient attend au comptoir et le pharmacien vous appelle pour une vérification.",
          "You're at 45 tablets out of 90. The phone rings, a patient is waiting at the counter, and the pharmacist calls you for a check.",
        ),
        q: L("Quelle est la conduite sûre ?", "What is the safe course of action?"),
        options: {
          fr: [
            "Finir le compte de mémoire en répondant au téléphone",
            "Tout laisser, répondre aux demandes, puis recommencer le décompte à zéro",
            "Verser ce qui est compté et écrire « environ 45 » sur une note",
            "Demander au patient de compter avec vous pour aller plus vite",
          ],
          en: [
            "Finish the count from memory while answering the phone",
            "Leave everything, handle the requests, then restart the count from zero",
            "Pour what's counted and write 'about 45' on a note",
            "Ask the patient to count with you to go faster",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Pendant le décompte d'une ordonnance d'Amoxicilline, un comprimé glisse du plateau et tombe sur le comptoir, près de la caisse.",
          "While counting an Amoxicillin prescription, a tablet slips off the tray and lands on the counter, near the cash register.",
        ),
        q: L("Que devient ce comprimé ?", "What happens to that tablet?"),
        options: {
          fr: [
            "Il retourne dans la bouteille de stock",
            "Il va dans le contenant du patient, le comptoir est propre",
            "Il est détruit selon la procédure de la pharmacie",
            "Il est rincé et remis sur le plateau",
          ],
          en: [
            "It goes back into the stock bottle",
            "It goes into the patient's vial — the counter is clean",
            "It is destroyed following the pharmacy's procedure",
            "It is rinsed and put back on the tray",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous venez de compter un médicament enrobé qui laisse une fine poudre blanche sur le plateau. Le prochain produit à préparer est un médicament auquel plusieurs patients sont allergiques en cas de traces (pénicilline).",
          "You just counted a coated medication that leaves a fine white powder on the tray. The next product to prepare is a penicillin — a drug many patients are allergic to in trace amounts.",
        ),
        q: L("Quelle séquence est correcte ?", "Which sequence is correct?"),
        options: {
          fr: [
            "Secouer le plateau au-dessus de la poubelle et continuer",
            "Nettoyer le plateau et la spatule (plateau dédié si la pharmacie le prévoit) avant le produit suivant",
            "Compter la pénicilline avec les mains pour éviter le plateau",
            "Reporter la pénicilline à la fin de la journée",
          ],
          en: [
            "Shake the tray over the garbage and keep going",
            "Clean the tray and spatula (dedicated tray if the pharmacy uses one) before the next product",
            "Count the penicillin by hand to avoid the tray",
            "Postpone the penicillin to the end of the day",
          ],
        },
      },
    ],
  },
  {
    id: "inventaire",
    minutes: 15,
    area: "inventaire",
    cover: "inventory",
    title: L("Inventaire et réception des commandes", "Inventory & receiving orders"),
    summary: L(
      "Réceptionner les livraisons, vérifier les dates de péremption et ranger selon la rotation des stocks.",
      "Receive deliveries, check expiry dates, and shelve stock with proper rotation.",
    ),
    lessons: [
      {
        title: L("Réceptionner une livraison", "Receiving a delivery"),
        diagram: "fridge",
        body: {
          fr: [
            "À la réception, on compare la livraison au bon de commande et à la facture : produits, concentrations, quantités, DIN. Tout écart est noté et signalé avant de ranger quoi que ce soit.",
            "Les produits réfrigérés sont traités en priorité absolue : on vérifie l'indicateur de température s'il y en a un, et on les range au réfrigérateur (2 °C à 8 °C) immédiatement. Le produit non ouvert vit au frigo, entre 2 °C et 8 °C — et on ne congèle jamais un produit de la chaîne du froid : un produit qui a gelé est jeté.",
            "Cas concret — l'insuline glargine (monographie du produit) : non ouverte, elle se garde au réfrigérateur (2 °C à 8 °C) jusqu'à sa date de péremption. Une fois en cours d'utilisation, elle reste stable jusqu'à 28 jours sous 30 °C, à l'abri de la chaleur et de la lumière directes — quelques heures à température ambiante ne la rendent donc pas automatiquement inutilisable. On ne jette jamais un produit sur-le-champ après une excursion de température : la décision suit la monographie du produit et revient au pharmacien.",
            "On vérifie aussi l'état des emballages : une boîte écrasée, un sceau brisé ou un produit dont l'emballage est mouillé se met de côté et se signale, il ne se range pas.",
          ],
          en: [
            "On receipt, compare the delivery against the order form and invoice: products, strengths, quantities, DINs. Note and report any discrepancy before shelving anything.",
            "Refrigerated products are the absolute priority: check the temperature indicator if there is one, and put them in the fridge (2 °C to 8 °C) immediately. Unopened product lives in the fridge, between 2 °C and 8 °C — and a cold-chain product is never frozen: a product that has frozen is discarded.",
            "Concrete case — insulin glargine (product monograph): unopened, it is stored in the refrigerator (2 °C to 8 °C) until its expiry date. Once in use, it remains stable for up to 28 days below 30 °C, away from direct heat and light — so a few hours at room temperature does not automatically make it unusable. Never discard a product on the spot after a temperature excursion: the decision follows the product monograph and belongs to the pharmacist.",
            "Also check packaging condition: a crushed box, a broken seal, or a wet package gets set aside and reported — not shelved.",
          ],
        },
      },
      {
        title: L("Rotation des stocks et péremptions", "Stock rotation & expiry dates"),
        diagram: "fefo",
        body: {
          fr: [
            "On range selon le principe « premier expiré, premier sorti » (PEPS/FEFO) : le produit dont la date de péremption est la plus proche va devant, pour être dispensé en premier.",
            "Les vérifications de péremption font partie de la routine : on retire les produits expirés des tablettes (ils ne doivent jamais être dispensés), on les place dans la zone prévue et on suit la procédure de retour ou de destruction.",
            "Un produit qui expire le mois prochain n'est pas « encore bon » pour une ordonnance de 90 jours : on vérifie que la quantité dispensée sera utilisée avant la date de péremption, sinon on le signale au pharmacien.",
          ],
          en: [
            "Shelve by 'first expired, first out' (FEFO): the product with the nearest expiry date goes in front, to be dispensed first.",
            "Expiry checks are routine: remove expired products from the shelves (they must never be dispensed), place them in the designated area, and follow the return or destruction procedure.",
            "A product expiring next month is not 'still good' for a 90-day prescription: check the dispensed quantity will be used before the expiry date, otherwise flag it to the pharmacist.",
          ],
        },
      },
      {
        title: L("Ruptures, prêts et commandes", "Shortages, loans & ordering"),
        body: {
          fr: [
            "Quand un produit manque, on suit la procédure de la pharmacie : vérifier les autres succursales ou les pharmacies voisines pour un prêt de médicaments, aviser le pharmacien, et informer le patient du délai réaliste.",
            "Les ruptures de stock chez les grossistes sont fréquentes : on note les produits en rupture, les dates de retour prévues et les alternatives identifiées par le pharmacien. Une bonne tenue des listes de commande évite les urgences.",
            "Les prêts entre pharmacies se documentent : produit, quantité, pharmacie prêteuse, date. Un prêt non documenté devient une erreur d'inventaire des deux côtés.",
          ],
          en: [
            "When a product is out of stock, follow the pharmacy's procedure: check other locations or neighbouring pharmacies for a medication loan, notify the pharmacist, and give the patient a realistic timeline.",
            "Wholesaler shortages are common: track back-ordered products, expected return dates, and pharmacist-identified alternatives. Well-kept order lists prevent emergencies.",
            "Inter-pharmacy loans are documented: product, quantity, lending pharmacy, date. An undocumented loan becomes an inventory error on both sides.",
          ],
        },
      },
      {
        title: L("Les rappels de produits", "Product recalls"),
        body: {
          fr: [
            "Un rappel peut venir du fabricant, de Santé Canada ou du grossiste : un lot précis est retiré pour un défaut de qualité ou de sécurité. La première étape est toujours la même : mettre le lot en quarantaine, séparé du stock vendable, clairement identifié.",
            "On vérifie ensuite les tablettes, la réserve et les commandes en attente pour le numéro de lot visé. Les produits déjà dispensés relèvent du pharmacien, qui décide comment joindre les patients concernés.",
            "Chaque étape se documente : lots trouvés, quantités, retour au fournisseur. Un rappel « à peu près fait » est un rappel raté — les numéros de lot sont exacts ou ne le sont pas.",
          ],
          en: [
            "A recall can come from the manufacturer, Health Canada, or the wholesaler: a specific lot is withdrawn for a quality or safety defect. The first step is always the same: quarantine the lot, separated from sellable stock and clearly identified.",
            "Then check the shelves, the back stock, and pending orders for the targeted lot number. Products already dispensed are the pharmacist's responsibility — they decide how to contact affected patients.",
            "Document every step: lots found, quantities, return to supplier. A recall done 'more or less' is a failed recall — lot numbers are exact or they aren't.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "spot",
        scenario: L(
          "Commande au grossiste : 12 unités d'insuline glargine. La facture en indique 12. Vous ouvrez la boîte et vous en comptez 10. Voici le bordereau de réception que vous venez de remplir.",
          "Wholesaler order: 12 units of insulin glargine. The invoice shows 12. You open the box and count 10. Here is the receiving slip you just filled out.",
        ),
        q: L("Touchez la ligne du bordereau qui est fausse.", "Tap the receiving-slip line that is wrong."),
        visual: {
          type: "card",
          heading: L("Bordereau de réception", "Receiving slip"),
          rows: [
            { label: L("Produit", "Product"), value: "Insuline glargine" },
            { label: L("Quantité facturée", "Invoiced quantity"), value: "12" },
            { label: L("Quantité comptée", "Counted quantity"), value: "12" },
            { label: L("Indicateur de température", "Temperature indicator"), value: "OK" },
            { label: L("Date de péremption", "Expiry date"), value: "2027-06" },
          ],
        },
        options: {
          fr: ["Produit", "Quantité facturée", "Quantité comptée", "Indicateur de température", "Date de péremption"],
          en: ["Product", "Invoiced quantity", "Counted quantity", "Temperature indicator", "Expiry date"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "La livraison du matin contient, dans le même envoi : des vitamines, des pansements, et deux boîtes d'insuline dans un contenant isotherme avec blocs réfrigérants.",
          "The morning delivery contains, in the same shipment: vitamins, bandages, and two boxes of insulin in an insulated container with ice packs.",
        ),
        q: L("Qu'est-ce qui se range en tout premier, avant tout le reste ?", "What gets put away first, before everything else?"),
        options: {
          fr: [
            "L'insuline, au réfrigérateur entre 2 °C et 8 °C",
            "Les vitamines, par ordre alphabétique",
            "Les pansements, ils prennent le plus de place",
            "Rien : on signe d'abord tous les documents",
          ],
          en: [
            "The insulin, into the fridge between 2 °C and 8 °C",
            "The vitamins, alphabetically",
            "The bandages — they take the most space",
            "Nothing: sign all the paperwork first",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous rangez une nouvelle caisse de Pantoprazole 40 mg. Sur la tablette, les boîtes déjà présentes expirent en 2027-11; les nouvelles expirent en 2027-03.",
          "You're shelving a new case of Pantoprazole 40 mg. The boxes already on the shelf expire 2027-11; the new ones expire 2027-03.",
        ),
        q: L("Comment rangez-vous les nouvelles boîtes ?", "How do you shelve the new boxes?"),
        options: {
          fr: [
            "Derrière les anciennes, la tablette reste dans l'ordre d'arrivée",
            "Devant les anciennes : elles expirent plus tôt (PEPS/FEFO)",
            "Sur une autre tablette pour ne pas mélanger les lots",
            "Peu importe, la différence n'est que de quelques mois",
          ],
          en: [
            "Behind the old ones — the shelf stays in arrival order",
            "In front of the old ones: they expire sooner (FEFO)",
            "On a different shelf so lots don't mix",
            "It doesn't matter — it's only a few months' difference",
          ],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "15 h 10. Le livreur attend votre signature, le téléphone sonne, deux patients sont au comptoir — et la boîte ouverte devant vous contient les insulines de la commande.",
          "3:10 p.m. The driver is waiting for your signature, the phone is ringing, two patients are at the counter — and the open box in front of you holds the order's insulin.",
        ),
        q: L("Votre premier geste ?", "Your first move?"),
        options: {
          fr: [
            "Signer vite et finir de déballer la boîte au complet",
            "Mettre les insulines au réfrigérateur tout de suite, puis signer",
            "Fermer la boîte et la mettre de côté jusqu'à votre pause",
            "Répondre au téléphone d'abord, c'est peut-être un médecin",
          ],
          en: [
            "Sign quickly and finish unpacking the whole box",
            "Put the insulin in the fridge right away, then sign",
            "Close the box and set it aside until your break",
            "Answer the phone first — it might be a doctor",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Pendant la vérification mensuelle des péremptions, vous trouvez, bien rangée sur une tablette du laboratoire, une bouteille expirée depuis le mois dernier.",
          "During the monthly expiry check, you find, neatly shelved in the dispensary, a bottle that expired last month.",
        ),
        q: L("Quelle est la séquence correcte ?", "What is the correct sequence?"),
        options: {
          fr: [
            "La laisser : la vérification est mensuelle, quelqu'un s'en occupera",
            "La dispenser en priorité pour ne pas la perdre",
            "La retirer immédiatement, la placer dans la zone prévue et suivre la procédure de retour/destruction",
            "Corriger la date au marqueur pour éviter le gaspillage",
          ],
          en: [
            "Leave it: checks are monthly, someone will handle it",
            "Dispense it first so it isn't wasted",
            "Remove it immediately, place it in the designated area, and follow the return/destruction procedure",
            "Correct the date with a marker to avoid waste",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Le grossiste confirme : le médicament de Mme Aubry est en rupture pour au moins trois semaines. Elle en prend chaque jour et il lui en reste pour quatre jours.",
          "The wholesaler confirms: Mrs. Aubry's medication is on backorder for at least three weeks. She takes it daily and has four days left.",
        ),
        q: L("Quelle est la bonne séquence ?", "What is the right sequence?"),
        options: {
          fr: [
            "Lui dire de revenir dans trois semaines",
            "Aviser le pharmacien, explorer les prêts entre pharmacies et les alternatives, et informer la patiente du plan et du délai",
            "Lui suggérer un médicament semblable en vente libre",
            "Commander le double dès le retour en stock, sans rien dire",
          ],
          en: [
            "Tell her to come back in three weeks",
            "Notify the pharmacist, explore inter-pharmacy loans and alternatives, and inform the patient of the plan and timeline",
            "Suggest a similar over-the-counter medication",
            "Order double when it's back in stock, without saying anything",
          ],
        },
      },
    ],
  },
  {
    id: "substances",
    minutes: 17,
    area: "procedures",
    cover: "safe",
    title: L("Substances contrôlées et registres", "Controlled substances & registers"),
    summary: L(
      "Stupéfiants et drogues contrôlées : registre, double décompte, rangement sécurisé et écarts à signaler.",
      "Narcotics and controlled drugs: the register, double counts, secure storage, and reporting discrepancies.",
    ),
    lessons: [
      {
        title: L("Pourquoi un registre séparé", "Why a separate register"),
        body: {
          fr: [
            "Les stupéfiants et les drogues contrôlées sont encadrés par la loi fédérale : chaque entrée et chaque sortie doit être tracée dans un registre — produit, quantité, date, ordonnance associée et solde restant.",
            "Le registre doit toujours balancer : le solde inscrit doit correspondre exactement au stock physique. C'est ce qui permet de détecter rapidement une erreur, une perte ou un détournement.",
            "Le registre se tient au moment de la transaction, jamais « à la fin du quart de mémoire ». Une écriture différée est une écriture approximative, et l'approximatif n'existe pas pour les substances contrôlées.",
          ],
          en: [
            "Narcotics and controlled drugs are regulated under federal law: every receipt and every dispense must be traced in a register — product, quantity, date, linked prescription, and remaining balance.",
            "The register must always balance: the recorded balance must match the physical stock exactly. That's what makes errors, losses, or diversion detectable quickly.",
            "The register is kept at the moment of the transaction, never 'at the end of the shift from memory'. A delayed entry is an approximate entry, and approximate doesn't exist for controlled substances.",
          ],
        },
      },
      {
        title: L("Le double décompte", "The double count"),
        body: {
          fr: [
            "Chaque fois qu'on manipule un produit contrôlé — réception, préparation, retour — on fait un double décompte : on compte la quantité manipulée et le solde restant, et on compare au registre avant de terminer.",
            "Selon la politique de la pharmacie, un deuxième membre du personnel peut devoir confirmer le compte. Les produits contrôlés sont rangés dans un endroit sécurisé, à accès restreint — jamais sur les tablettes ouvertes.",
            "L'arithmétique du registre se vérifie ligne par ligne : solde précédent + entrées − sorties = solde actuel. Un solde « qui a l'air plausible » n'est pas un solde vérifié.",
          ],
          en: [
            "Every time a controlled product is handled — receiving, preparing, returning — do a double count: count the quantity handled and the remaining balance, and compare against the register before finishing.",
            "Depending on pharmacy policy, a second staff member may need to confirm the count. Controlled products are stored in a secure, restricted-access location — never on open shelves.",
            "Register arithmetic is checked line by line: previous balance + receipts − dispenses = current balance. A balance that 'looks plausible' is not a verified balance.",
          ],
        },
      },
      {
        title: L("Écarts, pertes et vols", "Discrepancies, losses & theft"),
        body: {
          fr: [
            "Si le compte physique ne correspond pas au registre, on ne « corrige » jamais le registre soi-même : on recompte, on vérifie les transactions récentes, et on avise le pharmacien immédiatement. L'écart et sa résolution sont documentés.",
            "La plupart des écarts sont des erreurs honnêtes : une sortie non inscrite, un retour rangé au mauvais endroit, une erreur d'arithmétique. C'est le signalement rapide qui permet de les retrouver.",
            "Les pertes et les vols de substances contrôlées doivent être déclarés aux autorités selon les délais prévus par Santé Canada. La rapidité du signalement — dès la découverte — est essentielle.",
          ],
          en: [
            "If the physical count doesn't match the register, never 'fix' the register yourself: recount, check recent transactions, and notify the pharmacist immediately. The discrepancy and its resolution are documented.",
            "Most discrepancies are honest errors: an unrecorded dispense, a return shelved in the wrong place, an arithmetic slip. Prompt reporting is what makes them findable.",
            "Losses and thefts of controlled substances must be reported to the authorities within the timelines set by Health Canada. Reporting promptly — as soon as it's discovered — is essential.",
          ],
        },
      },
      {
        title: L(
          "La remise d'un stupéfiant : identité et signature",
          "Handing over a narcotic: ID and signature",
        ),
        body: {
          fr: [
            "La remise d'une substance contrôlée suit des exigences supplémentaires selon la politique de la pharmacie et la réglementation : vérification de l'identité de la personne qui passe prendre le médicament, et signature au registre de remise lorsque requis.",
            "Si une autre personne que le patient se présente — conjoint, parent, proche aidant — on suit la procédure établie et, au moindre doute, on réfère au pharmacien avant de remettre le produit.",
            "Le produit préparé ne « traîne » jamais au comptoir en attendant le patient : il reste dans la zone sécurisée jusqu'au moment de la remise.",
          ],
          en: [
            "Handing over a controlled substance follows additional requirements under pharmacy policy and regulation: verifying the identity of the person picking it up, and a signature in the pick-up register when required.",
            "If someone other than the patient shows up — spouse, parent, caregiver — follow the established procedure and, at the slightest doubt, refer to the pharmacist before handing over the product.",
            "A prepared controlled product never sits out at the counter waiting for the patient: it stays in the secure area until the moment of hand-over.",
          ],
        },
      },
      {
        title: L(
          "Destruction et retours des stupéfiants",
          "Destroying and returning narcotics",
        ),
        body: {
          fr: [
            "Un stupéfiant expiré, endommagé ou rapporté par un patient ne se jette jamais à la poubelle ordinaire et ne retourne jamais sur la tablette. Il est mis de côté dans la zone sécurisée, clairement identifié, en attendant la procédure de destruction ou de retour autorisée — et son sort est inscrit au registre.",
            "La destruction suit la procédure écrite de la pharmacie et les exigences de Santé Canada : elle se fait sous la responsabilité du pharmacien, en présence d'un témoin autorisé, et chaque destruction est documentée (produit, quantité, date, signatures). On ne détruit jamais seul, jamais « entre deux patients ».",
            "Les retours de patients suivent la même rigueur : un médicament rapporté n'est jamais redisponible à la vente — il est identifié, isolé et détruit selon la procédure. Les retours au fournisseur (produits non utilisés, jamais sortis de la pharmacie) se documentent au registre comme toute autre sortie, avec le numéro d'autorisation de retour s'il y en a un.",
          ],
          en: [
            "An expired, damaged, or patient-returned narcotic is never thrown in the regular garbage and never goes back on the shelf. It is set aside in the secure area, clearly identified, pending the authorized destruction or return procedure — and its fate is recorded in the register.",
            "Destruction follows the pharmacy's written procedure and Health Canada requirements: it is done under the pharmacist's responsibility, in the presence of an authorized witness, and every destruction is documented (product, quantity, date, signatures). Never destroy alone, never 'between two patients'.",
            "Patient returns follow the same rigour: a returned medication is never re-dispensable — it is identified, isolated, and destroyed per procedure. Supplier returns (unused products that never left the pharmacy) are documented in the register like any other outgoing entry, with the return authorization number if there is one.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "spot",
        scenario: L(
          "Vous faites la vérification du registre des stupéfiants. Chaque ligne doit balancer : solde précédent + entrées − sorties = nouveau solde.",
          "You're verifying the narcotics register. Every line must balance: previous balance + receipts − dispenses = new balance.",
        ),
        q: L("Touchez la ligne dont le solde est faux.", "Tap the line whose balance is wrong."),
        visual: {
          type: "register",
          heading: L("Registre — Oxycodone 5 mg", "Register — Oxycodone 5 mg"),
          rows: [
            { time: "09:02", text: L("Réception du grossiste : +100", "Wholesaler receipt: +100"), balance: "240" },
            { time: "09:40", text: L("Ordonnance nº 4521 : −30", "Prescription #4521: −30"), balance: "210" },
            { time: "10:15", text: L("Ordonnance nº 4522 : −20", "Prescription #4522: −20"), balance: "195" },
            { time: "11:03", text: L("Ordonnance nº 4523 : −10", "Prescription #4523: −10"), balance: "185" },
          ],
        },
        options: {
          fr: ["Ligne 09:02 — Réception", "Ligne 09:40 — Ordonnance nº 4521", "Ligne 10:15 — Ordonnance nº 4522", "Ligne 11:03 — Ordonnance nº 4523"],
          en: ["09:02 line — Receipt", "09:40 line — Prescription #4521", "10:15 line — Prescription #4522", "11:03 line — Prescription #4523"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous venez de préparer une ordonnance d'Hydromorphone et de l'inscrire au registre. Le patient passe la chercher dans une heure.",
          "You've just prepared a Hydromorphone prescription and recorded it in the register. The patient is picking it up in an hour.",
        ),
        q: L("Que reste-t-il à vérifier avant de ranger le produit ?", "What remains to verify before putting the product away?"),
        options: {
          fr: [
            "Que le solde du registre correspond au stock physique que vous venez de recompter",
            "Que le patient a bien une assurance privée",
            "Que l'étiquette est imprimée en double exemplaire",
            "Rien : l'inscription au registre suffit",
          ],
          en: [
            "That the register balance matches the physical stock you just recounted",
            "That the patient has private insurance",
            "That the label was printed in duplicate",
            "Nothing: the register entry is enough",
          ],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Fin de quart dans 10 minutes. Votre décompte de fermeture d'un stupéfiant donne 10 comprimés de moins que le solde du registre. Le pharmacien est en consultation avec un patient.",
          "Ten minutes left in your shift. Your closing count of a narcotic comes up 10 tablets short of the register balance. The pharmacist is in a consultation with a patient.",
        ),
        q: L("Que faites-vous, dans l'ordre ?", "What do you do, in order?"),
        options: {
          fr: [
            "Ajuster le registre de −10 pour qu'il balance, et partir à l'heure",
            "Recompter, vérifier les transactions récentes, puis aviser le pharmacien dès qu'il se libère — avant de partir",
            "Laisser un mot sur le registre pour l'équipe du matin",
            "Prendre 10 comprimés d'une autre concentration pour compenser",
          ],
          en: [
            "Adjust the register by −10 so it balances, and leave on time",
            "Recount, check recent transactions, then notify the pharmacist as soon as they're free — before leaving",
            "Leave a note on the register for the morning team",
            "Take 10 tablets from another strength to make it up",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Une nouvelle employée range la livraison et place les boîtes d'Oxycodone sur la tablette ouverte, par ordre alphabétique avec les autres analgésiques, « pour les trouver vite ».",
          "A new employee is shelving the delivery and puts the Oxycodone boxes on the open shelf, alphabetically with the other analgesics, 'so they're easy to find'.",
        ),
        q: L("Quelle est votre intervention ?", "What is your intervention?"),
        options: {
          fr: [
            "La laisser faire : l'ordre alphabétique est effectivement plus rapide",
            "Les déplacer dans le lieu sécurisé à accès restreint et lui expliquer la règle",
            "Ajouter une étiquette « attention » sur la tablette ouverte",
            "Les mettre au réfrigérateur à la place",
          ],
          en: [
            "Let her: alphabetical order really is faster",
            "Move them to the secure, restricted-access location and explain the rule to her",
            "Add a 'caution' label to the open shelf",
            "Put them in the fridge instead",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Le pharmacien vous demande de préparer l'audit du registre du mois. Il veut pouvoir retracer chaque comprimé d'un produit contrôlé.",
          "The pharmacist asks you to prepare the month's register audit. They want to be able to trace every tablet of a controlled product.",
        ),
        q: L("Que doit contenir le registre pour chaque transaction ?", "What must the register show for each transaction?"),
        options: {
          fr: [
            "La date et les initiales de l'employé seulement",
            "Le nom du livreur et l'heure de la livraison",
            "Produit, quantité, date, ordonnance associée et solde restant",
            "Le prix de vente et le mode de paiement",
          ],
          en: [
            "The date and the employee's initials only",
            "The delivery driver's name and delivery time",
            "Product, quantity, date, linked prescription, and remaining balance",
            "The selling price and payment method",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "En fermant, vous constatez qu'un flacon de stupéfiant a disparu du lieu sécurisé. Les décomptes de la journée balançaient à midi.",
          "At closing, you find that a bottle of a narcotic is missing from the secure location. The day's counts balanced at noon.",
        ),
        q: L("Quelle affirmation est vraie ?", "Which statement is true?"),
        options: {
          fr: [
            "On attend demain : le flacon réapparaîtra peut-être au rangement",
            "La perte doit être signalée immédiatement au pharmacien et déclarée aux autorités selon les délais de Santé Canada",
            "On remplace le flacon par une nouvelle commande sans documenter",
            "Seul l'inventaire annuel a une valeur officielle",
          ],
          en: [
            "Wait until tomorrow: the bottle may turn up during tidying",
            "The loss must be reported to the pharmacist immediately and declared to the authorities per Health Canada timelines",
            "Replace the bottle with a new order without documenting",
            "Only the annual inventory has official standing",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Un patient rapporte un flacon d'Oxycodone à moitié utilisé : il a changé de traitement. Le flacon est en bon état et il reste 18 comprimés.",
          "A patient returns a half-used bottle of Oxycodone: his treatment changed. The bottle is in good condition and 18 tablets remain.",
        ),
        q: L("Que devient ce produit ?", "What happens to this product?"),
        options: {
          fr: [
            "Il retourne au stock : les comprimés sont intacts",
            "Il est identifié, isolé dans la zone sécurisée et détruit selon la procédure documentée — jamais redispensé",
            "Il est jeté à la poubelle ordinaire, devant le patient",
            "Il est donné au prochain patient qui a la même ordonnance",
          ],
          en: [
            "It goes back into stock: the tablets are intact",
            "It is identified, isolated in the secure area, and destroyed under the documented procedure — never re-dispensed",
            "It is thrown into the regular garbage, in front of the patient",
            "It is given to the next patient with the same prescription",
          ],
        },
      },
    ],
  },
  {
    id: "confidentialite",
    minutes: 14,
    area: "procedures",
    cover: "shield",
    title: L("Confidentialité et sécurité des patients", "Patient confidentiality & safety"),
    summary: L(
      "Protéger les renseignements de santé, prévenir les erreurs et savoir réagir quand quelque chose cloche.",
      "Protect health information, prevent errors, and know what to do when something goes wrong.",
    ),
    lessons: [
      {
        title: L("Les renseignements de santé sont confidentiels", "Health information is confidential"),
        body: {
          fr: [
            "Tout ce qui touche un patient — ses médicaments, ses conditions, même le simple fait qu'il soit client de la pharmacie — est confidentiel. Au Québec, les renseignements de santé sont protégés par la loi, et l'accès au dossier est réservé aux personnes qui en ont besoin pour leur travail.",
            "Concrètement : on ne discute jamais d'un patient dans un lieu public, on ne confirme pas à un tiers (conjoint, parent, ami) les médicaments d'un patient sans son consentement, et on verrouille son écran dès qu'on quitte le poste.",
            "Le comptoir est un lieu semi-public : quand une conversation devient personnelle, on baisse la voix, on s'éloigne de la file ou on propose la salle de consultation. La confidentialité, c'est aussi une question d'espace.",
          ],
          en: [
            "Everything about a patient — their medications, their conditions, even the fact that they're a pharmacy customer — is confidential. In Québec, health information is protected by law, and file access is limited to those who need it for their work.",
            "In practice: never discuss a patient in a public place, never confirm a patient's medications to a third party (spouse, parent, friend) without their consent, and lock your screen whenever you leave the workstation.",
            "The counter is a semi-public place: when a conversation turns personal, lower your voice, step away from the line, or offer the consultation room. Confidentiality is also about physical space.",
          ],
        },
      },
      {
        title: L("Prévenir les erreurs : produits qui se ressemblent", "Preventing errors: look-alike products"),
        body: {
          fr: [
            "Plusieurs erreurs viennent de produits aux noms ou aux emballages semblables (look-alike / sound-alike) : hydralazine et hydroxyzine, ou le même produit en 10 mg et en 100 mg dans des boîtes presque identiques. Les réflexes qui protègent : lire l'étiquette au complet trois fois — en prenant le produit, avant le décompte, et en le rangeant.",
            "On sépare physiquement les produits à risque sur les tablettes quand la pharmacie le prévoit, et on signale tout produit mal rangé dès qu'on le voit : le prochain décompte pourrait être le vôtre.",
            "Le même réflexe s'applique aux patients qui se ressemblent par le nom : lire, comparer, vérifier — jamais « reconnaître » un produit ou un dossier d'un coup d'œil.",
          ],
          en: [
            "Many errors come from products with similar names or packaging (look-alike / sound-alike): hydralazine and hydroxyzine, or the same product in 10 mg and 100 mg in near-identical boxes. The protective habits: read the full label three times — when picking the product, before counting, and when putting it back.",
            "Physically separate high-risk products on the shelves where the pharmacy does so, and report any mis-shelved product as soon as you see it: the next count could be yours.",
            "The same reflex applies to patients with similar names: read, compare, verify — never 'recognize' a product or a file at a glance.",
          ],
        },
      },
      {
        title: L("Quand une erreur se produit", "When an error happens"),
        body: {
          fr: [
            "Une erreur détectée avant la remise au patient se corrige et se signale au pharmacien. Une erreur qui s'est rendue au patient doit être déclarée immédiatement au pharmacien — jamais cachée. La sécurité du patient passe avant tout.",
            "Les pharmacies tiennent un registre des incidents et accidents : déclarer, c'est ce qui permet d'identifier les causes (interruption, produit mal rangé, surcharge) et d'éviter que l'erreur se répète.",
            "Personne ne vous reprochera une erreur déclarée et analysée. Ce qui est reprochable — et dangereux — c'est l'erreur tue. La culture de déclaration est un outil de sécurité, pas un outil de discipline.",
          ],
          en: [
            "An error caught before hand-over is corrected and reported to the pharmacist. An error that reached the patient must be declared to the pharmacist immediately — never hidden. Patient safety comes first.",
            "Pharmacies keep an incident and accident register: reporting is what identifies causes (interruptions, mis-shelved products, overload) and prevents repeats.",
            "Nobody will blame you for an error that is reported and analyzed. What is blameworthy — and dangerous — is the hidden error. A reporting culture is a safety tool, not a discipline tool.",
          ],
        },
      },
      {
        title: L(
          "Accès aux dossiers : seulement pour le travail",
          "File access: for work purposes only",
        ),
        body: {
          fr: [
            "Votre accès au système vous est confié pour servir les patients dont vous vous occupez. Consulter le dossier d'un proche, d'un voisin, d'une connaissance « juste pour vérifier » — même sans rien modifier — est une faute de confidentialité grave, et les systèmes conservent la trace des consultations.",
            "Le Dossier santé Québec (DSQ) obéit à la même règle : on y accède dans le cadre de ses fonctions, pour le patient devant soi, jamais par curiosité.",
            "Si un proche vous demande de regarder son dossier « parce que vous travaillez là », la réponse est de le diriger vers le pharmacien ou vers les canaux officiels d'accès à son dossier.",
          ],
          en: [
            "Your system access is entrusted to you to serve the patients you're caring for. Opening the file of a relative, a neighbour, an acquaintance 'just to check' — even without changing anything — is a serious confidentiality breach, and systems keep an audit trail of file views.",
            "The Québec Health Record (DSQ) follows the same rule: access it in the course of your duties, for the patient in front of you, never out of curiosity.",
            "If a relative asks you to look at their file 'because you work there', the answer is to direct them to the pharmacist or to the official channels for accessing their record.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Un homme se présente au comptoir, sympathique et pressé. Sa conjointe est une patiente régulière de la pharmacie.",
          "A man comes to the counter, friendly and in a hurry. His wife is a regular patient of the pharmacy.",
        ),
        q: L("Que répondez-vous ?", "What do you say?"),
        visual: {
          type: "scene",
          patient: L(
            "« Ma femme prend tellement de pilules… dites-moi donc ce qu'elle prend, je veux l'aider à s'organiser. »",
            "\"My wife takes so many pills… just tell me what she's on, I want to help her get organized.\"",
          ),
          context: L("Il n'a pas d'autorisation écrite de sa conjointe.", "He has no written authorization from his wife."),
        },
        options: {
          fr: [
            "Lui donner la liste : c'est son conjoint et son intention est bonne",
            "Refuser poliment et référer au pharmacien : ces renseignements sont confidentiels sans le consentement de la patiente",
            "Lui montrer l'écran du dossier, juste un instant",
            "Lui nommer seulement les médicaments « pas graves »",
          ],
          en: [
            "Give him the list: he's her spouse and his intentions are good",
            "Decline politely and refer to the pharmacist: the information is confidential without the patient's consent",
            "Show him the file screen, just for a second",
            "Name only the 'not serious' medications",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Votre poste affiche le dossier complet d'un patient. Vous devez aller chercher un produit en arrière-boutique, « juste une minute ».",
          "Your workstation shows a patient's complete file. You need to fetch a product from the back, 'just for a minute'.",
        ),
        q: L("Que faites-vous de votre écran ?", "What do you do with your screen?"),
        options: {
          fr: [
            "Vous le laissez ouvert, vous revenez tout de suite",
            "Vous le verrouillez avant de partir",
            "Vous fermez seulement le dossier du patient",
            "Vous baissez la luminosité au minimum",
          ],
          en: [
            "Leave it open — you'll be right back",
            "Lock it before leaving",
            "Just close the patient's file",
            "Turn the brightness all the way down",
          ],
        },
      },
      {
        kind: "spot",
        scenario: L(
          "Deux patientes attendent : Aline Côté, née en 1962, et Aline Côté, née en 1989. Mme Côté (1962) passe au comptoir et on lui tend le sac portant cette étiquette.",
          "Two patients are waiting: Aline Côté, born in 1962, and Aline Côté, born in 1989. Mrs. Côté (1962) comes to the counter and is handed the bag bearing this label.",
        ),
        q: L(
          "Touchez la ligne qui vous dit que ce n'est pas son sac.",
          "Tap the line that tells you this is not her bag.",
        ),
        visual: {
          type: "card",
          heading: L("Étiquette du sac", "Bag label"),
          rows: [
            { label: L("Patiente", "Patient"), value: "Aline Côté" },
            { label: L("Date de naissance", "Date of birth"), value: "1989-07-21" },
            { label: L("Médicament", "Medication"), value: "Losartan 50 mg" },
            { label: L("Quantité", "Quantity"), value: "30" },
          ],
        },
        options: {
          fr: ["Patiente", "Date de naissance", "Médicament", "Quantité"],
          en: ["Patient", "Date of birth", "Medication", "Quantity"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Le patient est parti depuis dix minutes quand vous réalisez : son sac contenait 20 comprimés au lieu des 30 prescrits.",
          "The patient left ten minutes ago when you realize: their bag contained 20 tablets instead of the prescribed 30.",
        ),
        q: L("Quelle est votre première action ?", "What is your first action?"),
        options: {
          fr: [
            "Attendre : il s'en apercevra et reviendra",
            "Le noter pour l'inventaire de fin de mois",
            "Aviser le pharmacien immédiatement pour qu'on joigne le patient",
            "Préparer 10 comprimés et les laisser à la caisse au cas où",
          ],
          en: [
            "Wait: they'll notice and come back",
            "Note it for the month-end inventory",
            "Notify the pharmacist immediately so the patient can be contacted",
            "Prepare 10 tablets and leave them at the cash just in case",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous préparez une ordonnance d'Hydroxyzine. Sur la tablette, juste à côté, se trouve l'Hydralazine — boîtes presque identiques, noms presque identiques.",
          "You're preparing a Hydroxyzine prescription. On the shelf, right beside it, sits Hydralazine — near-identical boxes, near-identical names.",
        ),
        q: L("Quel réflexe vous protège de l'erreur ?", "Which habit protects you from the error?"),
        options: {
          fr: [
            "Aller vite : vous connaissez la tablette par cœur",
            "Lire l'étiquette au complet trois fois : en prenant le produit, avant le décompte, en le rangeant",
            "Vous fier à la couleur de la boîte",
            "Demander à un collègue de deviner lequel est le bon",
          ],
          en: [
            "Go fast: you know the shelf by heart",
            "Read the full label three times: when picking it, before counting, and when putting it back",
            "Go by the colour of the box",
            "Ask a colleague to guess which one is right",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Lors d'une réunion d'équipe, le pharmacien présente le registre des incidents du mois : trois erreurs de quantité, toutes déclarées, toutes liées aux interruptions pendant le décompte.",
          "At a team meeting, the pharmacist presents the month's incident register: three quantity errors, all reported, all linked to interruptions during counting.",
        ),
        q: L("À quoi sert ce registre, fondamentalement ?", "What is this register fundamentally for?"),
        options: {
          fr: [
            "À identifier les employés à surveiller",
            "À identifier les causes des erreurs pour corriger le système et éviter qu'elles se répètent",
            "À justifier les prix facturés à la RAMQ",
            "À documenter les heures supplémentaires",
          ],
          en: [
            "Identifying employees to watch",
            "Identifying the causes of errors to fix the system and prevent repeats",
            "Justifying prices billed to the RAMQ",
            "Documenting overtime hours",
          ],
        },
      },
    ],
  },
  {
    id: "service",
    minutes: 15,
    area: "medicaments",
    cover: "service",
    title: L("Service à la clientèle et piluliers", "Customer service & pill organizers"),
    summary: L(
      "Remise des médicaments, préparation de piluliers et communication claire avec les patients.",
      "Handing over medications, preparing pill organizers, and communicating clearly with patients.",
    ),
    lessons: [
      {
        title: L("La remise : bonne personne, bon dossier", "Hand-over: right person, right file"),
        body: {
          fr: [
            "À la remise, on reconfirme les deux identifiants (nom, date de naissance) avant de remettre le sac — surtout quand plusieurs patients attendent ou que les noms se ressemblent.",
            "Si le patient a des questions sur son traitement, ou si c'est un nouveau médicament, on l'invite à parler au pharmacien avant de partir. On ne résume jamais soi-même les conseils du pharmacien.",
            "On remet le sac fermé, sans jamais commenter son contenu à voix haute devant la file : le nom d'un médicament prononcé au comptoir est une information de santé divulguée.",
          ],
          en: [
            "At hand-over, reconfirm the two identifiers (name, date of birth) before handing over the bag — especially when several patients are waiting or names sound alike.",
            "If the patient has questions about their treatment, or it's a new medication, invite them to speak with the pharmacist before leaving. Never summarize the pharmacist's counselling yourself.",
            "Hand over the bag closed, and never comment on its contents out loud in front of the line: a medication name spoken at the counter is health information disclosed.",
          ],
        },
      },
      {
        title: L("Préparer un pilulier (Dispill et autres)", "Preparing a pill organizer (Dispill and others)"),
        body: {
          fr: [
            "Le pilulier regroupe les médicaments du patient par moment de prise (matin, midi, soir, coucher) pour une semaine. La préparation suit la liste à jour du dossier : chaque alvéole est remplie et vérifiée une à une, sans interruption.",
            "Les médicaments qui ne vont pas en pilulier — à prendre au besoin, sensibles à l'humidité, demi-comprimés instables — restent dans leur contenant d'origine et sont signalés sur la liste. Toute modification d'ordonnance en cours de semaine doit être validée par le pharmacien avant de refaire le pilulier.",
            "Le pilulier se prépare à partir de la liste, jamais de mémoire ni à partir du pilulier de la semaine précédente : les traitements changent, et copier l'ancien pilulier copie aussi ses erreurs.",
          ],
          en: [
            "A pill organizer groups the patient's medications by time of day (morning, noon, evening, bedtime) for one week. Preparation follows the current file list: each cell is filled and checked one by one, without interruption.",
            "Medications that don't go in an organizer — as-needed drugs, moisture-sensitive products, unstable half-tablets — stay in their original container and are flagged on the list. Any mid-week prescription change must be validated by the pharmacist before the organizer is redone.",
            "An organizer is prepared from the list — never from memory or from the previous week's organizer: treatments change, and copying the old organizer copies its errors too.",
          ],
        },
      },
      {
        title: L("Communiquer les délais et les renouvellements", "Communicating wait times & renewals"),
        body: {
          fr: [
            "On annonce un délai réaliste et on le respecte — ou on prévient avant qu'il expire. Un patient informé attend mieux qu'un patient laissé sans nouvelles.",
            "Pour un renouvellement sans ordonnance valide restante, on ne promet rien : on explique qu'une demande sera envoyée au prescripteur ou que le pharmacien évaluera ce qu'il peut faire selon la situation, et on donne un délai pour la réponse.",
            "Au téléphone comme au comptoir, on termine chaque échange par un résumé : ce qui est prêt, ce qui est en attente, et quand le patient aura des nouvelles. La plupart des frustrations naissent d'une attente non expliquée, pas de l'attente elle-même.",
          ],
          en: [
            "Give a realistic wait time and keep it — or update the patient before it expires. An informed patient waits better than one left in the dark.",
            "For a renewal with no refills left, promise nothing: explain that a request will be sent to the prescriber or that the pharmacist will assess what's possible, and give a timeline for the answer.",
            "On the phone as at the counter, end every exchange with a summary: what's ready, what's pending, and when the patient will hear back. Most frustration comes from an unexplained wait, not the wait itself.",
          ],
        },
      },
      {
        title: L("Les situations délicates au comptoir", "Difficult moments at the counter"),
        body: {
          fr: [
            "Un patient fâché l'est rarement contre vous : il est inquiet, en douleur ou à court de médicaments. On écoute sans interrompre, on reformule son problème, puis on propose une démarche concrète. On ne hausse jamais le ton et on ne prend jamais une critique du service comme une attaque personnelle.",
            "Si la conversation touche à sa santé devant la file, on propose de s'écarter ou la salle de consultation. Si la situation dépasse le service — détresse, confusion, signes d'un problème de santé — on va chercher le pharmacien.",
            "Certaines demandes se refusent avec tact : médicament d'un autre patient, renouvellement impossible, produit contrôlé sans ordonnance valide. Un refus clair, expliqué, accompagné d'une alternative ou d'une démarche, garde la confiance du patient.",
          ],
          en: [
            "An angry patient is rarely angry at you: they're worried, in pain, or running out of medication. Listen without interrupting, restate their problem, then propose a concrete next step. Never raise your voice, and never take criticism of the service personally.",
            "If the conversation turns to their health in front of the line, offer to step aside or use the consultation room. If the situation goes beyond service — distress, confusion, signs of a health problem — get the pharmacist.",
            "Some requests must be declined tactfully: another patient's medication, an impossible renewal, a controlled product without a valid prescription. A clear, explained refusal, with an alternative or a next step, keeps the patient's trust.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "spot",
        scenario: L(
          "Liste du dossier de M. Chen : Métformine matin et soir, Losartan le matin, Atorvastatine le soir — et Acétaminophène 500 mg « au besoin seulement ». Voici la rangée du mardi de son pilulier, que vous venez de préparer.",
          "Mr. Chen's file list: Metformin morning and evening, Losartan in the morning, Atorvastatin in the evening — and Acetaminophen 500 mg 'as needed only'. Here is the Tuesday row of his pill organizer, which you just prepared.",
        ),
        q: L("Touchez l'alvéole qui contient une erreur.", "Tap the cell that contains an error."),
        visual: {
          type: "pilulier",
          heading: L("Pilulier — Mardi", "Pill organizer — Tuesday"),
          cells: [
            { moment: L("Matin", "Morning"), items: ["Métformine", "Losartan"] },
            { moment: L("Midi", "Noon"), items: [] },
            { moment: L("Soir", "Evening"), items: ["Métformine", "Atorvastatine"] },
            { moment: L("Coucher", "Bedtime"), items: ["Acétaminophène (au besoin)"] },
          ],
        },
        options: {
          fr: ["Matin", "Midi", "Soir", "Coucher"],
          en: ["Morning", "Noon", "Evening", "Bedtime"],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Mme Aubry récupère un médicament qu'elle prend pour la première fois. Le pharmacien est en consultation privée pour encore quelques minutes.",
          "Mrs. Aubry is picking up a medication she's taking for the first time. The pharmacist is in a private consultation for a few more minutes.",
        ),
        q: L("Elle vous demande : « Je prends ça comment, exactement ? » Que faites-vous ?", "She asks: 'How exactly do I take this?' What do you do?"),
        options: {
          fr: [
            "Lui lire l'étiquette et la lui expliquer vous-même, c'est écrit clairement",
            "Lui dire que tout est sur l'étiquette et la laisser partir",
            "L'inviter à attendre quelques minutes pour parler au pharmacien avant de partir",
            "Lui suggérer de chercher le mode d'emploi sur Internet",
          ],
          en: [
            "Read the label and explain it yourself — it's clearly written",
            "Tell her everything is on the label and let her leave",
            "Invite her to wait a few minutes to speak with the pharmacist before leaving",
            "Suggest she look up the instructions online",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Heure de pointe : trois patients attendent, deux s'appellent « Madame Roy ». Vous avez à la main un sac prêt, étiqueté « S. Roy ».",
          "Rush hour: three patients are waiting, two of them named 'Mrs. Roy'. You're holding a ready bag labelled 'S. Roy'.",
        ),
        q: L("Avant de remettre le sac, que reconfirmez-vous ?", "Before handing over the bag, what do you reconfirm?"),
        options: {
          fr: [
            "Son adresse de facturation",
            "Ses deux identifiants : nom complet et date de naissance",
            "Le nom de son médecin de famille",
            "Son mode de paiement",
          ],
          en: [
            "Her billing address",
            "Her two identifiers: full name and date of birth",
            "Her family doctor's name",
            "Her payment method",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous avez annoncé 15 minutes à M. Bergeron. À la 12e minute, vous constatez que sa préparation en demandera 40 : un produit doit arriver d'une autre succursale.",
          "You quoted Mr. Bergeron 15 minutes. At minute 12, you realize his preparation will take 40: a product has to come from another location.",
        ),
        q: L("Quelle est la bonne approche ?", "What's the right approach?"),
        options: {
          fr: [
            "Ne rien dire et espérer qu'il patiente",
            "Aller le prévenir du nouveau délai dès maintenant, en expliquant la raison",
            "Passer son ordonnance après toutes les autres pour ne pas bloquer la file",
            "Lui offrir de revenir la semaine prochaine",
          ],
          en: [
            "Say nothing and hope he waits",
            "Go tell him the new wait time now, explaining the reason",
            "Put his prescription after everyone else's so the line keeps moving",
            "Offer for him to come back next week",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Mme Diop arrive pour son renouvellement mensuel. Au dossier : aucun renouvellement restant. Elle a encore deux jours de médicaments.",
          "Mrs. Diop arrives for her monthly refill. On file: no refills remaining. She still has two days of medication.",
        ),
        q: L("Que pouvez-vous lui dire, exactement ?", "What exactly can you tell her?"),
        options: {
          fr: [
            "Que vous lui en donnez quand même pour cette fois, elle est une habituée",
            "Qu'une demande sera envoyée au prescripteur et que le pharmacien évaluera la situation, avec un délai de réponse précis",
            "Qu'elle doit revoir son médecin avant tout, sans exception",
            "Que son traitement est terminé",
          ],
          en: [
            "That you'll give it to her just this once — she's a regular",
            "That a request will go to the prescriber and the pharmacist will assess the situation, with a specific response timeline",
            "That she must see her doctor first, no exceptions",
            "That her treatment is over",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Mercredi, le médecin de M. Chen augmente la dose de sa Métformine. Son pilulier de la semaine (dimanche au samedi) est déjà préparé et livré lundi.",
          "On Wednesday, Mr. Chen's doctor increases his Metformin dose. His weekly pill organizer (Sunday to Saturday) was already prepared and delivered on Monday.",
        ),
        q: L("Que devient le pilulier en cours ?", "What happens to the organizer in use?"),
        options: {
          fr: [
            "Il se termine tel quel dimanche, on corrigera la semaine prochaine",
            "Le pharmacien est avisé : le pilulier doit être refait ou corrigé selon la nouvelle ordonnance avant la prochaine prise concernée",
            "On dit au patient de retirer lui-même les comprimés en trop",
            "On double la prise du jeudi pour compenser les jours à l'ancienne dose",
          ],
          en: [
            "It runs as-is until Sunday; we'll fix it next week",
            "The pharmacist is notified: the organizer must be redone or corrected per the new prescription before the next affected dose",
            "Tell the patient to remove the extra tablets himself",
            "Double Thursday's dose to make up for the days at the old dose",
          ],
        },
      },
    ],
  },
  {
    id: "preparations",
    minutes: 24,
    area: "procedures",
    cover: "preparations",
    title: L(
      "Préparations magistrales et stériles (avancé)",
      "Compounding & sterile preparation (advanced)",
    ),
    summary: L(
      "Niveau avancé : formules magistrales, calculs de préparation, technique aseptique, hotte à flux laminaire et dates limites d'utilisation.",
      "Advanced level: compounding formulas, preparation calculations, aseptic technique, the laminar-flow hood, and beyond-use dates.",
    ),
    lessons: [
      {
        title: L("La formule magistrale et la fiche de préparation", "The compounding formula & worksheet"),
        body: {
          fr: [
            "Une préparation magistrale est fabriquée à la pharmacie pour un patient précis, à partir d'une ordonnance et d'une formule : ingrédients, quantités, méthode, matériel. Avant de toucher quoi que ce soit, on lit la formule au complet et on prépare la fiche de préparation : produit, concentration finale, quantité totale, numéros de lot de chaque ingrédient, date de péremption de chacun.",
            "Chaque ingrédient se pèse ou se mesure et se vérifie deux fois : au moment de le prendre, et au moment de l'ajouter. Les ingrédients se préparent dans l'ordre de la formule, jamais « à peu près » : une magistrale n'a pas de marge d'improvisation.",
            "La fiche suit la préparation du début à la fin et est signée par la personne qui prépare, puis vérifiée par le pharmacien avant la remise. Une fiche incomplète ou remplie après coup ne vaut rien : elle se remplit au fur et à mesure, comme le registre des substances contrôlées.",
          ],
          en: [
            "A compounded preparation is made in the pharmacy for a specific patient, from a prescription and a formula: ingredients, quantities, method, equipment. Before touching anything, read the whole formula and prepare the worksheet: product, final strength, total quantity, lot number of every ingredient, each one's expiry date.",
            "Every ingredient is weighed or measured and checked twice: when picked, and when added. Ingredients are prepared in the formula's order, never 'roughly': a compound leaves no room for improvisation.",
            "The worksheet follows the preparation from start to finish and is signed by the person who prepared it, then checked by the pharmacist before hand-over. An incomplete worksheet, or one filled in afterwards, is worthless: it is filled in as you go, like the controlled-substances register.",
          ],
        },
      },
      {
        title: L("Les calculs de préparation", "Compounding calculations"),
        body: {
          fr: [
            "Le calcul de base d'une magistrale : quantité d'ingrédient = concentration visée × quantité totale. Exemple d'exercice : une crème à 2 % de 60 g demande 60 × 0,02 = 1,2 g de principe actif et 58,8 g de base. On écrit le calcul sur la fiche, on le refait à l'envers, et un deuxième regard le vérifie avant la pesée.",
            "Les dilutions suivent la même logique : C1 × V1 = C2 × V2. Une erreur de virgule dans une magistrale ne se voit pas à l'œil nu — le produit fini a l'air normal. C'est pour cela que le calcul se vérifie AVANT de préparer, pas après.",
            "Ces calculs sont des exercices de préparation : si un calcul semble contredire la formule ou l'ordonnance, on arrête et on demande au pharmacien. On ne « corrige » jamais une formule soi-même.",
          ],
          en: [
            "The basic compounding calculation: ingredient quantity = target strength × total quantity. Practice example: a 2% cream of 60 g needs 60 × 0.02 = 1.2 g of active ingredient and 58.8 g of base. Write the calculation on the worksheet, run it backwards, and have a second pair of eyes check it before weighing.",
            "Dilutions follow the same logic: C1 × V1 = C2 × V2. A misplaced decimal in a compound can't be seen with the naked eye — the finished product looks normal. That's why the calculation is checked BEFORE preparing, not after.",
            "These calculations are preparation exercises: if a calculation seems to contradict the formula or the prescription, stop and ask the pharmacist. Never 'fix' a formula yourself.",
          ],
        },
      },
      {
        title: L("Habillage et hygiène des mains (préparation stérile)", "Garbing & hand hygiene (sterile preparation)"),
        body: {
          fr: [
            "La préparation stérile commence avant la hotte : habillage complet selon la procédure (bonnet, masque, blouse, couvre-chaussures, gants stériles), dans l'ordre prévu, et hygiène des mains rigoureuse — lavage et friction jusqu'aux coudes selon le protocole de la pharmacie.",
            "L'habillage se fait dans la zone prévue, en évitant de toucher les surfaces extérieures des vêtements stériles une fois habillé. Un gant touché par une surface non stérile est un gant changé — immédiatement, sans terminer « juste ce geste ».",
            "Bijoux, vernis, ongles longs et maquillage sont incompatibles avec la zone stérile : ce sont des sources de contamination particulaire et microbienne. La règle ne négocie pas avec l'horaire.",
          ],
          en: [
            "Sterile preparation starts before the hood: full garbing per procedure (cap, mask, gown, shoe covers, sterile gloves), in the prescribed order, and rigorous hand hygiene — washing and scrubbing up to the elbows per the pharmacy's protocol.",
            "Garbing happens in the designated area, avoiding contact with the outer surfaces of sterile garments once dressed. A glove that touches a non-sterile surface is a glove that gets changed — immediately, without finishing 'just this one step'.",
            "Jewellery, nail polish, long nails and makeup are incompatible with the sterile area: they are sources of particulate and microbial contamination. The rule doesn't negotiate with the schedule.",
          ],
        },
      },
      {
        title: L("La hotte à flux laminaire et le « first air »", "The laminar-flow hood & 'first air'"),
        body: {
          fr: [
            "La hotte à flux laminaire souffle un air filtré qui protège la zone critique. Le principe du « first air » : l'air filtré doit toucher les surfaces critiques (aiguille, septum du flacon, ouverture de l'ampoule) avant toute autre chose. Un objet placé entre le filtre et la surface critique brise le first air et contamine la préparation.",
            "On travaille au moins 15 cm à l'intérieur de la hotte, avec des mouvements lents et délibérés — les gestes brusques créent des turbulences. On ne parle pas, on ne tousse pas en direction de la zone critique, et on désinfecte chaque septum à l'alcool avant la ponction, en laissant sécher.",
            "Rien ne sort de la hotte et n'y revient sans désinfection. Chaque entrée d'aiguille est un événement : on planifie la séquence complète avant de commencer, pour minimiser les manipulations.",
          ],
          en: [
            "The laminar-flow hood blows filtered air that protects the critical zone. The 'first air' principle: filtered air must reach critical surfaces (needle, vial septum, ampoule opening) before anything else. An object placed between the filter and the critical surface breaks the first air and contaminates the preparation.",
            "Work at least 15 cm inside the hood, with slow, deliberate movements — sudden gestures create turbulence. Don't talk or cough toward the critical zone, and disinfect every septum with alcohol before puncturing, letting it dry.",
            "Nothing leaves the hood and comes back in without disinfection. Every needle entry is an event: plan the full sequence before starting, to minimize manipulations.",
          ],
        },
      },
      {
        title: L("Date limite d'utilisation, étiquetage et traçabilité", "Beyond-use dates, labelling & traceability"),
        body: {
          fr: [
            "Une préparation magistrale ou stérile reçoit une date limite d'utilisation (DLU / beyond-use date) : au-delà, elle ne se dispense plus, même si chaque ingrédient, pris séparément, expire plus tard. La DLU dépend du type de préparation, de ses conditions de conservation et des normes en vigueur — elle est fixée selon la procédure et validée par le pharmacien.",
            "L'étiquette d'une préparation indique : le nom du patient, le nom et la concentration de la préparation, la quantité, la date de préparation, la DLU, les conditions de conservation et les initiales de la personne qui a préparé. Une préparation sans étiquette complète ne quitte pas le laboratoire.",
            "La traçabilité est totale : fiche de préparation, lots des ingrédients, DLU attribuée et vérification du pharmacien forment un dossier qui permet de retrouver, des mois plus tard, exactement ce qui a été fabriqué, avec quoi, et par qui.",
          ],
          en: [
            "A compounded or sterile preparation gets a beyond-use date (BUD): past it, it is no longer dispensed, even if each ingredient, taken separately, expires later. The BUD depends on the preparation type, its storage conditions and current standards — it is set per procedure and validated by the pharmacist.",
            "A preparation's label states: the patient's name, the preparation's name and strength, the quantity, the preparation date, the BUD, storage conditions, and the initials of the person who prepared it. A preparation without a complete label never leaves the lab.",
            "Traceability is total: the worksheet, ingredient lots, the assigned BUD and the pharmacist's check form a record that makes it possible, months later, to trace exactly what was made, with what, and by whom.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "spot",
        scenario: L(
          "Formule à préparer : crème magistrale à 2 %, quantité totale 60 g. Voici la fiche de préparation remplie par un collègue.",
          "Formula to prepare: 2% compounded cream, total quantity 60 g. Here is the worksheet a colleague filled out.",
        ),
        q: L("Touchez la ligne de la fiche qui contient une erreur.", "Tap the worksheet line that contains an error."),
        visual: {
          type: "card",
          heading: L("Fiche de préparation", "Compounding worksheet"),
          rows: [
            { label: L("Préparation", "Preparation"), value: "Crème magistrale 2 %" },
            { label: L("Quantité totale", "Total quantity"), value: "60 g" },
            { label: L("Principe actif (2 %)", "Active ingredient (2%)"), value: "12 g" },
            { label: L("Base", "Base"), value: "58,8 g" },
            { label: L("Date de préparation", "Preparation date"), value: "Aujourd'hui" },
          ],
        },
        options: {
          fr: ["Préparation", "Quantité totale", "Principe actif (2 %)", "Base", "Date de préparation"],
          en: ["Preparation", "Total quantity", "Active ingredient (2%)", "Base", "Preparation date"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Exercice de calcul : vous devez préparer 120 mL d'une solution à 0,5 % à partir d'un concentré à 10 %. Vous utilisez C1 × V1 = C2 × V2.",
          "Calculation exercise: you must prepare 120 mL of a 0.5% solution from a 10% concentrate. You use C1 × V1 = C2 × V2.",
        ),
        q: L("Quel volume de concentré faut-il mesurer ?", "What volume of concentrate must be measured?"),
        options: {
          fr: ["6 mL", "12 mL", "24 mL", "60 mL"],
          en: ["6 mL", "12 mL", "24 mL", "60 mL"],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Sous la hotte, en pleine préparation stérile, votre gant frôle le rebord extérieur non stérile de la hotte. La seringue est déjà remplie à moitié.",
          "Under the hood, mid sterile preparation, your glove brushes the non-sterile outer edge of the hood. The syringe is already half filled.",
        ),
        q: L("Que faites-vous ?", "What do you do?"),
        options: {
          fr: [
            "Terminer le geste en cours, puis changer de gant",
            "Arrêter, changer de gant immédiatement selon la procédure et évaluer avec le pharmacien si la préparation est compromise",
            "Désinfecter le gant à l'alcool et continuer",
            "Ignorer : le contact a été bref",
          ],
          en: [
            "Finish the current step, then change gloves",
            "Stop, change gloves immediately per procedure, and assess with the pharmacist whether the preparation is compromised",
            "Disinfect the glove with alcohol and continue",
            "Ignore it: the contact was brief",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Vous organisez votre plan de travail sous la hotte. Votre main doit passer entre le filtre HEPA et le septum du flacon pour replacer une ampoule.",
          "You're organizing your work layout under the hood. Your hand must pass between the HEPA filter and the vial septum to reposition an ampoule.",
        ),
        q: L("Pourquoi ce geste est-il un problème ?", "Why is that gesture a problem?"),
        options: {
          fr: [
            "Il brise le « first air » : l'air filtré doit atteindre la surface critique sans obstacle",
            "Il ralentit le flux d'air de façon permanente",
            "Il use le filtre HEPA plus vite",
            "Ce n'est pas un problème si le geste est rapide",
          ],
          en: [
            "It breaks the 'first air': filtered air must reach the critical surface unobstructed",
            "It permanently slows the airflow",
            "It wears out the HEPA filter faster",
            "It isn't a problem if the gesture is quick",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Une préparation stérile terminée hier porte une DLU à demain. Tous ses ingrédients, pris séparément, expirent dans 6 mois. Un patient la réclame dans 3 jours.",
          "A sterile preparation finished yesterday carries a BUD of tomorrow. All its ingredients, taken separately, expire in 6 months. A patient is asking for it in 3 days.",
        ),
        q: L("Quelle affirmation est juste ?", "Which statement is correct?"),
        options: {
          fr: [
            "Elle peut être dispensée : les ingrédients sont bons pour 6 mois",
            "Elle ne peut pas être dispensée après sa DLU : c'est la date limite de la préparation qui compte, et le pharmacien décide de la suite",
            "On peut prolonger la DLU de quelques jours si le produit a l'air normal",
            "On change l'étiquette pour une DLU plus longue",
          ],
          en: [
            "It can be dispensed: the ingredients are good for 6 months",
            "It cannot be dispensed after its BUD: the preparation's own date governs, and the pharmacist decides what happens next",
            "The BUD can be extended a few days if the product looks normal",
            "Relabel it with a longer BUD",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Trois mois plus tard, un patient signale une réaction après une préparation magistrale. Le pharmacien veut retracer exactement ce qui a été fabriqué.",
          "Three months later, a patient reports a reaction after a compounded preparation. The pharmacist wants to trace exactly what was made.",
        ),
        q: L("Quels documents permettent cette traçabilité ?", "Which records make that traceability possible?"),
        options: {
          fr: [
            "La fiche de préparation complète : ingrédients et leurs lots, quantités, DLU attribuée, signatures et vérification du pharmacien",
            "La facture du grossiste du mois",
            "La mémoire de la personne qui a préparé",
            "L'étiquette du produit fini seulement",
          ],
          en: [
            "The complete worksheet: ingredients and their lots, quantities, assigned BUD, signatures, and the pharmacist's check",
            "The wholesaler's invoice for the month",
            "The memory of the person who prepared it",
            "The finished product's label only",
          ],
        },
      },
    ],
  },
  {
    id: "ramq",
    minutes: 22,
    area: "ordonnances",
    cover: "ramq",
    title: L(
      "Facturation RAMQ et réclamations (avancé)",
      "RAMQ billing & claims (advanced)",
    ),
    summary: L(
      "Niveau avancé : le régime public d'assurance médicaments, la validation du NAM, la soumission des réclamations et la gestion des rejets.",
      "Advanced level: the public prescription drug insurance plan, NAM validation, submitting claims, and handling rejections.",
    ),
    lessons: [
      {
        title: L("Le régime public d'assurance médicaments", "The public prescription drug insurance plan"),
        body: {
          fr: [
            "Au Québec, toute personne doit être couverte par une assurance médicaments : soit le régime public administré par la RAMQ, soit un régime privé (souvent celui de l'employeur) lorsqu'elle y a accès. La pharmacie facture l'assureur du patient pour la portion couverte, et le patient paie sa participation.",
            "La participation du patient au régime public peut comprendre une prime annuelle, une franchise mensuelle et une coassurance (un pourcentage du coût), jusqu'à une contribution maximale. Les montants exacts sont fixés par la RAMQ et révisés périodiquement : on ne cite jamais un montant de mémoire au patient — on lit ce que le système affiche pour SA réclamation.",
            "Le rôle de l'ATP : vérifier la couverture au dossier, transmettre la réclamation correctement et expliquer au patient, en termes simples, ce que la réponse de l'assureur signifie — sans jamais promettre un remboursement que le système n'a pas confirmé.",
          ],
          en: [
            "In Québec, everyone must have prescription drug coverage: either the public plan administered by the RAMQ, or a private plan (often an employer's) when they have access to one. The pharmacy bills the patient's insurer for the covered portion, and the patient pays their share.",
            "The patient's share under the public plan can include an annual premium, a monthly deductible and coinsurance (a percentage of the cost), up to a maximum contribution. The exact amounts are set by the RAMQ and revised periodically: never quote an amount from memory to a patient — read what the system shows for THEIR claim.",
            "The ATP's role: verify the coverage on file, transmit the claim correctly, and explain to the patient, in plain terms, what the insurer's response means — without ever promising a reimbursement the system hasn't confirmed.",
          ],
        },
      },
      {
        title: L("Le NAM : format et validation", "The NAM: format & validation"),
        body: {
          fr: [
            "Le numéro d'assurance maladie (NAM) compte 12 caractères : 4 lettres suivies de 8 chiffres. Les lettres viennent du nom de famille et du prénom; les chiffres encodent notamment la date de naissance (année, mois — majoré de 50 pour les femmes — et jour), suivis de chiffres de séquence et de contrôle.",
            "À chaque visite, on valide le NAM contre la carte physique : nom, date de naissance, date d'expiration de la carte. Une carte expirée ou un NAM qui ne correspond pas au patient du dossier produit un rejet de réclamation — et surtout, risque de facturer le mauvais dossier.",
            "On saisit le NAM caractère par caractère à partir de la carte, jamais de mémoire, jamais à partir d'une ancienne étiquette. Une seule lettre inversée (ex. GAGM au lieu de GAMM) suffit à faire rejeter la réclamation ou à l'associer à une autre personne.",
          ],
          en: [
            "The health insurance number (NAM) has 12 characters: 4 letters followed by 8 digits. The letters come from the last name and first name; the digits encode, among other things, the date of birth (year, month — increased by 50 for women — and day), followed by sequence and check digits.",
            "At every visit, validate the NAM against the physical card: name, date of birth, card expiry date. An expired card or a NAM that doesn't match the patient on file produces a rejected claim — and worse, risks billing the wrong file.",
            "Enter the NAM character by character from the card, never from memory, never from an old label. A single swapped letter (e.g. GAGM instead of GAMM) is enough to get the claim rejected or attached to another person.",
          ],
        },
      },
      {
        title: L("Soumettre une réclamation : exactitude d'abord", "Submitting a claim: accuracy first"),
        body: {
          fr: [
            "La réclamation transmet à l'assureur : le patient (NAM), le prescripteur, le médicament (DIN), la quantité, la durée de traitement et les frais. Le système de la pharmacie soumet la demande et l'assureur répond en quelques secondes : acceptée, acceptée avec ajustement, ou rejetée.",
            "Les erreurs de saisie les plus fréquentes : quantité ou durée de traitement incohérente avec la posologie, DIN d'une autre concentration, mauvais prescripteur, date de service erronée. Chaque champ transmis se relit comme on relit une étiquette : contre la source.",
            "Une réclamation acceptée ne dispense pas de la vérification clinique du pharmacien : la facturation et la dispensation sont deux contrôles distincts. Un « payé » du système ne veut pas dire « bon produit pour le bon patient ».",
          ],
          en: [
            "The claim transmits to the insurer: the patient (NAM), the prescriber, the medication (DIN), the quantity, the days' supply, and the fees. The pharmacy system submits it and the insurer answers within seconds: accepted, accepted with adjustment, or rejected.",
            "The most common entry errors: quantity or days' supply inconsistent with the directions, the DIN of another strength, the wrong prescriber, a wrong service date. Every transmitted field is proofread like a label: against the source.",
            "An accepted claim doesn't replace the pharmacist's clinical check: billing and dispensing are two separate controls. A 'paid' from the system doesn't mean 'right product for the right patient'.",
          ],
        },
      },
      {
        title: L("Les rejets de réclamation : lire, corriger, resoumettre", "Claim rejections: read, fix, resubmit"),
        body: {
          fr: [
            "Un rejet n'est pas une fin : c'est un message. L'assureur renvoie un code et un texte qui disent pourquoi — NAM invalide ou expiré, patient non couvert à cette date, médicament non inscrit au formulaire, quantité maximale dépassée, réclamation en double, renouvellement trop hâtif. La première étape est toujours de LIRE le message au complet.",
            "On corrige la cause, pas le symptôme : un NAM rejeté se revérifie sur la carte physique; un renouvellement « trop tôt » se vérifie au dossier (dates et quantités déjà servies); un médicament non couvert se réfère au pharmacien, qui évalue les options (formulaire des médicaments d'exception, alternative couverte).",
            "Chaque rejet et sa résolution se documentent au dossier. Et on n'annonce jamais au patient « c'est refusé, vous payez tout » avant d'avoir lu le message : une grande partie des rejets sont des erreurs de saisie qui se corrigent en une minute.",
          ],
          en: [
            "A rejection isn't the end: it's a message. The insurer returns a code and text saying why — invalid or expired NAM, patient not covered on that date, drug not on the formulary, maximum quantity exceeded, duplicate claim, refill too soon. The first step is always to READ the full message.",
            "Fix the cause, not the symptom: a rejected NAM is re-verified against the physical card; a 'too soon' refill is checked against the file (dates and quantities already served); a non-covered drug goes to the pharmacist, who assesses the options (exceptional-medication form, covered alternative).",
            "Every rejection and its resolution are documented in the file. And never tell the patient 'it's refused, you pay everything' before reading the message: many rejections are data-entry errors that take a minute to fix.",
          ],
        },
      },
      {
        title: L("Situations particulières : exception et coordination", "Special situations: exceptions & coordination"),
        body: {
          fr: [
            "Certains médicaments ne sont couverts que sous conditions : les médicaments d'exception exigent un formulaire rempli par le prescripteur et, selon le cas, une autorisation préalable de la RAMQ. Le rôle de l'ATP : repérer le statut du médicament à la réponse de réclamation, préparer le dossier et informer le patient du délai réaliste — sans promettre l'autorisation.",
            "Quand le patient a une assurance privée, la réclamation va d'abord au régime privé; la coordination des prestations entre assureurs suit des règles précises (ordre de facturation selon la situation du patient et de son conjoint). On suit la procédure du système et de la pharmacie, et on réfère les cas ambigus au pharmacien.",
            "Les patients en difficulté devant un rejet ont besoin d'un plan, pas d'un mur : expliquer le motif, les démarches en cours et le délai. Si le médicament est urgent et la couverture incertaine, c'est le pharmacien qui décide de la conduite à tenir.",
          ],
          en: [
            "Some medications are covered only under conditions: exceptional medications require a form completed by the prescriber and, in some cases, prior authorization from the RAMQ. The ATP's role: spot the drug's status in the claim response, prepare the file, and give the patient a realistic timeline — without promising the authorization.",
            "When the patient has private insurance, the claim goes to the private plan first; coordination of benefits between insurers follows precise rules (billing order based on the patient's and spouse's situation). Follow the system and pharmacy procedure, and refer ambiguous cases to the pharmacist.",
            "A patient facing a rejection needs a plan, not a wall: explain the reason, the steps underway, and the timeline. If the medication is urgent and coverage is uncertain, the pharmacist decides the course of action.",
          ],
        },
      },
    ],
    quiz: [
      {
        kind: "spot",
        scenario: L(
          "La carte d'assurance maladie de Mme Marie Gagnon, née le 12 mars 1980, indique le NAM « GAMM 8003 1218 ». Voici le dossier tel que saisi à l'accueil.",
          "Mrs. Marie Gagnon's health insurance card, born March 12, 1980, shows the NAM 'GAMM 8003 1218'. Here is the file as entered at intake.",
        ),
        q: L("Touchez la ligne du dossier qui fera rejeter la réclamation.", "Tap the file line that will get the claim rejected."),
        visual: {
          type: "card",
          heading: L("Dossier patient saisi", "Patient file as entered"),
          rows: [
            { label: L("Patiente", "Patient"), value: "Marie Gagnon" },
            { label: L("Date de naissance", "Date of birth"), value: "1980-03-12" },
            { label: L("NAM saisi", "NAM entered"), value: "GAGM 8003 1218" },
            { label: L("Assurance", "Insurance"), value: "RAMQ (régime public)" },
            { label: L("Téléphone", "Phone"), value: "514 555-0184" },
          ],
        },
        options: {
          fr: ["Patiente", "Date de naissance", "NAM saisi", "Assurance", "Téléphone"],
          en: ["Patient", "Date of birth", "NAM entered", "Insurance", "Phone"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Un patient présente une carte d'assurance maladie expirée depuis deux mois. Sa réclamation au régime public vient d'être rejetée pour ce motif.",
          "A patient presents a health insurance card that expired two months ago. His public-plan claim has just been rejected for that reason.",
        ),
        q: L("Quelle est la conduite correcte ?", "What is the correct course of action?"),
        options: {
          fr: [
            "Lui dire que rien n'est couvert et qu'il paie la totalité, sans autre démarche",
            "Vérifier la carte et le dossier, expliquer le motif du rejet et les démarches de renouvellement de la carte, et référer au pharmacien pour la conduite à tenir",
            "Utiliser le NAM de son ancienne carte en forçant la réclamation",
            "Facturer le médicament au dossier de son conjoint",
          ],
          en: [
            "Tell him nothing is covered and he pays the full amount, with no further steps",
            "Check the card and the file, explain the reason for the rejection and the card-renewal steps, and refer to the pharmacist for the course of action",
            "Use the NAM from his old card and force the claim through",
            "Bill the medication to his spouse's file",
          ],
        },
      },
      {
        kind: "timed",
        timeLimit: 20,
        scenario: L(
          "Réponse de réclamation à l'écran : « REJET — Renouvellement trop hâtif ». Le patient est au comptoir et s'impatiente : « Ça passait le mois passé ! »",
          "Claim response on screen: 'REJECTED — Refill too soon'. The patient is at the counter, getting impatient: 'It went through last month!'",
        ),
        q: L("Votre premier réflexe ?", "Your first move?"),
        options: {
          fr: [
            "Annoncer au patient qu'il doit tout payer cette fois",
            "Lire le message au complet et vérifier au dossier les dates et quantités déjà servies avant d'expliquer la situation",
            "Resoumettre la même réclamation jusqu'à ce qu'elle passe",
            "Changer la date de service pour contourner le rejet",
          ],
          en: [
            "Tell the patient he has to pay everything this time",
            "Read the full message and check the file for dates and quantities already served before explaining the situation",
            "Resubmit the same claim until it goes through",
            "Change the service date to get around the rejection",
          ],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "La réclamation d'un médicament est rejetée : « Médicament non inscrit au formulaire ». Le patient dit qu'il le prend depuis des années.",
          "A medication claim is rejected: 'Drug not listed on the formulary'. The patient says he has taken it for years.",
        ),
        q: L("Quelle séquence est correcte ?", "Which sequence is correct?"),
        options: {
          fr: [
            "Dire au patient que le médicament n'existe plus et lui proposer un autre produit en vente libre",
            "Lire le message, vérifier le statut du médicament et référer au pharmacien, qui évaluera les options (médicament d'exception, alternative couverte)",
            "Resoumettre avec un autre DIN qui ressemble au bon",
            "Effacer la réclamation et dispenser sans facturer",
          ],
          en: [
            "Tell the patient the drug no longer exists and suggest an over-the-counter alternative",
            "Read the message, check the drug's status, and refer to the pharmacist, who will assess the options (exceptional medication, covered alternative)",
            "Resubmit with a different DIN that looks like the right one",
            "Delete the claim and dispense without billing",
          ],
        },
      },
      {
        kind: "spot",
        scenario: L(
          "Ordonnance : Métformine 500 mg, 2 comprimés par jour, quantité 60 (30 jours). Voici la réclamation telle que transmise.",
          "Prescription: Metformin 500 mg, 2 tablets a day, quantity 60 (30 days). Here is the claim as transmitted.",
        ),
        q: L("Touchez le champ transmis qui est incohérent avec l'ordonnance.", "Tap the transmitted field that is inconsistent with the prescription."),
        visual: {
          type: "card",
          heading: L("Réclamation transmise", "Transmitted claim"),
          rows: [
            { label: L("DIN", "DIN"), value: "Métformine 500 mg" },
            { label: L("Quantité", "Quantity"), value: "60" },
            { label: L("Durée de traitement", "Days' supply"), value: "10 jours" },
            { label: L("Prescripteur", "Prescriber"), value: "Dre Roy" },
          ],
        },
        options: {
          fr: ["DIN", "Quantité", "Durée de traitement", "Prescripteur"],
          en: ["DIN", "Quantity", "Days' supply", "Prescriber"],
        },
      },
      {
        kind: "mcq",
        scenario: L(
          "Un patient couvert par le régime public vous demande : « C'est combien, ma franchise ce mois-ci, exactement ? Et ma coassurance, c'est quel pourcentage ? »",
          "A patient covered by the public plan asks: 'Exactly how much is my deductible this month? And what percentage is my coinsurance?'",
        ),
        q: L("Quelle réponse est professionnelle et juste ?", "Which answer is professional and accurate?"),
        options: {
          fr: [
            "Citer les montants de mémoire : vous les connaissez par cœur",
            "Lire ce que le système affiche pour sa réclamation : les montants sont fixés par la RAMQ et révisés périodiquement, on ne les cite pas de mémoire",
            "Lui dire que la pharmacie ne connaît jamais ces montants",
            "Estimer un montant approximatif pour le rassurer",
          ],
          en: [
            "Quote the amounts from memory: you know them by heart",
            "Read what the system shows for his claim: the amounts are set by the RAMQ and revised periodically — never quote them from memory",
            "Tell him the pharmacy never knows those amounts",
            "Estimate a rough amount to reassure him",
          ],
        },
      },
    ],
  },
];

// Medications used by the pill-counting trainer (common community-pharmacy
// items in Québec) with typical dispensed quantities per difficulty level.
export interface TrainerMed {
  name: string;
  targets: { easy: number[]; standard: number[]; expert: number[] };
}

export const TRAINER_MEDS: TrainerMed[] = [
  { name: "Métformine 500 mg", targets: { easy: [30, 60], standard: [90, 120], expert: [180, 270] } },
  { name: "Atorvastatine 20 mg", targets: { easy: [30], standard: [90], expert: [90, 180] } },
  { name: "Amlodipine 5 mg", targets: { easy: [30], standard: [90], expert: [90] } },
  { name: "Pantoprazole 40 mg", targets: { easy: [28, 30], standard: [60], expert: [90] } },
  { name: "Lévothyroxine 0,088 mg", targets: { easy: [30], standard: [90, 100], expert: [100] } },
  { name: "Sertraline 50 mg", targets: { easy: [30], standard: [60, 90], expert: [90] } },
  { name: "Amoxicilline 500 mg", targets: { easy: [21, 30], standard: [40], expert: [40] } },
  { name: "Gabapentine 300 mg", targets: { easy: [30], standard: [90], expert: [180, 270] } },
  { name: "Losartan 50 mg", targets: { easy: [30], standard: [90], expert: [90] } },
  { name: "Hydrochlorothiazide 25 mg", targets: { easy: [30], standard: [90], expert: [90] } },
];

export type Difficulty = "easy" | "standard" | "expert";

export const PASS_MARK = 0.8;
