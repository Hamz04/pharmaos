// Server-only quiz data: answer keys, per-question explanations, and
// option counts for PharmaOS module quizzes. This file is NEVER imported
// by the client — grading and reveal happen through actions so the
// client bundle ships no answer keys.

export interface QuizMeta {
  answers: number[];
  optionCounts: number[];
  why: { fr: string; en: string }[];
}

export const QUIZ_DATA: Record<string, QuizMeta> = {
  accueil: {
    answers: [2, 1, 0, 2, 0, 1],
    optionCounts: [6, 4, 4, 4, 4, 4],
    why: [
      { fr: "0,88 mg au lieu de 0,088 mg : dix fois la dose. Les concentrations avec des zéros sont le piège classique de la saisie — d'où la relecture champ par champ contre l'originale.", en: "0.88 mg instead of 0.088 mg: ten times the dose. Strengths with zeros are the classic data-entry trap — hence field-by-field proofreading against the original." },
      { fr: "Un symptôme nouveau depuis le début d'un traitement est une question clinique : elle va au pharmacien, même (surtout) quand la pharmacie déborde.", en: "A new symptom since starting a treatment is a clinical question: it goes to the pharmacist, even (especially) when the pharmacy is slammed." },
      { fr: "On demande la date de naissance, on ne la suggère jamais : un patient distrait répondra « oui » à la mauvaise date, et le mauvais dossier partira avec lui.", en: "Ask for the date of birth — never suggest it: a distracted patient will say 'yes' to the wrong date, and the wrong file will leave with him." },
      { fr: "On ne devine jamais une ordonnance, même « par prudence » : la moitié d'une dose peut être aussi dangereuse que le double. Le doute va au pharmacien.", en: "Never guess on a prescription, even 'to be safe': half a dose can be as dangerous as double. Doubt goes to the pharmacist." },
      { fr: "Une allergie déclarée s'inscrit au dossier immédiatement et se signale au pharmacien : c'est une information de sécurité, pas une note de service.", en: "A stated allergy is recorded in the file immediately and flagged to the pharmacist: it's safety information, not a service note." },
      { fr: "Le NAM sert à la facturation des médicaments couverts par le régime public d'assurance médicaments de la RAMQ.", en: "The NAM is used to bill medications covered by the RAMQ public prescription drug insurance plan." },
    ],
  },
  decomptage: {
    answers: [1, 3, 2, 1, 2, 1],
    optionCounts: [4, 5, 4, 4, 4, 4],
    why: [
      { fr: "Le plateau contient 35 comprimés (7 groupes de 5) pour une ordonnance de 30 : 5 comprimés retournent dans la bouteille de stock, après le décompte complet.", en: "The tray holds 35 tablets (7 groups of 5) for a prescription of 30: 5 tablets go back into the stock bottle, after the count is complete." },
      { fr: "L'étiquette indique 30 alors que l'ordonnance demande 90. C'est exactement le genre d'erreur que la comparaison étiquette–ordonnance, avant la vérification finale, est là pour attraper.", en: "The label says 30 while the prescription calls for 90. This is exactly the kind of error the label-to-prescription comparison, before the final check, exists to catch." },
      { fr: "Un décompte interrompu n'est plus fiable, peu importe la qualité de votre mémoire. On recommence depuis le début — c'est non négociable.", en: "An interrupted count is no longer reliable, no matter how good your memory is. Restart from the beginning — non-negotiable." },
      { fr: "Le plateau attend; les gens d'abord — mais le décompte, lui, repart à zéro. Aucune note « environ » n'existe en pharmacie.", en: "The tray can wait; people come first — but the count restarts from zero. There is no such thing as an 'about' note in a pharmacy." },
      { fr: "Un comprimé qui a touché une surface non contrôlée ne retourne ni dans le stock ni chez le patient : il est détruit selon la procédure.", en: "A tablet that touched an uncontrolled surface goes back neither to stock nor to the patient: it is destroyed per procedure." },
      { fr: "Les résidus d'un produit peuvent contaminer le suivant. Nettoyage systématique après les produits poudreux, et plateau dédié pour les produits à risque comme les pénicillines lorsque la pharmacie le prévoit.", en: "Residue from one product can contaminate the next. Always clean after powdery products, and use a dedicated tray for high-risk products like penicillins where the pharmacy does so." },
    ],
  },
  inventaire: {
    answers: [2, 0, 1, 1, 2, 1],
    optionCounts: [5, 4, 4, 4, 4, 4],
    why: [
      { fr: "Vous avez compté 10, pas 12 : le bordereau doit refléter le compte réel, et l'écart de 2 unités est signalé au grossiste. Un bordereau « copié sur la facture » détruit le contrôle d'inventaire.", en: "You counted 10, not 12: the slip must reflect the real count, and the 2-unit discrepancy is reported to the wholesaler. A slip 'copied from the invoice' defeats inventory control." },
      { fr: "Les produits réfrigérés vont au frigo immédiatement, entre 2 °C et 8 °C — jamais au congélateur. La paperasse attend; la chaîne du froid, non.", en: "Refrigerated products go straight into the fridge, between 2 °C and 8 °C — never the freezer. Paperwork can wait; the cold chain can't." },
      { fr: "Premier expiré, premier sorti : la date la plus proche va devant, peu importe l'ordre d'arrivée des boîtes. Sinon, les boîtes de 2027-03 expirent au fond de la tablette.", en: "First expired, first out: the nearest date goes in front, regardless of arrival order. Otherwise the 2027-03 boxes expire at the back of the shelf." },
      { fr: "Trente secondes pour mettre la chaîne du froid à l'abri, puis le reste. Nuance importante (monographie de l'insuline glargine) : le produit non ouvert se garde au réfrigérateur entre 2 °C et 8 °C, mais une fois en cours d'utilisation, l'insuline glargine reste stable jusqu'à 28 jours sous 30 °C, à l'abri de la chaleur et de la lumière directes. Quelques heures à température ambiante ne veulent donc pas dire « à jeter » : on ne jette jamais sur-le-champ — la décision suit la monographie du produit et revient au pharmacien. Par contre, on ne congèle jamais l'insuline : un produit qui a gelé est jeté.", en: "Thirty seconds to secure the cold chain, then everything else. Important nuance (insulin glargine product monograph): unopened product is stored in the fridge between 2 °C and 8 °C, but once in use, insulin glargine remains stable for up to 28 days below 30 °C, away from direct heat and light. A few hours at room temperature therefore does not mean 'discard it': never discard on the spot — the decision follows the product monograph and belongs to the pharmacist. Insulin must never freeze, though: a product that has frozen is discarded." },
      { fr: "Un produit expiré ne doit jamais être dispensé : on le retire sur-le-champ et on suit la procédure. La date sur une bouteille ne se « corrige » jamais.", en: "An expired product must never be dispensed: remove it on the spot and follow procedure. The date on a bottle is never 'corrected'." },
      { fr: "Le pharmacien gère les alternatives thérapeutiques; l'ATP explore les prêts entre pharmacies et tient la patiente informée d'un plan réaliste — avant qu'elle soit à court.", en: "The pharmacist manages therapeutic alternatives; the ATP explores inter-pharmacy loans and keeps the patient informed with a realistic plan — before she runs out." },
    ],
  },
  substances: {
    answers: [2, 0, 1, 1, 2, 1, 1],
    optionCounts: [4, 4, 4, 4, 4, 4, 4],
    why: [
      { fr: "210 − 20 = 190, pas 195. La ligne de 10:15 est fausse — et la ligne suivante hérite de l'erreur. C'est pour cela que le registre se vérifie ligne par ligne, pas seulement au solde final.", en: "210 − 20 = 190, not 195. The 10:15 line is wrong — and the next line inherits the error. That's why the register is verified line by line, not just at the final balance." },
      { fr: "Le double décompte après chaque manipulation fait balancer le registre avec le stock réel : c'est le contrôle de base des substances contrôlées, et il se fait avant de ranger, pas plus tard.", en: "The double count after every handling keeps the register balanced with the real stock: the core control for controlled substances, done before putting things away — not later." },
      { fr: "Un écart ne se corrige jamais en silence et ne se lègue pas au quart suivant : on recompte, on documente, et le pharmacien est avisé avant votre départ.", en: "A discrepancy is never silently corrected or handed to the next shift: recount, document, and the pharmacist is notified before you leave." },
      { fr: "Les substances contrôlées sont conservées dans un lieu sécurisé dont l'accès est limité au personnel autorisé — jamais sur les tablettes ouvertes, peu importe la commodité.", en: "Controlled substances are kept in a secure location with access limited to authorized staff — never on open shelves, no matter how convenient." },
      { fr: "La traçabilité complète — produit, quantité, date, ordonnance, solde — est ce qui rend le registre vérifiable en tout temps, comprimé par comprimé.", en: "Full traceability — product, quantity, date, prescription, balance — is what makes the register auditable at any time, tablet by tablet." },
      { fr: "Les pertes et vols de substances contrôlées font l'objet d'une déclaration obligatoire dans les délais prescrits — dès la découverte, pas à l'inventaire suivant.", en: "Losses and thefts of controlled substances must be reported within the prescribed timelines — as soon as they're discovered, not at the next inventory." },
      { fr: "Un médicament rapporté par un patient n'est jamais redispensé, quel que soit son état : il est identifié, isolé dans la zone sécurisée et détruit selon la procédure documentée (registre, témoin, signatures), sous la responsabilité du pharmacien.", en: "A patient-returned medication is never re-dispensed, whatever its condition: it is identified, isolated in the secure area, and destroyed under the documented procedure (register, witness, signatures), under the pharmacist's responsibility." },
    ],
  },
  preparations: {
    answers: [2, 0, 1, 0, 1, 0],
    optionCounts: [5, 4, 4, 4, 4, 4],
    why: [
      { fr: "2 % de 60 g = 1,2 g de principe actif. La fiche indique 12 g — dix fois trop — alors que la base (58,8 g) est juste. C'est l'erreur de virgule classique, invisible dans le produit fini : d'où la vérification du calcul AVANT la pesée.", en: "2% of 60 g = 1.2 g of active ingredient. The worksheet says 12 g — ten times too much — while the base (58.8 g) is right. This is the classic decimal error, invisible in the finished product: hence checking the calculation BEFORE weighing." },
      { fr: "C1 × V1 = C2 × V2 : 10 × V1 = 0,5 × 120 → V1 = 60 ÷ 10 = 6 mL de concentré, complété à 120 mL. On écrit le calcul et on le refait à l'envers avant de mesurer.", en: "C1 × V1 = C2 × V2: 10 × V1 = 0.5 × 120 → V1 = 60 ÷ 10 = 6 mL of concentrate, topped up to 120 mL. Write the calculation down and run it backwards before measuring." },
      { fr: "Un gant contaminé ne se « désinfecte » pas et on ne termine pas le geste en cours : on arrête, on change de gant selon la procédure, et le pharmacien évalue si la préparation en cours est compromise.", en: "A contaminated glove isn't 'disinfected' and you don't finish the current step: stop, change gloves per procedure, and the pharmacist assesses whether the preparation in progress is compromised." },
      { fr: "Le « first air » : l'air filtré de la hotte doit atteindre les surfaces critiques sans obstacle. Une main ou un objet entre le filtre HEPA et le septum projette des particules sur la surface critique — la préparation est contaminée, même si le geste est rapide.", en: "'First air': the hood's filtered air must reach critical surfaces unobstructed. A hand or object between the HEPA filter and the septum sheds particles onto the critical surface — the preparation is contaminated, however quick the gesture." },
      { fr: "La DLU est la date limite de LA PRÉPARATION, fixée selon son type et ses conditions de conservation : elle prime sur les dates des ingrédients. Après la DLU, on ne dispense plus — et on ne « prolonge » jamais une DLU soi-même.", en: "The BUD is THE PREPARATION's own limit date, set by its type and storage conditions: it overrides ingredient dates. After the BUD, it is no longer dispensed — and a BUD is never 'extended' on your own." },
      { fr: "La traçabilité d'une magistrale repose sur la fiche de préparation complète : ingrédients et numéros de lot, quantités réelles, DLU attribuée, signatures et vérification du pharmacien. Sans elle, impossible de retracer un lot d'ingrédient problématique.", en: "A compound's traceability rests on the complete worksheet: ingredients and lot numbers, actual quantities, the assigned BUD, signatures, and the pharmacist's check. Without it, a problem ingredient lot can never be traced." },
    ],
  },
  ramq: {
    answers: [2, 1, 1, 1, 2, 1],
    optionCounts: [5, 4, 4, 4, 4, 4],
    why: [
      { fr: "Le NAM saisi est « GAGM » alors que la carte indique « GAMM » : deux lettres inversées. Le NAM se saisit caractère par caractère à partir de la carte physique — jamais de mémoire, jamais depuis une ancienne étiquette.", en: "The NAM entered is 'GAGM' while the card shows 'GAMM': two swapped letters. The NAM is entered character by character from the physical card — never from memory, never from an old label." },
      { fr: "Une carte expirée se gère par la vérification et l'explication : motif du rejet, démarches de renouvellement de la carte, et conduite à tenir décidée par le pharmacien. On ne force jamais une réclamation avec un ancien NAM, et on ne facture jamais au dossier d'un proche.", en: "An expired card is handled by verification and explanation: the rejection reason, the card-renewal steps, and the course of action decided by the pharmacist. Never force a claim through with an old NAM, and never bill to a relative's file." },
      { fr: "« Trop hâtif » se vérifie, ne se contourne jamais : on lit le message au complet et on compare les dates et quantités déjà servies au dossier avant d'expliquer. Changer la date de service pour contourner un rejet est une fausse déclaration.", en: "'Too soon' is verified, never worked around: read the full message and compare dates and quantities already served in the file before explaining. Changing the service date to bypass a rejection is a false statement." },
      { fr: "Un médicament non inscrit au formulaire relève du pharmacien : médicament d'exception (formulaire du prescripteur, autorisation) ou alternative couverte. L'ATP lit le message, vérifie le statut et réfère — il ne substitue jamais de lui-même.", en: "A drug not on the formulary is the pharmacist's call: exceptional medication (prescriber's form, authorization) or a covered alternative. The ATP reads the message, checks the status, and refers — never substitutes on their own." },
      { fr: "60 comprimés à raison de 2 par jour = 30 jours de traitement, pas 10. Une durée incohérente avec la quantité et la posologie est une cause classique de rejet ou d'ajustement : chaque champ transmis se relit contre l'ordonnance.", en: "60 tablets at 2 a day = 30 days' supply, not 10. A days' supply inconsistent with quantity and directions is a classic cause of rejection or adjustment: every transmitted field is proofread against the prescription." },
      { fr: "Franchise et coassurance sont fixées par la RAMQ et révisées périodiquement : la seule source fiable au comptoir est ce que le système affiche pour la réclamation de CE patient. Citer un montant de mémoire, c'est risquer d'induire le patient en erreur.", en: "The deductible and coinsurance are set by the RAMQ and revised periodically: the only reliable source at the counter is what the system shows for THIS patient's claim. Quoting from memory risks misleading the patient." },
    ],
  },
  confidentialite: {
    answers: [1, 1, 1, 2, 1, 1],
    optionCounts: [4, 4, 4, 4, 4, 4],
    why: [
      { fr: "Les renseignements d'un patient ne se partagent pas avec un tiers sans son consentement — même un conjoint bien intentionné. On refuse avec tact et on réfère au pharmacien.", en: "A patient's information is never shared with a third party without consent — even a well-meaning spouse. Decline tactfully and refer to the pharmacist." },
      { fr: "Un écran déverrouillé donne accès aux dossiers de tous les patients à n'importe qui passe derrière le comptoir. On verrouille dès qu'on quitte le poste, même pour une minute.", en: "An unlocked screen exposes every patient's file to anyone walking behind the counter. Lock it whenever you leave the workstation, even for a minute." },
      { fr: "Le nom correspond, mais la date de naissance est celle de l'autre patiente. C'est exactement pour ce cas que la remise se fait avec deux identifiants, jamais avec le nom seul.", en: "The name matches, but the date of birth is the other patient's. This is exactly why hand-over uses two identifiers, never the name alone." },
      { fr: "Toute erreur rendue au patient est déclarée immédiatement au pharmacien : la sécurité du patient d'abord, et l'incident est documenté au registre.", en: "Any error that reached the patient is declared to the pharmacist immediately: patient safety first, and the incident is documented in the register." },
      { fr: "Les produits look-alike / sound-alike sont une cause majeure d'erreurs. La triple lecture de l'étiquette complète — prendre, compter, ranger — est le réflexe qui les neutralise.", en: "Look-alike / sound-alike products are a major cause of errors. Reading the full label three times — pick, count, shelve — is the habit that neutralizes them." },
      { fr: "Le registre sert à apprendre : interruptions, rangement, surcharge — on corrige les causes, pas les personnes. C'est ce qui rend la déclaration sécuritaire et utile.", en: "The register exists to learn: interruptions, shelving, overload — fix causes, not people. That's what makes reporting safe and useful." },
    ],
  },
  service: {
    answers: [3, 2, 1, 1, 1, 1],
    optionCounts: [4, 4, 4, 4, 4, 4],
    why: [
      { fr: "L'acétaminophène « au besoin » ne va pas dans le pilulier : il reste dans son contenant d'origine, pris selon les symptômes. Un médicament au besoin placé au coucher serait pris chaque soir sans raison.", en: "As-needed acetaminophen doesn't go in the organizer: it stays in its original container, taken based on symptoms. A PRN medication placed at bedtime would be taken every night for no reason." },
      { fr: "Un nouveau traitement mérite les conseils du pharmacien. L'ATP facilite la rencontre — il ne la remplace pas, même quand l'étiquette semble claire.", en: "A new treatment deserves the pharmacist's counselling. The ATP facilitates that conversation — doesn't replace it, even when the label looks clear." },
      { fr: "La remise est le dernier point de contrôle : nom et date de naissance confirment qu'on donne le bon sac à la bonne personne — surtout quand deux patientes portent le même nom.", en: "Hand-over is the last control point: name and date of birth confirm the right bag goes to the right person — especially when two patients share a name." },
      { fr: "Un délai annoncé honnêtement et mis à jour garde la confiance du patient; un délai caché la détruit. On prévient avant l'expiration du délai promis, pas après.", en: "An honestly announced, updated wait time keeps the patient's trust; a hidden delay destroys it. Update before the promised time expires, not after." },
      { fr: "On ne promet jamais un renouvellement qu'on ne peut pas autoriser : on explique les démarches en cours et le délai de réponse. Avec deux jours de marge, la démarche a le temps d'aboutir.", en: "Never promise a renewal you can't authorize: explain the steps underway and the response timeline. With two days of medication left, the process has time to work." },
      { fr: "Un changement d'ordonnance en cours de semaine invalide le pilulier préparé : il est refait ou corrigé sous la direction du pharmacien, avant la prochaine prise — jamais par le patient lui-même.", en: "A mid-week prescription change invalidates the prepared organizer: it is redone or corrected under the pharmacist's direction, before the next dose — never by the patient themselves." },
    ],
  },
};
