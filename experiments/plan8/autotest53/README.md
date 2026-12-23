# D053 · Εκτέλεση χωρίς λογαριασμό ή δίκτυο

Οι εντολές αφορούν την Ubuntu VM του εργαστηρίου με Node 24, Python 3 και τοπικό Docker. Τρέχουν μόνο τις αποθηκευμένες απαντήσεις, με την ίδια συνάρτηση `autoReview` που χρησιμοποιείται για νέα δείγματα. Δεν καλούν μοντέλο. Ο φάκελος εξόδου πρέπει να είναι νέος. Η εικόνα εισάγεται από την τοπική εγκατάσταση του Node χωρίς λήψη.

Από τη ρίζα του αποθετηρίου εκτελέστε τα ακόλουθα σε Bash.

```bash
set -eu
export PATH=/opt/bcoders/node/bin:$PATH
work=$(mktemp -d)
bash office/stage.sh runtime "$work/office"
image=$(python3 office/autotest/image.py)
node experiments/plan8/autotest53/replay.mjs "$work/office" "$image" "$work/trials" H01
node experiments/plan8/autotest53/replay.mjs "$work/office" "$image" "$work/all"
node "$work/office/autotest/index.mjs" replay "$work/trials/H01-B" "$image"
```

Στο αυτόνομο πακέτο, από τον κατάλογο `replay`, χρησιμοποιήστε την ήδη συγκεντρωμένη έκδοση.

```bash
set -eu
export PATH=/opt/bcoders/node/bin:$PATH
work=$(mktemp -d)
image=$(python3 office/autotest/image.py)
node replay.mjs office "$image" "$work/all"
node office/autotest/index.mjs replay "$work/all/H01-B" "$image"
BCODERS_TEST_IMAGE="$image" node --test office/autotest/autotest.test.mjs
```

Το `H01-B` είναι το πρώτο δείγμα με Bcoders και το `H01-D` το ίδιο δείγμα με απευθείας Codex. Η αναδημιουργία δοκιμών συγκρίνει την πηγή, την αναφορά, τη δοκιμή, τις τιμές και την ταξινόμηση. Αγνοεί μόνο το αναγνωριστικό εικόνας και το αποτύπωμα δέσμης με τα τυχαία αναγνωριστικά της νέας αίτησης. Η εντολή `replay` του εκτελεστή ελέγχει και αυτά τα δύο για την ίδια δέσμη και την ίδια τοπική εικόνα.

## Νέα υπόθεση

Στο προετοιμασμένο περιβάλλον εισαγάγετε την `autoReview` από το `office/autotest/index.mjs`. Δώστε της προδιαγραφή και πηγή, συνάρτηση που στέλνει την αίτηση στην εγκεκριμένη ουρά και επιστρέφει το αντικείμενο απάντησης, καθώς και επιλογές του εργαστηρίου.

```js
const result = await autoReview({brief,source}, reviewer, {directory,image,reference})
```

Για χωριστή ουρά η εντολή `prepare` διαβάζει `{brief,source}` από την τυπική είσοδο. Μετά την κλήση του ελεγκτή η `run DIRECTORY IMAGE_ID [REFERENCE_FILE]` διαβάζει `{request,answer}` και ολοκληρώνει τη δοκιμή. Μόνο η έμπιστη πλευρά επιλέγει κατάλογο, τοπική εικόνα και ανεξάρτητη συνάρτηση αναφοράς. Μη δώσετε στο μοντέλο το κλειδί, την αναφορά ή πρόσβαση στο Docker.

Η μονάδα JavaScript εξάγει `solve(input)` και επιστρέφει μικρή τιμή JSON. Επιτρέπονται ασφαλείς ακέραιοι. Η αναφορά εξάγει `solve(input)` και επιστρέφει `{kind:'ok',value}`, `{kind:'invalid'}` ή `{kind:'ambiguous',choices:[a,b]}`. Χωρίς αναφορά δεν επιβεβαιώνεται σφάλμα. Ο κατάλογος εξόδου περιέχει την είσοδο, το παραγόμενο `case.test.json` και το `result.json`. Μια άκυρη πρόταση απορρίπτεται πριν παραχθεί δοκιμή. Δεν ενδείκνυται για μη έμπιστα έργα με εξαρτήσεις, για πραγματικά δεδομένα ή για έλεγχο παραγωγής.
