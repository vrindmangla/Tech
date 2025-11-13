import React, { useState, useEffect } from 'react';
import { Activity, Zap, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { TrafficUpload } from './TrafficUpload';
import { TrafficResults } from './TrafficResults';
import { ImpactMetrics } from './ImpactMetrics';
import { TrafficResultsMulti } from './TrafficResultsMulti';
import { SystemStatus } from './SystemStatus';
import { TrafficChart } from './TrafficChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/contexts/TranslationContext';

interface LaneResult {
  laneId: number;
  signalTime: number;
  vehiclesPerSecond?: number;
  rateOfChange?: number;
  annotatedVideo?: string;
  vehicleCount?: number;
  direction?: string;
  emergencyDetected?: boolean;
  emergencyCount?: number;
}

interface DetectionResult {
  signalTime: number;
  vehiclesPerSecond?: number;
  rateOfChange?: number;
  annotatedVideo?: string;
  vehicleCount?: number;
  timestamp: string;
  intersectionName: string;
  lanes?: LaneResult[];
}

type AppState = 'setup' | 'upload' | 'processing' | 'results';

interface TrafficDashboardProps {
  onBack?: () => void;
}

export const TrafficDashboard: React.FC<TrafficDashboardProps> = ({ onBack }) => {
  // ===== State Variables =====
  const { t } = useTranslation();
  const [appState, setAppState] = useState<AppState>('setup');
  const [progress, setProgress] = useState(0);
  const [latestResult, setLatestResult] = useState<DetectionResult | null>(null);
  const [history, setHistory] = useState<DetectionResult[]>([]);
  const regions = [
    'North West Delhi',
    'North East Delhi',
    'South West Delhi',
    'South East Delhi'
  ];

  const intersections = [
    'Sai Baba Chowk',
    'Madhuban Chowk',
    'Rithala Metro Junction',
    'Deepali Chowk',
    'Mukarba Chowk',
    'Punjabi Bagh Crossing'
  ];

  const [region, setRegion] = useState(regions[0]);
  const [intersectionName, setIntersectionName] = useState(intersections[0]);
  const [intersectionConfirmed, setIntersectionConfirmed] = useState(false);
  const [error, setError] = useState('');

  // Live clock
  const formatTime = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  };
  const [currentTime, setCurrentTime] = useState<string>(formatTime(new Date()));
  useEffect(() => {
    const intervalId = setInterval(() => setCurrentTime(formatTime(new Date())), 1000);
    return () => clearInterval(intervalId);
  }, []);

  // ===== Helper Functions =====
  const computeOptimizedGreenTime = (baseSeconds: number, rateOfChange?: number): number => {
    if (rateOfChange === undefined || rateOfChange === null || isNaN(rateOfChange)) return baseSeconds;
    const K = 10;
    const unclamped = baseSeconds + rateOfChange * K;
    return Math.round(Math.max(15, Math.min(65, unclamped)));
  };

  const simulateAIProcessing = (video: File | null): Promise<DetectionResult> =>
    new Promise(async (resolve, reject) => {
      if (!video) return reject(new Error('No video provided'));

      // Simulate a fast processing time with a smooth progress bar
      const duration = 1500; // 1.5 seconds
      const interval = setInterval(() => {
        setProgress(p => Math.min(p + 1, 99));
      }, duration / 100);

      setTimeout(() => {
        clearInterval(interval);
        setProgress(100);
        // Generate realistic mock data
        const vehicleCount = Math.floor(Math.random() * 40) + 5;
        const rateOfChange = (Math.random() - 0.5) * 2; // -1 to 1
        const vehiclesPerSecond = vehicleCount / 30;

        resolve({
          vehiclesPerSecond,
          rateOfChange,
          signalTime: computeOptimizedGreenTime(35, rateOfChange),
          vehicleCount,
          intersectionName: intersectionName,
          timestamp: new Date().toISOString(),
        });
      }, duration);
    });

  const simulateAIProcessingMulti = (
    lanes: { north?: File | null; south?: File | null; east?: File | null; west?: File | null; lane1?: File | null; lane2?: File | null; lane3?: File | null; lane4?: File | null }
  ): Promise<DetectionResult> =>
    new Promise(async (resolve, reject) => {
      try {
        // Simulate a fast processing time with a smooth progress bar
        const duration = 2500; // 2.5 seconds
        const interval = setInterval(() => {
          setProgress(p => Math.min(p + 1, 99));
        }, duration / 100);

        setTimeout(() => {
          clearInterval(interval);
          setProgress(100);
          const activeLanes = Object.entries(lanes).filter(([, file]) => file);

          const lanesOut: LaneResult[] = activeLanes.map(([direction], idx) => {
            const vehicleCount = Math.floor(Math.random() * 25) + 3;
            const rateOfChange = (Math.random() - 0.5) * 2;
            const emergencyCount = Math.random() > 0.95 ? 1 : 0; // 5% chance of emergency

            return {
              laneId: idx + 1,
              direction: direction.replace('lane', 'Lane '),
              vehicleCount,
              rateOfChange,
              vehiclesPerSecond: vehicleCount / 30,
              signalTime: computeOptimizedGreenTime(30, rateOfChange),
              emergencyDetected: emergencyCount > 0,
              emergencyCount,
            };
          });

          resolve({
            signalTime: 0, // This is an aggregate and can be calculated differently if needed
            lanes: lanesOut,
            timestamp: new Date().toISOString(),
            intersectionName: intersectionName,
          });
        }, duration);
      } catch (err) { reject(err); }
    });

  const handleFileUpload = async (
    video: File | null,
    multi?: { north?: File | null; south?: File | null; east?: File | null; west?: File | null; lane1?: File | null; lane2?: File | null; lane3?: File | null; lane4?: File | null }
  ) => {
    setAppState('processing');
    setProgress(0);
    try {
      const result = multi &&
        (multi.north || multi.south || multi.east || multi.west || multi.lane1 || multi.lane2 || multi.lane3 || multi.lane4)
        ? await simulateAIProcessingMulti(multi)
        : await simulateAIProcessing(video);
      setLatestResult(result);
      setAppState('results');
      setHistory(prev => [...prev, result]);
    } catch (err) {
      console.error('Processing failed:', err);
      setAppState('upload');
    }
  };

  const handleReset = () => {
    setAppState('setup');
    setProgress(0);
    setLatestResult(null);
    setRegion('');
    setIntersectionName(intersections[0]);
    setIntersectionConfirmed(false);
    setError('');
  };

  const handleConfirmIntersection = async () => {
    if (!region || !intersectionName) {
      setError(t('Please select both Region and Intersection Name.'));
      return;
    }
    setError('');
    try {
      // Post metadata to backend so server can use it during analyze
      const resp = await fetch('http://localhost:5000/api/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region_name: region, intersection_id: intersectionName }),
      });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`Failed to set metadata: ${txt}`);
      }
      setIntersectionConfirmed(true);
      setAppState('upload');
    } catch (err: any) {
      console.error('Failed to confirm intersection:', err);
      setError('Failed to confirm intersection on server. See console.');
    }
  };

  // ===== Render =====
  return (
    <div className="min-h-screen bg-gradient-bg">
      {/* Header */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="mr-2 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t('Back')}</span>
              </button>
            )}
            <div className="p-2 bg-primary/10 rounded-lg">
              <Activity className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                {t('AI Traffic Management')}
              </h1>
              <p className="text-sm text-muted-foreground">{t('Real-time traffic optimization system')}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="font-mono tabular-nums text-muted-foreground text-base min-w-[88px] text-right">{currentTime}</span>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
              <span className="text-success font-medium">{t('System Online')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8 grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Main Content */}
        <div className="xl:col-span-3 space-y-6">
          {/* Setup Form */}
          {!intersectionConfirmed && (
            <div className="space-y-6">
              <Card className="bg-gradient-card border-border shadow-card">
                <CardHeader>
                  <CardTitle>{t('Enter Region')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full p-3 rounded-xl border border-gray-300 bg-transparent text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-inner transition-all duration-200"
                    aria-label={t('Select Region')}
                  >
                    {regions.map((r) => (
                      <option key={r} value={r} className="bg-card">
                        {r}
                      </option>
                    ))}
                  </select>
                </CardContent>
              </Card>

              <Card className="bg-gradient-card border-border shadow-card">
                <CardHeader>
                  <CardTitle>{t('Select Intersection')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <select
                    value={intersectionName}
                    onChange={(e) => setIntersectionName(e.target.value)}
                    className="w-full p-3 rounded-xl border border-gray-300 bg-transparent text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-inner transition-all duration-200"
                    aria-label={t('Select Intersection')}
                  >
                    {intersections.map((intersection) => (
                      <option key={intersection} value={intersection} className="bg-card">
                        {intersection}
                      </option>
                    ))}
                  </select>
                </CardContent>
              </Card>

              {error && <div className="text-red-500 text-sm">{error}</div>}

              <button
                onClick={handleConfirmIntersection}
                className="bg-primary text-white px-4 py-2 rounded"
              >
                {t('Confirm Intersection')}
              </button>
            </div>
          )}

          {/* Upload Section */}
          {intersectionConfirmed && (appState === 'upload' || appState === 'processing') && (
            <TrafficUpload onUpload={handleFileUpload} isProcessing={appState === 'processing'} progress={progress} />
          )}

          {/* Results Section */}
          {appState === 'results' && latestResult && (
            <>
              {latestResult.lanes && latestResult.lanes.length > 0 ? (
                <TrafficResultsMulti lanes={latestResult.lanes} onReset={handleReset} />
              ) : (
                <>
                  <TrafficResults
                    signalTime={latestResult.signalTime}
                    vehiclesPerSecond={latestResult.vehiclesPerSecond}
                    rateOfChange={latestResult.rateOfChange}
                    annotatedVideo={latestResult.annotatedVideo}
                    vehicleCount={latestResult.vehicleCount}
                    onReset={handleReset}
                  />
                </>
              )}
              <>
                {history.length > 0 && <TrafficChart history={history} />}
              </>
            </>
          )}
        </div>

        {/* Sidebar */}
        <div className="xl:col-span-1 space-y-6">
          <SystemStatus />
          {/* Recent Activity */}
          <Card className="bg-gradient-card border-border shadow-card">
            <CardHeader>
              <CardTitle className="text-lg">{t('Recent Activity')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('No activity yet. Run an analysis to see results here.')}</p>
              ) : (
                [...history].reverse().slice(0, 5).map((item, index) => {
                  const totalVehicles = item.lanes ? item.lanes.reduce((sum, lane) => sum + (lane.vehicleCount || 0), 0) : item.vehicleCount || 0;
                  const avgSignalTime = item.lanes ? Math.round(item.lanes.reduce((sum, lane) => sum + lane.signalTime, 0) / item.lanes.length) : Math.round(item.signalTime);
                  return (
                    <div key={index} className="text-sm">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium">{item.intersectionName}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">{totalVehicles} {t('vehicles detected')} • {avgSignalTime}s {t('signal')}</div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
          {appState === 'results' && latestResult && (
            <ImpactMetrics
              vehicleCount={
                latestResult.lanes && latestResult.lanes.length > 0
                  ? latestResult.lanes.reduce((sum, lane) => sum + (lane.vehicleCount || 0), 0)
                  : latestResult.vehicleCount || 0
              }
              optimizedSignalTime={
                latestResult.lanes && latestResult.lanes.length > 0
                  ? latestResult.lanes.reduce((sum, lane) => sum + lane.signalTime, 0) / latestResult.lanes.length
                  : latestResult.signalTime
              } />
          )}
        </div>
      </div>
    </div>
  );
};
