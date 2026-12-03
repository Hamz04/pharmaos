// Engineering log for PharmaOS — the single source of truth for the
// in-app engineering log page AND the downloadable .txt file. Update this
// text in the same change as any feature it describes.

export const ENG_LOG_TEXT = `PharmaOS — JOURNAL D'INGÉNIERIE / ENGINEERING LOG
==================================================
Produit : PharmaOS — application de formation des assistants techniques
en pharmacie (ATP) pour les pharmacies du Québec (Montréal).
Public : l'assistant technique (utilisateur) et le pharmacien
propriétaire (acheteur / gestionnaire d'équipe).
Langues : français d'abord, anglais par interrupteur (FR/EN).
Thème : vert lime sur fond blanc.
Version du journal : ronde 3 (profondeur du contenu, piste d'audit du
propriétaire, bibliothèque vidéo amorcée, préparation à la mise en
production de l'authentification). La ronde 2 couvrait l'intégrité de
la formation, les domaines de connaissances, les capsules et l'aide
IA éducative.

--------------------------------------------------
1. EXIGENCES (REQUIREMENTS)
--------------------------------------------------
1.1 Contexte métier
- Au Québec, l'assistant technique en pharmacie (ATP) assiste le
  pharmacien : accueil, saisie des ordonnances, préparation, décompte,
  inventaire, substances contrôlées, confidentialité, service.
- Le pharmacien demeure responsable de l'ensemble des activités de la
  pharmacie (cadre de l'Ordre des pharmaciens du Québec). L'application
  ne remplace ni le pharmacien, ni le jugement professionnel.
- Modèle commercial : le propriétaire achète et gère; les assistants
  se forment à l'intérieur de l'application.

1.2 Exigences fonctionnelles
- Comptes à deux rôles (propriétaire / assistant), courriel + mot de
  passe, choix du rôle à l'inscription.
- Le propriétaire crée sa pharmacie à l'inscription; l'assistant
  rejoint une pharmacie existante (liste) ou est créé par le
  propriétaire depuis le tableau de bord.
- Formation des assistants : 6 modules tutoriels (24 leçons), quiz de
  scénarios (36 questions), entraîneur de décompte de pilules,
  bibliothèque vidéo par pharmacie, capsules de formation courtes.
- Intégrité de la formation : un module ne se termine que si chaque
  leçon a été réellement lue (temps minimum par leçon, défilement
  jusqu'au bas de la leçon) et sa question de vérification réussie.
  Le temps passé par module est journalisé.
- Quiz : ordre des questions et ordre des options mélangés à chaque
  tentative; clés de réponses uniquement côté serveur; notation
  entièrement côté serveur; note de passage 80 %.
- Tableau de bord propriétaire : progression de l'équipe (modules,
  quiz, précision au décompte, temps de formation par module),
  ajout et retrait d'assistants.
- Contenu structuré par six domaines de connaissances : Médicaments,
  Comptage, Calculs, Ordonnances, Inventaire, Procédures.
- Aide IA strictement éducative : elle explique la formation, elle ne
  prend jamais de décision de dispensation (voir section 7).
- Journal d'ingénierie consultable dans l'application et
  téléchargeable en fichier .txt (le présent document).

1.3 Exigences non fonctionnelles
- Mobile d'abord : utilisable à 390 px sans défilement horizontal;
  cibles tactiles d'au moins 36 px; champs de saisie à 16 px (pas de
  zoom automatique iOS).
- Sécurité : mots de passe hachés (PBKDF2-SHA-256, sel par
  utilisateur), jetons de session opaques (30 jours), vérification
  des rôles côté serveur à chaque action, aucune clé de réponse dans
  le code client.
- Aucune donnée externe au moment de l'exécution : tout l'état est
  produit par les utilisateurs via les actions du serveur.

--------------------------------------------------
2. ARCHITECTURE
--------------------------------------------------
2.1 Vue d'ensemble
- Application web à artefact unique : client React (TypeScript) +
  actions serveur typées + base SQLite (Drizzle ORM), migrations SQL
  versionnées dans drizzle/.
- Le client n'appelle le serveur que par des actions typées
  (createActionClient); aucun appel d'API ad hoc.

2.2 Modèle de données (tables)
- pharmacies : une ligne par pharmacie (créée par le propriétaire).
- users : propriétaires et assistants; chaque utilisateur appartient
  à exactement une pharmacie; mot de passe stocké en haché PBKDF2.
- sessions : jetons de connexion opaques, expiration 30 jours.
- module_progress : modules terminés + seconds_spent (temps total
  des leçons au moment de l'achèvement).
- lesson_progress : par utilisateur, module et leçon — dwell_seconds
  (temps de lecture cumulé), scrolled_to_bottom, check_passed.
- quiz_attempts : tentatives notées (score, total, réussite).
- quiz_attempt_tokens : une ligne par tentative commencée; contient
  l'ordre mélangé des questions et des options (JSON) pour relier les
  réponses mélangées du client aux clés serveur; expiration 30 min;
  supprimée à la remise du quiz.
- pill_sessions : séances de l'entraîneur de décompte (cible, compté,
  exact, secondes).
- videos : bibliothèque vidéo par pharmacie (lien, module associé,
  auteur, drapeau is_sample pour les exemples de départ).
- auth_codes : codes à 6 chiffres à usage unique (vérification du
  courriel, 24 h; réinitialisation du mot de passe, 30 min); un seul
  code vivant par utilisateur et par usage. users.email_verified
  marque la confirmation du courriel.
- review_logs : sessions de révision (répétition espacée) par
  assistant et par module.

2.3 Contenu pédagogique
- Le contenu d'affichage (leçons, questions, options, visuels) vit
  dans le client (content.ts, checks.ts, capsuleData.ts).
- Les clés de réponses et les explications vivent UNIQUEMENT côté
  serveur (server/src/quizData.ts, server/src/lessonData.ts) et ne
  sont jamais importées par le client : le paquet client ne contient
  aucune clé.
- L'aide IA passe par l'inférence du serveur (ctx.inference) dans une
  action dédiée, avec garde-fou (section 7).

--------------------------------------------------
3. IMPLÉMENTATION (IMPLEMENTATION)
--------------------------------------------------
3.1 Authentification et rôles
- Inscription / connexion : PBKDF2-SHA-256 (100 000 itérations, sel
  aléatoire 16 octets par utilisateur); comparaison en clair jamais
  stockée. Session = jeton opaque (double UUID) stocké côté serveur.
- Chaque action exige le rôle approprié (requireAssistant /
  requireOwner) avant tout accès aux données; un propriétaire ne voit
  que sa pharmacie, un assistant que ses propres résultats.

3.2 Modules et portes de lecture (completion gates)
- Chaque leçon est suivie par le client : un observateur
  d'intersection accumule le temps pendant lequel la leçon est
  visible (dwell) et détecte l'atteinte du bas de la leçon
  (scroll-to-bottom). Le progrès est envoyé au serveur
  (recordLessonProgress) périodiquement et à la sortie du module.
- Porte serveur : dwell >= 20 s par leçon ET bas atteint ET question
  de vérification réussie. La vérification (1 question par leçon,
  3 options) est notée côté serveur (checkLessonAnswer); la clé ne
  quitte jamais le serveur.
- completeModule revérifie TOUTES les portes côté serveur avant
  d'écrire module_progress, et y inscrit le temps total des leçons.
  Un appel direct à l'action sans lecture réelle est refusé.

3.3 Quiz mélangés, notation serveur
- startQuizAttempt génère un ordre de questions et un ordre d'options
  par question (Fisher-Yates), les stocke dans quiz_attempt_tokens et
  ne renvoie au client que les indices d'ordre (aucune clé).
- Le client affiche questions et options dans l'ordre mélangé; pour
  les questions « trouvez l'erreur », les lignes du document visuel
  suivent le même mélange.
- revealQuizAnswer renvoie, après chaque réponse, le verdict, l'option
  correcte (dans l'ordre mélangé) et l'explication — calculés côté
  serveur à partir du mélange stocké.
- submitQuiz relie chaque réponse mélangée à la question et à l'option
  d'origine, compare aux clés (quizData.ts), applique la note de
  passage de 80 % et consomme le jeton de tentative.
- Questions chronométrées : compte à rebours de 20 s; à l'expiration,
  la réponse vaut -1 (toujours fausse), comme avant.

3.4 Entraîneur de décompte
- Plateau interactif : médicaments courants au Québec, 3 niveaux de
  difficulté, quantités typiques; chaque versement est journalisé
  (logPillSession) et alimente la précision affichée à l'assistant et
  au propriétaire.

3.5 Bibliothèque vidéo
- Le propriétaire ajoute des liens https (YouTube, Vimeo, fichier
  vidéo). Intégration : youtube-nocookie pour YouTube, lecteur Vimeo,
  <video> pour les fichiers directs; les autres liens s'ouvrent dans
  un nouvel onglet. Suppression réservée au propriétaire de la
  pharmacie.

3.6 Capsules de formation et domaines
- Six domaines structurent modules et capsules (champ area).
- 8 capsules courtes (5 à 8 min) : titre, domaine, niveau (Débutant /
  Intermédiaire / Avancé), durée, texte ciblé, points clés; grille
  d'exploration avec images et filtres par domaine.

3.7 Correction chaîne du froid — insuline glargine
- Vérifié contre la monographie / l'étiquetage du produit (Lantus,
  étiquette FDA via DailyMed) : produit NON ouvert au réfrigérateur
  entre 2 °C et 8 °C jusqu'à péremption; produit EN UTILISATION
  stable jusqu'à 28 jours sous 30 °C, à l'abri de la chaleur et de la
  lumière directes; ne jamais congeler — un produit gelé est jeté.
- Le texte précédent (« une insuline oubliée à température pièce
  pendant des heures peut devoir être jetée ») surestimait la règle :
  corrigé dans la leçon Inventaire et dans l'explication de la
  question chronométrée correspondante. La décision après une
  excursion de température suit la monographie et revient au
  pharmacien. La plage frigo 2 °C à 8 °C (correcte) est conservée.

--------------------------------------------------
4. TESTS (TESTING)
--------------------------------------------------
- Compilation TypeScript stricte (strict, noUncheckedIndexedAccess)
  du client et du serveur à chaque livraison.
- Vérification des clés : les 36 clés extraites du contenu d'origine
  correspondent exactement aux clés serveur historiques
  (accueil [2,1,0,2,0,1], décomptage [1,3,2,1,2,1], inventaire
  [2,0,1,1,2,1], substances [2,0,1,1,2,1], confidentialité
  [1,1,1,2,1,1], service [3,2,1,1,1,1]) — la migration des clés vers
  le serveur n'a changé aucune bonne réponse.
- Audit automatisé de l'artefact : chargement bureau et mobile,
  erreurs de console, débordement horizontal à 390 px, images,
  libellés accessibles.
- Parcours vérifiés manuellement par les actions : inscription des
  deux rôles, portes de leçon (refus sans lecture, acceptation après
  lecture + vérification), tentative de quiz mélangée notée de bout en
  bout, refus de l'aide IA sur une question de dispensation, ajout /
  suppression de vidéos et d'assistants.
- Cas limites : jeton de tentative expiré ou réutilisé (refusé),
  réponse chronométrée expirée (-1), écart d'inventaire dans les
  questions « trouvez l'erreur » (les lignes mélangées restent
  cohérentes avec la notation).

--------------------------------------------------
5. DÉPLOIEMENT (DEPLOYMENT)
--------------------------------------------------
- Livraison par la plateforme d'artefacts : build du client, exécution
  des migrations Drizzle en attente (ex. 0004 : lesson_progress,
  quiz_attempt_tokens, module_progress.seconds_spent), publication.
- Les migrations sont additives : les comptes, pharmacies et hachés
  de mots de passe existants sont préservés d'une version à l'autre.
- Aucun service externe à configurer; aucun secret dans le code.

--------------------------------------------------
6. MAINTENANCE
--------------------------------------------------
- Contenu : pour modifier une question, éditer content.ts (affichage)
  ET quizData.ts / lessonData.ts (clés, explications) dans le même
  changement; le nombre d'options par question (optionCounts) doit
  suivre. Toute nouvelle leçon exige sa question de vérification et
  sa clé serveur, et LESSON_COUNTS doit correspondre au nombre réel
  de leçons.
- Ce journal se met à jour dans le même changement que la
  fonctionnalité qu'il décrit (source unique : client/src/engLogText.ts,
  utilisée par la page et par le téléchargement .txt).
- Données : croissance bornée par la taille des équipes; le tableau
  de bord agrège à la lecture; les jetons de tentative expirent après
  30 minutes et sont supprimés à la remise.
- Sécurité : ne jamais réintroduire de clé de réponse côté client;
  toute nouvelle action vérifie la session et le rôle avant d'agir.

--------------------------------------------------
7. GARDE-FOU DE SÉCURITÉ — AIDE IA ÉDUCATIVE
--------------------------------------------------
- L'aide IA distingue les questions ÉDUCATIVES des décisions de
  DISPENSATION réelles. Exemples autorisés : « Comment compter 30
  capsules dans un exercice de formation ? », « Quelle est la
  différence entre un comprimé et une capsule ? ».
- Exemple refusé : « Ce patient doit-il prendre ce médicament deux
  fois par jour ? » — l'assistant ne détermine ni ne modifie jamais
  les instructions d'un patient; il redirige vers le pharmacien et
  l'ordonnance vérifiée.
- Double protection : (1) un filtre déterministe côté serveur refuse
  d'emblée les formulations de décision évidentes, avant tout appel
  au modèle; (2) le modèle classe chaque question (éducative /
  dispensation / hors sujet) sous une consigne stricte, et toute
  classification « dispensation » affiche le refus officiel de
  l'application, jamais un texte libre du modèle.
- L'assistant n'invente jamais d'instructions de médicament et ne
  remplace jamais le jugement professionnel. La frontière est visible
  dans l'interface (bannière, exemples autorisés / refusés, étiquette
  sur chaque réponse).

--------------------------------------------------
8. RÉFÉRENCE DES FONCTIONNALITÉS (FEATURE REFERENCE)
--------------------------------------------------
- Authentification : inscription (rôle + pharmacie), connexion,
  session 30 jours, déconnexion. [actions: signup, login, logout, me,
  listPharmacies]
- Espace assistant : accueil avec progression, entraîneur de
  décompte, statistiques personnelles, modules, quiz, capsules,
  vidéos, aide IA, journal.
- Modules (8) : Accueil et saisie des ordonnances (Ordonnances);
  Décompte et conditionnement (Comptage); Inventaire et réception
  (Inventaire); Substances contrôlées et registres (Procédures,
  5 leçons); Confidentialité et sécurité (Procédures); Service à la
  clientèle et piluliers (Médicaments); Préparations magistrales et
  stériles (avancé, Procédures, 5 leçons); Facturation RAMQ et
  réclamations (avancé, Ordonnances, 5 leçons). Portes de lecture et
  temps journalisé pour tous.
- Quiz (49 questions) : types mcq, « trouvez l'erreur »
  (spot), chronométré (20 s), décompte (count); visuels : étiquettes,
  registre, pilulier, plateau, scène au comptoir; mélange complet;
  notation serveur; passage à 80 %.
- Capsules (10) : Les formes pharmaceutiques (Médicaments, 5 min,
  Débutant); Le comptage des médicaments (Comptage, 8 min, Débutant);
  Quantités et calculs du comptoir (Calculs, 7 min, Intermédiaire);
  Comprendre une ordonnance (Ordonnances, 7 min, Intermédiaire);
  Gestion des médicaments (Inventaire, 6 min, Débutant); Procédures
  au comptoir (Procédures, 6 min, Intermédiaire); Le registre des
  substances contrôlées (Procédures, 8 min, Avancé); Piluliers
  hebdomadaires (Médicaments, 7 min, Intermédiaire).
- Entraîneur de décompte : 10 médicaments, 3 niveaux, série exacte,
  historique des séances.
- Tableau de bord propriétaire : résumé d'équipe, ajout / retrait
  d'assistants, détail par assistant (modules, quiz, précision,
  temps de formation total et par module, dernière activité),
  historique complet des tentatives de quiz et des séances de
  décompte, export CSV et rapport PDF/imprimable du dossier de
  formation de l'équipe.
  [actions: getTeamDashboard, exportTeamRecord, addAssistant,
  removeAssistant]
- Vidéos : liste par pharmacie, filtre par module, ajout / suppression
  (propriétaire), intégrations YouTube-nocookie / Vimeo / fichier.
  [actions: listVideos, addVideo, deleteVideo]
- Aide IA : question éducative -> réponse; décision de dispensation
  -> refus + redirection pharmacien. [action: askHelper]
- Journal d'ingénierie : page lisible + téléchargement .txt (le
  présent document).
- Internationalisation : FR par défaut, EN par interrupteur, choix
  mémorisé localement; dates en fr-CA / en-CA.

--------------------------------------------------
9. RONDE 3 — CONTENU AVANCÉ, AUDIT, VIDÉOS, AUTH
--------------------------------------------------
9.1 Bibliothèque vidéo amorcée
- La bibliothèque ne s'ouvre plus vide : à la première consultation
  d'une pharmacie sans vidéo, 3 vidéos d'exemple sont créées
  (drapeau is_sample) : démonstration de décompte de pilules
  (décomptage), salle blanche virtuelle et technique stérile
  (préparations), scénario de consultation en jeu de rôle (service).
  Liens vérifiés le 2026-12-02 (voir DATA-PLAN.md). Elles portent la
  mention « Exemple » et le propriétaire peut les supprimer ou les
  remplacer comme toute autre vidéo; l'ajout manuel est inchangé.

9.2 Piste d'audit du propriétaire
- getTeamDashboard renvoie maintenant, par assistant, l'historique
  complet : chaque tentative de quiz (module, numéro d'essai, note,
  réussite, date) et chaque séance de décompte (cible, versé, exact,
  secondes, date). Le propriétaire distingue un premier essai d'un
  dixième essai.
- Export du dossier de formation (action exportTeamRecord) :
  enregistrements à plat de toute l'équipe — modules terminés (avec
  temps de formation), tentatives de quiz, séances de décompte,
  sessions de révision — téléchargeables en CSV et présentés dans un
  rapport imprimable / enregistrable en PDF depuis le navigateur.

9.3 Profondeur du contenu
- Module avancé « Préparations magistrales et stériles » (5 leçons,
  6 questions) : fiche de préparation, calculs (pourcentages,
  C1V1 = C2V2), habillage et hygiène des mains, hotte à flux laminaire
  et « first air », date limite d'utilisation et traçabilité.
- Module avancé « Facturation RAMQ et réclamations » (5 leçons,
  6 questions) : régime public, validation du NAM (4 lettres +
  8 chiffres, saisi depuis la carte), soumission des réclamations,
  rejets (lecture du message, correction de la cause), médicaments
  d'exception et coordination des prestations. Scénarios de quiz sur
  les erreurs de NAM et les réclamations rejetées.
- Le module Substances contrôlées gagne une 5e leçon et une 7e
  question sur la destruction et les retours des stupéfiants
  (isolement, procédure documentée, témoin, jamais de redispensation).
- Total : 8 modules, 34 leçons, 49 questions de quiz. Les portes de
  lecture et les clés serveur s'appliquent aux nouveaux modules
  comme aux anciens.
- Répétition espacée : à la fin d'un module, des révisions sont
  planifiées à J+1, J+3, J+7, J+14, J+30 puis tous les 30 jours
  (calculées depuis la date d'achèvement et la dernière révision).
  L'écran d'accueil de l'assistant affiche les révisions dues et à
  venir; chaque révision commencée est journalisée (review_logs) et
  visible dans l'export du propriétaire.
- Deux capsules avancées ajoutées (technique aseptique; RAMQ — NAM et
  rejets), total 10 capsules.

9.4 Authentification — préparation à la production
- Mot de passe minimum porté à 8 caractères (inscription, ajout
  d'assistant par le propriétaire, réinitialisation). Hachage PBKDF2
  et vérifications de rôles inchangés; les mots de passe existants
  continuent de fonctionner à la connexion.
- Vérification du courriel à l'inscription : le compte est créé avec
  email_verified = 0 et un code à 6 chiffres (24 h, table auth_codes).
  Aucun service de courriel n'étant relié à l'application, le code est
  livré dans l'application (écran post-inscription, puis bannière avec
  renvoi de code tant que le courriel n'est pas confirmé). Les comptes
  préexistants sont marqués vérifiés par la migration (défaut 1) pour
  ne verrouiller personne.
- Réinitialisation du mot de passe (priorité de la ronde) : demande
  par courriel -> code à 6 chiffres valide 30 minutes, livré dans
  l'application; la réinitialisation exige le code, applique le
  nouveau mot de passe (8+ caractères) et révoque toutes les sessions
  existantes du compte. La réponse à la demande ne révèle pas si le
  compte existe (le code n'est présent que si le compte existe).

--------------------------------------------------
10. RONDE 4 — ENTRAÎNEUR 3D ET FINITION DE L'ESPACE CONNECTÉ
--------------------------------------------------
10.1 Entraîneur de décompte reconstruit en 3D (three.js)
- L'ancien plateau plat (boutons à toucher) est remplacé par une
  simulation 3D au comptoir : plateau de comptage en acier rendu en
  3D, comprimés en 3D (InstancedMesh, profil de comprimé au tour),
  spatule qui suit le pointeur et balaye les comprimés (physique 2D
  sur le plan du plateau, collisions entre comprimés).
- Geste métier réel : balayer les comprimés par-dessus le séparateur
  les range dans la zone de comptage, par groupes de 5 (grappes en
  quinconce sur grille, 63 groupes = 315 comprimés max., au-delà des
  310 du niveau Expert). Un comprimé compté se reprend en le glissant
  vers la gauche; les groupes se recompactent automatiquement.
- Versement animé : les comprimés comptés s'envolent un à un par le
  bec du plateau dans le flacon ambré (étiquette au nom du médicament,
  niveau de remplissage qui monte), puis le résultat s'affiche.
- Inchangés : ordonnance affichée (médicament, quantité), minuterie,
  3 niveaux (surréserve 0-8 / 5-25 / 10-40), manches, séries exactes,
  journalisation serveur des séances (logPillSession) et précision au
  tableau de bord du propriétaire. Repli propre si WebGL indisponible.

10.2 Finition visuelle de l'espace connecté
- En-tête + navigation collés ensemble avec ombre douce; onglet actif
  avec ombre portée; boutons avec retour au survol.
- Accueil assistant : panneau d'accueil avec progression en % et
  barre animée; cartes (statistiques, révisions, modules) élevées
  par une ombre lime douce uniforme sur les écrans connectés
  (accueil, tableau de bord propriétaire, vidéos, capsules).

— Fin du journal —
`;
