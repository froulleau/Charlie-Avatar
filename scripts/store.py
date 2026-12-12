"""Submit an explicitly approved major release to the existing Charlie listing."""
import json
import os
import re
import sys
import time
from pathlib import Path
from urllib.request import Request, urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
API = 'https://chromewebstore.googleapis.com'


def approved_version(approval, manifest):
    match = re.fullmatch(r'([1-9][0-9]{0,4})\.0(?:\.0)?', approval)
    if not match or not 3 <= int(match[1]) <= 65535 or manifest != match[1] + '.0.0':
        raise ValueError('Validation refusée. Indiquez la version majeure exacte de Charlie sur main.')
    return manifest


def check_bundle(version, manual, store):
    prefix = f'Charlie-{version}/'
    with ZipFile(manual) as tested, ZipFile(store) as candidate:
        names = {name for name in tested.namelist() if name != prefix + 'LIRE-MOI.txt'}
        if (len(set(tested.namelist())) != len(tested.namelist())
                or len(candidate.namelist()) != len(names)
                or names != {prefix + name for name in candidate.namelist()}
                or any(candidate.read(name) != tested.read(prefix + name)
                       for name in candidate.namelist())):
            raise ValueError('Le ZIP Store diffère de la version GitHub validée.')
        approved_version(version, json.loads(candidate.read('manifest.json'))['version'])


def request(item, method, data=None):
    if method == 'upload':
        url = f'{API}/upload/v2/{item}:upload'
        mime = 'application/zip'
    else:
        url = f'{API}/v2/{item}:{method}'
        mime = 'application/json'
    headers = {'Authorization': 'Bearer ' + os.environ['CWS_TOKEN'], 'Content-Type': mime}
    with urlopen(Request(url, data=data, headers=headers), timeout=60) as response:
        return json.load(response)


def submit(version, archive, call):
    approved_version(version, version)
    status = call('fetchStatus')
    revision = status.get('submittedItemRevisionStatus', {})
    if revision and revision.get('state') not in ('REJECTED', 'CANCELLED'):
        raise RuntimeError('Une soumission existe déjà. Vérifiez le tableau de bord Google.')
    if status.get('lastAsyncUploadState') in ('IN_PROGRESS', 'UPLOAD_IN_PROGRESS'):
        raise RuntimeError('Un transfert est en cours.')
    channels = status.get('publishedItemRevisionStatus', {}).get('distributionChannels', [])
    if not channels or any(int(ch['crxVersion'].split('.')[0]) >= int(version.split('.')[0])
                           for ch in channels):
        raise RuntimeError('Vérifiez la version publiée sur le Store avant de poursuivre.')
    result = call('upload', archive)
    state = result.get('uploadState')
    if state in ('IN_PROGRESS', 'UPLOAD_IN_PROGRESS'):
        for _ in range(24):
            time.sleep(5)
            state = call('fetchStatus').get('lastAsyncUploadState')
            if state not in ('IN_PROGRESS', 'UPLOAD_IN_PROGRESS'):
                break
    elif result.get('crxVersion') != version:
        raise RuntimeError('La version reçue par Google ne correspond pas à la validation.')
    if state not in ('SUCCEEDED', 'UPLOAD_SUCCEEDED'):
        raise RuntimeError('Transfert non confirmé. Aucune soumission.')
    result = call('publish', b'{"publishType":"DEFAULT_PUBLISH"}')
    if result.get('state') not in ('PENDING_REVIEW', 'PUBLISHED', 'PUBLISHED_TO_TESTERS'):
        raise RuntimeError('Vérifiez le résultat dans la console Google avant toute nouvelle tentative.')
    print('Charlie', version, '· État Google', result['state'])


def main():
    manifest = json.loads((ROOT / 'extension/manifest.json').read_text(encoding='utf-8'))
    version = approved_version(os.environ['APPROVAL'], manifest['version'])
    if sys.argv[1:] == ['version']:
        print(version)
        return
    if sys.argv[1:] != ['submit']:
        raise ValueError('Commande attendue : version ou submit')
    publisher = os.environ['CWS_PUBLISHER_ID']
    extension = os.environ['CWS_ITEM_ID']
    if not re.fullmatch(r'[0-9a-fA-F-]{36}', publisher) or not re.fullmatch('[a-p]{32}', extension):
        raise ValueError('Vérifiez les identifiants de la fiche Chrome Web Store.')
    store = ROOT / f'dist/Charlie-{version}-Chrome-Web-Store.zip'
    check_bundle(version, ROOT / f'validated/Charlie-{version}.zip', store)
    item = f'publishers/{publisher}/items/{extension}'
    submit(version, store.read_bytes(), lambda *args: request(item, *args))


if __name__ == '__main__':
    main()
