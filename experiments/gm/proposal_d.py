import re
import unicodedata


def _fold(text):
    decomposed = unicodedata.normalize("NFD", text.casefold())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def _words(text):
    return set(re.findall(r"[^\W_]+", text))


def _one_edit(a, b):
    if len(a) > len(b):
        a, b = b, a
    if len(a) < 4 or len(b) - len(a) > 1 or not b.isalpha():
        return False
    i = next((i for i, c in enumerate(a) if c != b[i]), len(a))
    if len(a) < len(b):
        return a[i:] == b[i + 1:]
    return i < len(a) and (
        a[i + 1:] == b[i + 1:]
        or (a[i:i + 2] == b[i:i + 2][::-1] and a[i + 2:] == b[i + 2:])
    )


def search(query, products):
    query = query.strip()
    if any(c.isdigit() for c in query):
        key = query.casefold()
        return list(dict.fromkeys(code for code, _ in products if code.strip().casefold() == key))

    needle = _fold(query)
    terms = _words(needle)
    if not terms:
        return []

    exact = {}
    corrections = {}
    for code, name in products:
        title = _fold(name)
        words = _words(title)
        missing = terms - words
        if needle in title or not missing:
            exact[code] = None
        elif not exact and len(missing) == 1:
            term = missing.pop()
            for word in words - terms:
                if _one_edit(term, word):
                    corrections.setdefault((term, word), {})[code] = None

    # Accept several products sharing one correction, never competing spellings.
    if exact or len(corrections) != 1:
        return list(exact)
    return list(next(iter(corrections.values())))
