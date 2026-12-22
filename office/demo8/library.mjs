// Scripted replies for the isolated manager demonstration, never a live model.
export function assignment(version) {
  if (version !== 1 && version !== 2) throw Error('library-version')
  const revise = version === 2
  const first = 'Δείξε τον δανεισμό του βιβλίου «Το νησί του ήλιου» στην Εύα. Περιμένουν κατά σειρά ο Νίκος και η Άννα. Πρόσθεσε κράτηση, επιστροφή με αυτόματο δανεισμό στον πρώτο και νέο δανεισμό όταν αδειάσει η σειρά. Κράτησε τις αλλαγές μετά από ανανέωση.'
  const second = 'Στην ίδια εφαρμογή πρόσθεσε ακύρωση κράτησης με όνομα μέλους, χωρίς αλλαγή δανειολήπτη ή σειράς των υπολοίπων. Απόρριψε όνομα που δεν περιμένει.'
  const checks = revise ? [
    ['member', 'fill', 'ΝΙΚΟΣ'], ['cancel', 'keyboard'], ['waiting-1', 'text', 'Άννα'],
    ['waiting-1', 'reload'], ['waiting-1', 'text', 'Άννα'], ['count', 'text', '1'],
    ['borrower', 'text', 'Εύα'], ['return', 'click'], ['borrower', 'text', 'Άννα'], ['count', 'text', '0'],
  ] : [
    ['member', 'fill', 'Λένα'], ['reserve', 'click'], ['waiting-3', 'text', 'Λένα'],
    ['waiting-3', 'reload'], ['waiting-3', 'text', 'Λένα'], ['return', 'keyboard'],
    ['borrower', 'text', 'Νίκος'], ['waiting-1', 'text', 'Άννα'], ['return', 'click'], ['borrower', 'text', 'Άννα'],
  ]
  return {
    command: revise ? second : first,
    title: 'Βιβλιοθήκη · ' + (revise ? 'Ακύρωση κράτησης' : 'Δανεισμός και αναμονή'),
    brief: [first, revise ? second : '', 'Όλες οι ενέργειες από 320 px και πάνω. Μοναδικά συνθετικά ονόματα χωρίς διάκριση τόνων, πεζών ή τελικού σίγμα. Απαγόρευση διπλής εγγραφής.'].join(' '),
    checks: checks.map(([id, action, value = '']) => ({id, action, value})),
    approach: revise ? 'Βρες την ακριβή θέση του μέλους στην ουρά και αφαίρεσε μόνο αυτή.' : 'Κράτησε δανειολήπτη και σειρά σε κοινή τοπική εγγραφή.',
    evidence: revise ? 'Ακύρωση ΝΙΚΟΣ, ανανέωση, επιστροφή από Εύα και παραλαβή από Άννα.' : 'Κράτηση για Λένα, ανανέωση και δύο επιστροφές με σειρά Νίκος και Άννα.',
    risk: revise ? 'Δοκίμασε ανύπαρκτο μέλος και τον δανειολήπτη. Καμία αλλαγή στη λίστα.' : 'Απόρριψε αλλαγή από παλιά καρτέλα πριν από την εγγραφή.',
  }
}

// Apply only the maintenance edits to the exact first delivery passed by the manager.
export function revise(source) {
  const edits = [
    ["type Action = 'return'", "type Action = 'cancel' | 'return'"],
    ['  if (position !== -1)', `  if (action === 'cancel') {
    if (position < 0) throw Error('Το μέλος δεν έχει κράτηση.')
    return { borrower, queue: queue.filter((_, index) => index !== position), revision }
  }
  if (position !== -1)`],
    ["setNotice(action === 'reserve'", `setNotice(action === 'cancel' ? 'Η κράτηση ακυρώθηκε για το μέλος ' + latest.queue.find(name => normalize(name) === normalize(member)) + '.' :
          action === 'reserve'`],
    ['Δανεισμός</button>}', `Δανεισμός</button>}
        {book.borrower && <button data-testid="cancel" onClick={() => perform('cancel')}>Ακύρωση κράτησης</button>}`],
  ]
  for (const [before, after] of edits) {
    if (source.split(before).length !== 2) throw Error('library-base-mismatch')
    source = source.replace(before, after)
  }
  return source
}
