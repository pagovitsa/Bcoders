# shop · Νήμα · Premium lighting boutique

Showroom for six original designer lamps with beautiful product illustration, tactile materials and a working cart. All products visible to scroll on entry, no overlay. Each i=0..5 has a card item-i with name, price, art, two visible buttons v-i-0 and v-i-1 (aria-pressed, default 0) and button add-i. Selection changes actual product appearance and price. Finishes 0 natural and 1 black, black costs exactly €12.50 more. Data in order as name, category, natural price in cents, natural stock, black stock.

0 Αψίδα table 8950 2 1
1 Κώνος hang 12400 1 0
2 Ίριδα table 9900 3 2
3 Θόλος hang 15950 2 2
4 Κυψέλη table 6750 0 2
5 Τροχιά hang 21000 1 1

Live search input search (case, Greek accents and surrounding spaces ignored, substring of name). Direct filter buttons all, table, hang combine with search, no-results message empty, clear resets both. Each addition adds one. Always show cart quantity count (data-value units) and grand total total (data-cents integer, shipping €5 for nonempty subtotal below €150, free otherwise, visible breakdown). Keep cart line controls directly reachable by scrolling with no drawer opening. For each variant in cart, qty-i-v (data-value), plus-i-v, minus-i-v (removes at 1). Cart independent of filtering. Prevent exceeding variant stock including repeats, add and plus disabled at limit. Persist lines. No checkout. Extra interaction relevant to choosing or combining lamps.
