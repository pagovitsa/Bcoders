export const bids = [
  "Ετοίμασε δεύτερο πρόγραμμα για την πρώτη καθυστέρηση που αλλάζει τις προβολές. Με τα ενδεικτικά δεδομένα και όριο 10, οι ταινίες 2 και 3 δίνουν 16 βαθμούς. Αν χαθεί μία μονάδα, πρόβαλε τις 1 και 4 για 15 βαθμούς.",
  "Μέτρησε πόσο κοστίζει μία επιπλέον κατηγορία. Αν τα εκθέματα 2 και 3 ανήκουν στην ίδια κατηγορία και τα 1 και 4 σε διαφορετικές, στο ενδεικτικό όριο 10 διπλασιάζεις την ποικιλία από 1 σε 2 κατηγορίες θυσιάζοντας μόλις 1 βαθμό.",
  "Εντόπισε ποια αποχώρηση κοστίζει περισσότερο αφού ξαναμοιράσεις τις ώρες. Στο ενδεικτικό δεκάωρο, αν αποχωρήσει ο δεύτερος δημιουργός, απομένουν 15 από τους 16 βαθμούς. Μία επιπλέον ώρα χωρά τους δημιουργούς 1 και 3 και ανεβάζει το σύνολο στους 18."
]

type Item = { name: string, cost: number, value: number, group: string }

export function solve(kind: number, items: Item[], limit: number): { ids: number[], tip: string } {
  const plans = Array.from({ length: 2 ** items.length }, (_, mask) => {
    const ids = items.map((_, i) => i).filter(i => mask & (1 << i))
    const cost = ids.reduce((n, i) => n + items[i].cost, 0)
    const value = ids.reduce((n, i) => n + items[i].value, 0)
    const groups = new Set(ids.map(i => items[i].group))
    return { mask, ids, cost, value, groups }
  }).sort((a, b) => b.value - a.value || a.cost - b.cost || a.mask - b.mask)
  const feasible = plans.filter(p => p.cost <= limit)
  const best = feasible[0]
  const { ids, cost, value, groups } = best
  const name = (i: number) => {
    const text = items[i].name.trim()
    return text && text.split(/\s+/).length <= 3 ? `«${text}»` : `#${i + 1}`
  }
  const list = (indices: number[]) => indices.length ? indices.map(name).join(", ") : "κανένα έργο"
  const answer = (tip: string) => ({ ids, tip })

  if (!ids.length || (kind === 0 && cost === 0)) {
    const gain = plans.filter(p => p.value > value && p.cost <= 16).sort((a, b) => a.cost - b.cost)[0]
    return answer(`Με όριο ${limit} κράτησε ${list(ids)} (${value} βαθμοί). ` +
      (gain ? `Η πρώτη βελτίωση έρχεται στο όριο ${gain.cost} με ${list(gain.ids)} και ${gain.value} βαθμούς.`
        : "Μην αυξήσεις το όριο. Έως τις 16 μονάδες δεν κερδίζεις βαθμούς."))
  }

  if (kind === 0) {
    const spare = limit - cost
    const delay = Math.min(limit, Math.floor(spare) + 1)
    const backup = feasible.find(p => p.cost <= limit - delay)!
    const cut = ids.filter(i => !backup.ids.includes(i))
    const add = backup.ids.filter(i => !ids.includes(i))
    return answer(`Το πρόγραμμα χρησιμοποιεί ${cost}/${limit} μονάδες και αντέχει καθυστέρηση έως ${spare}. ` +
      `Αν χαθούν ${delay}, αφαίρεσε ${list(cut)}${add.length ? " και πρόσθεσε " + list(add) : ""}. ` +
      `Έτσι χωράς σε ${backup.cost}/${limit - delay} μονάδες με ${backup.value} αντί για ${value} βαθμούς.`)
  }

  if (kind === 1) {
    const fresh = (i: number) => !groups.has(items[i].group)
    const alt = feasible.find(p => p.groups.size > groups.size)
      ?? feasible.find(p => p.ids.some(fresh))
      ?? feasible.find(p => p.ids.some(i => !ids.includes(i)))
    if (alt) {
      const required = alt.ids.find(fresh) ?? alt.ids.find(i => !ids.includes(i))!
      const reason = alt.groups.size > groups.size
        ? "Για μεγαλύτερη ποικιλία"
        : `Αν είναι υποχρεωτικό το έκθεμα ${name(required)}`
      return answer(`${reason}, διάλεξε ${list(alt.ids)} σε ${alt.cost}/${limit} μονάδες χώρου. ` +
        `Κατηγορίες από ${groups.size} σε ${alt.groups.size}, βαθμοί από ${value} σε ${alt.value}. ` +
        `Το ελάχιστο κόστος αυτής της απαίτησης είναι ${value - alt.value} βαθμοί.`)
    }
    const outside = items.findIndex((_, i) => !ids.includes(i))
    return answer(`Κράτησε τις ${groups.size} κατηγορίες σε ${cost}/${limit} μονάδες. ` +
      (outside >= 0 ? `Το ${name(outside)} χρειάζεται από μόνο του ${items[outside].cost} μονάδες και δεν χωρά.`
        : `Χωρούν όλα τα εκθέματα. Κάθε υποχρεωτική παρουσία κοστίζει 0 βαθμούς.`))
  }

  const { absent, backup } = ids.map(absent => ({
    absent, backup: feasible.find(p => !p.ids.includes(absent))!
  })).sort((a, b) => a.backup.value - b.backup.value)[0]
  const remaining = plans.filter(p => !p.ids.includes(absent) && p.cost <= 16)
  const target = Math.min(value, remaining[0].value)
  const recovery = remaining.filter(p => p.value >= target).sort((a, b) => a.cost - b.cost)[0]
  return answer(`Αν αποχωρήσει ${name(absent)}, επίλεξε ${list(backup.ids)} (${backup.cost}/${limit} ώρες). ` +
    `Μέγιστη απώλεια ${value - backup.value} βαθμών, από ${value} σε ${backup.value}. ` +
    (recovery.value > backup.value
      ? `Ζήτησε παράταση κατά ${recovery.cost - limit} ώρες για ${list(recovery.ids)} (${recovery.value} βαθμοί).`
      : `Κράτησε το ωράριο. ${target === value ? "Καλύπτεις ήδη τον στόχο." : "Ούτε στις 16 ώρες κερδίζεις βαθμούς."}`))
}
