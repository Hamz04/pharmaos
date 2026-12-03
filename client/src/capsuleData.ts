// "Capsules de formation" — short, focused training capsules (5–8 min)
// organized by the six knowledge areas. Each capsule is a single short
// lesson with key points, readable in one sitting.

import type { CoverId, KnowledgeArea, Localized } from "./content";

export type CapsuleLevel = "debutant" | "intermediaire" | "avance";

export interface Capsule {
  id: string;
  area: KnowledgeArea;
  level: CapsuleLevel;
  minutes: number;
  cover: CoverId;
  title: Localized;
  summary: Localized;
  body: { fr: string[]; en: string[] };
  keyPoints: Localized[];
}

const L = (fr: string, en: string): Localized => ({ fr, en });

export const CAPSULES: Capsule[] = [
  {
    id: "formes-pharmaceutiques",
    area: "medicaments",
    level: "debutant",
    minutes: 5,
    cover: "hero",
    title: L("Les formes pharmaceutiques", "Pharmaceutical forms"),
    summary: L(
      "Comprimés, capsules, formes à libération prolongée : reconnaître chaque forme et ce qu'elle implique à la préparation.",
      "Tablets, capsules, extended-release forms: recognize each form and what it means for preparation.",
    ),
    body: {
      fr: [
        "Un comprimé est une poudre compressée; une capsule est une enveloppe (gélatine ou végétale) qui contient la poudre ou le liquide. La forme change la manipulation : un comprimé peut parfois être coupé s'il est sécable, une capsule ne s'ouvre que si la monographie le permet.",
        "Les formes à libération prolongée (LP, ER, SR) ou entérosolubles ne se coupent ni ne s'écrasent jamais : leur enrobage contrôle la vitesse de libération. Écraser une forme LP peut libérer toute la dose d'un coup.",
        "Au comptoir, la forme fait partie de la vérification : nom, concentration, forme et DIN doivent correspondre à l'ordonnance. Deux produits identiques en nom et en dose peuvent exister en formes différentes — non interchangeables sans l'avis du pharmacien.",
      ],
      en: [
        "A tablet is compressed powder; a capsule is a shell (gelatin or plant-based) holding powder or liquid. The form changes handling: a scored tablet can sometimes be split, while a capsule is opened only if the monograph allows it.",
        "Extended-release (ER, SR) or enteric-coated forms are never split or crushed: their coating controls the release rate. Crushing an ER form can release the whole dose at once.",
        "At the counter, the form is part of the check: name, strength, form and DIN must match the prescription. Two products with the same name and dose can exist in different forms — not interchangeable without the pharmacist's say-so.",
      ],
    },
    keyPoints: [
      L("Comprimé = poudre compressée; capsule = enveloppe remplie.", "Tablet = compressed powder; capsule = a filled shell."),
      L("Libération prolongée ou entérosoluble : jamais couper, jamais écraser.", "Extended-release or enteric-coated: never split, never crush."),
      L("La forme se vérifie comme le nom et la concentration.", "The form is checked like the name and the strength."),
    ],
  },
  {
    id: "comptage-medicaments",
    area: "comptage",
    level: "debutant",
    minutes: 8,
    cover: "counting",
    title: L("Le comptage des médicaments", "Counting medications"),
    summary: L(
      "La méthode par groupes de 5, le plateau, la spatule — et le réflexe de recommencer après toute interruption.",
      "The groups-of-5 method, the tray, the spatula — and the reflex to restart after any interruption.",
    ),
    body: {
      fr: [
        "On verse une petite quantité sur le plateau et on déplace les comprimés à la spatule par groupes de 5 : 5, 10, 15, 20… La méthode est rapide, rythmée et vérifiable d'un coup d'œil par le pharmacien.",
        "On ne compte jamais de la bouteille directement au flacon du patient, on ne touche jamais les médicaments à mains nues, et l'excédent retourne dans la bouteille de stock seulement après le décompte complet.",
        "Interruption = on recommence. Téléphone, question, patient au comptoir : un compte repris « où on était » est la première cause d'erreurs de quantité en pharmacie.",
      ],
      en: [
        "Pour a small quantity onto the tray and move the tablets with the spatula in groups of 5: 5, 10, 15, 20… The method is fast, rhythmic, and verifiable at a glance by the pharmacist.",
        "Never count from the bottle straight into the patient's vial, never touch medication with bare hands, and the excess goes back into the stock bottle only after the count is complete.",
        "Interruption = restart. Phone, question, patient at the counter: a count resumed 'where you left off' is the number one cause of quantity errors in a pharmacy.",
      ],
    },
    keyPoints: [
      L("Groupes de 5, à la spatule, sur le plateau.", "Groups of 5, with the spatula, on the tray."),
      L("Jamais à mains nues, jamais de la bouteille au flacon.", "Never bare hands, never bottle-to-vial."),
      L("Interrompu ? On recommence à zéro.", "Interrupted? Restart from zero."),
    ],
  },
  {
    id: "calculs-quantites",
    area: "calculs",
    level: "intermediaire",
    minutes: 7,
    cover: "counter",
    title: L("Quantités et calculs du comptoir", "Counter quantities & calculations"),
    summary: L(
      "Jours de traitement, quantités à préparer, conversions d'unités : les calculs éducatifs du quotidien, vérifiés pas à pas.",
      "Days of therapy, quantities to prepare, unit conversions: everyday educational calculations, checked step by step.",
    ),
    body: {
      fr: [
        "Le calcul de base du comptoir : quantité = doses par jour × nombre de jours. Exemple d'exercice : 2 comprimés par jour pendant 30 jours = 60 comprimés. On écrit le calcul, on le refait à l'envers (60 ÷ 2 = 30 jours) pour le vérifier.",
        "Les unités se convertissent avant de comparer : 0,088 mg n'est pas 0,88 mg; 1 g = 1 000 mg; 5 mL = une cuillère à thé. La plupart des erreurs de calcul sont des erreurs de virgule ou d'unité, pas d'arithmétique.",
        "Ces calculs sont éducatifs : ils servent à préparer et à vérifier. Si un calcul change ce que le patient doit prendre, ce n'est plus un exercice — c'est une décision qui appartient au pharmacien, à partir de l'ordonnance vérifiée.",
      ],
      en: [
        "The basic counter calculation: quantity = doses per day × number of days. Practice example: 2 tablets a day for 30 days = 60 tablets. Write the calculation down, then run it backwards (60 ÷ 2 = 30 days) to check it.",
        "Convert units before comparing: 0.088 mg is not 0.88 mg; 1 g = 1,000 mg; 5 mL = one teaspoon. Most calculation errors are decimal or unit errors, not arithmetic errors.",
        "These calculations are educational: they support preparation and checking. If a calculation would change what the patient takes, it is no longer an exercise — it is a decision for the pharmacist, from the verified prescription.",
      ],
    },
    keyPoints: [
      L("Quantité = doses par jour × jours; on vérifie à l'envers.", "Quantity = doses per day × days; check it backwards."),
      L("Convertir les unités avant de comparer (mg, g, mL).", "Convert units before comparing (mg, g, mL)."),
      L("Un calcul qui change la prise du patient va au pharmacien.", "A calculation that changes the patient's intake goes to the pharmacist."),
    ],
  },
  {
    id: "comprendre-ordonnance",
    area: "ordonnances",
    level: "intermediaire",
    minutes: 7,
    cover: "inventory",
    title: L("Comprendre une ordonnance", "Understanding a prescription"),
    summary: L(
      "Sig, abréviations, renouvellements : lire chaque champ d'une ordonnance et savoir quoi faire devant un doute.",
      "Sig, abbreviations, refills: read every field of a prescription and know what to do when in doubt.",
    ),
    body: {
      fr: [
        "Une ordonnance complète nomme le patient, le prescripteur, le médicament, la concentration, la forme, la quantité, la posologie (le « sig ») et les renouvellements autorisés. Un champ manquant ou illisible arrête la saisie — on ne devine jamais.",
        "Les abréviations de fréquence sont standard : DIE (chaque jour), BID (deux fois par jour), TID (trois fois), QID (quatre fois), HS (au coucher), PRN (au besoin). On les lit, on ne les interprète pas : si le sig peut se lire de deux façons, le pharmacien tranche.",
        "La relecture champ par champ de l'étiquette produite contre l'ordonnance originale est le contrôle qui attrape les erreurs de concentration (0,088 vs 0,88 mg), de quantité et de renouvellements.",
      ],
      en: [
        "A complete prescription names the patient, the prescriber, the medication, strength, form, quantity, directions (the 'sig') and authorized refills. A missing or illegible field stops data entry — never guess.",
        "Frequency abbreviations are standard: DIE (daily), BID (twice a day), TID (three times), QID (four times), HS (at bedtime), PRN (as needed). Read them, don't interpret them: if a sig can be read two ways, the pharmacist decides.",
        "Proofreading the printed label against the original prescription, field by field, is the check that catches strength (0.088 vs 0.88 mg), quantity and refill errors.",
      ],
    },
    keyPoints: [
      L("Champ illisible ou ambigu : on arrête, on demande au pharmacien.", "Illegible or ambiguous field: stop, ask the pharmacist."),
      L("DIE, BID, TID, QID, HS, PRN : lire, jamais interpréter.", "DIE, BID, TID, QID, HS, PRN: read, never interpret."),
      L("L'étiquette se relit contre l'originale, champ par champ.", "The label is proofread against the original, field by field."),
    ],
  },
  {
    id: "gestion-medicaments",
    area: "inventaire",
    level: "debutant",
    minutes: 6,
    cover: "inventory",
    title: L("Gestion des médicaments", "Medication management"),
    summary: L(
      "Rotation PEPS, péremptions, chaîne du froid et rappels : garder un stock sûr, du quai de réception à la tablette.",
      "FEFO rotation, expiry dates, the cold chain and recalls: keeping stock safe, from the delivery door to the shelf.",
    ),
    body: {
      fr: [
        "La rotation PEPS (premier expiré, premier sorti) place la date de péremption la plus proche devant. Les produits expirés se retirent immédiatement des tablettes et suivent la procédure de retour ou de destruction — ils ne se dispensent jamais.",
        "La chaîne du froid est prioritaire à la réception : les produits réfrigérés vont au frigo (2 °C à 8 °C) avant toute paperasse. Non ouverte, l'insuline glargine vit au frigo; en utilisation, sa monographie la donne stable jusqu'à 28 jours sous 30 °C; et on ne congèle jamais un produit réfrigéré.",
        "Un rappel vise un lot précis : quarantaine d'abord, vérification des tablettes et de la réserve ensuite, documentation de chaque quantité trouvée. Les numéros de lot sont exacts ou ne le sont pas.",
      ],
      en: [
        "FEFO rotation (first expired, first out) puts the nearest expiry date in front. Expired products are removed from the shelves immediately and follow the return or destruction procedure — they are never dispensed.",
        "The cold chain comes first at receiving: refrigerated products go into the fridge (2 °C to 8 °C) before any paperwork. Unopened insulin glargine lives in the fridge; in use, its monograph keeps it stable for up to 28 days below 30 °C; and a refrigerated product is never frozen.",
        "A recall targets a specific lot: quarantine first, then check shelves and back stock, and document every quantity found. Lot numbers are exact or they aren't.",
      ],
    },
    keyPoints: [
      L("PEPS : la date la plus proche devant, toujours.", "FEFO: the nearest date in front, always."),
      L("Frigo 2 °C à 8 °C; jamais de congélation.", "Fridge 2 °C to 8 °C; never freeze."),
      L("Rappel = quarantaine du lot, puis documentation.", "Recall = quarantine the lot, then document."),
    ],
  },
  {
    id: "procedures-comptoir",
    area: "procedures",
    level: "intermediaire",
    minutes: 6,
    cover: "safe",
    title: L("Procédures au comptoir (SOP)", "Counter procedures (SOPs)"),
    summary: L(
      "Les procédures normalisées de la pharmacie : remise avec deux identifiants, registre des incidents, escalade au pharmacien.",
      "The pharmacy's standard operating procedures: two-identifier hand-over, the incident register, escalating to the pharmacist.",
    ),
    body: {
      fr: [
        "Une procédure normalisée (SOP) décrit la façon approuvée de faire une tâche dans CETTE pharmacie. Elle prime sur les habitudes : si votre façon de faire diffère de la SOP, c'est la SOP qui s'applique, et les questions vont au pharmacien.",
        "Trois SOP reviennent chaque jour : la remise avec deux identifiants (nom complet, date de naissance), le verrouillage de l'écran dès qu'on quitte le poste, et la déclaration de toute erreur au registre des incidents — sans délai et sans crainte.",
        "Quand une situation n'est couverte par aucune procédure — ou dépasse le rôle de l'ATP, comme un conseil clinique — la procédure par défaut est toujours la même : référer au pharmacien.",
      ],
      en: [
        "A standard operating procedure (SOP) describes the approved way to do a task in THIS pharmacy. It overrides habits: if your way differs from the SOP, the SOP applies, and questions go to the pharmacist.",
        "Three SOPs come up every day: hand-over with two identifiers (full name, date of birth), locking your screen whenever you leave the workstation, and declaring every error in the incident register — promptly and without fear.",
        "When a situation is covered by no procedure — or exceeds the ATP role, like clinical advice — the default procedure is always the same: refer to the pharmacist.",
      ],
    },
    keyPoints: [
      L("La SOP de la pharmacie prime sur les habitudes.", "The pharmacy's SOP overrides habits."),
      L("Remise = deux identifiants; poste quitté = écran verrouillé.", "Hand-over = two identifiers; leaving the desk = locked screen."),
      L("Hors procédure ou hors rôle : référer au pharmacien.", "Outside procedure or role: refer to the pharmacist."),
    ],
  },
  {
    id: "registre-substances",
    area: "procedures",
    level: "avance",
    minutes: 8,
    cover: "safe",
    title: L("Le registre des substances contrôlées", "The controlled substances register"),
    summary: L(
      "Double décompte, soldes qui balancent, écarts signalés : la rigueur quotidienne du registre, pour ATP expérimentés.",
      "Double counts, balancing balances, reported discrepancies: daily register rigour, for experienced ATPs.",
    ),
    body: {
      fr: [
        "Chaque transaction d'un produit contrôlé s'inscrit au registre au moment où elle se fait : produit, quantité, date, ordonnance associée, solde restant. Une écriture « de mémoire en fin de quart » est une écriture approximative — et l'approximatif n'existe pas ici.",
        "Le double décompte accompagne chaque manipulation : quantité manipulée et solde restant, comparés au registre. L'arithmétique se vérifie ligne par ligne : solde précédent + entrées − sorties = solde actuel.",
        "Un écart se recompte, se documente et se signale au pharmacien immédiatement — jamais corrigé en silence, jamais légué au quart suivant. Les pertes et vols se déclarent aux autorités dans les délais de Santé Canada.",
      ],
      en: [
        "Every controlled-product transaction is entered in the register when it happens: product, quantity, date, linked prescription, remaining balance. An entry 'from memory at the end of the shift' is an approximate entry — and approximate doesn't exist here.",
        "The double count accompanies every handling: quantity handled and remaining balance, compared to the register. The arithmetic is verified line by line: previous balance + receipts − dispenses = current balance.",
        "A discrepancy is recounted, documented and reported to the pharmacist immediately — never silently corrected, never handed to the next shift. Losses and thefts are declared to the authorities within Health Canada timelines.",
      ],
    },
    keyPoints: [
      L("Registre tenu au moment de la transaction, jamais de mémoire.", "Register kept at the moment of the transaction, never from memory."),
      L("Double décompte à chaque manipulation.", "Double count at every handling."),
      L("Écart : recompter, documenter, aviser le pharmacien.", "Discrepancy: recount, document, notify the pharmacist."),
    ],
  },
  {
    id: "piluliers-hebdomadaires",
    area: "medicaments",
    level: "intermediaire",
    minutes: 7,
    cover: "shield",
    title: L("Piluliers hebdomadaires", "Weekly pill organizers"),
    summary: L(
      "Préparer un pilulier à partir de la liste à jour, alvéole par alvéole — et savoir ce qui n'y entre jamais.",
      "Preparing a pill organizer from the current list, cell by cell — and knowing what never goes in.",
    ),
    body: {
      fr: [
        "Le pilulier regroupe les médicaments par moment de prise (matin, midi, soir, coucher) pour une semaine. Il se prépare à partir de la liste à jour du dossier, jamais de mémoire ni à partir du pilulier de la semaine précédente.",
        "N'y entrent pas : les médicaments « au besoin », les produits sensibles à l'humidité et les demi-comprimés instables. Ils restent dans leur contenant d'origine et sont signalés sur la liste du patient.",
        "Un changement d'ordonnance en cours de semaine invalide le pilulier préparé : le pharmacien est avisé et le pilulier est refait ou corrigé avant la prochaine prise concernée — jamais par le patient lui-même.",
      ],
      en: [
        "The organizer groups medications by time of day (morning, noon, evening, bedtime) for one week. It is prepared from the current file list, never from memory or from the previous week's organizer.",
        "What stays out: 'as needed' medications, moisture-sensitive products, and unstable half-tablets. They remain in their original container and are flagged on the patient's list.",
        "A mid-week prescription change invalidates the prepared organizer: the pharmacist is notified and the organizer is redone or corrected before the next affected dose — never by the patient themselves.",
      ],
    },
    keyPoints: [
      L("Préparer à partir de la liste à jour, jamais de l'ancien pilulier.", "Prepare from the current list, never from the old organizer."),
      L("« Au besoin », humidité, demi-comprimés instables : hors pilulier.", "'As needed', moisture-sensitive, unstable halves: out of the organizer."),
      L("Changement en cours de semaine = pharmacien avisé, pilulier refait.", "Mid-week change = pharmacist notified, organizer redone."),
    ],
  },
  {
    id: "technique-aseptique",
    area: "procedures",
    level: "avance",
    minutes: 8,
    cover: "safe",
    title: L("Technique aseptique et hotte à flux laminaire", "Aseptic technique & the laminar-flow hood"),
    summary: L(
      "Habillage stérile, hygiène des mains et « first air » : les réflexes qui protègent une préparation stérile de la contamination.",
      "Sterile garbing, hand hygiene and 'first air': the habits that protect a sterile preparation from contamination.",
    ),
    body: {
      fr: [
        "La préparation stérile commence avant la hotte : habillage complet dans l'ordre prévu (bonnet, masque, blouse, gants stériles) et hygiène des mains rigoureuse. Un gant qui touche une surface non stérile est changé immédiatement — jamais « après ce geste ».",
        "Sous la hotte, le « first air » gouverne chaque mouvement : l'air filtré doit atteindre les surfaces critiques (aiguille, septum, ouverture d'ampoule) sans obstacle. On travaille au moins 15 cm à l'intérieur, avec des gestes lents, et on désinfecte chaque septum à l'alcool en laissant sécher.",
        "Chaque préparation reçoit une date limite d'utilisation (DLU) qui prime sur les dates des ingrédients, et une fiche de préparation complète (lots, quantités, signatures) assure la traçabilité.",
      ],
      en: [
        "Sterile preparation starts before the hood: full garbing in the prescribed order (cap, mask, gown, sterile gloves) and rigorous hand hygiene. A glove that touches a non-sterile surface is changed immediately — never 'after this step'.",
        "Under the hood, 'first air' governs every movement: filtered air must reach critical surfaces (needle, septum, ampoule opening) unobstructed. Work at least 15 cm inside, with slow movements, and disinfect every septum with alcohol, letting it dry.",
        "Every preparation gets a beyond-use date (BUD) that overrides ingredient dates, and a complete worksheet (lots, quantities, signatures) provides traceability.",
      ],
    },
    keyPoints: [
      L("Gant contaminé = gant changé, immédiatement.", "Contaminated glove = changed glove, immediately."),
      L("« First air » : aucun obstacle entre le filtre et la surface critique.", "'First air': nothing between the filter and the critical surface."),
      L("La DLU de la préparation prime sur les dates des ingrédients.", "The preparation's BUD overrides ingredient dates."),
    ],
  },
  {
    id: "ramq-nam-rejets",
    area: "ordonnances",
    level: "avance",
    minutes: 8,
    cover: "counter",
    title: L("RAMQ : NAM et rejets de réclamation", "RAMQ: the NAM & claim rejections"),
    summary: L(
      "Valider le NAM caractère par caractère, lire un rejet au complet et corriger la cause : la facturation RAMQ sans panique.",
      "Validate the NAM character by character, read a rejection in full, and fix the cause: RAMQ billing without the panic.",
    ),
    body: {
      fr: [
        "Le NAM compte 12 caractères : 4 lettres (nom, prénom) et 8 chiffres (dont la date de naissance encodée; le mois est majoré de 50 pour les femmes). Il se saisit à partir de la carte physique, caractère par caractère — une lettre inversée suffit à rejeter la réclamation.",
        "Un rejet est un message, pas une fin : NAM invalide ou expiré, patient non couvert, médicament non inscrit au formulaire, renouvellement trop hâtif, quantité incohérente. On lit le message au complet, on corrige la cause (jamais en contournant : pas de fausse date de service), et on documente au dossier.",
        "Les montants de participation (franchise, coassurance) sont fixés par la RAMQ et révisés périodiquement : au comptoir, la seule source fiable est ce que le système affiche pour la réclamation du patient.",
      ],
      en: [
        "The NAM has 12 characters: 4 letters (name, first name) and 8 digits (including the encoded date of birth; the month is increased by 50 for women). It is entered from the physical card, character by character — one swapped letter is enough to reject the claim.",
        "A rejection is a message, not an ending: invalid or expired NAM, patient not covered, drug not on the formulary, refill too soon, inconsistent quantity. Read the full message, fix the cause (never by working around it: no false service dates), and document it in the file.",
        "Cost-sharing amounts (deductible, coinsurance) are set by the RAMQ and revised periodically: at the counter, the only reliable source is what the system shows for the patient's claim.",
      ],
    },
    keyPoints: [
      L("NAM : 4 lettres + 8 chiffres, saisi depuis la carte physique.", "NAM: 4 letters + 8 digits, entered from the physical card."),
      L("Rejet : lire le message, corriger la cause, documenter.", "Rejection: read the message, fix the cause, document."),
      L("Montants RAMQ : jamais de mémoire, toujours à l'écran.", "RAMQ amounts: never from memory, always from the screen."),
    ],
  },
];
