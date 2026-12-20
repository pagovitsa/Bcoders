from unicodedata import combining, normalize


def _plain(text):
    return "".join(c for c in normalize("NFD", text.casefold()) if not combining(c))


def search(query, products):
    by_code = any(c.isdigit() for c in query)
    key = query.strip().casefold() if by_code else _plain(query).strip()
    if not key:
        return []

    results = []
    seen = set()
    for code, name in products:
        code_key = code.strip().casefold()
        matches = code_key == key if by_code else key in _plain(name)
        if matches and code_key not in seen:
            results.append(code)
            seen.add(code_key)
    return results
