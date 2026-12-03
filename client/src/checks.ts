// Per-lesson knowledge checks (display data only).
//
// Each lesson ends with ONE check question the assistant must answer
// correctly — on top of a minimum dwell time and a scroll-to-bottom —
// before the module can be completed. Answer keys and explanations live
// ONLY server-side (server/src/lessonData.ts); grading happens through
// the checkLessonAnswer action.

import type { Localized, ModuleId } from "./content";

export interface LessonCheck {
  q: Localized;
  options: { fr: string[]; en: string[] };
}

const C = (
  qFr: string,
  qEn: string,
  fr: string[],
  en: string[],
): LessonCheck => ({
  q: { fr: qFr, en: qEn },
  options: { fr, en },
});

export const LESSON_CHECKS: Record<ModuleId, LessonCheck[]> = {
  accueil: [
    C(
      "Quels sont les deux identifiants à confirmer à l'accueil ?",
      "What are the two identifiers to confirm at intake?",
      ["Le nom complet et la date de naissance", "Le nom et l'adresse", "Le NAM et le numéro de téléphone"],
      ["Full name and date of birth", "Name and address", "The NAM and the phone number"],
    ),
    C(
      "Avant de passer à la préparation, on relit l'étiquette produite contre quoi ?",
      "Before moving to preparation, the printed label is proofread against what?",
      ["La facture du grossiste", "L'ordonnance originale, champ par champ", "L'historique du patient seulement"],
      ["The wholesaler invoice", "The original prescription, field by field", "The patient's history only"],
    ),
    C(
      "Une patiente demande quel médicament en vente libre prendre pour son symptôme. Que fait l'ATP ?",
      "A patient asks which over-the-counter medication to take for her symptom. What does the ATP do?",
      ["Le lui recommander — c'est un produit sans ordonnance", "La référer au pharmacien : les conseils cliniques relèvent de son rôle", "Lui dire de demander à une collègue"],
      ["Recommend one — it's a non-prescription product", "Refer her to the pharmacist: clinical advice is their role", "Tell her to ask a colleague"],
    ),
    C(
      "Les renouvellements autorisés sont épuisés. Que peut promettre l'ATP au patient ?",
      "The authorized refills are used up. What can the ATP promise the patient?",
      ["Une démarche et un délai de réponse — jamais que le renouvellement sera accordé", "Que le renouvellement sera accordé demain", "Qu'il peut doubler sa dose en attendant"],
      ["A process and a response timeline — never that the renewal will be granted", "That the renewal will be granted tomorrow", "That he can double his dose in the meantime"],
    ),
  ],
  decomptage: [
    C(
      "Votre décompte est interrompu par un appel. Que faites-vous ?",
      "Your count is interrupted by a phone call. What do you do?",
      ["Vous continuez où vous étiez", "Vous ajoutez 5 comprimés de plus par sécurité", "Vous recommencez le décompte depuis le début"],
      ["You pick up where you left off", "You add 5 extra tablets to be safe", "You restart the count from the beginning"],
    ),
    C(
      "Comment manipule-t-on les comprimés pendant le décompte ?",
      "How are tablets handled during counting?",
      ["À la spatule, jamais à mains nues", "Avec des gants, à pleines mains", "Directement de la bouteille de stock au flacon du patient"],
      ["With the spatula, never with bare hands", "With gloves, by the handful", "Straight from the stock bottle into the patient's vial"],
    ),
    C(
      "Avant la vérification du pharmacien, que laisse-t-on avec le produit préparé ?",
      "Before the pharmacist's check, what stays with the prepared product?",
      ["Rien : on scelle le flacon tout de suite", "La bouteille de stock, pour comparer produit, DIN et numéro de lot", "Une copie de la facture"],
      ["Nothing: the vial is sealed right away", "The stock bottle, so product, DIN and lot number can be compared", "A copy of the invoice"],
    ),
    C(
      "Comment mesure-t-on un médicament liquide ?",
      "How is a liquid medication measured?",
      ["À peu près, dans une cuillère de cuisine", "En levant le contenant au-dessus des yeux", "À hauteur des yeux, sur une surface plane, avec le contenant gradué approprié"],
      ["Roughly, in a kitchen spoon", "Holding the container above eye level", "At eye level, on a flat surface, with the proper graduated container"],
    ),
  ],
  inventaire: [
    C(
      "Selon la monographie de l'insuline glargine, une fois en cours d'utilisation, combien de temps reste-t-elle stable sous 30 °C ?",
      "Per the insulin glargine monograph, once in use, how long does it remain stable below 30 °C?",
      ["Jusqu'à 28 jours", "24 heures seulement", "Elle doit rester au réfrigérateur en tout temps, même en utilisation"],
      ["Up to 28 days", "24 hours only", "It must stay refrigerated at all times, even in use"],
    ),
    C(
      "Que signifie le principe PEPS / FEFO ?",
      "What does the FEFO principle mean?",
      ["Premier entré, premier servi, peu importe les dates", "Les produits les plus chers vont devant", "Premier expiré, premier sorti : la date de péremption la plus proche va devant"],
      ["First in, first served, regardless of dates", "The most expensive products go in front", "First expired, first out: the nearest expiry date goes in front"],
    ),
    C(
      "Un prêt de médicaments entre pharmacies doit être…",
      "A medication loan between pharmacies must be…",
      ["Verbal seulement, entre gens de confiance", "Documenté : produit, quantité, pharmacie prêteuse, date", "Évité dans tous les cas"],
      ["Verbal only, between people who trust each other", "Documented: product, quantity, lending pharmacy, date", "Avoided in all cases"],
    ),
    C(
      "Quelle est la première étape lorsqu'un lot de médicaments est rappelé ?",
      "What is the first step when a medication lot is recalled?",
      ["Mettre le lot en quarantaine, séparé du stock vendable et clairement identifié", "Le dispenser rapidement avant le retrait officiel", "Attendre l'inventaire annuel"],
      ["Quarantine the lot, separated from sellable stock and clearly identified", "Dispense it quickly before the official withdrawal", "Wait for the annual inventory"],
    ),
  ],
  substances: [
    C(
      "Le solde inscrit au registre des stupéfiants doit correspondre à quoi ?",
      "The balance recorded in the narcotics register must match what?",
      ["À la facture du grossiste", "Exactement au stock physique", "À peu près au stock, à quelques unités près"],
      ["The wholesaler invoice", "Exactly the physical stock", "Roughly the stock, within a few units"],
    ),
    C(
      "En quoi consiste le double décompte d'un produit contrôlé ?",
      "What does the double count of a controlled product involve?",
      ["Compter la quantité manipulée et le solde restant, puis comparer au registre", "Compter deux fois plus vite", "Faire compter le produit par le patient"],
      ["Counting the quantity handled and the remaining balance, then comparing to the register", "Counting twice as fast", "Having the patient count the product"],
    ),
    C(
      "Le compte physique ne correspond pas au registre. Quel est le premier réflexe ?",
      "The physical count doesn't match the register. What is the first reflex?",
      ["Corriger le registre soi-même pour qu'il balance", "Attendre la fin du mois", "Recompter, vérifier les transactions récentes et aviser le pharmacien immédiatement"],
      ["Fix the register yourself so it balances", "Wait until the end of the month", "Recount, check recent transactions, and notify the pharmacist immediately"],
    ),
    C(
      "Où attend un produit contrôlé déjà préparé, avant la remise au patient ?",
      "Where does a prepared controlled product wait before hand-over?",
      ["Sur le comptoir, près de la caisse", "Dans la zone sécurisée, jusqu'au moment de la remise", "Dans le sac du patient, préparé à l'avance"],
      ["On the counter, near the cash register", "In the secure area, until the moment of hand-over", "In the patient's bag, prepared ahead of time"],
    ),
    C(
      "Un patient rapporte un flacon de stupéfiant à moitié utilisé. Que fait-on du produit ?",
      "A patient returns a half-used bottle of a narcotic. What happens to the product?",
      ["Il retourne sur la tablette, les comprimés sont intacts", "Il est identifié, isolé en zone sécurisée et détruit selon la procédure documentée — jamais redispensé", "Il est jeté à la poubelle ordinaire"],
      ["It goes back on the shelf — the tablets are intact", "It is identified, isolated in the secure area, and destroyed under the documented procedure — never re-dispensed", "It is thrown in the regular garbage"],
    ),
  ],
  preparations: [
    C(
      "Quand la fiche de préparation se remplit-elle ?",
      "When is the compounding worksheet filled out?",
      ["À la fin, de mémoire", "Au fur et à mesure de la préparation, puis elle est vérifiée par le pharmacien", "Seulement si un problème survient"],
      ["At the end, from memory", "As the preparation progresses, then it is checked by the pharmacist", "Only if a problem occurs"],
    ),
    C(
      "Crème magistrale à 2 %, quantité totale 60 g : quelle quantité de principe actif faut-il peser ?",
      "2% compounded cream, total quantity 60 g: how much active ingredient must be weighed?",
      ["12 g", "0,12 g", "1,2 g"],
      ["12 g", "0.12 g", "1.2 g"],
    ),
    C(
      "Pendant l'habillage stérile, votre gant touche une surface non stérile. Que faites-vous ?",
      "During sterile garbing, your glove touches a non-sterile surface. What do you do?",
      ["Vous le changez immédiatement", "Vous continuez : le contact était bref", "Vous le désinfectez à l'alcool et continuez"],
      ["You change it immediately", "You continue: the contact was brief", "You disinfect it with alcohol and continue"],
    ),
    C(
      "Que protège le principe du « first air » sous la hotte ?",
      "What does the 'first air' principle protect under the hood?",
      ["Le filtre HEPA contre l'usure", "Les surfaces critiques : l'air filtré doit les atteindre sans obstacle", "La vitesse de préparation"],
      ["The HEPA filter from wear", "The critical surfaces: filtered air must reach them unobstructed", "The preparation speed"],
    ),
    C(
      "Une préparation peut-elle être dispensée après sa date limite d'utilisation (DLU) ?",
      "Can a preparation be dispensed after its beyond-use date (BUD)?",
      ["Oui, si les ingrédients expirent plus tard", "Oui, si elle a l'air normale", "Non : la DLU de la préparation gouverne, peu importe la date des ingrédients"],
      ["Yes, if the ingredients expire later", "Yes, if it looks normal", "No: the preparation's BUD governs, regardless of ingredient dates"],
    ),
  ],
  ramq: [
    C(
      "D'où viennent les montants de la participation du patient au régime public (franchise, coassurance) ?",
      "Where do the patient's public-plan cost-sharing amounts (deductible, coinsurance) come from?",
      ["De la mémoire du personnel", "Ils sont fixés par la RAMQ et révisés périodiquement : on lit ce que le système affiche pour la réclamation", "De la pharmacie, qui les choisit"],
      ["From staff memory", "They are set by the RAMQ and revised periodically: read what the system shows for the claim", "From the pharmacy, which chooses them"],
    ),
    C(
      "Le NAM compte combien de caractères, et sous quelle forme ?",
      "How many characters is the NAM, and in what form?",
      ["9 chiffres seulement", "4 lettres suivies de 8 chiffres (12 caractères)", "Le numéro de téléphone du patient"],
      ["9 digits only", "4 letters followed by 8 digits (12 characters)", "The patient's phone number"],
    ),
    C(
      "Une réclamation acceptée par l'assureur remplace-t-elle la vérification du pharmacien ?",
      "Does an insurer-accepted claim replace the pharmacist's check?",
      ["Oui : « payé » veut dire « bon produit »", "Non : la facturation et la dispensation sont deux contrôles distincts", "Seulement pour les renouvellements"],
      ["Yes: 'paid' means 'right product'", "No: billing and dispensing are two separate controls", "Only for refills"],
    ),
    C(
      "Quel est le premier réflexe devant un rejet de réclamation ?",
      "What is the first move when a claim is rejected?",
      ["Annoncer au patient qu'il paie tout", "Resoumettre la même réclamation jusqu'à ce qu'elle passe", "Lire le message de rejet au complet, puis corriger la cause"],
      ["Tell the patient they pay everything", "Resubmit the same claim until it goes through", "Read the full rejection message, then fix the cause"],
    ),
    C(
      "Un médicament d'exception exige généralement quoi ?",
      "What does an exceptional medication generally require?",
      ["Un formulaire rempli par le prescripteur et, selon le cas, une autorisation préalable — sans jamais promettre l'autorisation au patient", "Le paiement comptant du patient", "Un deuxième NAM"],
      ["A form completed by the prescriber and, in some cases, prior authorization — without ever promising the patient it will be granted", "Cash payment by the patient", "A second NAM"],
    ),
  ],
  confidentialite: [
    C(
      "Le conjoint d'une patiente demande la liste de ses médicaments, sans son consentement. Que faites-vous ?",
      "A patient's spouse asks for her medication list, without her consent. What do you do?",
      ["On la lui donne : c'est son conjoint", "On lui montre l'écran, juste un instant", "On refuse avec tact et on réfère au pharmacien"],
      ["Give it to him: he's her spouse", "Show him the screen, just for a second", "Decline tactfully and refer to the pharmacist"],
    ),
    C(
      "Quel réflexe protège des erreurs avec les produits qui se ressemblent (look-alike) ?",
      "Which habit protects against look-alike product errors?",
      ["Se fier à la couleur de la boîte", "Lire l'étiquette au complet trois fois : en prenant le produit, avant le décompte, en le rangeant", "Aller vite : on connaît la tablette par cœur"],
      ["Go by the colour of the box", "Read the full label three times: when picking, before counting, when shelving", "Go fast: you know the shelf by heart"],
    ),
    C(
      "Une erreur de préparation s'est rendue jusqu'au patient. Que faites-vous ?",
      "A preparation error has reached the patient. What do you do?",
      ["La déclarer immédiatement au pharmacien", "La noter pour l'inventaire de fin de mois", "Attendre que le patient s'en aperçoive et revienne"],
      ["Declare it to the pharmacist immediately", "Note it for the month-end inventory", "Wait for the patient to notice and come back"],
    ),
    C(
      "Consulter le dossier d'un voisin « juste pour vérifier », sans le modifier, c'est…",
      "Opening a neighbour's file 'just to check', without changing anything, is…",
      ["Acceptable si on ne modifie rien", "Permis entre collègues", "Une faute de confidentialité grave, même sans modification"],
      ["Acceptable if nothing is changed", "Allowed between colleagues", "A serious confidentiality breach, even without any change"],
    ),
  ],
  service: [
    C(
      "À la remise, avant de donner le sac au patient, que reconfirme-t-on ?",
      "At hand-over, before giving the bag to the patient, what do you reconfirm?",
      ["Son mode de paiement", "Ses deux identifiants : nom complet et date de naissance", "Le nom de son médecin de famille"],
      ["Their payment method", "Their two identifiers: full name and date of birth", "Their family doctor's name"],
    ),
    C(
      "Un médicament prescrit « au besoin seulement » va-t-il dans le pilulier ?",
      "Does a medication prescribed 'as needed only' go into the pill organizer?",
      ["Oui, dans l'alvéole du coucher", "Oui, dans l'alvéole du matin", "Non : il reste dans son contenant d'origine"],
      ["Yes, in the bedtime cell", "Yes, in the morning cell", "No: it stays in its original container"],
    ),
    C(
      "Le délai réel d'une préparation passe de 15 à 40 minutes. Que faites-vous ?",
      "A preparation's real wait time goes from 15 to 40 minutes. What do you do?",
      ["Prévenir le patient du nouveau délai dès maintenant, en expliquant la raison", "Ne rien dire et espérer qu'il patiente", "Passer son ordonnance après toutes les autres"],
      ["Tell the patient the new wait time now, explaining the reason", "Say nothing and hope they wait", "Put their prescription after everyone else's"],
    ),
    C(
      "Un patient fâché hausse le ton au comptoir. Quelle est la bonne approche ?",
      "An angry patient raises their voice at the counter. What is the right approach?",
      ["Haussser le ton aussi pour se faire entendre", "Écouter sans interrompre, reformuler son problème, puis proposer une démarche concrète", "Lui dire de se calmer ou de quitter la pharmacie"],
      ["Raise your voice too so you're heard", "Listen without interrupting, restate their problem, then propose a concrete next step", "Tell them to calm down or leave the pharmacy"],
    ),
  ],
};

/** Lessons per module (must match content.ts MODULES lesson counts). */
export const LESSON_COUNTS: Record<ModuleId, number> = {
  accueil: 4,
  decomptage: 4,
  inventaire: 4,
  substances: 5,
  confidentialite: 4,
  service: 4,
  preparations: 5,
  ramq: 5,
};

/** Minimum seconds spent on a lesson before it can count toward completion. */
export const MIN_LESSON_DWELL_SECONDS = 20;
