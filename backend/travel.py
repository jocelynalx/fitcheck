"""Travel outfit advisor — matches wardrobe items to a destination's weather,
one outfit per day of the trip.

Pure item-selection logic (no AI calls): score each ready wardrobe item
against a day's weather tags and "Travel"/"Everyday" occasions, then build a
complete outfit per day. Once a piece is worn on the trip it is never reused
for any other day — once a category runs out of fresh items, that slot
becomes a gap for the caller to fill with an AI-suggested piece instead of
repeating something already packed.
"""

NEEDS_OUTERWEAR_TAGS = {"Cold", "Cool", "Rain"}


def score_item(item: dict, weather_tags: list[str]) -> int:
    """Higher is a better match for this day. Items with no weather_tags set
    (manually added, unclassified) still score a little so a sparse wardrobe
    isn't left with nothing to recommend."""
    tags = set(item.get("weather_tags") or [])
    occasions = set(item.get("occasions") or [])
    score = 0
    if tags & set(weather_tags):
        score += 3
    elif not tags:
        score += 1
    if "Travel" in occasions:
        score += 2
    if "Everyday" in occasions:
        score += 1
    return score


def _ranked_by_category(items: list[dict], weather_tags: list[str]) -> dict[str, list[dict]]:
    scored = [(score_item(it, weather_tags), it) for it in items if it.get("status") == "ready"]
    scored = [pair for pair in scored if pair[0] > 0]
    scored.sort(key=lambda pair: pair[0], reverse=True)

    by_category: dict[str, list[dict]] = {}
    for _score, item in scored:
        cat = item.get("category")
        if not cat:
            continue
        by_category.setdefault(cat, []).append(item)
    return by_category


def _pick(pool: list[dict], used_ids: set[str]) -> dict | None:
    """The best-ranked item in `pool` not already worn elsewhere on this
    trip. Returns None once the whole pool has been used — callers treat
    that as a gap rather than repeating a piece."""
    for item in pool:
        if item["id"] not in used_ids:
            return item
    return None


def _outfit_for_day(by_category: dict[str, list[dict]], weather_tags: list[str],
                     used_ids: set[str]) -> dict:
    """Assemble one day's outfit from the wardrobe, reporting which essential
    slots (`gaps`) the wardrobe couldn't fill (either nothing suitable, or
    every suitable piece already worn earlier in the trip) so the caller can
    ask for an AI-suggested piece instead of repeating or leaving a gap."""
    tops = by_category.get("Tops", [])
    dresses = by_category.get("Dresses", [])
    bottoms = by_category.get("Bottoms", [])
    footwear = by_category.get("Footwear", [])
    outerwear = by_category.get("Outerwear", [])
    accessories = by_category.get("Accessories", [])
    wants_outerwear = bool(NEEDS_OUTERWEAR_TAGS & set(weather_tags))

    top_pick = _pick(tops, used_ids)
    dress_pick = _pick(dresses, used_ids)
    # Prefer whichever main-piece pool still has something unworn; if both
    # do, tops win (dresses are the alternative when tops run out).
    use_dress = dress_pick is not None and top_pick is None

    items: list[dict] = []
    picked_ids: list[str] = []
    gaps: list[str] = []

    if use_dress:
        items.append(dress_pick)
        picked_ids.append(dress_pick["id"])
    elif top_pick:
        items.append(top_pick)
        picked_ids.append(top_pick["id"])
        bottom_pick = _pick(bottoms, used_ids)
        if bottom_pick:
            items.append(bottom_pick)
            picked_ids.append(bottom_pick["id"])
        else:
            gaps.append("Bottoms")
    elif dress_pick:
        items.append(dress_pick)
        picked_ids.append(dress_pick["id"])
    else:
        gaps.append("Tops")
        gaps.append("Bottoms")

    footwear_pick = _pick(footwear, used_ids)
    if footwear_pick:
        items.append(footwear_pick)
        picked_ids.append(footwear_pick["id"])
    else:
        gaps.append("Footwear")

    if wants_outerwear:
        outerwear_pick = _pick(outerwear, used_ids)
        if outerwear_pick:
            items.append(outerwear_pick)
            picked_ids.append(outerwear_pick["id"])
        else:
            gaps.append("Outerwear")

    accessory_pick = _pick(accessories, used_ids)
    if accessory_pick:
        items.append(accessory_pick)
        picked_ids.append(accessory_pick["id"])

    return {"items": items, "used_ids": picked_ids, "gaps": gaps}


def plan_days(items: list[dict], days: list[dict]) -> list[dict]:
    """One outfit per day. `days` is the forecast list from
    `weather.get_daily_forecast`, each augmented with a `tags` key. Returns a
    parallel list of `{"date", "tags", "items", "gaps"}` — `gaps` are the
    essential categories (Tops/Bottoms/Footwear/Outerwear) the wardrobe
    couldn't cover for that day without repeating an earlier day's piece."""
    used_ids: set[str] = set()
    plan: list[dict] = []
    for day in days:
        by_category = _ranked_by_category(items, day["tags"])
        outfit = _outfit_for_day(by_category, day["tags"], used_ids)
        used_ids.update(outfit["used_ids"])
        plan.append({
            "date": day["date"],
            "tags": day["tags"],
            "items": outfit["items"],
            "gaps": outfit["gaps"],
        })
    return plan


def recommended_pool(items: list[dict], weather_tags: list[str]) -> dict[str, list[dict]]:
    """A grouped pool of the best-matching items across the whole trip's
    weather, shown alongside the day-by-day plan for reference."""
    by_category = _ranked_by_category(items, weather_tags)
    return {cat: its[:4] for cat, its in by_category.items()}
