import { Link } from 'react-router-dom';
import { Waves, Mail, Phone, MapPin } from 'lucide-react';

export default function LandingFooter() {
  return (
    <footer className="bg-navy-900 text-white/70">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <Waves className="text-teal-300" size={20} />
              <span className="font-display text-lg font-semibold text-white">GWRT</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed">
              Garissa Water Resource Tracker — a shared system for monitoring water
              points, resolving complaints, and coordinating maintenance across the county.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-white">Platform</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#why-gwrt" className="hover:text-white transition-colors">Why GWRT</a></li>
              <li><a href="#coverage" className="hover:text-white transition-colors">Coverage</a></li>
              <li><a href="#impact" className="hover:text-white transition-colors">Impact</a></li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/login" className="hover:text-white transition-colors">Sign in</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Create an account</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white transition-colors">Reset password</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white">Contact</p>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-teal-300" />
                Garissa County Water Office, Garissa, Kenya
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-teal-300" />
                <a href="mailto:water@garissa.go.ke" className="hover:text-white transition-colors">water@garissa.go.ke</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-teal-300" />
                <a href="tel:+254700000000" className="hover:text-white transition-colors">+254 700 000 000</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Garissa Water Resource Tracker. Built for Garissa County.</p>
          <p>© 2026 Garissa Water Resource Tracker (GWRT). Designed and Developed by Rahma Idle Hassan. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}
