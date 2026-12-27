# Charlie · Présence

Charlie accompagne ChatGPT et les assistants du portail [IA Tibco](https://ia.tibco.fr/) dans Chrome et Edge sur Mac et PC. Le portrait, les gestes et le calendrier saisonnier sont communs aux deux sites. La projection en réunion et ses sous-titres sont réservés à ChatGPT.

[Découvrir la version 3.0.0](releases/3.0.0.md)

## Installer la dernière version

1. Dans [Releases](https://github.com/froulleau/Charlie-Avatar/releases/latest), téléchargez le fichier **Charlie-…zip** joint à la version et décompressez-le dans un dossier que vous conserverez.
2. Fermez la fenêtre de réunion. Ouvrez `chrome://extensions` ou `edge://extensions`, puis désactivez les anciennes versions de Charlie.
3. Activez le **mode développeur**, cliquez sur **Charger l’extension non empaquetée** et sélectionnez le dossier contenant `manifest.json`.
4. Rechargez les onglets ouverts. Sur IA Tibco, cliquez sur l’icône de Charlie. Dans ChatGPT, tapez **@** et choisissez **Charlie-IA Nov 2026**. Démarrez le mode vocal pour parler à Charlie.

L’installation et les mises à jour depuis GitHub se font manuellement avec le ZIP de la version.

## Afficher et couper Charlie

Le réglage ON/OFF suit l’onglet lorsqu’on passe d’un site autorisé à l’autre. Fermer l’onglet efface ce réglage.

**Sur IA Tibco**, cliquez sur l’icône de Charlie pour afficher ou masquer le portrait. La détection repose sur les indices visibles de la page, notamment les points animés, le bouton d’arrêt et la progression des réponses. Le rendu peut varier selon l’assistant. Une attente sans indicateur peut passer inaperçue.

**Sur ChatGPT**, sans badge, Charlie attend une mention. La sélection de **Charlie-IA Nov 2026** à la souris ou au clavier, ou sa pastille dans votre message, active le portrait. Cliquez sur l’icône de Charlie pour passer sur **OFF**. Le portrait disparaît, la projection s’arrête et le livre reste fermé. Un nouvel appel à **@Charlie** remet l’icône sur **ON** et réaffiche le portrait dans cet onglet. Vous pouvez aussi cliquer sur l’icône. Une mention déjà présente dans l’historique ne réactive pas Charlie. La conversation ChatGPT et son micro gardent leurs propres commandes.

## Placer le portrait

Faites glisser Charlie dans la fenêtre. Entre les bords, il flotte au-dessus de la page. Pour lui réserver une colonne, poussez-le complètement à gauche ou à droite. La position est enregistrée localement pour chaque domaine. Les assistants IA Tibco partagent donc le même emplacement.

Au clavier, sélectionnez le portrait avec Tab. Utilisez les flèches pour le déplacer et Maj + flèche pour ajuster au pixel près. Début et Fin le placent sur les bords.

## Quand Charlie réfléchit sur ChatGPT

De fins filets turquoise apparaissent progressivement sur le front. Le regard suit doucement leur mouvement. La lumière s’estompe en fin de réponse ou quand Charlie prend la parole. La fenêtre de réunion suit le même rythme.

En vocal, Charlie repère la fin de votre intervention et les indicateurs de traitement affichés par ChatGPT. Il peut aussi s’appuyer sur la transcription ou le début visible de la réponse. Le silence seul ne déclenche rien. Si aucun indice n’apparaît avant le son, l’animation peut rester absente. Aucun accès supplémentaire au micro n’est requis.

Après une annonce vocale, Charlie vérifie les indicateurs techniques de la conversation ouverte et des outils en cours. Le moteur de réflexion utilise l’identifiant du fil, les états d’exécution et d’accessibilité, les animations de chargement actives du navigateur et l’activité de la sortie audio. Il ne cherche aucune phrase et ne mesure aucune coordonnée à l’écran. Le micro de ChatGPT peut rester coupé. L’extension n’a pas accès à l’état interne du modèle. En l’absence d’indicateur exposé par la page, une attente silencieuse peut rester invisible.

Quand Charlie parle, l’animation des lèvres prend la priorité sur la réflexion. Si le signal audio précis manque, le portrait et la projection utilisent l’indicateur de lecture de l’onglet ou la transcription vocale pour estimer les mouvements. La synchronisation est alors approximative.

La réflexion s’arrête quand la réponse est terminée ou quand le bouton d’arrêt laisse de nouveau la place à l’envoi ou au mode vocal. Les indicateurs des anciens messages sont ignorés. Si le texte reste le seul indice disponible, Charlie attend 2,5 secondes de stabilité. Il reprend si la réponse continue.

## Charlie 2.9.5 · Sept nouvelles attitudes

Quatre gestes en réflexion, deux à l’écoute et un au repos. [Voir les sept gestes](releases/2.9.5.md). Le survol de l’icône indique la version réellement installée.

## Charlie 2.9.4 · Spécial Noël

Du 1er au 26 décembre, laissez Charlie au repos pendant 68 secondes pour découvrir [les sept animations de Noël](releases/2.9.4.md). Pendant une réflexion, les filets du front deviennent dorés. La réunion conserve le portrait habituel. Le calendrier fonctionne localement et suit le changement de date sans rechargement.

## Nouveautés de Charlie 2.9.3

Sept attitudes rejoignent le portrait : quatre en réflexion, deux à l’écoute et une au repos. [Voir les sept gestes](releases/2.9.3.md). La parole garde la priorité, et ces nouveautés restent désactivées en réunion et avec la réduction des animations.

## Nouveautés de Charlie 2.9.2

Pendant une réflexion, **La balance** alterne deux fixations et une légère inclinaison de la tête, puis revient au centre. C’est une animation locale : elle ne signifie pas que ChatGPT compare réellement deux options. Le geste est réservé au portrait hors réunion et respecte la réduction des animations.

## Nouveautés de Charlie 2.9.1

[Télécharger Charlie-2.9.1.zip](https://github.com/froulleau/Charlie-Avatar/releases/download/v2.9.1/Charlie-2.9.1.zip)

Charlie compare le retour de la saisie et les commandes de la réponse en cours avec l’état des outils. Si un ancien indicateur persiste, il vérifie pendant 360 ms que la réponse reste stable. Une nouvelle étape de travail peut relancer la réflexion. Quand tous les indices manquent pendant un long calcul, le délai de précaution entre étapes reste de 24 secondes.

Pour la lecture au haut-parleur, le portrait et la réunion suivent les événements du lecteur lorsqu’ils sont accessibles. Les mesures audio réelles pilotent les lèvres. Si la page ne laisse voir que le témoin de son de l’onglet, un décalage reste possible.

Le regard marque de courts temps de fixation et revient après la réponse. Les épaules suivent la respiration. Le livre conserve la dernière page vue pendant le sommeil. Les préférences de réduction des animations restent prioritaires.

## Nouveautés de Charlie 2.9.0

[Télécharger Charlie-2.9.0.zip](https://github.com/froulleau/Charlie-Avatar/releases/download/v2.9.0/Charlie-2.9.0.zip)

À l’ouverture de chaque conversation, Charlie adopte l’un de six tempéraments. Le rythme, l’amplitude, la direction et la durée des attitudes varient progressivement. Les trois gestes récents restent en mémoire le temps de choisir les suivants. Les mouvements dépendent de la durée et des signaux de travail, d’écoute et de parole. Le choix des postures ne lit aucun message et ne déduit aucune émotion.

Pendant la réflexion, observez les yeux, les sourcils, le front et les anneaux des oreilles. Sur un traitement long, Charlie peut comparer deux pistes du regard, fermer les yeux ou relever la tête pour un bref signe de connivence. La parole garde la priorité sur la bouche. Après une pause ou un travail prolongé, la posture se relâche progressivement.

La tête et le buste avancent ensemble. Le cou ne s’allonge plus quand Charlie regarde au-dessus de son cadre.

### Découvrir les animations

Dans un nouvel onglet ChatGPT, laissez Charlie au calme pendant 20 secondes. Il passe la tête au-dessus du cadre en regardant vers la conversation. L’amplitude dépend de la place au-dessus du portrait. L’espace transparent reste traversable par le pointeur.

Vers 50 secondes, l’heure et la date locales influencent la pause. Café le matin, déjeuner, étirements, lunettes du vendredi soir, veilleuse de nuit et surprises de Noël et du 1er avril. Les autres scènes alternent entre jeux, petites manies et interactions avec la vitre. Les six scènes rares se déclenchent aux pauses après deux à trois heures et demie de présence visible. Le compteur reste en mémoire dans la page et repart à zéro si on la recharge ou si on coupe Charlie.

Les accessoires restent réservés aux pauses. La réflexion ne fait apparaître ni graphique ni vapeur. Les animations fantaisistes sont suspendues en réunion et quand la réduction des animations est activée.

En mode texte, Charlie tient compte des états d’exécution du tour actif, même avec une réponse intermédiaire et un éditeur disponible. Après 30 secondes de travail, il tolère jusqu’à 24 secondes entre deux étapes si aucun signal de fin ou de reprise de la saisie n’apparaît. Un indicateur d’exécution qui revient peut relancer l’animation. Si l’interface masque tout indice de travail, l’attente reste une estimation.

## Les pauses de Charlie

Après 10 secondes de calme, Charlie regarde autour de lui. À 30 secondes, il ouvre *L’humanité pour les nuls*. Il parcourt les lignes, tourne les pages, met ses lunettes à 2 minutes et consulte son horloge à 3 minutes. Après 5 minutes, il bâille. À 7 minutes, il somnole. À 10 minutes, il s’endort et rêve. Les bulles illustrées et les petites surprises restent silencieuses. L’horloge et la batterie sont des illustrations.

Les mouvements du pointeur sur le portrait orientent brièvement le regard. Le calcul se fait localement. Écrire, parler, recevoir une réponse ou déplacer Charlie interrompt la pause dès que l’activité est détectée. En mode réunion, les deux portraits restent attentifs sans livre ni sommeil. La réduction des animations conserve une lecture immobile et désactive les surprises.

## Utiliser le mode réunion sur ChatGPT

Faites glisser le portrait pour le déplacer. Son icône dans la barre du navigateur affiche ou masque Charlie dans l’onglet. Deux icônes sont disposées en colonne à droite du portrait. L’écran ouvre ou ferme la projection. **CC** affiche ou masque les sous-titres de la réunion. Utilisez le micro de ChatGPT pour couper ou réactiver votre voix.

Les sous-titres suivent le texte disponible dans ChatGPT. En cas de coupure, laissez la fenêtre ouverte pour qu’elle se reconnecte. Un changement de conversation met fin à la projection. [Consulter le guide détaillé](extension/LIRE-MOI.txt).

## Accès aux pages et au son

L’extension charge ses scripts sur `https://chatgpt.com/*` et `https://ia.tibco.fr/*`. Le connecteur Tibco observe les commandes de saisie et les changements de la page pour animer le portrait. Il ne transmet pas les messages à un service externe. Sur ChatGPT, la fenêtre de réunion reçoit les échanges affichés pour la projection.

L’activation par clic peut lancer l’analyse locale du son de l’onglet. D’autres sons de cette page peuvent animer les lèvres. Désactivez Charlie pour arrêter l’analyse. Charlie ne demande pas l’accès au microphone.

## Tester et publier

Le dossier `extension/` contient uniquement les fichiers installables. Pour tester et produire le ZIP en local, exécutez `python3 scripts/build.py` avec Python 3.10+ et Node.js 22+. Le ZIP et son empreinte SHA-256 sont créés dans `dist/`. Les tests simulent les messages de ChatGPT et du navigateur. Vérifiez également dans le navigateur le mode vocal, le micro, les sous-titres, la reprise après rechargement et la fin de réunion.

Avec Playwright et Chromium installés, lancez `node qa/multisite.cjs extension` pour tester les scripts sur des pages simulées. La variable `CHROMIUM` permet d’indiquer le chemin de l’exécutable. Vérifiez séparément le son réel de l’onglet et les indicateurs de génération sur les assistants Tibco.

Pour une nouvelle version, mettez à jour `extension/manifest.json`, les libellés de version et le guide. Ajoutez les notes `releases/X.Y.Z.md` dans le même changement. Après intégration sur `main`, GitHub Actions teste et publie le ZIP sous le tag `vX.Y.Z`. Un numéro déjà publié est conservé. Un lancement manuel depuis Actions permet de reprendre une publication interrompue.


## Préparer le Chrome Web Store

Le script produit aussi un ZIP dont le nom se termine par `-Chrome-Web-Store.zip`. Son fichier `manifest.json` est à la racine. Récupérez ce ZIP dans le résultat de compilation GitHub Actions ou dans `dist/`. La diffusion du ZIP manuel sur GitHub ne soumet rien à Google.

Pour un pilote interne, choisissez la visibilité privée et un groupe Google géré par Tibco. Complétez la fiche, les captures, la justification des autorisations, les déclarations de confidentialité et les instructions de test. Décrivez les deux domaines autorisés, les indicateurs observés sur IA Tibco, la projection des messages sur ChatGPT et l’analyse locale du son de l’onglet. Utilisez uniquement des exemples fictifs dans les captures.

### Diffuser les lots hebdomadaires automatiquement

Le circuit automatique est désactivé tant que l’accès du compte de service
n’a pas été vérifié et que la variable d’activation n’est pas fixée.
Voir [la configuration et le test en lecture seule](STORE.md#activer-le-circuit-hebdomadaire).

### Diffuser une version majeure

Le mode manuel `major` est réservé aux versions **3.0.0, 4.0.0, 5.0.0…**. Un responsable disposant des droits d’écriture valide la version dans GitHub après le test interne.

1. Testez le ZIP de la version GitHub. Vérifiez la visibilité, les déclarations, les permissions et la confidentialité de la fiche existante. Terminez tout changement de brouillon avant l’envoi.
2. Ouvrez [Valider Charlie pour le Chrome Web Store](https://github.com/froulleau/Charlie-Avatar/actions/workflows/store.yml), choisissez **Run workflow** sur **main**, choisissez le mode `major` et saisissez le numéro validé, par exemple `3.0`, puis confirmez. Ce clic autorise la soumission et la diffusion dès approbation par Google.
3. Vérifiez le résultat dans Actions et le tableau de bord Google. `PENDING_REVIEW` signifie que Google examine la version. En cas d’interruption, vérifiez l’état du brouillon et de l’examen avant toute autre action. Ne modifiez pas la fiche pendant le transfert.

Le numéro doit correspondre au manifeste de main et à une version GitHub publiée. Le processus compare les fichiers des deux ZIP, hormis le guide d’installation. Une version en cours d’examen ou déjà diffusée bloque l’envoi. Relancer une ancienne exécution ne republie rien. Toute autre tentative exige une nouvelle validation.

[Configurer une fois l’accès de GitHub à Google](STORE.md) avant la première utilisation.
