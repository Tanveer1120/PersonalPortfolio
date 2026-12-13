import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Briefcase, ArrowRight, Menu, X } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hide nav on mobile standalone public portfolio page so it doesn't collide with the visitor utility bar
  const isPublicPage = location.pathname.startsWith('/portfolio/');

  return (
    <header
      className={`sticky top-0 z-40 bg-white border-b border-borderLight shadow-sm ${
        isPublicPage ? 'hidden md:block' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-navy-900 flex items-center justify-center text-white font-bold group-hover:bg-navy-800 transition-colors shadow-sm shrink-0">
            <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
          </div>
          <div className="min-w-0">
            <span className="text-sm sm:text-base font-bold text-navy-900 tracking-tight block leading-tight truncate">
              Personal Portfolio
            </span>
            <span className="text-[11px] sm:text-xs text-textSecondary font-medium block -mt-0.5">
              Website
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-6 shrink-0">
          <Link
            to="/"
            className={`hidden sm:inline-block text-sm font-medium transition-colors ${
              location.pathname === '/' ? 'text-accent' : 'text-textSecondary hover:text-navy-900'
            }`}
          >
            Home
          </Link>
          <a
            href="/#features"
            className="hidden sm:inline-block text-sm font-medium text-textSecondary hover:text-navy-900 transition-colors"
          >
            Features
          </a>
          {location.pathname !== '/create' && (
            <Link
              to="/preview"
              className="hidden sm:inline-block text-sm font-medium text-textSecondary hover:text-navy-900 transition-colors"
            >
              My Portfolio
            </Link>
          )}
          <Link
            to="/create"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-navy-900 text-white text-xs sm:text-sm font-semibold hover:bg-navy-800 transition-all shadow-sm hover:shadow whitespace-nowrap"
          >
            <span>Create Portfolio</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="sm:hidden p-2 rounded-lg border border-borderLight text-navy-900 hover:bg-slate-50 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </nav>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden bg-white border-t border-borderLight px-4 py-3 space-y-2 shadow-md">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`block py-2 text-sm font-medium ${
              location.pathname === '/' ? 'text-accent' : 'text-textMain'
            }`}
          >
            Home
          </Link>
          <a
            href="/#features"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-textMain"
          >
            Features
          </a>
          {location.pathname !== '/create' && (
            <Link
              to="/preview"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-textMain"
            >
              My Portfolio
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
