# R29–R33 · Τεχνικό σημείωμα

Αναπαραγωγή σε προσωρινό αντίγραφο στην HQ, εκτός ζωντανού καταλόγου υπηρεσίας. Κράτησε αμετάβλητο το αρχικό πακέτο και τα αρχεία JSON. Ορισμένες εντολές παράγουν εκ νέου αρχεία αποτελεσμάτων. Έλεγξε πρώτα όλο τον κώδικα μεταβολών και τα tests. Η εντολή verify εκτελεί τοπικό κώδικα. Χρησιμοποίησε μη προνομιούχο λογαριασμό με πρόσβαση μόνο στο εργαστήριο και χωρίς εξωτερικό δίκτυο. Το CLI 100x 0.1.9 ήταν διαθέσιμο στο PATH του χειριστή. Το gate είναι το runtime/policy.mjs του τοπικού κλάδου, με προέλευση από τον αμετάβλητο πυρήνα.

```bash
export PATH="/opt/bcoders/node/bin:$HOME/.local/bin:/usr/bin:/bin"
export NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers PYTHONPATH=/opt/bcoders/python
python3 -B verify.py /opt/bcoders/current/runtime/policy.mjs
node regressions.mjs /opt/bcoders/current/runtime/policy.mjs
node recovery.mjs
node night.mjs
python3 -B products.py first
python3 -B products.py last
python3 -B focus.py
python3 -B blind.py
node scan.mjs
node score.mjs
python3 -B showcase.py
python3 -B viewer_test.py
```

Για επανάληψη μόνο της βαθμολόγησης αρκεί το score.mjs με τα παγωμένα JSON, τους φακέλους design και judges και το ίδιο τοπικό 100x. Το αρχείο επαληθεύει τα αποτυπώματα της μεθόδου σύγκρισης και των υλοποιήσεων. Το seal.json περιέχει τις τιμές SHA256 των καρτών, τη σειρά και τα ζεύγη. Για νέα κρίση απαιτείται νέο κλειδί και νέοι κριτές που δεν είδαν αποτελέσματα.

Το office-recovery.mjs είναι χωριστή ολοκληρωμένη δοκιμή με το υπάρχον λειτουργικό περιβάλλον της HQ. Εκτελέστηκε ως bc-core σε νέα αναλώσιμη βάση με όρισμα --lab=lab_hq και δέκα ψηφία. Περιλαμβάνει αποκλειστικά synthetic εγγραφές. Απορρίπτει υπάρχον σχήμα και όνομα εκτός εργαστηρίου. Η πειραματική βάση απομακρύνθηκε αφού ολοκληρώθηκαν οι δοκιμές. Μη χρησιμοποιηθεί σε βάση εργασίας.

Το Bcoders-Lab.html είναι τοπική αναπαραγωγή React μέσω esbuild με τα ίδια TSX. Δεν απαιτεί σύνδεση. Οι μετρήσεις και οι λήψεις έγιναν στα Next.js exports. Έλεγχος του viewer σε Chromium offline με δέσμευση, πότισμα και αναίρεση σε κάθε μία από τις 12 εκδόσεις.
