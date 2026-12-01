"""Extrai a lista de notas da 1ª etapa do PASES/UFV a partir do PDF oficial.

Uso:
    py -X utf8 scripts/parse-pases-pdf.py "caminho/para/NOTAS PASES 2025-2027 FASE1.pdf"

O PDF traz, para cada candidato, o número de inscrição, o nome, a nota na
prova de conhecimentos (0–50) e a nota final da 1ª etapa (0–25, que é
exatamente a nota da prova × 0,5).

Dependência de desenvolvimento: pdfplumber (pip install pdfplumber).
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import pdfplumber

RECORD_RE = re.compile(
    r"(\d{8}),\s*(.+?),\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)",
    re.DOTALL,
)
SUBJUDICE_MARKER = "Resultado final dos candidatos sub judice"


def parse_records(text: str, sub_judice: bool = False) -> list[dict]:
    records = []
    for inscription, name, raw, final in RECORD_RE.findall(text):
        clean_name = re.sub(r"\s+", " ", name).strip().rstrip(".")
        records.append(
            {
                "id": inscription,
                "name": clean_name,
                "raw": float(raw),
                "final": float(final),
                "subJudice": sub_judice,
            }
        )
    return records


def main() -> None:
    parser = argparse.ArgumentParser(description="Extrai as notas do PDF do PASES/UFV.")
    parser.add_argument(
        "pdf",
        nargs="?",
        default=r"C:\Users\mateu\Downloads\NOTAS PASES 2025-2027 FASE1.pdf",
        help="Caminho do PDF oficial.",
    )
    parser.add_argument(
        "output",
        nargs="?",
        default="data/pases-fase1.json",
        help="Arquivo JSON de saída.",
    )
    args = parser.parse_args()

    pdf_path = Path(args.pdf)
    output_path = Path(args.output)

    with pdfplumber.open(pdf_path) as pdf:
        text = "\n".join((page.extract_text() or "") for page in pdf.pages)

    marker_index = text.find(SUBJUDICE_MARKER)
    if marker_index == -1:
        raise SystemExit("Não encontrei a seção de candidatos sub judice no PDF.")

    main_records = parse_records(text[:marker_index])
    sub_records = parse_records(text[marker_index:], sub_judice=True)
    records = main_records + sub_records

    ids = [record["id"] for record in records]
    if len(ids) != len(set(ids)):
        raise SystemExit("Há números de inscrição duplicados no PDF.")

    for record in records:
        if abs(record["raw"] * 0.5 - record["final"]) > 1e-9:
            raise SystemExit(
                f"Nota inconsistente para {record['id']}: "
                f"{record['raw']} × 0,5 ≠ {record['final']}."
            )

    payload = {
        "exam": "pases",
        "phase": 1,
        "meta": {
            "source": pdf_path.name,
            "total": len(records),
            "regular": len(main_records),
            "subJudice": len(sub_records),
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "note": (
                "Resultado final na prova de conhecimentos e na primeira etapa do "
                "PASES/UFV — triênio 2025–2027. A nota final da 1ª etapa é a nota "
                "da prova de conhecimentos × 0,5."
            ),
        },
        "records": records,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    scores = sorted(record["raw"] for record in records)
    print(f"PDF: {pdf_path}")
    print(f"Páginas: {len(text.splitlines())} linhas de texto")
    print(f"Registros: {len(records)} ({len(main_records)} regulares + {len(sub_records)} sub judice)")
    print(f"Notas: {scores[0]:g} a {scores[-1]:g}")
    print(f"Saída: {output_path}")


if __name__ == "__main__":
    main()
