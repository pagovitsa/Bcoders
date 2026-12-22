"""Only used by the private PostgreSQL clone. Observe outcomes through public operations."""
import os
import sys

sys.path.insert(0, '/study/qa')
from first import Client

password = os.environ['SEED_PASSWORD']
manager = Client().login('manager', password)
clerk = Client().login('clerk-a', password)
reserve = dict(warehouse='a', sku='P1', quantity=1, key='00000000-0000-4000-8000-000000000049')
transfer = {'from':'a', 'to':'b', 'sku':'P2', 'quantity':1,
            'key':'10000000-0000-4000-8000-000000000049'}


def reject(client, action, payload):
    body = client.call(action, payload, expected=500)
    assert body.get('error'), (action, body)


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Assertions required')
    mode, = sys.argv[1:]
    if mode == 'insert':
        reject(clerk, 'reserve', reserve)
        reject(manager, 'transfer', transfer)
    elif mode == 'retry':
        for user, action, payload in [(clerk, 'reserve', reserve), (manager, 'transfer', transfer)]:
            result = user.call(action, payload)
            assert result['id'] and user.call(action, payload) == result
    else:
        row, = [r for r in clerk.call('state')['reservations'] if not r['returned']]
        target = {'id':row['id']}
        if mode == 'return':
            reject(clerk, 'return', target)
        else:
            assert mode == 'restore'
            saved = clerk.call('return', target)
            assert saved['returned'] and clerk.call('return', target) == saved
