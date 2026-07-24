import type { LucideIcon } from 'lucide-react';

export default function EmptyState({
  icon: Icon,
  title,
  message,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  message?: string;
  /** Use inside a table row / tighter container instead of a standalone card */
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-10' : 'py-16 px-6'}`}>
      <div className="h-14 w-14 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
        <Icon size={26} />
      </div>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {message && <p className="text-sm text-teal-500 mt-1 max-w-sm">{message}</p>}
    </div>
  );
}