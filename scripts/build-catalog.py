import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
STOP_WORDS = {
    "без", "бы", "быть", "в", "во", "вот", "для", "до", "его", "ее", "если", "есть",
    "за", "и", "из", "или", "им", "их", "как", "к", "ко", "когда", "который", "ли",
    "на", "над", "не", "но", "о", "об", "от", "по", "под", "при", "с", "со", "так",
    "такой", "то", "у", "уже", "что", "это", "этот", "a", "an", "and", "for", "in",
    "of", "on", "or", "the", "to", "with",
}
ALIASES = {
    "id": {"id", "ид", "идентификатор"},
    "title": {"название", "наименование", "title", "name"},
    "description": {"описание", "description"},
    "query": {"поисковыйзапрос", "запрос", "query", "searchquery"},
    "price": {"цена", "price"},
    "url": {"ссылка", "url", "ссылканатовар", "ссылкана товар"},
    "image": {"картинка", "изображение", "фото", "image"},
    "categories": {"категории", "категория", "categories", "category"},
    "tags": {"метки", "теги", "tags"},
}


def normalize_header(value):
    text = str(value or "").strip().lower().replace("ё", "е")
    return re.sub(r"[^a-zа-я0-9]+", "", text)


def clean_text(value):
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def split_values(value):
    if value is None:
        return []
    values = value if isinstance(value, (list, tuple, set)) else re.split(r"[,;|\n]+", str(value))
    result = []
    seen = set()
    for raw in values:
        item = clean_text(raw)
        key = item.casefold()
        if item and key not in seen:
            result.append(item)
            seen.add(key)
    return result


def safe_url(value, allow_relative=False):
    text = clean_text(value)
    if re.match(r"^https?://", text, flags=re.IGNORECASE):
        return text
    if allow_relative and text.startswith("/") and not text.startswith("//"):
        return text
    return None


def parse_price(value):
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        number = float(value)
    else:
        text = clean_text(value).replace("\u00a0", "").replace(" ", "").replace(",", ".")
        text = re.sub(r"[^0-9.]+", "", text)
        try:
            number = float(text)
        except ValueError:
            return None
    if number < 0:
        return None
    return int(number) if number.is_integer() else number


def make_keywords(*parts):
    words = []
    seen = set()
    for part in parts:
        text = clean_text(part).lower().replace("ё", "е")
        for token in re.findall(r"[a-zа-я0-9]+", text):
            if len(token) < 3 or token in STOP_WORDS:
                continue
            for term in (token, token[:5] if len(token) >= 5 else "", token[:4] if len(token) >= 6 else ""):
                if term and term not in seen:
                    words.append(term)
                    seen.add(term)
    return words


def load_existing_catalog(path):
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as file:
        current = json.load(file)
    if not isinstance(current, list):
        raise ValueError(f"{path} must contain a JSON array")
    return {str(item.get("id")): item for item in current if isinstance(item, dict) and item.get("id")}


def main():
    parser = argparse.ArgumentParser(description="Build public/data/gifts.json from the gift workbook.")
    parser.add_argument("--source", type=Path, default=ROOT / "data" / "dari-umno-ideas.xlsx")
    parser.add_argument("--output", type=Path, default=ROOT / "public" / "data" / "gifts.json")
    args = parser.parse_args()

    if not args.source.is_file():
        raise FileNotFoundError(f"Workbook not found: {args.source}")

    existing = load_existing_catalog(args.output)
    workbook = load_workbook(args.source, read_only=True, data_only=True)
    sheet = next((ws for ws in workbook.worksheets if ws.max_row and ws.max_column), None)
    if sheet is None:
        raise ValueError("Workbook has no non-empty worksheet")

    rows = sheet.iter_rows(values_only=True)
    headers = next(rows, None)
    if not headers:
        raise ValueError("Workbook has no header row")

    normalized_headers = {}
    for index, value in enumerate(headers):
        header = normalize_header(value)
        for field, names in ALIASES.items():
            if header in {normalize_header(name) for name in names}:
                normalized_headers[field] = index

    for required in ("title", "description", "query"):
        if required not in normalized_headers:
            raise ValueError(f"Missing required column: {required}")

    records = []
    used_ids = set()
    for row_number, row in enumerate(rows, start=2):
        def cell(field):
            index = normalized_headers.get(field)
            return row[index] if index is not None and index < len(row) else None

        title = clean_text(cell("title"))
        if not title:
            continue
        description = clean_text(cell("description"))
        query = clean_text(cell("query")) or title
        raw_id = clean_text(cell("id"))
        gift_id = raw_id or ("gift-" + hashlib.sha1(title.casefold().encode("utf-8")).hexdigest()[:10])
        base_id = gift_id
        suffix = 2
        while gift_id in used_ids:
            gift_id = f"{base_id}-{suffix}"
            suffix += 1
        used_ids.add(gift_id)

        previous = existing.get(gift_id, {})
        source_price = parse_price(cell("price"))
        price = source_price if source_price is not None else previous.get("price")
        source_url = safe_url(cell("url"))
        url = source_url or safe_url(previous.get("url"))

        if "image" in normalized_headers:
            image = safe_url(cell("image"), allow_relative=True)
        else:
            image = safe_url(previous.get("image"), allow_relative=True)

        if "categories" in normalized_headers:
            categories = split_values(cell("categories"))
        else:
            categories = split_values(previous.get("categories"))
        if "tags" in normalized_headers:
            tags = split_values(cell("tags"))
        else:
            tags = split_values(previous.get("tags"))

        auto_tags = []
        seen_auto = set()
        for word in make_keywords(title, description, query):
            if len(word) >= 5 and word not in seen_auto:
                auto_tags.append(word)
                seen_auto.add(word)

        record = {
            "id": gift_id,
            "title": title,
            "description": description,
            "query": query,
            "price": price,
            "url": url,
            "image": image,
            "autoImage": safe_url(previous.get("autoImage"), allow_relative=True),
            "categories": categories,
            "tags": tags,
            "autoTags": auto_tags,
            "keywords": make_keywords(title, description, query),
        }
        records.append(record)

    if not records:
        raise ValueError("No gifts found in workbook")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", encoding="utf-8", newline="\n") as file:
        json.dump(records, file, ensure_ascii=False, indent=2)
        file.write("\n")

    print(f"Wrote {len(records)} gifts to {args.output}")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Catalog build failed: {error}", file=sys.stderr)
        raise
