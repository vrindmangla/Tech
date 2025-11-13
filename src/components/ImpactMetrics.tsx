import React from 'react';
import { Clock, Droplet, Cloud } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/contexts/TranslationContext';


interface ImpactMetricsProps {
  vehicleCount: number;
  optimizedSignalTime: number;
}

export const ImpactMetrics: React.FC<ImpactMetricsProps> = ({ vehicleCount, optimizedSignalTime }) => {
  const { t } = useTranslation();
  
  // --- Calculation Logic ---
  const DEFAULT_SIGNAL_TIME = 60; // seconds
  const IDLE_FUEL_PER_HOUR = 0.6; // liters
  const CO2_PER_LITER_FUEL = 2.31; // kg
  
  const timeSavedPerVehicle = Math.max(0, DEFAULT_SIGNAL_TIME - optimizedSignalTime);
  const totalTimeSaved = timeSavedPerVehicle * vehicleCount; // in seconds
  const totalFuelSaved = (totalTimeSaved / 3600) * IDLE_FUEL_PER_HOUR; // in liters
  const totalCo2Reduced = totalFuelSaved * CO2_PER_LITER_FUEL; // in kg
  
  const metrics = [
    {
      label: t('Time Saved'),
      value: `${Math.round(totalTimeSaved)}s`,
      icon: <Clock className="w-6 h-6 text-blue-400" />,
      color: 'text-blue-400',
      barColor: 'bg-blue-500/20',
    },
    {
      label: t('Fuel Saved'),
      value: `${totalFuelSaved.toFixed(2)}L`,
      icon: <Droplet className="w-6 h-6 text-green-400" />,
      color: 'text-green-400',
      barColor: 'bg-green-500/20',
    },
    {
      label: t('CO2 Reduced'),
      value: `${totalCo2Reduced.toFixed(2)}kg`,
      icon: <Cloud className="w-6 h-6 text-gray-400" />,
      color: 'text-gray-400',
      barColor: 'bg-gray-500/20',
    },
  ];
  
  return (
    <Card className="bg-gradient-card border-border shadow-card">
      <CardHeader>
        <CardTitle className="text-lg">{t('Positive Impact')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {metrics.map((metric, index) => (
          <div key={index} className={`p-3 rounded-lg overflow-hidden relative ${metric.barColor}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {metric.icon}
                <span className="text-sm font-medium text-muted-foreground">{metric.label}</span>
              </div>
              <span className={`text-lg font-bold ${metric.color}`}>{metric.value}</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};