# Charlie · Avatar de réunion

Extension pour ChatGPT sur Chrome et Edge, sur Mac et PC. Charlie accompagne les réponses vocales d’un portrait animé. La fenêtre de réunion affiche les questions, les réponses et le fil facultatif des sous-titres.

## Installer la dernière version

1. Dans [Releases](https://github.com/froulleau/Charlie-Avatar/releases/latest), téléchargez le fichier **Charlie-…zip** joint à la version et décompressez-le dans un dossier que vous conserverez.
2. Fermez la fenêtre de réunion. Ouvrez `chrome://extensions` ou `edge://extensions`, puis désactivez les anciennes versions de Charlie.
3. Activez le **mode développeur**, cliquez sur **Charger l’extension non empaquetée** et sélectionnez le dossier contenant `manifest.json`.
4. Dans ChatGPT, choisissez **@Charlie IA Nov 2026**. Démarrez le mode vocal pour parler à Charlie.

L’installation et les mises à jour se font manuellement. Les utilisateurs doivent avoir accès au dépôt privé pour télécharger la version.

## Afficher et couper Charlie

Cliquez sur l’icône de Charlie pour passer sur **OFF**. Le portrait disparaît, la projection s’arrête et le livre reste fermé. Même après un rechargement ou une nouvelle mention de @Charlie, seul un clic sur l’icône permet de repasser sur **ON** dans cet onglet. La conversation ChatGPT et son micro gardent leurs propres commandes.

## Quand Charlie réfléchit

De fins filets turquoise apparaissent progressivement sur le front. Le regard suit doucement leur mouvement. La lumière s’estompe en fin de réponse ou quand Charlie prend la parole. La fenêtre de réunion suit le même rythme.

L’extension suit les commandes de génération et l’évolution du texte affiché par ChatGPT. Un indicateur de travail actif garde la réflexion en cours, même pendant une longue recherche. La fin est détectée sur la réponse en cours. Si tous les indices disparaissent, le délai de secours est de deux minutes avant les premiers mots et de trente secondes après un texte partiel. L’animation peut reprendre si le texte progresse à nouveau.

## La pause lecture

Après 30 secondes sans activité détectée, Charlie ouvre *L’humanité pour les nuls* et lit en silence. Le portrait et la projection partagent le même marque-page temporaire. La saisie, une nouvelle transcription ou une réponse interrompent la lecture. Le micro et les sous-titres gardent leurs réglages. La scène respecte la préférence de réduction des animations.

## Utiliser le mode réunion

Faites glisser le portrait pour le déplacer. Son icône dans la barre du navigateur affiche ou masque Charlie dans l’onglet. Sur le portrait, l’écran ouvre la projection, le micro coupe ou réactive votre micro dans ChatGPT et **CC** affiche ou masque la transcription.

Les sous-titres suivent le texte disponible dans ChatGPT. En cas de coupure, laissez la fenêtre ouverte pour qu’elle se reconnecte. Un changement de conversation met fin à la projection. [Consulter le guide détaillé](extension/LIRE-MOI.txt).

## Tester et publier

Le dossier `extension/` contient uniquement les fichiers installables. Pour tester et produire le ZIP en local, exécutez `python3 scripts/build.py` avec Python 3.10+ et Node.js 22+. Le ZIP et son empreinte SHA-256 sont créés dans `dist/`. Les tests simulent les messages de ChatGPT et du navigateur. Vérifiez également dans le navigateur le mode vocal, le micro, les sous-titres, la reprise après rechargement et la fin de réunion.

Pour une nouvelle version, mettez à jour `extension/manifest.json`, les libellés de version et le guide. Ajoutez les notes `releases/X.Y.Z.md` dans le même changement. Après intégration sur `main`, GitHub Actions teste et publie le ZIP sous le tag `vX.Y.Z`. Un numéro déjà publié est conservé. Un lancement manuel depuis Actions permet de reprendre une publication interrompue.
