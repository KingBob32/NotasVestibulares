"""Extrai o resultado do Seriado UFMG (ciclo 2025-2027) a partir do PDF oficial.

Uso:
    py -X utf8 scripts/parse-seriado-pdf.py "caminho/para/resultado.pdf" "data/seriado.json"

O PDF traz, para cada candidato, o número de inscrição, o nome, o total
objetivo (0-45), o total discursivo (0-4) e o total da etapa no Seriado
(0-100). O total é a soma das duas parcelas normalizada:

    total = (objetiva + discursiva) / 49 * 100

Dependência de desenvolvimento: pdfplumber (pip install pdfplumber).
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import pdfplumber

# Linha de dados: inscrição (7 dígitos), nome, objetiva, discursiva, total.
# As colunas numéricas podem vir como "-" ou "#VALOR!" em casos isolados de
# planilha; esses valores são reconstruídos a partir do total.
RECORD_RE = re.compile(
    r"^(\d{7})\s+(.+?)\s+(-|#VALOR!|\d{1,2},\d{2})\s+"
    r"(-|#VALOR!|\d{1,2},\d{2})\s+(-|#VALOR!|\d{1,3},\d{2})\s*$"
)

MAX_OBJECTIVE = 45.0
MAX_DISCURSIVE = 4.0
TOTAL_MAX = MAX_OBJECTIVE + MAX_DISCURSIVE


def parse_number(value: str) -> float | None:
    if value in ("-", "#VALOR!"):
        return None
    return float(value.replace(",", "."))


def parse_line(line: str) -> dict | None:
    match = RECORD_RE.match(line.strip())
    if not match:
        return None

    inscription, name, objective_raw, discursive_raw, total_raw = match.groups()
    objective = parse_number(objective_raw)
    discursive = parse_number(discursive_raw)
    total = parse_number(total_raw)

    # Reconstrói a parcela ausente (ou as duas) a partir do total.
    if total is not None:
        if objective is None and discursive is not None:
            objective = round(total * TOTAL_MAX / 100 - discursive, 2)
        elif discursive is None and objective is not None:
            discursive = round(total * TOTAL_MAX / 100 - objective, 2)
        elif objective is None and discursive is None:
            objective = 0.0
            discursive = 0.0

    if total is None and objective is not None and discursive is not None:
        total = round((objective + discursive) / TOTAL_MAX * 100, 2)

    if objective is None or discursive is None or total is None:
        return None

    # Pequenos resíduos de arredondamento viram 0,00.
    objective = max(0.0, min(MAX_OBJECTIVE, objective))
    discursive = max(0.0, min(MAX_DISCURSIVE, discursive))
    total = max(0.0, min(100.0, total))

    return {
        "id": inscription,
        "name": re.sub(r"\s+", " ", name).strip(),
        "objective": round(objective, 2),
        "discursive": round(discursive, 2),
        "final": round(total, 2),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extrai as notas do PDF do Seriado UFMG."
    )
    parser.add_argument(
        "pdf",
        nargs="?",
        default=(
            r"C:\Users\mateu\Downloads"
            r"\Resultado_Desempenho_Pos_Recurso_Ordem_Alfabetica_3799326ce8.pdf"
        ),
        help="Caminho do PDF oficial.",
    )
    parser.add_argument(
        "output",
        nargs="?",
        default="data/seriado.json",
        help="Arquivo JSON de saída.",
    )
    args = parser.parse_args()

    pdf_path = Path(args.pdf)
    output_path = Path(args.output)

    records: list[dict] = []
    ignored: list[tuple[int, str]] = []

    with pdfplumber.open(pdf_path) as pdf:
        for page_number, page in enumerate(pdf.pages, start=1):
            text = page.extract_text() or ""
            for line in text.splitlines():
                stripped = line.strip()
                if not stripped:
                    continue
                record = parse_line(stripped)
                if record is not None:
                    records.append(record)
                elif not stripped.startswith("Resultado do desempenho") and (
                    "INSCRI" not in stripped
                    and "TOTAL" not in stripped
                    and "DISCURSIVA" not in stripped
                    and "SERIADO" not in stripped
                ):
                    ignored.append((page_number, stripped))

    ids = [record["id"] for record in records]
    if len(ids) != len(set(ids)):
        raise SystemExit("Há números de inscrição duplicados no PDF.")

    inconsistent = []
    for record in records:
        expected = (record["objective"] + record["discursive"]) / TOTAL_MAX * 100
        if abs(expected - record["final"]) > 0.011:
            inconsistent.append((record, round(expected, 2)))

    if inconsistent:
        print(f"Aviso: {len(inconsistent)} registro(s) fora da fórmula:")
        for record, expected in inconsistent[:20]:
            print(
                f"  {record['id']} {record['name']}: "
                f"obj={record['objective']} disc={record['discursive']} "
                f"total={record['final']} (esperado {expected})"
            )

    zero = sum(1 for record in records if record["final"] == 0)
    with_score = len(records) - zero

    payload = {
        "exam": "seriado",
        "meta": {
            "source": pdf_path.name,
            "total": len(records),
            "withScore": with_score,
            "zero": zero,
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "note": (
                "Resultado do desempenho dos candidatos no Seriado UFMG após "
                "recursos (ciclo seriado 2025-2027). Nota total em uma escala "
                "de 0 a 100: (objetiva + discursiva) ÷ 49 × 100."
            ),
        },
        "records": records,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )

    totals = sorted(record["final"] for record in records)
    print(f"PDF: {pdf_path}")
    print(f"Registros: {len(records)} ({with_score} com nota > 0, {zero} com 0,00)")
    print(f"Total: {totals[0]:g} a {totals[-1]:g}")
    print(f"Linhas ignoradas: {len(ignored)}")
    for page_number, line in ignored[:10]:
        print(f"  p.{page_number}: {line}")
    print(f"Saída: {output_path}")


if __name__ == "__main__":
    main()
