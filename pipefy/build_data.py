#!/usr/bin/env python3
"""Recalcula os indicadores agregados do Pipefy a partir de chamados.json.

Uso:
  python build_data.py --report /caminho/relatorio.xlsx --month 2026-11

Este script não importa nem acrescenta chamados ao JSON. Atualize e valide
chamados.json primeiro; o Excel é usado para o ranking de solicitantes do mês.
Requer openpyxl: python -m pip install openpyxl
"""
import argparse
import json
import math
import re
import statistics
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

BASE = Path(__file__).resolve().parent
JSON_PATH = BASE / "chamados.json"
OUTPUTS = [BASE / "dados.js", BASE / "dados" / "dados.js"]


def parse_iso(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value))
    except (TypeError, ValueError):
        return None


def marker_counts(records):
    result = {"sistema": 0, "infra": 0, "gov": 0, "semClassificacao": 0}
    for record in records:
        text = str(record.get("tipoDemanda") or "")
        system = bool(re.search(r"sistema", text, re.I))
        infra = bool(re.search(r"infra", text, re.I))
        gov = bool(re.search(r"gov|governança", text, re.I))
        result["sistema"] += int(system)
        result["infra"] += int(infra)
        result["gov"] += int(gov)
        if not (system or infra or gov):
            result["semClassificacao"] += 1
    return result


def read_requesters(report_path, month):
    if not report_path:
        return Counter()
    try:
        import openpyxl
    except ImportError as exc:
        raise SystemExit("Instale openpyxl: python -m pip install openpyxl") from exc
    workbook = openpyxl.load_workbook(report_path, data_only=True, read_only=True)
    sheet = workbook["Report"] if "Report" in workbook.sheetnames else None
    if sheet is None:
        raise SystemExit("O relatório precisa conter a aba 'Report'.")
    headers = [cell.value for cell in next(sheet.iter_rows(min_row=1, max_row=1))]
    counts = Counter()
    for values in sheet.iter_rows(min_row=2, values_only=True):
        row = dict(zip(headers, values))
        created = row.get("Criado em")
        if isinstance(created, datetime) and created.strftime("%Y-%m") == month:
            name = str(row.get("Solicitante") or "").strip()
            if name:
                counts[name] += 1
    workbook.close()
    return counts


def load_previous_summary():
    path = BASE / "dados.js"
    if not path.exists():
        return {}
    text = path.read_text(encoding="utf-8")
    match = re.search(r"window\.DADOS\s*=\s*(\{.*\});?\s*$", text, re.S)
    if not match:
        return {}
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return {}


def build(records, report_path, month, generated_on):
    previous = load_previous_summary()
    created = [(r, parse_iso(r.get("criadoEm"))) for r in records]
    created = [(r, d) for r, d in created if d]
    if not created:
        raise SystemExit("chamados.json não contém datas de criação válidas.")

    categories = Counter((str(r.get("categoria") or "").strip() or "Sem categoria") for r in records)
    sectors_all = Counter(str(r.get("setor") or "").strip() for r in records if str(r.get("setor") or "").strip())
    sectors_public = Counter({k: v for k, v in sectors_all.items() if k != "GI | TI"})
    units = Counter((str(r.get("unidade") or "").strip() or "Não informada") for r in records)
    years = Counter(d.year for _, d in created)
    internal = sum(bool(re.search(r"GI\s*[|·]\s*TI", str(r.get("setor") or ""), re.I)) for r in records)

    types = marker_counts(records)
    completed = [r for r in records if parse_iso(r.get("finalizadoEm"))]
    monthly = defaultdict(lambda: {"abertos": 0, "concluidos": 0})
    hours = [0] * 24
    weekdays = [0] * 7
    day_counts = Counter()
    weekend = outside = 0
    for record, created_at in created:
        key = created_at.strftime("%Y-%m")
        monthly[key]["abertos"] += 1
        hours[created_at.hour] += 1
        weekdays[created_at.weekday()] += 1
        day_counts[created_at.strftime("%Y-%m-%d")] += 1
        weekend += int(created_at.weekday() >= 5)
        outside += int(created_at.hour < 7 or created_at.hour >= 19)
    for record in completed:
        finished_at = parse_iso(record.get("finalizadoEm"))
        monthly[finished_at.strftime("%Y-%m")]["concluidos"] += 1

    durations = []
    for record in completed:
        try:
            value = float(record.get("horasAteConcluir"))
            if math.isfinite(value) and value >= 0:
                durations.append((value, record))
        except (TypeError, ValueError):
            pass
    duration_values = [value for value, _ in durations]
    fastest = min(durations, key=lambda item: item[0]) if durations else (0, {})
    longest = max(durations, key=lambda item: item[0]) if durations else (0, {})
    requester_counts = read_requesters(report_path, month)
    requester_rank = [{"nome": name, "qtd": count} for name, count in requester_counts.most_common(5)]
    peak_day = day_counts.most_common(1)[0] if day_counts else ("", 0)

    def percentage(predicate):
        return round(sum(predicate(value) for value in duration_values) / len(duration_values) * 100, 1) if duration_values else 0

    result = {
        "versaoDados": generated_on,
        "periodo": {
            "inicio": min(d for _, d in created).strftime("%Y-%m-%d"),
            "fim": max(d for _, d in created).strftime("%Y-%m-%d"),
            "geradoEm": generated_on,
        },
        "total": len(records),
        "concluidos": len(completed),
        "abertos": len(records) - len(completed),
        "anos": {str(year): years[year] for year in sorted(years)},
        "nSetores": len(sectors_all),
        "nSolicitantes": None,
        "nSolicitantesHistoricoAte06Nov": previous.get("nSolicitantesHistoricoAte06Nov", previous.get("nSolicitantes")),
        "nSolicitantesNovembro": len(requester_counts),
        "tipos": types,
        "categorias": [{"nome": name, "qtd": count} for name, count in categories.most_common()],
        "setores": [{"nome": name, "qtd": count} for name, count in sectors_public.most_common(8)],
        "internoGI": internal,
        "solicitantes": previous.get("solicitantesHistoricoAte06Nov", previous.get("solicitantes", [])),
        "solicitantesNovembro": requester_rank,
        "mensal": [{"mes": key, **monthly[key]} for key in sorted(monthly)],
        "hora": hours,
        "diaSemana": weekdays,
        "diaPico": {"data": peak_day[0], "qtd": peak_day[1]},
        "tempo": {
            "medianaH": round(statistics.median(duration_values), 1) if duration_values else 0,
            "mediaH": round(statistics.mean(duration_values), 1) if duration_values else 0,
            "pctAte1h": percentage(lambda value: value <= 1),
            "pctMesmoDia": percentage(lambda value: value < 24),
            "pctAte7d": percentage(lambda value: value <= 168),
            "pctMais30d": percentage(lambda value: value > 720),
        },
        "unidades": [{"nome": name, "qtd": count} for name, count in units.most_common(5)],
        "curiosidades": {
            "maisRapidoSeg": round(fastest[0] * 3600) if durations else 0,
            "maisRapidoProb": fastest[1].get("categoria", "") if durations else "",
            "maisRapidoSetor": fastest[1].get("setor", "") if durations else "",
            "maisLongoDias": round(longest[0] / 24) if durations else 0,
            "maisLongoProb": longest[1].get("categoria", "") if durations else "",
            "fimDeSemana": weekend,
            "foraHorario": outside,
            "foraExpediente": weekend + outside,
        },
    }
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", help="Excel exportado do Pipefy com a aba Report")
    parser.add_argument("--month", default="2026-11", help="Mês do ranking de solicitantes (AAAA-MM)")
    parser.add_argument("--generated-on", default=date.today().isoformat(), help="Data de geração (AAAA-MM-DD)")
    args = parser.parse_args()

    records = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    summary = build(records, args.report, args.month, args.generated_on)
    output = "// Gerado por build_data.py a partir de chamados.json; ranking de solicitantes do relatório Excel.\n"
    output += "window.DADOS = " + json.dumps(summary, ensure_ascii=False, indent=1) + ";\n"
    for path in OUTPUTS:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(output, encoding="utf-8")
    print(f"Indicadores gerados: {summary['total']} registros, {summary['concluidos']} concluídos, {summary['abertos']} abertos.")
    print(f"Arquivos atualizados: {OUTPUTS[0]} e {OUTPUTS[1]}")


if __name__ == "__main__":
    main()
