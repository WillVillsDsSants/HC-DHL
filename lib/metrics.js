import { STATUS_CONTA_COMO_FALTA, STATUS_CONTA_COMO_PRESENCA } from "./sheetsSchema";

// Aplica os filtros vindos da query string do dashboard (?setor=&turno=&gestao=&de=&ate=&colaborador=&status=)
export function applyFilters(employees, filters = {}) {
  const { setor, turno, gestao, colaborador, dataDe, dataAte } = filters;

  return employees
    .filter((e) => !setor || e.setor === setor)
    .filter((e) => !turno || e.turno === turno)
    .filter(
      (e) =>
        !gestao ||
        e.coordenador === gestao ||
        e.gerente === gestao ||
        e.supervisor === gestao
    )
    .filter((e) => !colaborador || e.nome === colaborador)
    .map((e) => {
      if (!dataDe && !dataAte) return e;
      const presenca = {};
      Object.entries(e.presenca || {}).forEach(([date, status]) => {
        if (dataDe && date < dataDe) return;
        if (dataAte && date > dataAte) return;
        presenca[date] = status;
      });
      return { ...e, presenca };
    });
}

export function buildDashboardMetrics(employees, dateColumns, filters = {}) {
  const filtered = applyFilters(employees, filters);
  const dates = dateColumns
    .map((d) => d.date)
    .filter((d) => (!filters.dataDe || d >= filters.dataDe) && (!filters.dataAte || d <= filters.dataAte))
    .sort();

  let totalRegistros = 0;
  let totalPresentes = 0;
  let totalFaltas = 0;

  const porSetor = {};
  const porGestao = {};
  const porTurno = {};
  const evolucaoDiariaMap = {};

  dates.forEach((d) => (evolucaoDiariaMap[d] = { data: d, presentes: 0, faltas: 0, total: 0 }));

  filtered.forEach((e) => {
    const setorKey = e.setor || "Sem setor";
    const gestaoKey = e.supervisor || e.gerente || e.coordenador || "Sem gestão";
    const turnoKey = e.turno || "Sem turno";

    porSetor[setorKey] = porSetor[setorKey] || { faltas: 0, presentes: 0, total: 0 };
    porGestao[gestaoKey] = porGestao[gestaoKey] || { faltas: 0, presentes: 0, total: 0 };
    porTurno[turnoKey] = porTurno[turnoKey] || { faltas: 0, presentes: 0, total: 0 };

    Object.entries(e.presenca || {}).forEach(([date, status]) => {
      if (!status) return;
      if (filters.status && status !== filters.status) return;

      totalRegistros++;
      porSetor[setorKey].total++;
      porGestao[gestaoKey].total++;
      porTurno[turnoKey].total++;
      if (evolucaoDiariaMap[date]) evolucaoDiariaMap[date].total++;

      if (STATUS_CONTA_COMO_PRESENCA.has(status)) {
        totalPresentes++;
        porSetor[setorKey].presentes++;
        porGestao[gestaoKey].presentes++;
        porTurno[turnoKey].presentes++;
        if (evolucaoDiariaMap[date]) evolucaoDiariaMap[date].presentes++;
      }
      if (STATUS_CONTA_COMO_FALTA.has(status)) {
        totalFaltas++;
        porSetor[setorKey].faltas++;
        porGestao[gestaoKey].faltas++;
        porTurno[turnoKey].faltas++;
        if (evolucaoDiariaMap[date]) evolucaoDiariaMap[date].faltas++;
      }
    });
  });

  const pct = (num, den) => (den > 0 ? Number(((num / den) * 100).toFixed(1)) : 0);

  const toRankedArray = (obj) =>
    Object.entries(obj)
      .map(([nome, v]) => ({
        nome,
        ...v,
        percentualPresenca: pct(v.presentes, v.total),
        percentualAbsenteismo: pct(v.faltas, v.total)
      }))
      .sort((a, b) => b.percentualAbsenteismo - a.percentualAbsenteismo);

  return {
    colaboradoresAtivos: filtered.length,
    totalRegistros,
    totalPresentes,
    totalFaltas,
    percentualPresenca: pct(totalPresentes, totalRegistros),
    percentualAbsenteismo: pct(totalFaltas, totalRegistros),
    aderencia: pct(totalPresentes, totalRegistros), // presença efetiva sobre o esperado
    porSetor: toRankedArray(porSetor),
    porGestao: toRankedArray(porGestao),
    porTurno: toRankedArray(porTurno),
    evolucaoDiaria: Object.values(evolucaoDiariaMap).map((d) => ({
      ...d,
      percentualPresenca: pct(d.presentes, d.total)
    }))
  };
}
