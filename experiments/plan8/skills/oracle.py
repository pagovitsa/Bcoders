def expected(data, prefix):
    query = technician = status = ""
    for action in prefix:
        if action == "q":
            query = data["query"]
        elif action == "d":
            query = data["missing"]
        elif action == "a":
            technician = data["technician"]
        elif action == "b":
            technician = data["other"]
        elif action == "s":
            status = data["status"]
        elif action == "x":
            query = technician = status = ""
        elif action != "r":
            raise ValueError(action)
    ids = [
        row["id"] for row in data["records"]
        if query.casefold() in row["device"].casefold()
        and (not technician or row["technician"] == technician)
        and (not status or row["status"] == status)
    ]
    return {"filters": [query, technician, status], "ids": ids,
            "count": len(ids), "empty": not ids}
