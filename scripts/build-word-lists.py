"""Build src/i18n/packs/<lang>/words.json from open data (D-030). Run once per language:

    pip install wordfreq spylls msgpack
    npm pack dictionary-de dictionary-fr     # and unpack them
    python scripts/build-word-lists.py de path/to/dictionary-de/index

Frequencies: wordfreq by Robyn Speer (data CC BY-SA 4.0). They come from the web, so they hold
typos and missing accents; a word is kept only if a spelling dictionary accepts it:
igerman98 (GPL-2 or -3) for German, Dictionnaires orthographiques francais (MPL 2.0) for French,
RLA-ES (GPL-3, LGPL-3 or MPL-1.1) for Spanish.
German words that are only correct with a capital (nouns, names) keep it.

Output: four lists, most common first, matching the ranks in src/prediction/dictionary.ts.
"""
import gzip, json, pathlib, re, sys
import msgpack
from spylls.hunspell import Dictionary

lang, dic_path = sys.argv[1], sys.argv[2]
data = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else None
if data is None:
    import wordfreq
    data = pathlib.Path(wordfreq.__file__).parent / "data"
bins = msgpack.load(gzip.open(data / f"large_{lang}.msgpack.gz"), raw=False)[1:]
dic = Dictionary.from_files(dic_path)

ok = re.compile(r"^[a-zà-öø-ÿœßäöü]+(?:['-][a-zà-öø-ÿœßäöü]+)*$")
CUTS = [2500, 9000, 25000, 60000]  # common, frequent, known, less common
levels, kept = [[], [], [], []], 0


def accepted(w):
    """The accepted spellings: lower case if that is right, else with a capital.

    wordfreq folds every ß to ss ("gross", "strasse"), so for German each ss is tried as ß too;
    where both are words (Masse, Maße) both are kept.
    """
    tries = [w]
    if lang == "de":
        tries += [w[: m.start()] + "ß" + w[m.end() :] for m in re.finditer("ss", w)]
    for x in tries:
        if dic.lookup(x):
            yield x
        elif dic.lookup(x.capitalize()):
            yield x.capitalize()


for words in bins:
    for w in words:
        if kept >= CUTS[-1]:
            break
        if not ok.match(w) or (len(w) == 1 and w not in "aàyôo") or len(w) > 28:
            continue
        for form in accepted(w):
            if len(form) == 2 and form != w and lang == "fr":
                continue
            levels[next((i for i, c in enumerate(CUTS) if kept < c), -1)].append(form)
            kept += 1
out = pathlib.Path(__file__).parent.parent / "src" / "i18n" / "packs" / lang / "words.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(levels, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(lang, kept, [len(x) for x in levels], out.stat().st_size)
