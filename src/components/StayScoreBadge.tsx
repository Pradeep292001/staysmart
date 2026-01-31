type StayLabel = 'Best Overall' | 'Best Value' | 'Closest' | 'Top Rated';

interface StayScoreBadgeProps {
  label: StayLabel | null;
}

export default function StayScoreBadge({ label }: StayScoreBadgeProps) {
  if (!label) return null;

  const styles: Record<StayLabel, string> = {
    'Best Overall': 'bg-blue-600 text-white',
    'Top Rated': 'bg-amber-500 text-white',
    'Best Value': 'bg-emerald-600 text-white',
    'Closest': 'bg-gray-800 text-white',
  };

  return (
    <span className={`text-xs font-medium px-[8px] py-[4px] rounded ${styles[label]}`}>
      {label}
    </span>
  );
}
