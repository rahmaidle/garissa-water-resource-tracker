import type { LucideIcon } from 'lucide-react';
import AnimatedCounter from '@/components/ui/AnimatedCounter';

export default function StatCard({
  label, value, icon: Icon, tone = 'teal',
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: 'teal' | 'clay' | 'red' | 'gray';
}) {
  const toneClasses: Record<string, string> = {
    teal: 'bg-teal-50 text-teal-700',
    clay: 'bg-clay-50 text-clay-700',
    red: 'bg-red-50 text-red-700',
    gray: 'bg-gray-50 text-gray-700',
  };
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`h-11 w-11 rounded-lg flex items-center justify-center ${toneClasses[tone]}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-2xl font-semibold text-ink font-display">
          {typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
        </p>
        <p className="text-xs text-teal-600">{label}</p>
      </div>
    </div>
  );
}