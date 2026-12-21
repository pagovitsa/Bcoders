"""Read the public fields of the running HQ role catalog, never the owner's messages."""
import json
from pathlib import Path
import sys
import csv
rows=json.load(sys.stdin)['office']['catalog']
registry=json.loads(Path('/opt/bcoders/office/registry.json').read_text())
assert len(rows)==len(registry)==51
with open('Bcoders-Roles.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f,delimiter=';')
    w.writerow(['Α/Α','Γραφείο','Ρόλος','Πεδίο δράσης','Υποψήφιο skill','Προέλευση υποψηφιότητας','Δηλωμένα skills στο ενεργό προφίλ','Πιστοποιημένο προφίλ','Μέθοδος','Απαιτούμενη απόδειξη','Ελεγκτής'])
    for row,r in zip(rows,registry,strict=True):
        assert row['id']==r['id'] and row['name']==r['role'] and row['candidate']==r['candidate']
        name=r['candidate']
        kind='Πρόταση ανάπτυξης' if name.startswith('+') else ('Προσχέδιο Bcoders' if name.startswith('★') else 'Ιστορική καταγραφή Codex')
        scope=dict(core='Πυρήνας',consultation='Συμβουλευτικό',catalog='Κατάλογος')[row['scope']]
        cells=[str(row['id']),row['office'],row['name'],scope,name.lstrip('+★ '),kind,
              ', '.join(row['skills']) or 'Χωρίς καταχώριση','Ναι' if row['certified'] else 'Όχι',
              row['method'],row['proof'],registry[r['reviewer']-1]['role']]
        assert all(not c.lstrip().startswith(('=','+','-','@')) for c in cells)
        w.writerow(cells)
print('catalog',len(rows),'declared',sum(bool(r['skills']) for r in rows),'certified',sum(r['certified'] for r in rows))
