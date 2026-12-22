from pathlib import Path
import html as html_lib
import re
import urllib.parse
import urllib.request

ROOT = Path(r"P:\projects\workbridge")
TMP = ROOT / ".tmp-wishket" / "how"
OUT_DIR = ROOT / "src" / "components" / "landing" / "wishket-markup"
ASSET_DIR = ROOT / "public" / "wishket" / "use-guide"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


def extract_balanced_div(source: str, start: int) -> str:
    i = start
    depth = 0
    while i < len(source):
        if source.startswith("<div", i) and (i + 4 >= len(source) or source[i + 4] in " >"):
            depth += 1
            i += 4
            continue
        if source.startswith("</div>", i):
            depth -= 1
            i += 6
            if depth == 0:
                return source[start:i]
            continue
        i += 1
    raise RuntimeError("unbalanced div")


def unescape_flight(value: str) -> str:
    value = value.replace("\\\\n", "\n").replace("\\n", "\n").replace("\\/", "/")
    value = value.replace('\\"', '"')
    value = value.replace("\\", "")
    value = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), value)
    return value


def faq_pairs(source: str) -> list[tuple[str, str]]:
    pairs = []
    for question, answer in re.findall(r'\\"question\\":\\"(.*?)\\",\\"answer\\":\\"(.*?)\\"', source):
        pairs.append((unescape_flight(question), unescape_flight(answer)))
    return pairs


def download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": "https://support.wishket.com/"})
    with urllib.request.urlopen(req, timeout=30) as res, dest.open("wb") as out:
        out.write(res.read())


def local_asset_path(media_url: str) -> str:
    parsed = urllib.parse.urlparse(media_url)
    rel = parsed.path.split("/use-guide/", 1)[-1]
    return f"/wishket/use-guide/{rel}"


def rewrite_images(chunk: str) -> str:
    def replace_next_image(match: re.Match[str]) -> str:
        encoded = match.group(1).replace("&amp;", "&")
        media = urllib.parse.unquote(encoded.split("&", 1)[0])
        if "media.wishket.com" not in media:
            return match.group(0)
        rel = media.split("/use-guide/", 1)[-1]
        dest = ASSET_DIR / rel
        download(media, dest)
        return local_asset_path(media)

    chunk = re.sub(
        r"/_next/image/\?url=([^\"'\s]+)",
        replace_next_image,
        chunk,
    )
    chunk = re.sub(r'\s+srcSet="[^"]*"', "", chunk)
    chunk = re.sub(r'\s+srcset="[^"]*"', "", chunk)
    return chunk


def map_href(href: str) -> str:
    if href.startswith("https://auth.wishket.com/login"):
        return "/login"
    if href.startswith("https://auth.wishket.com/signup"):
        return "/signup"
    if "partner/use-guide" in href:
        return "/how?role=partner"
    if "client/use-guide" in href or href.rstrip("/").endswith("use-guide"):
        return "/how"
    if "/price" in href:
        return "/pricing"
    if "company-intro" in href:
        return "/about"
    if "trust-safety" in href:
        return "/trust-safety"
    if "project/create" in href or "project/add" in href:
        return "/projects/new"
    if "/project" in href:
        return "/projects"
    if "/partners" in href:
        return "/partners"
    if "customer-support" in href:
        return "/how"
    if href.startswith("https://www.wishket.com"):
        return "/"
    return href


def rewrite_hrefs(chunk: str) -> str:
    return re.sub(r'href="([^"]+)"', lambda m: f'href="{map_href(m.group(1))}"', chunk)


def rebrand(chunk: str) -> str:
    chunk = chunk.replace("위시켓", "WorkBridge")
    chunk = chunk.replace("Wishket", "WorkBridge")
    chunk = chunk.replace("WorkBridge을", "WorkBridge를")
    chunk = chunk.replace("WorkBridge은", "WorkBridge는")
    chunk = chunk.replace("WorkBridge과", "WorkBridge와")
    chunk = chunk.replace("WorkBridge이 ", "WorkBridge가 ")
    return chunk


def inject_faq(chunk: str, pairs: list[tuple[str, str]]) -> str:
    answers = {question: answer for question, answer in pairs}

    def replace_question(match: re.Match[str]) -> str:
        question = match.group(1)
        answer = answers.get(question) or answers.get(rebrand(question))
        if not answer:
            # try original wishket question if already rebranded
            original = question.replace("WorkBridge", "위시켓")
            answer = answers.get(original, "")
        answer_html = html_lib.escape(rebrand(answer)).replace("\n", "<br/>")
        return (
            f'{match.group(0)}'
            f'<div class="wb-how-faq-answer tracking-default typo-body14 break-keep text-w-gray-600 desktop:typo-body16">{answer_html}</div>'
        )

    chunk = chunk.replace(
        'class="box-border flex gap-3"',
        'class="box-border flex gap-3 wb-how-faq-item"',
    )
    chunk = chunk.replace(
        'class="text-gray-400"',
        'class="text-gray-400 wb-how-faq-arrow"',
    )
    return re.sub(
        r'<span class="tracking-default typo-body16 break-keep text-w-gray-900">([^<]+)</span><svg[\s\S]*?</svg></div>',
        replace_question,
        chunk,
    )


def extract_content(path: Path) -> str:
    source = path.read_text(encoding="utf-8", errors="replace")
    start = source.find('<div class="max-w-container auto-cols-1fr mx-auto grid w-full max-w-container')
    if start < 0:
        raise RuntimeError(f"content start missing in {path}")
    chunk = extract_balanced_div(source, start)
    chunk = rewrite_images(chunk)
    chunk = inject_faq(chunk, faq_pairs(source))
    chunk = rewrite_hrefs(chunk)
    chunk = rebrand(chunk)
    chunk = chunk.replace('mt-[60px] desktop:mt-0', "desktop:mt-0")
    return chunk


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    client = extract_content(TMP / "client.html")
    partner = extract_content(TMP / "partner.html")
    (OUT_DIR / "how-client.html").write_text(client, encoding="utf-8")
    (OUT_DIR / "how-partner.html").write_text(partner, encoding="utf-8")
    print("client", len(client), "partner", len(partner))
    print("faq answers client", client.count("wb-how-faq-answer"), "partner", partner.count("wb-how-faq-answer"))
    print("leftover wishket", "위시켓" in client or "위시켓" in partner)
    print("next image leftover", "/_next/image" in client or "/_next/image" in partner)


if __name__ == "__main__":
    main()
