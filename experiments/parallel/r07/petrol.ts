export const bids = [
  "Στην προβολή δώσε στον συντονιστή δύο όρια καθυστέρησης. Το πρώτο δείχνει πόσο μπορεί να περιμένει πριν αλλάξει η επιλογή ταινιών. Το δεύτερο δείχνει μέχρι πότε χωρά το καλύτερο συντομότερο πρόγραμμα και πόσους βαθμούς διασώζει.",
  "Πριν υποσχεθείς χώρο σε ένα ακόμη έκθεμα, δοκίμασε την υποχρεωτική παρουσία του. Δώσε προτεραιότητα σε κατηγορία που λείπει. Δείξε τη νέα σύνθεση, τις κατηγορίες που τελικά εκπροσωπούνται και τους βαθμούς που θυσιάζει η έκθεση για τη δέσμευση.",
  "Πριν κλείσεις επιπλέον ώρες, βρες τη μικρότερη παράταση που ανεβάζει τη βαθμολογία του στούντιο. Δείξε ποιοι ηχογραφούν τότε και το καθαρό κέρδος. Αν καμία παράταση δεν συμφέρει, ετοίμασε πρόγραμμα για την αποχώρηση του δημιουργού με τους περισσότερους βαθμούς."
]

type Item = { name: string, cost: number, value: number, group: string }

export function solve(kind: number, items: Item[], limit: number): { ids: number[], tip: string } {
  const plans = Array.from({ length: 2 ** items.length }, (_, mask) => {
    const ids = items.map((_, i) => i).filter(i => mask & (1 << i))
    const cost = ids.reduce((sum, i) => sum + items[i].cost, 0)
    const value = ids.reduce((sum, i) => sum + items[i].value, 0)
    const groups = new Set(ids.map(i => items[i].group))
    return { ids, cost, value, mask, groups }
  }).sort((a, b) => b.value - a.value || a.cost - b.cost || a.mask - b.mask)

  const feasible = plans.filter(p => p.cost <= limit)
  const best = feasible[0]
  const { ids, cost, value, groups } = best
  const name = (i: number) => {
    const label = items[i].name.trim()
    return label && label.split(/\s+/).length <= 3 ? label : `#${i + 1}`
  }
  const lineup = (p: typeof best) => p.ids.map(name).join(", ") || "κενό πρόγραμμα"
  const answer = (tip: string) => ({ ids, tip })

  if (kind === 0) {
    const shorter = feasible.find(p => p.cost < cost)
    if (shorter) {
      return answer(`Για καθυστέρηση έως ${limit - cost} μονάδες κράτησε το πρόγραμμα. Αν την ξεπεράσεις, μέχρι και ${limit - shorter.cost} μονάδες καθυστέρησης επίλεξε ${lineup(shorter)}. Η διάρκεια πέφτει από ${cost} σε ${shorter.cost} και οι βαθμοί από ${value} σε ${shorter.value}.`)
    }
    return answer(`Κράτησε ${lineup(best)}. Η διάρκεια είναι 0 μονάδες, οπότε ακόμη και καθυστέρηση ${limit} μονάδων διατηρεί και τους ${value} βαθμούς. Καμία περικοπή δεν εξοικονομεί χρόνο.`)
  }

  if (kind === 1) {
    const omitted = items.map((_, i) => i).filter(i => !ids.includes(i))
    const fits = omitted.filter(i => items[i].cost <= limit)
    const guest = fits.find(i => !groups.has(items[i].group)) ?? fits[0]
    if (guest !== undefined) {
      const forced = feasible.find(p => p.ids.includes(guest))!
      const advice = forced.groups.size > groups.size
        ? "Δέξου τη δέσμευση αν προέχει η ποικιλία."
        : "Κράτησε την αρχική σύνθεση αν η παρουσία είναι προαιρετική."
      return answer(`Με υποχρεωτική παρουσία του «${name(guest)}» επίλεξε ${lineup(forced)}. Κατηγορίες από ${groups.size} σε ${forced.groups.size}, χώρος από ${cost} σε ${forced.cost}, απώλεια ${value - forced.value} βαθμών. ${advice}`)
    }
    if (omitted.length) {
      const nearest = omitted.sort((a, b) => items[a].cost - items[b].cost)[0]
      return answer(`Μην υποσχεθείς άλλη συμμετοχή. Ακόμη και το μικρότερο έκθεμα εκτός σύνθεσης, «${name(nearest)}», χρειάζεται μόνο του ${items[nearest].cost} μονάδες έναντι ${limit} διαθέσιμων. Διατήρησε τις ${groups.size} κατηγορίες.`)
    }
    return answer(`Κράτησε όλα τα εκθέματα. Καλύπτουν ${groups.size} κατηγορίες σε ${cost} από ${limit} μονάδες χώρου. Κάθε υποχρεωτική παρουσία κοστίζει 0 βαθμούς.`)
  }

  const upgrades = plans.filter(p => p.cost <= 16 && p.value > value)
  const first = Math.min(...upgrades.map(p => p.cost))
  const extended = upgrades.find(p => p.cost === first)
  if (extended) {
    return answer(`Ζήτησε ${first - limit} επιπλέον ώρες, την πρώτη παράταση που αποδίδει. Με ${first} ώρες επίλεξε ${lineup(extended)}. Οι βαθμοί ανεβαίνουν από ${value} σε ${extended.value}, κέρδος ${extended.value - value}.`)
  }
  if (ids.length) {
    const lead = ids.reduce((a, b) => items[a].value >= items[b].value ? a : b)
    const backup = feasible.find(p => !p.ids.includes(lead))!
    return answer(`Μην παρατείνεις την κράτηση. Μέχρι τις 16 ώρες δεν ξεπερνάς τους ${value} βαθμούς. Αν αποχωρήσει ο δημιουργός «${name(lead)}», επίλεξε ${lineup(backup)} με ${backup.cost} ώρες και ${backup.value} βαθμούς. Απώλεια ${value - backup.value} βαθμών.`)
  }
  return answer(`Άφησε το στούντιο ελεύθερο. Με ${limit} ώρες το όφελος είναι 0 βαθμοί και παραμένει 0 ακόμη και στις 16 ώρες.`)
}
