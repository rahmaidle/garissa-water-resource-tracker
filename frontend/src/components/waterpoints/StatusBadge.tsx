export default function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Functional: 'badge-green',
    Dry: 'badge-amber',
    Damaged: 'badge-red',
    'Under Maintenance': 'badge-gray',
    Pending: 'badge-amber',
    'In Progress': 'badge-green',
    Resolved: 'badge-green',
    Rejected: 'badge-red',
  };
  return <span className={map[status] || 'badge-gray'}>{status}</span>;
}
