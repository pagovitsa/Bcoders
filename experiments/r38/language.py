import json
import re
import unicodedata
from pathlib import Path


def words(s):
    plain = ''.join(c for c in unicodedata.normalize('NFD', s.casefold())
                    if not unicodedata.combining(c))
    return set(re.findall(r'[^\W_]{3,}', plain))


def retrieve(notes, query, enhanced):
    scores = {}
    for note in notes:
        terms = words(note['text'])
        if enhanced:
            terms |= words(' '.join(note['aliases']))
        scores[note['id']] = len(terms & words(query))
    winners = [k for k, v in scores.items() if v and v == max(scores.values())]
    return winners[0] if len(winners) == 1 else None


if __name__ == '__main__':
    fixtures = [json.loads(Path(__file__).with_name(f'language{i}.json').read_text())
                for i in (1, 2)]
    assert words('ΣΚΙΆ') == words('σκια')
    assert retrieve([dict(id=i, text='κοινό', aliases=[]) for i in 'ab'], 'κοινο', True) is None
    for enhanced in (False, True):
        for lang in ('el', 'en', 'gl'):
            rows = [(retrieve(f['notes'], q['text'], enhanced), q['expected'])
                    for f in fixtures for q in f['queries'] if q['lang'] == lang]
            assert len(rows) == 8
            print(enhanced, lang, sum(a == b for a,b in rows),
                  'false accepts', sum(a is not None and b is None for a,b in rows))
