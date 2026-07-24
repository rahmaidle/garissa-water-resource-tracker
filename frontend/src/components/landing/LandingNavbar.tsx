import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Waves, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Why GWRT', href: '#why-gwrt' },
  { label: 'Coverage', href: '#coverage' },
  { label: 'Impact', href: '#impact' },
];

export default function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
            <Waves className="text-teal-300" size={20} />
          </span>
          <span className="font-display text-lg font-semibold text-white">GWRT</span>
        </a>

        <nav className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="text-sm font-medium text-white/70 transition-colors hover:text-white">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login" className="text-sm font-semibold text-white/80 hover:text-white transition-colors px-3 py-2">
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 shadow-soft transition hover:bg-teal-50"
          >
            Get Started
          </Link>
        </div>

        <button
          className="md:hidden text-white"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-navy-900 px-4 pb-5 pt-3 animate-fade-in-up">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
            <Link to="/login" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/5">
              Sign in
            </Link>
            <Link to="/register" className="rounded-lg bg-white px-3 py-2.5 text-center text-sm font-semibold text-navy-900">
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
