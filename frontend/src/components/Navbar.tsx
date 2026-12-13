import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Compass,
  Users,
  Bookmark,
  Bell,
  User,
  PlusCircle,
  Menu,
  X,
  LogOut,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { useAuth, DEMO_STUDENTS } from '../context/AuthContext';
import { api } from '../services/api';

interface NavbarProps {
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuth }) => {
  const { isAuthenticated, studentProfile, signOut, switchDemoStudent, isDemoMode } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState<boolean>(false);
  const location = useLocation();

  useEffect(() => {
    const refreshUnreadCount = () => {
      if (!isAuthenticated) {
        setUnreadCount(0);
        return;
      }
      api.getUnreadNotificationCount()
        .then(res => setUnreadCount(res.unread_count))
        .catch(() => {});
    };

    refreshUnreadCount();
    window.addEventListener('hackmate-notifications-updated', refreshUnreadCount);
    return () => window.removeEventListener('hackmate-notifications-updated', refreshUnreadCount);
  }, [isAuthenticated, location.pathname]);

  const navLinks = [
    { name: 'Discover Hackathons', path: '/hackathons', icon: Compass },
    { name: 'Find a Team', path: '/find-team', icon: Users },
    ...(isAuthenticated
      ? [
          { name: 'My Teams', path: '/my-teams', icon: Users },
          { name: 'Saved', path: '/saved', icon: Bookmark },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Logo with Linked Nodes */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-500 flex items-center justify-center shadow-md shadow-brand-500/20 group-hover:shadow-brand-500/30 transition-all">
              <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="6" cy="6" r="3" />
                <circle cx="18" cy="18" r="3" />
                <circle cx="18" cy="6" r="3" />
                <path d="M8.5 7.5L15.5 16.5" />
                <path d="M9 6h6" />
                <path d="M18 9v6" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
                  Hack<span className="text-brand-600">Mate</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                  Student Beta
                </span>
              </div>
              <p className="text-[10px] text-slate-600 -mt-0.5 hidden sm:block">
                Find Your Hackathon. Find Your People.
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-brand-600' : 'text-slate-600'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Icons & Auth */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Submit Hackathon Button */}
            <Link
              to="/submit-hackathon"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200/80 transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Submit Event
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {/* Notifications Bell */}
                <Link
                  to="/notifications"
                  aria-label="View notifications"
                  className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-brand-100 border border-brand-300 flex items-center justify-center text-brand-700 font-semibold text-xs overflow-hidden">
                      {studentProfile?.avatar_url ? (
                        <img src={studentProfile.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span>{studentProfile?.full_name ? studentProfile.full_name[0] : 'S'}</span>
                      )}
                    </div>
                    <div className="hidden lg:block text-left">
                      <p className="text-xs font-semibold text-slate-800 leading-none">
                        {studentProfile?.full_name || 'My Profile'}
                      </p>
                      <p className="text-[10px] text-slate-600 leading-none mt-0.5 truncate max-w-[100px]">
                        {studentProfile?.college || 'Student'}
                      </p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-600" />
                  </button>

                  {/* Dropdown Menu */}
                  {profileDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-semibold text-slate-900">
                          {studentProfile?.full_name || 'Student'}
                        </p>
                        <p className="text-xs text-slate-600 truncate">
                          {studentProfile?.email || 'Logged In'}
                        </p>
                        <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 font-medium">
                          {studentProfile?.academic_year || 'College Student'}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link
                          to="/profile"
                          className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <User className="w-4 h-4 text-slate-600" />
                          Edit Profile & Skills
                        </Link>
                        <Link
                          to="/my-teams"
                          className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <Users className="w-4 h-4 text-slate-600" />
                          My Teams & Requests
                        </Link>
                        <Link
                          to="/saved"
                          className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <Bookmark className="w-4 h-4 text-slate-600" />
                          Saved Hackathons
                        </Link>
                      </div>

                      {/* Demo Switcher for Evaluation */}
                      <div className="border-t border-slate-100 px-4 py-2 bg-slate-50">
                        <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                          Switch Student Persona:
                        </p>
                        <div className="space-y-1">
                          {DEMO_STUDENTS.map((demo) => (
                            <button
                              key={demo.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                switchDemoStudent(demo.id);
                                setProfileDropdownOpen(false);
                              }}
                              className={`w-full text-left text-xs px-2 py-1 rounded transition-colors flex items-center justify-between ${
                                studentProfile?.id === demo.id
                                  ? 'bg-brand-100 text-brand-800 font-medium'
                                  : 'hover:bg-slate-200/60 text-slate-600'
                              }`}
                            >
                              <span>{demo.name}</span>
                              <span className="text-[10px] text-slate-600">{demo.role.split(' ')[0]}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-1">
                        <button
                          onClick={signOut}
                          className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenAuth}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm shadow-brand-500/20 transition-all"
                >
                  Student Login
                </button>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <item.icon className="w-4 h-4 text-slate-600" />
              {item.name}
            </Link>
          ))}
          <Link
            to="/submit-hackathon"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-brand-700 bg-brand-50"
          >
            <PlusCircle className="w-4 h-4 text-brand-600" />
            Submit Hackathon
          </Link>
        </div>
      )}
    </header>
  );
};
