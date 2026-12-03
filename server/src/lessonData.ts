// Server-only lesson data: per-lesson check answer keys + explanations,
// lesson counts, and the completion gates. Never imported by the client.

export const LESSON_COUNTS: Record<string, number> = {
  accueil: 4,
  decomptage: 4,
  inventaire: 4,
  substances: 5,
  confidentialite: 4,
  service: 4,
  preparations: 5,
  ramq: 5,
};

/** Minimum dwell (seconds) per lesson before it counts toward completion. */
export const MIN_LESSON_DWELL_SECONDS = 20;

interface LessonCheckMeta {
  answers: number[];
  why: { fr: string; en: string }[];
}

const W = (fr: string, en: string) => ({ fr, en });

export const LESSON_CHECKS: Record<string, LessonCheckMeta> = {
  accueil: {
    answers: [0, 1, 1, 0],
    why: [
      W("Nom complet et date de naissance : les deux identifiants, demandés à voix haute et comparés au dossier.", "Full name and date of birth: the two identifiers, asked out loud and compared to the file."),
      W("L'étiquette produite se relit contre l'ordonnance originale, champ par champ, avant toute préparation.", "The printed label is proofread against the original prescription, field by field, before any preparation."),
      W("Choisir un produit pour un symptôme est un conseil clinique : il va toujours au pharmacien.", "Choosing a product for a symptom is clinical advice: it always goes to the pharmacist."),
      W("On promet une démarche et un délai de réponse, jamais un renouvellement qu'on ne peut pas autoriser.", "Promise a process and a response timeline, never a renewal you cannot authorize."),
    ],
  },
  decomptage: {
    answers: [2, 0, 1, 2],
    why: [
      W("Un décompte interrompu n'est plus fiable : on recommence depuis le début, toujours.", "An interrupted count is no longer reliable: restart from the beginning, always."),
      W("Spatule et plateau seulement — jamais les mains nues sur les médicaments.", "Spatula and tray only — never bare hands on medication."),
      W("La bouteille de stock reste avec le produit préparé pour que le pharmacien compare produit, DIN et lot.", "The stock bottle stays with the prepared product so the pharmacist can compare product, DIN and lot."),
      W("Les liquides se mesurent à hauteur des yeux, sur une surface plane, avec le contenant gradué approprié.", "Liquids are measured at eye level, on a flat surface, with the proper graduated container."),
    ],
  },
  inventaire: {
    answers: [0, 2, 1, 0],
    why: [
      W("Monographie de l'insuline glargine : en utilisation, stable jusqu'à 28 jours sous 30 °C; non ouverte, au réfrigérateur (2 °C à 8 °C); jamais congelée.", "Insulin glargine monograph: in use, stable for up to 28 days below 30 °C; unopened, refrigerated (2 °C to 8 °C); never frozen."),
      W("PEPS/FEFO : premier expiré, premier sorti — la date la plus proche se place devant.", "FEFO: first expired, first out — the nearest expiry date goes in front."),
      W("Tout prêt entre pharmacies se documente : produit, quantité, pharmacie prêteuse, date.", "Every inter-pharmacy loan is documented: product, quantity, lending pharmacy, date."),
      W("Rappel de lot : quarantaine d'abord, séparé du stock vendable et clairement identifié.", "Lot recall: quarantine first, separated from sellable stock and clearly identified."),
    ],
  },
  substances: {
    answers: [1, 0, 2, 1, 1],
    why: [
      W("Le registre doit balancer exactement avec le stock physique — c'est ce qui rend les écarts détectables.", "The register must balance exactly with the physical stock — that's what makes discrepancies detectable."),
      W("Double décompte : quantité manipulée + solde restant, comparés au registre avant de terminer.", "Double count: quantity handled + remaining balance, compared against the register before finishing."),
      W("Un écart ne se corrige jamais soi-même : recompter, vérifier, aviser le pharmacien immédiatement.", "A discrepancy is never fixed by yourself: recount, verify, notify the pharmacist immediately."),
      W("Le produit contrôlé préparé reste dans la zone sécurisée jusqu'au moment de la remise.", "The prepared controlled product stays in the secure area until the moment of hand-over."),
      W("Un stupéfiant rapporté par un patient n'est jamais redispensé ni jeté à la poubelle ordinaire : il est identifié, isolé en zone sécurisée et détruit selon la procédure documentée, sous la responsabilité du pharmacien.", "A patient-returned narcotic is never re-dispensed or thrown in the regular garbage: it is identified, isolated in the secure area, and destroyed under the documented procedure, under the pharmacist's responsibility."),
    ],
  },
  preparations: {
    answers: [1, 2, 0, 1, 2],
    why: [
      W("La fiche se remplit au fur et à mesure de la préparation — lots, quantités, signatures — puis le pharmacien la vérifie avant la remise.", "The worksheet is filled in as the preparation progresses — lots, quantities, signatures — then the pharmacist checks it before hand-over."),
      W("60 g × 2 % = 1,2 g de principe actif (et 58,8 g de base). L'erreur classique est la virgule : 12 g serait dix fois trop.", "60 g × 2% = 1.2 g of active ingredient (and 58.8 g of base). The classic error is the decimal: 12 g would be ten times too much."),
      W("Un gant qui touche une surface non stérile est un gant changé — immédiatement, sans terminer le geste en cours.", "A glove that touches a non-sterile surface gets changed — immediately, without finishing the current step."),
      W("Le « first air » : l'air filtré doit atteindre les surfaces critiques (aiguille, septum) sans obstacle — un objet ou une main entre le filtre et la surface critique contamine la préparation.", "'First air': filtered air must reach critical surfaces (needle, septum) unobstructed — an object or a hand between the filter and the critical surface contaminates the preparation."),
      W("La date limite d'utilisation (DLU) de la préparation gouverne : après elle, la préparation ne se dispense plus, même si chaque ingrédient expire plus tard.", "The preparation's beyond-use date (BUD) governs: after it, the preparation is no longer dispensed, even if every ingredient expires later."),
    ],
  },
  ramq: {
    answers: [1, 1, 1, 2, 0],
    why: [
      W("Franchise et coassurance sont fixées par la RAMQ et révisées périodiquement : on lit ce que le système affiche pour la réclamation du patient, on ne cite jamais de montant de mémoire.", "The deductible and coinsurance are set by the RAMQ and revised periodically: read what the system shows for the patient's claim — never quote amounts from memory."),
      W("Le NAM compte 12 caractères : 4 lettres (nom et prénom) suivies de 8 chiffres (dont la date de naissance encodée). Il se saisit à partir de la carte physique, caractère par caractère.", "The NAM has 12 characters: 4 letters (name and first name) followed by 8 digits (including the encoded date of birth). It is entered from the physical card, character by character."),
      W("« Payé » ne veut pas dire « bon produit pour le bon patient » : la facturation et la vérification du pharmacien sont deux contrôles distincts.", "'Paid' doesn't mean 'right product for the right patient': billing and the pharmacist's check are two separate controls."),
      W("Un rejet est un message : on le lit au complet, on corrige la cause (NAM revérifié sur la carte, dates vérifiées au dossier) et on documente — on ne resoumet pas à l'aveugle.", "A rejection is a message: read it fully, fix the cause (NAM re-verified on the card, dates checked in the file) and document it — never resubmit blindly."),
      W("Les médicaments d'exception exigent le formulaire du prescripteur et, selon le cas, une autorisation préalable de la RAMQ. On prépare le dossier et on donne un délai réaliste — sans promettre l'autorisation.", "Exceptional medications require the prescriber's form and, in some cases, prior RAMQ authorization. Prepare the file and give a realistic timeline — without promising the authorization."),
    ],
  },
  confidentialite: {
    answers: [2, 1, 0, 2],
    why: [
      W("Les renseignements d'un patient ne se partagent pas sans son consentement — même avec un conjoint.", "A patient's information is never shared without their consent — not even with a spouse."),
      W("Triple lecture de l'étiquette complète — prendre, compter, ranger — contre les erreurs look-alike.", "Read the full label three times — pick, count, shelve — against look-alike errors."),
      W("Toute erreur rendue au patient est déclarée immédiatement au pharmacien et documentée.", "Any error that reached the patient is declared to the pharmacist immediately and documented."),
      W("Consulter un dossier sans besoin lié au travail est une faute grave, même en lecture seule.", "Opening a file without a work-related need is a serious breach, even read-only."),
    ],
  },
  service: {
    answers: [1, 2, 0, 1],
    why: [
      W("La remise se fait avec les deux identifiants : nom complet et date de naissance.", "Hand-over uses the two identifiers: full name and date of birth."),
      W("Un médicament « au besoin » reste dans son contenant d'origine — jamais dans le pilulier.", "An 'as needed' medication stays in its original container — never in the organizer."),
      W("Un délai qui change s'annonce tout de suite, avec la raison : la confiance du patient en dépend.", "A changed wait time is announced right away, with the reason: the patient's trust depends on it."),
      W("Écouter, reformuler, proposer une démarche : on ne hausse jamais le ton au comptoir.", "Listen, restate, propose a next step: never raise your voice at the counter."),
    ],
  },
};
