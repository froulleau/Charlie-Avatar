# Relier GitHub au Chrome Web Store

Cette opération est réservée aux administrateurs du dépôt, du projet Google Cloud et du compte éditeur. Elle ne soumet aucune version. La fédération d’identité évite de stocker une clé Google dans GitHub.

## 1. Créer l’accès Google

Utilisez un projet Google Cloud approuvé. Vérifiez que le compte éditeur accepte un nouveau compte de service. Google n’en accepte qu’un à la fois et cette autorisation permet de gérer les extensions de cet éditeur. Préservez tout compte déjà lié et consultez son administrateur avant de poursuivre.

Dans Cloud Shell, avec le bon projet sélectionné, vérifiez son identifiant et les droits des personnes pouvant écrire sur `main` et lancer les workflows. Protégez les changements de code et de workflows sur cette branche. Les commandes suivantes créent des ressources dédiées à ce dépôt. Si elles existent déjà, vérifiez leur configuration avant de les réutiliser.

```bash
gcloud config get-value project
```

Après vérification, exécutez ces commandes dans le projet choisi.

```bash
set -eu
PROJECT=$(gcloud config get-value project)
NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
SA="charlie-store@$PROJECT.iam.gserviceaccount.com"
POOL="projects/$NUMBER/locations/global/workloadIdentityPools/charlie-store"
gcloud services enable chromewebstore.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
gcloud iam service-accounts create charlie-store --display-name="Charlie Chrome Web Store"
gcloud iam workload-identity-pools create charlie-store --location=global
gcloud iam workload-identity-pools providers create-oidc github \
  --location=global --workload-identity-pool=charlie-store \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
  --attribute-condition="assertion.repository_owner_id=='170406106' && assertion.repository_id=='1494185164' && assertion.ref=='refs/heads/main' && assertion.event_name=='workflow_dispatch' && assertion.workflow_ref=='froulleau/Charlie-Avatar/.github/workflows/store.yml@refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding "$SA" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository_id/1494185164"
echo "CWS_PROVIDER=$POOL/providers/github"
echo "CWS_SERVICE_ACCOUNT=$SA"
```

## 2. Relier la fiche existante

Dans le [tableau de bord Chrome Web Store](https://chrome.google.com/webstore/devconsole), rubrique Compte, associez l’adresse du compte de service. Vérifiez l’identité de l’éditeur et la fiche **Charlie · Présence**.

## 3. Renseigner GitHub

Dans [Settings → Secrets and variables → Actions → Variables](https://github.com/froulleau/Charlie-Avatar/settings/variables/actions), créez quatre variables de dépôt.

| Nom | Valeur |
| --- | --- |
| CWS_PROVIDER | Chemin complet affiché par Cloud Shell |
| CWS_SERVICE_ACCOUNT | Adresse du compte de service affichée par Cloud Shell |
| CWS_PUBLISHER_ID | Identifiant de l’éditeur Google, au format UUID |
| CWS_ITEM_ID | Identifiant de 32 lettres de l’extension Charlie · Présence |

Aucun mot de passe, jeton ou fichier de clé n’est requis dans ces variables. Réservez le lancement de [l’envoi](README.md#diffuser-une-version-majeure) à la validation réelle d’une version majeure.

Documentation officielle de [Google Cloud](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines), des [comptes de service du Store](https://developer.chrome.com/docs/webstore/service-accounts) et de [l’API du Store](https://developer.chrome.com/docs/webstore/using-api).

## Activer le circuit hebdomadaire

Le mode automatique est inactif par défaut. Il conserve la fédération limitée à
`workflow_dispatch`, à `store.yml` et à `main`. Protégez `main` et les
modifications des workflows avant son activation.

1. Associez (ou conservez, si déjà associé) le compte de service côté éditeur.
   Renseignez les quatre variables ci-dessus. Vérifiez la fiche, le canal existant
   et l'absence de brouillon ou de soumission à préserver. Ne remplacez pas
   un compte de service existant pour ce seul test.
2. Sur main, lancez une fois le workflow Store en mode `status`, sans version.
   Il fait uniquement une lecture de l'état de la fiche. Vérifiez la version
   et le canal, et que le compte répond bien pour Charlie · Présence.
3. Après ce contrôle, activez la variable de dépôt `CWS_AUTO_PUBLISH=true`.
   Elle peut être supprimée pour arrêter le flux. Ne téléversez pas de
   brouillons en parallèle de cette automatisation.
4. Le lot hebdomadaire ajoute la ligne exacte `<!-- charlie:weekly-store -->`
   aux notes. Après création et vérification de la Release, GitHub déclenche
   Store sur main. Sans marqueur ni activation, rien n'est envoyé. Une Release
   ancienne ou déjà publiée n'est pas réexpédiée par ce déclencheur.
5. Le circuit automatique est limité aux gestes portrait et au numéro du
   manifeste. Pour des changements de permissions, de confidentialité, de
   métadonnées ou d'audience, ne pas utiliser le marqueur. L'API ne modifie
   pas ces champs. Une autre soumission ou un transfert en cours bloque l'envoi.
   Un upload asynchrone non attribuable à une version exacte arrête le circuit
   avant la soumission. Une réponse ambiguë après publication se vérifie
   sans répéter la demande. Google décide de la revue et de la mise en ligne.

Le mode `major` conserve le parcours manuel des versions majeures.
