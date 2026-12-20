import re
import unicodedata


def _normalize(text):
    decomposed = unicodedata.normalize("NFD", text.casefold())
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def _words(text):
    return set(re.findall(r"[^\W_]+", text))


def search(query, products):
    query = query.strip()
    if any(ch.isdigit() for ch in query):
        key = query.casefold()
        return list(dict.fromkeys(
            code for code, _ in products if code.strip().casefold() == key
        ))

    phrase = _normalize(query)
    terms = _words(phrase)
    if not terms:
        return []

    matches = {}
    for code, name in products:
        name = _normalize(name)
        if phrase in name or terms <= _words(name):
            matches[code] = None
    return list(matches)
