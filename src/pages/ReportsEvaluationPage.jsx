import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Activity, CheckCircle2, Info } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { KpiCard } from '../components/KpiCard';
import { DataTable } from '../components/DataTable';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { DemandLineChart } from '../charts/DemandLineChart';
import { exportRowsToCsv, transitService } from '../services/api';
import { useToast } from '../components/Toast';

export function ReportsEvaluationPage() {
  const { showToast } = useToast();
  const fallbackEval = transitService.getEvaluationSummary();
  const fallbackSlice = transitService.generateForecastPreview({ routeId: 'ALL', timeWindow: 'full_day' });

  const [liveEval, setLiveEval] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    transitService
      .getForecastEvaluationApi()
      .then((data) => {
        if (!active) return;
        setLiveEval(data);
        setBackendError('');
      })
      .catch((err) => {
        if (!active) return;
        setLiveEval(null);
        setBackendError(err.message || 'Evaluation API unreachable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const maeValue = liveEval ? liveEval.mae : fallbackEval.maeSample;
  const rmseValue = liveEval ? liveEval.rmse : fallbackEval.rmseSample;
  const mapeValue = liveEval && liveEval.mape !== null ? liveEval.mape : fallbackEval.mapeSample;

  const chartData = useMemo(() => {
    if (!liveEval?.actual_vs_predicted?.length) return fallbackSlice.rows;
    return liveEval.actual_vs_predicted.map((pt) => ({
      label: `${pt.route_number} ${pt.date.slice(5)}`,
      actual_passengers: pt.actual_passengers,
      predicted_passengers: pt.predicted_passengers,
    }));
  }, [liveEval, fallbackSlice.rows]);

  const routeRows = useMemo(() => {
    if (liveEval?.route_breakdown?.length) {
      return liveEval.route_breakdown.map((r) => ({
        route: r.route_number,
        mae: r.mae,
        rmse: r.rmse,
        mape: r.mape ?? 0,
        test_samples: r.test_samples,
        notes: 'Chronological test split (synthetic historical)',
      }));
    }
    return fallbackEval.routeBreakdown;
  }, [liveEval, fallbackEval.routeBreakdown]);

  const handleExportCsv = () => {
    exportRowsToCsv('transitiq_evaluation_metrics.csv', routeRows);
    showToast('Downloaded route evaluation metrics CSV.');
  };

  const handleExportForecastCsv = () => {
    const rows = liveEval?.actual_vs_predicted?.length
      ? liveEval.actual_vs_predicted
      : fallbackSlice.rows;
    exportRowsToCsv('transitiq_actual_vs_predicted.csv', rows);
    showToast('Downloaded actual vs predicted CSV.');
  };

  const handleExportPdf = () => {
    showToast('Opening print dialog — choose "Save as PDF" to export.', 'info');
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const columns = [
    {
      key: 'route',
      label: 'Route',
      sortable: true,
      render: (row) => <span className="font-semibold text-navy text-xs">{row.route}</span>,
    },
    {
      key: 'mae',
      label: 'MAE',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums">{Number(row.mae).toFixed(2)}</span>,
    },
    {
      key: 'rmse',
      label: 'RMSE',
      sortable: true,
      align: 'right',
      render: (row) => <span className="tabular-nums">{Number(row.rmse).toFixed(2)}</span>,
    },
    {
      key: 'mape',
      label: 'MAPE %',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Badge tone={Number(row.mape) <= 8 ? 'success' : 'warning'}>
          {Number(row.mape).toFixed(2)}%
        </Badge>
      ),
    },
    {
      key: 'notes',
      label: 'Source / Notes',
      render: (row) => <span className="text-xs text-slate-500">{row.notes}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {!liveEval && !loading ? (
        <SampleDataNotice
          text={`Backend evaluation API offline (${backendError || 'localhost:8000 unreachable'}). Showing sample fallback.`}
        />
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
          <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-navy">Live Model Evaluation Connected:</strong>{' '}
            {liveEval?.dataset_note || 'Loading evaluation metrics from GET /api/forecast/evaluation.'}
          </p>
        </div>
      )}

      {/* Export Controls Header */}
      <Card className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-bold text-navy">Evaluation Report Center</h2>
            <Badge tone={liveEval ? 'success' : 'purple'}>
              {liveEval ? 'RandomForest Test Split' : 'Sample Fallback'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {liveEval
              ? `${liveEval.model_name} • ${liveEval.train_records} train / ${liveEval.test_records} test records`
              : fallbackEval.datasetLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <Button variant="secondary" onClick={handleExportForecastCsv}>
            <FileSpreadsheet className="h-4 w-4 text-cyan-dark" />
            Export Actual vs Predicted CSV
          </Button>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4 text-purple" />
            Export Route Metrics CSV
          </Button>
          <Button variant="primary" onClick={handleExportPdf}>
            <FileText className="h-4 w-4" />
            Export PDF (Print)
          </Button>
        </div>
      </Card>

      {/* Evaluation Metric KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label={liveEval ? 'Model MAE (Test Split)' : 'Sample MAE'}
          value={Number(maeValue).toFixed(2)}
          sublabel="Mean Absolute Error (passengers)"
          icon={Activity}
          accent="purple"
          badge={<Badge tone={liveEval ? 'success' : 'purple'}>{liveEval ? 'Backend Eval' : 'Fallback'}</Badge>}
        />
        <KpiCard
          label={liveEval ? 'Model RMSE (Test Split)' : 'Sample RMSE'}
          value={Number(rmseValue).toFixed(2)}
          sublabel="Root Mean Squared Error"
          icon={Activity}
          accent="cyan"
          badge={<Badge tone={liveEval ? 'success' : 'cyan'}>{liveEval ? 'Backend Eval' : 'Fallback'}</Badge>}
        />
        <KpiCard
          label={liveEval ? 'Model MAPE (Test Split)' : 'Sample MAPE'}
          value={`${Number(mapeValue).toFixed(2)}%`}
          sublabel="Computed safely for actuals > 0"
          icon={CheckCircle2}
          accent="pink"
          badge={<Badge tone={liveEval ? 'success' : 'pink'}>{liveEval ? 'Backend Eval' : 'Fallback'}</Badge>}
        />
      </div>

      {/* Chart + Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-8">
          <CardHeader
            title="Actual vs Predicted Evaluation Curve"
            subtitle={
              liveEval
                ? 'Chronological test-split actuals (synthetic historical) vs RandomForest predictions.'
                : 'Fallback sample comparison.'
            }
            badge={<Badge tone={liveEval ? 'success' : 'purple'}>{liveEval ? 'Live Evaluation' : 'Fallback'}</Badge>}
          />
          <div className="px-4 sm:px-6 pb-5">
            {liveEval ? (
              <DemandLineChart
                data={chartData}
                xKey="label"
                primaryKey="actual_passengers"
                primaryName="Actual (Synthetic Historical)"
                secondaryKey="predicted_passengers"
                secondaryName="Predicted (RandomForest)"
                height={300}
              />
            ) : (
              <DemandLineChart
                data={fallbackSlice.rows}
                xKey="period"
                primaryKey="actualSample"
                primaryName="Actual (Sample)"
                secondaryKey="predictedSample"
                secondaryName="Predicted (Sample)"
                height={300}
              />
            )}
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Evaluation Summary"
            subtitle="Verified model & dataset metadata."
          />
          <div className="px-6 pb-6 space-y-4 text-xs text-slate-600 leading-relaxed">
            <div className="p-3.5 rounded-xl bg-lavender-soft border border-slate-200/70 space-y-1.5">
              <p className="font-semibold text-navy">Model Reference</p>
              <p className="text-[11px] text-slate-500">
                {liveEval ? liveEval.model_name : fallbackEval.modelPlaceholder}
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-navy">Data & Metric Notes</p>
              <ul className="space-y-1.5 list-disc pl-4 text-[11.5px]">
                <li>
                  Training & test records are <strong className="text-navy">synthetic historical</strong>{' '}
                  data stored in SQLite.
                </li>
                <li>
                  <strong className="text-navy">MAE</strong> & <strong className="text-navy">RMSE</strong>{' '}
                  are computed on the chronological 20% test split.
                </li>
                <li>
                  <strong className="text-navy">MAPE</strong> excludes zero-actual rows to avoid division
                  by zero.
                </li>
              </ul>
            </div>
          </div>
        </Card>
      </div>

      {/* Per-route Evaluation Breakdown */}
      <Card className="overflow-hidden">
        <CardHeader
          title="Per-Route Error Breakdown"
          subtitle={
            liveEval
              ? 'Actual test-split MAE, RMSE, and MAPE per route from GET /api/forecast/evaluation.'
              : 'Sample fallback breakdown.'
          }
        />
        <DataTable columns={columns} data={routeRows} keyField="route" searchable />
      </Card>
    </div>
  );
}
