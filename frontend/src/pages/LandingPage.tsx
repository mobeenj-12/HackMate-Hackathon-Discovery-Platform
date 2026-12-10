import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Compass,
  Users,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  Send,
  ExternalLink
} from 'lucide-react';
import { Hackathon, Team } from '../types';
import { api } from '../services/api';
import { HackathonCard } from '../components/HackathonCard';
import { TeamCard } from '../components/TeamCard';
import { useAuth } from '../context/AuthContext';

interface LandingPageProps {
  onOpenAuth: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [featured, setFeatured] = useState<Hackathon[]>([]);
  const [closingSoon, setClosingSoon] = useState<Hackathon[]>([]);
  const [openTeams, setOpenTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const loadHomeData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [featRes, closeRes, teamsRes] = await Promise.allSettled([
          api.getFeaturedHackathons(),
          api.getClosingSoonHackathons(),
          api.getTeams({ recruitment_status: 'OPEN', page_size: 3 })
        ]);
        const failures: string[] = [];
        if (featRes.status === 'fulfilled') {
          setFeatured(featRes.value);
        } else {
          failures.push('featured hackathons');
          console.error('Featured hackathons failed to load:', featRes.reason);
        }
        if (closeRes.status === 'fulfilled') {
          setClosingSoon(closeRes.value);
        } else {
          failures.push('closing-soon hackathons');
          console.error('Closing-soon hackathons failed to load:', closeRes.reason);
        }
        if (teamsRes.status === 'fulfilled') {
          setOpenTeams(teamsRes.value.items);
        } else {
          failures.push('open teams');
          console.error('Open teams failed to load:', teamsRes.reason);
        }
        if (failures.length > 0) {
          setError(`Some homepage data is unavailable (${failures.join(', ')}). The backend may still be starting.`);
        }
      } catch (err) {
        console.error('Error loading landing page data:', err);
        setError('Homepage data could not be loaded. Please check the backend connection.');
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  // Auto-refresh every 60 seconds for real-time status updates
  useEffect(() => {
    const refreshData = async () => {
      try {
        const [featRes, closeRes, teamsRes] = await Promise.allSettled([
          api.getFeaturedHackathons(),
          api.getClosingSoonHackathons(),
          api.getTeams({ recruitment_status: 'OPEN', page_size: 3 })
        ]);
        const failures: string[] = [];
        if (featRes.status === 'fulfilled') setFeatured(featRes.value);
        else failures.push('featured hackathons');
        if (closeRes.status === 'fulfilled') setClosingSoon(closeRes.value);
        else failures.push('closing-soon hackathons');
        if (teamsRes.status === 'fulfilled') setOpenTeams(teamsRes.value.items);
        else failures.push('open teams');
        setError(failures.length > 0
          ? `Some homepage data is unavailable (${failures.join(', ')}). Retrying automatically.`
          : null);
      } catch (err) {
        console.error('Error refreshing landing page data:', err);
        setError('Homepage data could not be refreshed. Retrying automatically.');
      }
    };
    const interval = setInterval(refreshData, 60_000);
    return () => clearInterval(interval);
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/hackathons?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/hackathons');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      
      {/* SECTION A: HERO */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-slate-300/25 border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          
          {/* Eyebrow badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Student Collaboration & Hackathon Directory</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            <span className="hero-title-primary">Find Your Hackathon.</span>{' '}
            <span className="hero-title-accent">
              Find Your People.
            </span>
          </h1>

          {/* Subheadline */}
          <p className="mt-5 text-lg sm:text-xl image-background-copy max-w-2xl mx-auto leading-relaxed">
            Discover hackathons, share opportunities, and connect with students who want to build something together.
          </p>

          {/* Search Box in Hero */}
          <form onSubmit={handleHeroSearch} className="mt-8 max-w-xl mx-auto">
            <div className="relative flex items-center shadow-lg shadow-brand-500/10 rounded-2xl bg-white border border-slate-300 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 transition-all p-1.5">
              <Search className="w-5 h-5 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by event name, skill (e.g. React, IoT), or organizer..."
                className="w-full px-3 py-2.5 text-sm bg-transparent border-0 focus:ring-0 text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs sm:text-sm shadow-md transition-all shrink-0"
              >
                Search
              </button>
            </div>
          </form>

          {/* Call to Actions */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/hackathons"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-brand-600 text-white font-bold text-sm shadow-md transition-all"
            >
              <Compass className="w-4 h-4" />
              Explore Hackathons
            </Link>

            <Link
              to="/find-team"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-sm shadow-sm transition-all"
            >
              <Users className="w-4 h-4 text-brand-600" />
              Find Your Team
            </Link>
          </div>

          {/* Transparent Notice */}
          <div className="mt-8 inline-flex items-center gap-2 text-xs text-slate-500 bg-white/80 backdrop-blur border border-slate-200/80 px-4 py-2 rounded-full">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Official registration redirects directly to verified event organizers</span>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {error}
          </div>
        </div>
      )}

      {/* SECTION B: FEATURED HACKATHONS */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 image-background-copy text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Curated Opportunities</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold image-background-copy">
              Featured Hackathons
            </h2>
          </div>
          <Link
            to="/hackathons"
            className="inline-flex items-center gap-1.5 text-sm font-bold image-background-copy hover:text-brand-700"
          >
            <span>Browse All Hackathons</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.slice(0, 6).map((hackathon) => (
              <HackathonCard
                key={hackathon.id}
                hackathon={hackathon}
                onAuthRequired={onOpenAuth}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
            <Compass className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No featured hackathons found.</p>
          </div>
        )}
      </section>

      {/* SECTION C: CLOSING SOON */}
      {closingSoon.length > 0 && (
        <section className="py-12 bg-amber-50/40 border-y border-amber-200/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider image-background-copy mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Act Fast</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold image-background-copy">
                  Registration Deadlines Closing Soon
                </h2>
              </div>
              <Link
                to="/hackathons?sort_by=deadline&order=asc"
                className="inline-flex items-center gap-1.5 text-sm font-bold image-background-copy hover:text-amber-900"
              >
                <span>View All Upcoming Deadlines</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {closingSoon.map((hackathon) => (
                <HackathonCard
                  key={hackathon.id}
                  hackathon={hackathon}
                  onAuthRequired={onOpenAuth}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION D: HOW HACKMATE WORKS (Prompt Workflow) */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold image-background-copy uppercase tracking-wider">
            Clear Workflow
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold image-background-copy mt-2">
            How HackMate Works
          </h2>
          <p className="image-background-copy text-sm sm:text-base mt-3">
            From discovering hackathons across India to assembling a complementary student team.
          </p>
        </div>

        {/* 6 Step Interactive Architecture from Prompt */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { step: '01', title: 'Discover Hackathons', desc: 'Browse verified national and campus hackathons from supported sources.' },
            { step: '02', title: 'Explore Details', desc: 'Examine timelines, eligibility criteria, prize pools, and required skills.' },
            { step: '03', title: 'Connect With Students', desc: 'Discover builder profiles, verified skill tags, and preferred domains.' },
            { step: '04', title: 'Create or Find Team', desc: 'Form your own team as leader or find teams recruiting your specific skills.' },
            { step: '05', title: 'Manage Requests', desc: 'Send join requests with custom messages and track leader approvals.' },
            { step: '06', title: 'Official Registration', desc: 'Directly access external organizer portals with your formed team.' },
          ].map((item, idx) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <span className="text-2xl font-black text-brand-200">{item.step}</span>
                <h3 className="text-sm font-bold text-slate-900 mt-2 mb-1.5">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION E: TEAMS LOOKING FOR MEMBERS */}
      {openTeams.length > 0 && (
        <section className="py-16 bg-slate-100/70 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold image-background-copy uppercase tracking-wider mb-1 block">
                  Active Collaboration
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold image-background-copy">
                  Teams Actively Recruiting Members
                </h2>
              </div>
              <Link
                to="/find-team"
                className="inline-flex items-center gap-1.5 text-sm font-bold image-background-copy hover:text-brand-700"
              >
                <span>Browse All Open Teams</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {openTeams.map((team) => (
                <TeamCard
                  key={team.id}
                  team={team}
                  onRequestJoin={() => navigate(`/teams/${team.id}`)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION F: SHARE A HACKATHON OPPORTUNITY */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-brand-950 to-indigo-950 text-white p-8 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-semibold mb-3">
              Community Powered
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Know of a Hackathon Happening on Your Campus?
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-3 leading-relaxed">
              Help your fellow students discover it! Submit the event name, dates, and official registration link.
              All submissions are verified for safety and tagged as Community Submitted.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/submit-hackathon"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-lg shadow-brand-500/30 transition-all"
              >
                <Send className="w-4 h-4" />
                Submit a Hackathon
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION G: WHY STUDENTS USE HACKMATE */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-200">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold image-background-copy">
            Why Students Use HackMate
          </h2>
          <p className="image-background-copy text-sm mt-2">
            Engineered to solve the real hurdles students face when participating in hackathons.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold mb-4">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Centralized Discovery</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Stop hunting through scattered WhatsApp groups, Discord servers, and LinkedIn posts.
              Explore categorized events with live registration status tracked in Indian Standard Time.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Explainable Skill Matching</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              No black-box AI claims. We calculate clear, transparent rule-based skill overlap so you
              know exactly which required technologies you match for any team.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Safe Team Management</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Concurrency-safe join requests ensure teams never exceed capacity. Leaders review applicant
              skills and profiles with a transparent 1-click decision flow.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION H: FINAL CALL TO ACTION */}
      <section className="py-20 text-center bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Ready to Build Your Next Project?
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
            Discover active hackathons, connect with peer builders from colleges across India, and register together.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              to="/hackathons"
              className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all"
            >
              Explore Hackathons Now
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
};
