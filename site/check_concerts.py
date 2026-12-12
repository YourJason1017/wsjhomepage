"""Validate the concert archive, calendar, search entries and tickets offline."""
from collections import Counter
from datetime import datetime
from html.parser import HTMLParser
import json
from pathlib import Path
import re

DIST = Path(__file__).resolve().parent / "dist"


def require(ok, message):
    if not ok:
        raise ValueError(message)


class ConcertPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.gigs = {}
        self.anchors = []
        self.notes = []
        self.tickets = {}
        self.selected = []

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "a" and "data-gig" in attr:
            day = attr["data-gig"]
            key = attr["href"].split("#show-")[-1]
            stamp = datetime.strptime(day, "%Y.%m.%d").strftime("%Y%m%d")
            require(key.split("-")[0] == stamp and key not in self.gigs, f"Invalid or duplicate show {key}")
            self.gigs[key] = (day, attr.get("data-event"))
        if attr.get("id", "").startswith("show-"):
            self.anchors.append(attr["id"][5:])
        if tag == "p" and "data-key" in attr:
            self.notes.append(attr["data-key"])
        if "stub-name" in attr.get("class", "").split():
            artist = attr["data-key"]
            require(artist not in self.tickets, f"Duplicate ticket for {artist}")
            if attr.get("aria-pressed") == "true":
                self.selected.append(artist)
            variants = [(attr["data-date"], attr["data-photo"])]
            if "data-alt-date" in attr:
                for key in ("data-alt-stage", "data-alt-line", "data-alt-photo", "data-city", "data-alt-city"):
                    require(attr.get(key), f"Incomplete ticket for {artist}, missing {key}")
                require(attr["data-date"] != attr["data-alt-date"], f"Repeated date for {artist}")
                variants.append((attr["data-alt-date"], attr["data-alt-photo"]))
            self.tickets[artist] = variants


def main():
    html = (DIST / "concerts.html").read_text(encoding="utf-8-sig")
    search = (DIST / "site.js").read_text(encoding="utf-8-sig")
    raw = (DIST / "concert-data.js").read_text(encoding="utf-8-sig")
    photos = json.loads(raw.split("=", 1)[1].strip().rstrip(";"))["photos"]
    page = ConcertPage()
    page.feed(html)
    ids = sorted(page.gigs)
    require(ids and ids == sorted(page.notes) == sorted(page.anchors), "Calendar links, notes and anchors differ")
    keys = re.findall(r'(?:#show-|\[")(\d{8}(?:-[a-z0-9-]+)?)"', search)
    require(sorted(keys) == ids, f"Check search entries {Counter(keys) - Counter(ids)} / {Counter(ids) - Counter(keys)}")
    dates = [day for day, _ in page.gigs.values()]
    used = Counter()
    for photo in photos:
        day = photo["dateLabel"][:10]
        require(day.startswith(photo["year"] + "."), f"Photo year differs for {day}")
        matching = [k for k, (date, name) in page.gigs.items()
                    if date == day and (not name or name == photo["event"])]
        require(len(matching) == 1, f"Missing or ambiguous show {day} {photo['event']}")
        used[matching[0]] += 1
        for key in ("src", "thumb"):
            require((DIST / photo[key]).is_file(), f"Missing {photo[key]}")
    require(sorted(used) == ids, f"Missing photos for {set(ids) - set(used)}")
    require(len(page.selected) == 1, "Select one initial ticket")
    require(f"<i> / {len(page.tickets):02d}</i>" in html, "Update the ticket counter")
    for artist, variants in page.tickets.items():
        for day, caption in variants:
            require(day in dates, f"Missing calendar entry for {artist} on {day}")
            matches = [p for p in photos if p["dateLabel"].startswith(day) and p["alt"] == caption]
            require(len(matches) == 1, f"Expected one ticket photo for {artist} on {day}")
    require(f"{len(dates)}场 {len(set(dates))}天" in search, "Update search totals")
    require(f"1 / {len(photos)}</output>" in html, "Update photo counter")
    for year, n in sorted(Counter(day[:4] for day in dates).items()):
        report = html.split(f'id="year-{year}"', 1)[-1].split("</article>", 1)[0]
        total = sum(p["year"] == year for p in photos)
        require(f"翻看 {year} 年的 {total} 张" in report, f"Update {year} photo total")
        require(f"逐场相册（{n} 场）" in report or f"看全年 {n} 场演出" in report, f"Update {year} show total")
        if "逐场相册" in report:
            by_month = Counter(int(day[5:7]) for day in dates if day.startswith(year))
            label = " · ".join(f"{m} 月 {by_month[m]} 场" for m in sorted(by_month))
            require(label in report, f"Update {year} monthly totals")
    print(f"{len(dates)} shows on {len(set(dates))} dates, {len(photos)} images, {len(page.tickets)} tickets, {sum(map(len, page.tickets.values()))} ticket dates.")


if __name__ == "__main__":
    main()
