import unittest
from unittest.mock import Mock
from scripts import store_catchup_295 as catchup


def published(version="2.9.4"):
    return {"itemId": catchup.ITEM, "publishedItemRevisionStatus": {
        "state": "PUBLISHED", "distributionChannels": [{"crxVersion": version}]}}


class CatchupTests(unittest.TestCase):
    def test_exact_live_baseline(self):
        for state in (published("2.9.3"), published("2.9.5"), published("3.0.0"),
                      dict(published(), itemId="wrong"), dict(published(), warned=True),
                      dict(published(), lastAsyncUploadState="IN_PROGRESS"),
                      dict(published(), submittedItemRevisionStatus={"state": "PENDING_REVIEW"})):
            with self.subTest(state=state):
                call = Mock(return_value=state)
                with self.assertRaises(RuntimeError):
                    catchup.submit(b"zip", call)
                call.assert_called_once_with("fetchStatus")

    def test_verified_baseline_and_exact_version(self):
        call = Mock(side_effect=[
            published(), {"uploadState": "SUCCEEDED", "crxVersion": "2.9.5"},
            {"state": "PENDING_REVIEW"},
            dict(published(), submittedItemRevisionStatus={
                "state": "PENDING_REVIEW", "distributionChannels": [{"crxVersion": "2.9.5"}]})
        ])
        catchup.submit(b"zip", call)
        self.assertEqual([c.args[0] for c in call.call_args_list],
                         ["fetchStatus", "upload", "publish", "fetchStatus"])

    def test_wrong_version_blocks_publish(self):
        call = Mock(side_effect=[published(), {"uploadState": "SUCCEEDED", "crxVersion": "2.9.6"}])
        with self.assertRaises(RuntimeError):
            catchup.submit(b"zip", call)
        self.assertEqual([c.args[0] for c in call.call_args_list], ["fetchStatus", "upload"])
