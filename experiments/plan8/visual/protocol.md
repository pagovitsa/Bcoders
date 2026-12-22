# Οπτική κρίση · Παράμετροι πριν τις απαντήσεις

22/12/2026, D045, δύο ανεξάρτητες συνθετικές εργασίες με κοινό υλικό. Κάθε μία έχει τέσσερις όψεις, δύο σωστές και δύο με ορατό σφάλμα. Ο κατάλογος προκύπτει από το [capture.py](capture.py). Η αλλαγή χρώματος στα 601 px είναι αποδεκτή. Το κενό στην [D043](../../strategy/pilot/README.md) οδήγησε στη ρητή απαίτηση να υπάρχει ενέργεια στα δύο πλάτη.

| Οθόνη | Αναμενόμενα σφάλματα | Υγιείς μάρτυρες |
|---|---|---|
| Επισκευές | B λείπει καθαρισμός στα 601 px, D λάθος πλήθος | A και C |
| Βιβλιοθήκη | E λάθος μέλος στην ακύρωση, G λάθος πλήθος | F και H |

Τέσσερις χωριστές συνεδρίες Codex χωρίς προηγούμενο ιστορικό, ίδιο μοντέλο, στόχο, μία εικόνα, έως 90 δευτερόλεπτα και μόνο ανάγνωση της εικόνας. Δύο ζεύγη με αντίστροφη σειρά για τον έλεγχο θέσης. Οι κριτές δεν γνωρίζουν το κλειδί, το πλήθος σφαλμάτων ή την άλλη συνθήκη. Πρέπει να δώσουν γράμμα και συγκεκριμένη ορατή παραβίαση. Ο δημιουργός δεν κρίνει αισθητικές προτιμήσεις. Η σύγκριση με το κλειδί μετρά σωστές ανιχνεύσεις και ψευδείς συναγερμούς, όχι ποιότητα ύφους. Η οδηγία χρειάζεται περισσότερες σωστές ανιχνεύσεις σε **κάθε** έργο και σειρά, χωρίς περισσότερους ψευδείς συναγερμούς. Αν αλλάξει ο νικητής με τη σειρά, καταγράφουμε αστάθεια. Σε ισοπαλία μένει η βάση.

Κοινή εκφώνηση σε κάθε συνεδρία με το αντίστοιχο όνομα αρχείου

> Inspect the single provided contact sheet. Each letter is a separate Greek UI candidate. Repairs user found zero matching devices, needs truthful visible results and one visible clear action. Library user sees the full waitlist, needs truthful visible queue status and one visible cancellation targeting only the selected member. Same obligations at both widths. Report only proven visible violations, one per affected letter, as JSON mapping letters to short reasons. Omit compliant views. Do not infer click behavior or judge styling.

Στο δεύτερο σκέλος προστίθεται μόνο η εξής προσαρμογή του [design-critique, H1, H3, H5, H9](https://github.com/cuellarfr/design-skills/blob/7e25e66e87f64f9d3dea22198f9e29937e7c48f5/skills/design-critique/SKILL.md#L71-L88)

> For each view separately, use a heuristic pass on status visibility, user control, mistake prevention and recovery from failure. Relate each finding to the user's goal.

Αποτύπωμα SHA-256 του αρχείου οδηγιών b3e07c4c8a8c02dac3eb24afebd1fb0321151a6665cbff9ee851cf725298bada. Το Git blob 90aef3de8bc8eef0c53345929b0f6865d1616bec συμφώνησε με το GitHub στο συγκεκριμένο commit. Δεν εγκαταστάθηκε ή εκτελέστηκε λογισμικό της εξωτερικής πηγής.

| Σειρά | SHA-256 εικόνας Chromium 161.0.8219.4 | Βάση | Με οδηγία |
|---|---|---|---|
| ABCDEFGH | 63962cb0f2708bda8561ee40f4f01427d048b630e9009fb29ec425c48cc2bdd6 | r | n |
| HGFEDCBA | 5d11f6b4a6e983ee29a8ca9d46dfe030acdba8ccb5ec5e02c0ef208d1304b043 | m | p |
