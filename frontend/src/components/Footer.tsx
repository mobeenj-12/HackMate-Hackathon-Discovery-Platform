import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Users, PlusCircle, ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-14 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-slate-800">
          
          {/* Brand & Purpose */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-lg">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="6" cy="6" r="3" />
                  <circle cx="18" cy="18" r="3" />
                  <circle cx="18" cy="6" r="3" />
                  <path d="M8.5 7.5L15.5 16.5" />
                  <path d="M9 6h6" />
                  <path d="M18 9v6" />
                </svg>
              </div>
              <span className="font-extrabold text-xl text-white tracking-tight">
                Hack<span className="text-brand-400">Mate</span>
              </span>
            </div>
            
            <p className="text-slate-300 text-sm max-w-md leading-relaxed">
              Find Your Hackathon. Find Your People. HackMate is a student-focused collaboration
              network bringing hackathon discovery and team matching into one seamless workflow.
            </p>

            <div className="p-3.5 rounded-lg bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 max-w-md leading-relaxed">
              <span className="font-semibold text-white block mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Transparent Organizer Notice
              </span>
              HackMate is <strong>not</strong> an event organizer and does not handle external event admissions.
              When registering for any hackathon, students are securely directed to the official organizer portal.
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">
              Explore Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/hackathons" className="hover:text-white transition-colors">
                  Discover Hackathons
                </Link>
              </li>
              <li>
                <Link to="/find-team" className="hover:text-white transition-colors">
                  Find Teammates
                </Link>
              </li>
              <li>
                <Link to="/submit-hackathon" className="hover:text-white transition-colors">
                  Submit a Hackathon
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-white transition-colors">
                  Saved Opportunities
                </Link>
              </li>
            </ul>
          </div>

          {/* Supported Sources & Integrity */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">
              Data & Ethics
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              HackMate displays hackathons from multiple supported public sources and student submissions.
              We do not claim universal coverage of every event in India.
            </p>
            <div className="text-xs text-slate-300">
              Status engine calibrated strictly to <span className="text-slate-300">Asia/Kolkata (IST)</span> timezone.
            </div>
          </div>
        </div>

        {/* Bottom copyright & disclaimers */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-300 gap-4">
          <p>© {new Date().getFullYear()} HackMate. Built for student developers and innovators.</p>
          <div className="flex items-center gap-6">
            <span>Student Technology Platform</span>
            <span>FastAPI & React</span>
            <span>Rule-Based Explainable Matching</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
