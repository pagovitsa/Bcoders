"""Verify selected, hand-checked call relationships on the frozen f96c3d6 office snapshot."""
import json
import sys
from pathlib import Path

graph = json.loads(Path(sys.argv[1]).read_text())
calls = {frozenset([e['source'], e['target']]) for e in graph['links']
         if e.get('relation') == 'calls' and e.get('confidence') == 'EXTRACTED'}
pairs = {
    'manager_finish': ['quality_publish', 'evidence_certify', 'procedures_decisiongate', 'panel_select'],
    'manager_runbuild': ['quality_build'],
    'manager_execute': ['manager_runbuild', 'manager_prompt'],
    'manager_prompt': ['company_assignment', 'pro_office_contractfor'],
    'quality_build': ['quality_inspectzip'],
    'panel_select': ['selection_compare'],
    'procedures_decisiongate': ['panel_select'],
}
absent = {'manager_prompt': ['quality_publish', 'evidence_certify'],
          'panel_select': ['quality_publish'], 'manager_claim': ['quality_build']}


def links(items):
    return [frozenset(['office_' + start, 'office_' + end]) for start, ends in items.items() for end in ends]


nodes = {n['id'] for n in graph['nodes']}
assert all(link <= nodes for link in links(pairs) + links(absent))
assert all(link in calls for link in links(pairs))
assert all(link not in calls for link in links(absent))
print(json.dumps(dict(nodes=len(graph['nodes']), edges=len(graph['links']),
                      communities=len({v.get('community') for v in graph['nodes']}),
                      present=sum(k in calls for k in links(pairs)), total=len(links(pairs)),
                      absent=sum(k not in calls for k in links(absent)), negative=len(links(absent)),
                      directed=graph['directed'])))
