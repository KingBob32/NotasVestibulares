"""Extrai as notas do Módulo I do PISM/UFJF a partir do site oficial.

Uso:
    py -X utf8 scripts/scrape-pism-ufjf.py

O site não oferece PDF: cada letra inicial (A–Z) é uma página estática com um
bloco `var testdata = {"data": [...]}` embutido. Para cada candidato o site
traz o total publicado em uma escala de 0 a 240 ("Tot.Pts."), que é a nota do
módulo (0–120) multiplicada por 2.

O script baixa as 26 páginas, extrai o JSON, remove duplicatas por inscrição e
grava `data/pism.json`.
"""

from __future__ import annotations

import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE_URL = "https://processoseletivo.ufjf.br/2026/notaspism1_posrecurso/{letter}.html"
LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
USER_AGENT = "Mozilla/5.0 (compatible; NotasVestibulares/1.0)"


def fetch_letter(letter: str) -> list[dict]:
    url = BASE_URL.format(letter=letter)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=90) as response:
        html = response.read().decode("utf-8", errors="replace")

    marker = html.find("var testdata")
    if marker < 0:
        raise RuntimeError(f"{letter}: bloco 'var testdata' não encontrado")
    start = html.find("{", marker)
    payload, _ = json.JSONDecoder().raw_decode(html, start)
    data = payload.get("data")
    if not isinstance(data, list):
        raise RuntimeError(f"{letter}: 'data' ausente ou inválido")
    return data


def parse_record(raw: dict) -> dict | None:
    inscription = (raw.get("inscricao") or "").strip()
    name = re.sub(r"\s+", " ", raw.get("nome") or "").strip()
    total = raw.get("totalPontos")

    if not inscription or not name or total is None:
        return None

    try:
        total = float(total)
    except (TypeError, ValueError):
        return None

    modules = raw.get("modulosPISM") or []
    module = modules[0] if modules else {}
    module_score = module.get("notaTotal")
    try:
        module_score = float(module_score)
    except (TypeError, ValueError):
        module_score = total / 2

    # O total publicado é a nota do módulo × 2; reconstruímos quando ausente.
    if abs(module_score * 2 - total) > 0.011:
        module_score = total / 2

    return {
        "id": inscription,
        "name": name,
        "final": round(total, 2),
        "module": round(module_score, 2),
        "situacao": (module.get("situacao") or "").strip(),
        "motivoExclusao": (raw.get("motivoExclusao") or "").strip(),
    }


def main() -> None:
    output_path = Path("data/pism.json")
    records: list[dict] = []
    duplicates = 0

    for letter in LETTERS:
        data = fetch_letter(letter)
        parsed = [parse_record(item) for item in data]
        valid = [record for record in parsed if record is not None]
        records.extend(valid)
        print(f"{letter}: {len(valid)} registros")

    seen: set[str] = set()
    unique: list[dict] = []
    for record in records:
        if record["id"] in seen:
            duplicates += 1
            continue
        seen.add(record["id"])
        unique.append(record)

    unique.sort(key=lambda record: record["name"])

    finite = [record["final"] for record in unique if record["final"] >= 0]
    zero = sum(1 for value in finite if value == 0)
    scored = [value for value in finite if value > 0]

    payload = {
        "exam": "pism",
        "meta": {
            "source": BASE_URL.format(letter="[A-Z]"),
            "total": len(unique),
            "withScore": len(scored),
            "zero": zero,
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "note": (
                "Notas do Módulo I do PISM/UFJF (triênio 2025–2027) após "
                "recursos. Tot.Pts. em uma escala de 0 a 240, equivalente à "
                "nota do módulo (0 a 120) multiplicada por 2."
            ),
        },
        "records": unique,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )

    print()
    print(f"Registros: {len(unique)} ({len(scored)} com nota > 0, {zero} com 0)")
    print(f"Duplicatas removidas: {duplicates}")
    if scored:
        print(f"Total: {min(scored):g} a {max(scored):g}")
    situacoes = sorted({record["situacao"] for record in unique if record["situacao"]})
    motivos = sorted({record["motivoExclusao"] for record in unique if record["motivoExclusao"]})
    print(f"Situações: {situacoes or '—'}")
    print(f"Motivos de exclusão: {len(motivos)}")
    for motivo in motivos[:10]:
        print(f"  {motivo}")
    print(f"Saída: {output_path}")


if __name__ == "__main__":
    main()
