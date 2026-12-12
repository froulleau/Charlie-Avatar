import io
import json
import unittest
from unittest.mock import Mock, patch
from zipfile import ZipFile

from scripts import store


def bundle(prefix='', code='ok'):
    buf = io.BytesIO()
    with ZipFile(buf, 'w') as archive:
        archive.writestr(prefix + 'manifest.json', '{"version":"3.0.0"}')
        archive.writestr(prefix + 'script.js', code)
        if prefix:
            archive.writestr(prefix + 'LIRE-MOI.txt', 'test')
    return buf


def published(version='2.6.4'):
    return {'publishedItemRevisionStatus': {'distributionChannels': [{'crxVersion': version}]}}


class StoreTests(unittest.TestCase):
    def test_explicit_major(self):
        for major in [3, 4, 5, 10]:
            version = f'{major}.0.0'
            for approval in [f'{major}.0', version]:
                self.assertEqual(store.approved_version(approval, version), version)

    def test_refuse_nonmajor_and_mismatched_approval(self):
        for version in ['', '2.6.4', '2.7.0', '3', '3.0.1', '3.1.0', '4.0', '03.0', '3.0\n']:
            with self.subTest(version=version), self.assertRaises(ValueError):
                store.approved_version(version, '3.0.0')
        for version in ['2.0.0', '2.7.0', '3.1.0', '3.0.1']:
            with self.assertRaises(ValueError):
                store.approved_version(version, version)

    def test_same_extension_despite_installer_layout(self):
        store.check_bundle('3.0.0', bundle('Charlie-3.0.0/'), bundle())
        with self.assertRaises(ValueError):
            store.check_bundle('3.0.0', bundle('Charlie-3.0.0/'), bundle(code='different'))

    def test_no_upload_if_busy_or_already_live(self):
        for status in [{}, published('3.0.0'), published('4.0.0'),
                       dict(published(), submittedItemRevisionStatus={'state': 'PENDING_REVIEW'}),
                       dict(published(), submittedItemRevisionStatus={'state': 'STAGED'}),
                       dict(published(), lastAsyncUploadState='IN_PROGRESS')]:
            api = Mock(return_value=status)
            with self.assertRaises(RuntimeError):
                store.submit('3.0.0', b'zip', api)
            api.assert_called_once_with('fetchStatus')

    @patch('scripts.store.time.sleep')
    def test_upload_and_review(self, sleep):
        for replies in [[{'uploadState': 'SUCCEEDED', 'crxVersion': '3.0.0'}],
                        [{'uploadState': 'IN_PROGRESS'}, {'lastAsyncUploadState': 'SUCCEEDED'}]]:
            api = Mock(side_effect=[published(), *replies, {'state': 'PENDING_REVIEW'}])
            store.submit('3.0.0', b'zip', api)
            self.assertEqual(api.call_args_list[1].args, ('upload', b'zip'))
            method, data = api.call_args.args
            self.assertEqual(method, 'publish')
            self.assertEqual(json.loads(data), {'publishType': 'DEFAULT_PUBLISH'})

    def test_no_publish_if_upload_fails_or_wrong_version(self):
        for result in [{}, {'uploadState': 'FAILED'},
                       {'uploadState': 'SUCCEEDED', 'crxVersion': '3.1.0'}]:
            api = Mock(side_effect=[published(), result])
            with self.assertRaises(RuntimeError):
                store.submit('3.0.0', b'zip', api)
            self.assertEqual(api.call_count, 2)
