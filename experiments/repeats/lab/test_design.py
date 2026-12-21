from unittest import TestCase
from assemble import document,read,LAB


class Design(TestCase):
    def test_hidden_balance(self):
        keys=list(read(LAB/"key.json").values())
        self.assertEqual(list(map(len,keys)),[2]*3)
        self.assertEqual(sorted(sum(keys,[])),sorted(d[0] for d in read(LAB/"deltas.json")))

    def test_immutable_inputs(self):
        for r in "123":
            self.assertNotEqual(document(r,"make","initial"),document(r,"make","clean"))
            self.assertEqual(document(r,"make","initial"),document(r,"check","initial"))
