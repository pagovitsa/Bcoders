"""Validate structured obligations on already scoped, trusted evidence, regardless of document IDs."""
def complete(dimensions, statements):
    if type(dimensions) is not list or not dimensions or type(statements) is not list:
        return False
    if not all(type(key) is str and key.strip() for key in dimensions):
        return False
    if len(set(dimensions))!=len(dimensions):
        return False
    values={}
    for row in statements:
        if type(row) is not dict or not row:
            return False
        for key,value in row.items():
            if key not in dimensions or type(value) is not str or not value.strip():
                return False
            if values.setdefault(key,value)!=value:
                return False
    return set(values)==set(dimensions)
