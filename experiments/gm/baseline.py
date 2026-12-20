"""GM-01 baseline A, frozen before opening the comparison sets."""


def search(query, products):
    term = query.strip().casefold()
    if not term:
        return []
    if any(ch.isdigit() for ch in term):
        return [code for code, _ in products if code.casefold() == term]
    return [code for code, title in products if term in title.casefold()]
