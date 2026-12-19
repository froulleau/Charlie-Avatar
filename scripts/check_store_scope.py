"""Allow the automatic lane to ship portrait animation changes only."""
import json
import subprocess


def check(changed, old, new):
    allowed = {'extension/behavior.js', 'extension/manifest.json', 'extension/LIRE-MOI.txt'}
    if 'extension/behavior.js' not in changed or not changed <= allowed:
        raise ValueError('Modifications de l’extension hors des animations autorisées.')
    if {k: v for k, v in old.items() if k != 'version'} != {k: v for k, v in new.items() if k != 'version'}:
        raise ValueError('Manifeste modifié au-delà du numéro de version.')


if __name__ == '__main__':
    changed = set(subprocess.check_output(
        ['git', 'diff', '--name-only', '--no-renames', 'HEAD^', 'HEAD', '--', 'extension/'],
        text=True,
    ).splitlines())
    old, new = (json.loads(subprocess.check_output(
        ['git', 'show', f'{rev}:extension/manifest.json'], text=True,
    )) for rev in ('HEAD^', 'HEAD'))
    check(changed, old, new)
