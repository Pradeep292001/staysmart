import { PriceTrend } from '@/backend/api/pricing/trends';

interface PriceTrendBadgeProps {
  trend: PriceTrend;
}

export default function PriceTrendBadge({ trend }: PriceTrendBadgeProps) {
  const config: Record<PriceTrend, { bg: string; text: string }> = {
    'Good deal': { bg: 'bg-emerald-50 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-400' },
    'Average price': { bg: 'bg-gray-50 dark:bg-slate-700', text: 'text-gray-600 dark:text-gray-300' },
    'High for this stay': { bg: 'bg-amber-50 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400' },
  };

  const { bg, text } = config[trend];

  return (
    <span className={`text-xs px-[8px] py-[4px] rounded ${bg} ${text}`}>
      {trend}
    </span>
  );
}
