import { Droplets, MessageSquareWarning, Users, Wrench, Map, BarChart3, Bell, ShieldCheck } from 'lucide-react';

const FEATURES = [
  {
    icon: Droplets,
    title: 'Water Point Tracking',
    description: 'Register boreholes, wells, dams, kiosks, and pipelines with GPS location, capacity, and live status.',
  },
  {
    icon: MessageSquareWarning,
    title: 'Complaint Reporting',
    description: 'Residents report faults or shortages in seconds and track resolution by reference number.',
  },
  {
    icon: Users,
    title: 'Field Officer Coordination',
    description: 'Assign complaints and maintenance to officers, and see updates the moment they happen on-site.',
  },
  {
    icon: Wrench,
    title: 'Maintenance Scheduling',
    description: 'Plan repairs, track cost and completion, and keep a full service history per water point.',
  },
  {
    icon: Map,
    title: 'Interactive Maps',
    description: 'Color-coded map of every water point, with nearby search and status at a glance.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Reporting',
    description: 'Export daily, monthly, or complaint-level reports as PDF, Excel, or CSV in one click.',
  },
  {
    icon: Bell,
    title: 'Real-Time Notifications',
    description: 'In-app alerts for new complaints, approvals, and status changes, routed by role automatically.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Security',
    description: 'Administrators, field officers, and the public each see exactly what they need — nothing more.',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="bg-sand py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-600">Platform</span>
          <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">Everything one water authority needs</h2>
          <p className="mt-3 text-surface-500">
            Built around the full lifecycle of a water point — from registration to complaint to repair — not just a map with pins on it.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card-hover p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
                <f.icon size={20} />
              </span>
              <h3 className="mt-4 font-semibold text-ink">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-surface-500">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
