import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, Cpu, Database, Info } from 'lucide-react';
import { Card, CardHeader } from '../components/Card';
import { Badge } from '../components/Badge';
import { DataTable } from '../components/DataTable';
import { KpiCard } from '../components/KpiCard';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { ForecastFilterForm } from '../forms/ForecastFilterForm';
import { DemandLineChart } from '../charts/DemandLineChart';
import { transitService } from '../services/api';
import { useToast } from '../components/Toast';

export function DemandForecastingPage() {
  const routes = transitService.getRoutes();
  const { showToast } = useToast();

  const [routeId, setRouteId] = useState('R-101');
  const [date, setDate] = useState('2026-12-23');
  const [timeWindow, setTimeWindow] = useState('06:00-09:00');

  const [liveEval, setLiveEval] = useState(null);
  const [evalLoading, setEvalLoading] = useState(true);
  const [evalError, setEvalError] = useState('');

  const [liveHistory, setLiveHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(true);

  const [livePrediction, setLivePrediction] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [predictError, setPredictError] = useState('');

  const fallbackForecast = useMemo(
    () => transitService.generateForecastPreview({ routeId, timeWindow: 'full_day', date }),
    [routeId, date]
  );

  // Load real model evaluation metrics from GET /api/forecast/evaluation
  useEffect(() => {
    let active = true;
    setEvalLoading(true);
    transitService
      .getForecastEvaluationApi()
      .then((data) => {
        if (!active) return;
        setLiveEval(data);
        setEvalError('');
      })
      .catch((err) => {
        if (!active) return;
        setLiveEval(null);
        setEvalError(err.message || 'Backend evaluation API unreachable');
      })
      .finally(() => {
        if (active) setEvalLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load synthetic historical records from GET /api/forecast/history
  useEffect(() => {
    let active = true;
    setHistoryLoading(true);
    transitService
      .getForecastHistoryApi({ routeId, limit: 24 })
      .then((data) => {
        if (!active) return;
        setLiveHistory(data);
      })
      .catch(() => {
        if (!active) return;
        setLiveHistory(null);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [routeId]);

  const handlePredict = async () => {
    setPredictLoading(true);
    setPredictError('');
    try {
      const apiRes = await transitService.predictDemandApi({
        routeId,
        date,
        timeWindow,
      });
      setLivePrediction(apiRes);
      showToast(
        `Predicted ${apiRes.predicted_passengers.toLocaleString()} passengers for ${apiRes.route_number} (${apiRes.time_window}).`,
        'success'
      );
    } catch (err) {
      setLivePrediction(null);
      const msg = err.message || 'Failed to reach POST /api/forecast.';
      setPredictError(msg);
      showToast(msg, 'error');
    } finally {
      setPredictLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (!liveEval?.actual_vs_predicted?.length) return fallbackForecast.rows;
    const filtered = liveEval.actual_vs_predicted.filter((pt) => pt.route_number === routeId);
    const source = filtered.length ? filtered : liveEval.actual_vs_predicted;
    return source.map((pt) => ({
      label: `${pt.date.slice(5)} ${pt.time_window.slice(0, 5)}`,
      actual_passengers: pt.actual_passengers,
      predicted_passengers: pt.predicted_passengers,
    }));
  }, [liveEval, routeId, fallbackForecast.rows]);

  const historyColumns = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (row) => <span className="font-medium text-navy tabular-nums">{row.date}</span>,
    },
    {
      key: 'route_number',
      label: 'Route',
      sortable: true,
      render: (row) => <span className="font-semibold text-navy">{row.route_number}</span>,
    },
    {
      key: 'time_window',
      label: 'Time Window',
      sortable: true,
      render: (row) => <span className="text-xs text-slate-600">{row.time_window}</span>,
    },
    {
      key: 'passenger_count',
      label: 'Passengers (Synthetic Historical)',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums font-semibold text-navy">
          {Number(row.passenger_count).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'data_type',
      label: 'Source',
      align: 'right',
      render: () => <Badge tone="cyan">Synthetic Historical</Badge>,
    },
  ];

  const fallbackColumns = [
    { key: 'period', label: 'Time Window', sortable: true },
    {
      key: 'actualSample',
      label: 'Actual (Sample)',
      align: 'right',
      render: (row) => row.actualSample.toLocaleString(),
    },
    {
      key: 'predictedSample',
      label: 'Predicted (Sample)',
      align: 'right',
      render: (row) => row.predictedSample.toLocaleString(),
    },
  ];

  const isBackendOnline = Boolean(liveEval);

  return (
    <div className="space-y-6">
      {!isBackendOnline && !evalLoading ? (
        <SampleDataNotice
          text={`Backend forecast API is offline (${evalError || 'localhost:8000 unreachable'}). Displaying fallback sample data.`}
        />
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-cyan/30 text-xs text-navy/85 shadow-[var(--shadow-card)]">
          <Info className="h-4 w-4 text-cyan-dark shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-navy">Live ML Forecasting Connected:</strong> Predictions are
            generated by <code className="px-1 py-0.5 rounded bg-lavender text-navy">RandomForestRegressor</code>{' '}
            via <code className="px-1 py-0.5 rounded bg-lavender text-navy">POST /api/forecast</code>.
            Historical training records in SQLite are clearly labelled{' '}
            <strong>synthetic historical</strong> data.
          </p>
        </div>
      )}

      <ForecastFilterForm
        routes={routes}
        routeId={routeId}
        setRouteId={setRouteId}
        date={date}
        setDate={setDate}
        timeWindow={timeWindow}
        setTimeWindow={setTimeWindow}
        onPredict={handlePredict}
        loading={predictLoading}
      />

      {predictError && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{predictError}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label={liveEval ? 'Model MAE (Test Split)' : 'Sample MAE'}
          value={
            evalLoading
              ? '...'
              : (liveEval ? liveEval.mae : fallbackForecast.sampleMetrics.mae).toLocaleString()
          }
          sublabel={
            liveEval
              ? `${liveEval.test_records} test records`
              : 'Fallback sample metric'
          }
          icon={Activity}
          accent="purple"
          badge={
            <Badge tone={liveEval ? 'success' : 'purple'}>
              {liveEval ? 'Backend Eval' : 'Sample Fallback'}
            </Badge>
          }
        />
        <KpiCard
          label={liveEval ? 'Model RMSE (Test Split)' : 'Sample RMSE'}
          value={
            evalLoading
              ? '...'
              : (liveEval ? liveEval.rmse : fallbackForecast.sampleMetrics.rmse).toLocaleString()
          }
          sublabel={
            liveEval
              ? `MAPE: ${liveEval.mape ?? 'N/A'}%`
              : 'Fallback sample metric'
          }
          icon={Activity}
          accent="cyan"
          badge={
            <Badge tone={liveEval ? 'success' : 'cyan'}>
              {liveEval ? 'Backend Eval' : 'Sample Fallback'}
            </Badge>
          }
        />
        <KpiCard
          label={
            livePrediction
              ? `Predicted Demand (${livePrediction.route_number})`
              : 'Demand Prediction'
          }
          value={
            predictLoading
              ? 'Running...'
              : livePrediction
              ? `${livePrediction.predicted_passengers.toLocaleString()} pax`
              : isBackendOnline
              ? 'Ready'
              : 'Offline'
          }
          sublabel={
            livePrediction
              ? `${livePrediction.date} • ${livePrediction.time_window}`
              : 'Click Predict Demand to run POST /api/forecast'
          }
          icon={Cpu}
          accent="pink"
          badge={
            <Badge tone={livePrediction ? 'success' : isBackendOnline ? 'cyan' : 'neutral'}>
              {livePrediction ? livePrediction.status : isBackendOnline ? 'API Connected' : 'Offline'}
            </Badge>
          }
        />
      </div>

      {/* Chart */}
      <Card>
        <CardHeader
          title={
            liveEval
              ? `Actual vs Predicted Demand (Test Split) — ${routeId}`
              : `Actual vs Predicted Demand — ${fallbackForecast.routeName}`
          }
          subtitle={
            liveEval
              ? 'Chronological test-split comparison from GET /api/forecast/evaluation (synthetic historical actuals vs RandomForest predictions).'
              : 'Fallback sample chart (backend offline).'
          }
          badge={
            <Badge tone={liveEval ? 'success' : 'purple'}>
              {liveEval ? 'Live Evaluation' : 'Sample Fallback'}
            </Badge>
          }
        />
        <div className="px-4 sm:px-6 pb-6">
          {liveEval ? (
            <DemandLineChart
              data={chartData}
              xKey="label"
              primaryKey="actual_passengers"
              primaryName="Actual (Synthetic Historical)"
              secondaryKey="predicted_passengers"
              secondaryName="Predicted (RandomForest)"
              height={320}
            />
          ) : (
            <DemandLineChart
              data={fallbackForecast.rows}
              xKey="period"
              primaryKey="actualSample"
              primaryName="Actual Demand (Sample)"
              secondaryKey="predictedSample"
              secondaryName="Predicted Demand (Sample)"
              height={320}
            />
          )}
        </div>
      </Card>

      {/* Historical Table + Model Info */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-8 overflow-hidden">
          <CardHeader
            title={
              liveHistory
                ? `Historical Demand Records (${routeId})`
                : 'Sample Fallback Table'
            }
            subtitle={
              liveHistory
                ? `Loaded ${liveHistory.total_records} synthetic historical records from GET /api/forecast/history.`
                : 'Backend history API offline — showing sample fallback rows.'
            }
            badge={
              <Badge tone={liveHistory ? 'cyan' : 'purple'}>
                {liveHistory ? 'Synthetic Historical' : 'Sample Fallback'}
              </Badge>
            }
          />
          {historyLoading ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              Loading historical demand records...
            </div>
          ) : liveHistory ? (
            <DataTable
              columns={historyColumns}
              data={liveHistory.records}
              keyField="id"
              maxHeight={340}
              compact
            />
          ) : (
            <DataTable
              columns={fallbackColumns}
              data={fallbackForecast.rows}
              keyField="period"
              compact
            />
          )}
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Model Information"
            subtitle={
              liveEval
                ? 'Live metadata from GET /api/forecast/evaluation.'
                : 'Backend metadata unavailable (offline).'
            }
            action={<Database className="h-4 w-4 text-purple" />}
          />
          <div className="px-6 pb-6 space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-lavender-soft border border-slate-200/70 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Status</span>
                <Badge tone={liveEval ? 'success' : 'warning'}>
                  {liveEval ? 'Model Loaded' : 'Backend Offline'}
                </Badge>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Model</span>
                <span className="font-medium text-navy text-right">
                  {liveEval ? liveEval.model_name : 'RandomForestRegressor'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Train / Test Split</span>
                <span className="font-medium text-navy tabular-nums">
                  {liveEval
                    ? `${liveEval.train_records} / ${liveEval.test_records}`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Endpoint</span>
                <code className="text-[11px] font-mono text-navy">POST /api/forecast</code>
              </div>
            </div>

            {liveEval?.features && (
              <div>
                <p className="font-semibold text-navy mb-1.5">Engineered Features</p>
                <div className="flex flex-wrap gap-1.5">
                  {liveEval.features.map((f) => (
                    <span
                      key={f}
                      className="px-2 py-0.5 rounded-md bg-lavender text-navy font-mono text-[10.5px]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              {liveEval
                ? liveEval.dataset_note
                : 'Start the FastAPI backend on port 8000 to view live model evaluation and predictions.'}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
