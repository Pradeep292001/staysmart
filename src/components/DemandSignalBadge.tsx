import { DemandSignal } from '@/backend/api/signals/trust';

interface DemandSignalBadgeProps {
  signal: DemandSignal;
}

export default function DemandSignalBadge({ signal }: DemandSignalBadgeProps) {
  if (!signal) return null;

  const config: Record<NonNullable<DemandSignal>, { bg: string; text: string }> = {
    'Often booked': { bg: 'bg-blue-50 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-400' },
    'Limited availability': { bg: 'bg-orange-50 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400' },
  };

  const { bg, text } = config[signal];

  return (
    <span className={`text-xs px-[8px] py-[4px] rounded ${bg} ${text}`}>
      {signal}
    </span>
  );
}
