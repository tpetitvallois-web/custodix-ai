#!/usr/bin/env python3
"""Construit le jeu de données ouvert d'Aucteva à partir du registre public en ligne.

Sortie dans dataset/hf/ (prête à téléverser sur Hugging Face) :
  data/documents.jsonl : un document lu par ligne (outil, éditeur, source, langue, citations vérifiées...)
  data/findings.jsonl  : un constat par ligne (sujet, statut, citation exacte, explication, base juridique)
  README.md            : la fiche du jeu de données (écrite à la main, dans dataset/README.hf.md)

Seules les lectures réelles sont gardées : les scénarios fictifs de démonstration, les lectures en échec
et les lectures par règles locales sont écartés. Les citations sont des extraits courts des conditions
publiées par les éditeurs ; le texte intégral des contrats n'est pas inclus.

Usage : python3 dataset/build_dataset.py
"""
import json
import re
import shutil
import urllib.request
from pathlib import Path

API = "https://aucteva.pages.dev/api"
HERE = Path(__file__).parent
OUT = HERE / "hf"
# Scénarios inventés pour la démonstration Pro : ils ne correspondent à aucun éditeur réel.
FICTIONAL = {"MarketingAI", "RecruiterAI", "SupportAI", "TalentLens", "TestIA Rédaction"}
STATUS = {"dangereuse": "risky", "ambiguë": "unclear", "protectrice": "protective", "absent": "not_covered"}


DOC_WORDS = ("terms", "addendum", "agreement", "policy", "conditions", "dpa", "specific", "supplemental")


def library_names():
    """Noms d'affichage des outils de la bibliothèque publique, lus dans le front du site."""
    src = (HERE.parent / "demo" / "public" / "public.js").read_text(encoding="utf-8")
    return dict(re.findall(r'id: "(CX-[0-9-]+)", name: "([^"]+)"', src))


def short(text):
    """Coupe une mention à son titre : avant la première parenthèse ou la première virgule."""
    return re.split(r" \(|, ", text or "", maxsplit=1)[0].strip() or None


def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": "aucteva-dataset-builder"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main():
    registry = get("/registre")["dossiers"]
    kept = [d for d in registry if d["statut"] == "termine" and d.get("mode") != "regles" and d["outil"] not in FICTIONAL]
    full = {d["id"]: get(f"/examens/{d['id']}")["dossier"] for d in kept}

    # Les lectures grand public portent un code de sujet (topic) ; on s'en sert pour coder aussi les lectures Pro.
    topic_of = {}
    for d in full.values():
        for c in (d["resultat"] or {}).get("constats") or []:
            if c.get("topic"):
                topic_of[c["sujet"]] = c["topic"]

    # Un même outil lu plusieurs fois sur le même document : on garde la lecture la plus récente.
    latest = {}
    for d in full.values():
        r = d["resultat"]
        key = (d["input"].get("tool"), (r.get("lecture") or {}).get("type_document"))
        if key not in latest or (d.get("maj") or 0) > (latest[key].get("maj") or 0):
            latest[key] = d

    names = library_names()
    documents, findings = [], []
    for d in sorted(latest.values(), key=lambda x: x["id"]):
        r, inp = d["resultat"], d["input"]
        lec, meta = r.get("lecture") or {}, r.get("meta") or {}
        public = bool(r.get("constats"))
        cites = lec.get("citations") or {}
        # Les lectures par lot rangent le titre du document dans « outil » : l'outil est alors l'éditeur.
        raw_tool, vendor = meta.get("outil") or inp.get("tool") or "", meta.get("fournisseur") or inp.get("vendor") or ""
        is_doc = any(w in raw_tool.lower() for w in DOC_WORDS)
        tool = names.get(d["id"]) or (short(vendor) if is_doc else short(raw_tool) if "(" in raw_tool and raw_tool.split(" (")[0] else raw_tool)
        url = re.search(r"https?://[^\s)]+", str(inp.get("source") or ""))
        documents.append({
            "id": d["id"],
            "tool": tool,
            "vendor": vendor,
            "category": meta.get("categorie") or inp.get("category"),
            "document_title": short(raw_tool) if is_doc else None,
            "document_fr": lec.get("type_document"),
            "source_url": url.group(0) if url else None,
            "document_language": lec.get("langue"),
            "words": inp.get("contrat_mots"),
            "read_on": meta.get("date"),
            "reading": "public" if public else "pro",
            "use_case_fr": meta.get("cas_usage"),
            "summary_fr": r.get("resume"),
            "quotes_verified": cites.get("verifiees"),
            "quotes_total": cites.get("total"),
            "aucteva_url": f"https://aucteva.pages.dev/{'lire' if public else 'app/dossier'}/{d['id']}",
        })
        if public:
            items = [(c.get("topic"), c.get("sujet"), c.get("statut"), c.get("citation"), c.get("note"), c.get("base")) for c in r["constats"]]
        else:
            items = [(None, c.get("sujet"), c.get("statut"), c.get("extrait"), c.get("note"), c.get("base")) for c in r.get("clauses_critiques") or []]
            items += [(None, c.get("sujet"), "protectrice", c.get("extrait"), c.get("note"), c.get("base")) for c in r.get("clauses_protectrices") or []]
            items += [(None, c.get("sujet"), "absent", None, c.get("note"), c.get("base")) for c in r.get("clauses_manquantes") or []]
        for topic, label, status, quote, note, base in items:
            quote = (quote or "").strip() or None
            findings.append({
                "document_id": d["id"],
                "tool": documents[-1]["tool"],
                "vendor": documents[-1]["vendor"],
                "topic": topic or topic_of.get(label),
                "topic_label_fr": label,
                "status": STATUS.get(status, status),
                "quote": quote,
                "quote_truncated": bool(quote and quote.endswith("…")),
                "explanation_fr": note,
                "legal_basis_fr": base,
            })

    # Un même outil lu deux fois sur le même document (par exemple via deux conversations) : la lecture la plus récente gagne.
    maj = {d["id"]: d.get("maj") or 0 for d in full.values()}
    best = {}
    for doc in documents:
        k = (doc["tool"], doc["document_title"], doc["reading"])
        if k not in best or maj[doc["id"]] > maj[best[k]]:
            best[k] = doc["id"]
    ids = set(best.values())
    documents = [x for x in documents if x["id"] in ids]
    findings = [x for x in findings if x["document_id"] in ids]

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "data").mkdir(parents=True)
    for name, rows in (("documents", documents), ("findings", findings)):
        with open(OUT / "data" / f"{name}.jsonl", "w", encoding="utf-8") as f:
            for row in rows:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
    card = (HERE / "README.hf.md").read_text(encoding="utf-8")
    stats = {s: sum(1 for x in findings if x["status"] == s) for s in ("risky", "unclear", "protective", "not_covered")}
    card = card.replace("{{DOCUMENTS}}", str(len(documents))).replace("{{FINDINGS}}", str(len(findings)))
    card = card.replace("{{TOOLS}}", str(len({x["tool"] for x in documents})))
    for s, n in stats.items():
        card = card.replace("{{" + s.upper() + "}}", str(n))
    (OUT / "README.md").write_text(card, encoding="utf-8")
    print(f"{len(documents)} documents, {len(findings)} constats ({stats}) -> {OUT}")


if __name__ == "__main__":
    main()
