import React, { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Compass,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RefreshCw
} from 'lucide-react';
import { Hackathon } from '../types';
import { api } from '../services/api';
import { HackathonCard } from '../components/HackathonCard';

interface HackathonsPageProps {
  onOpenAuth: () => void;
}

export const HackathonsPage: React.FC<HackathonsPageProps> = ({ onOpenAuth }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const deletionSuccess = Boolean(
    (location.state as { deletionSuccess?: boolean } | null)?.deletionSuccess
  );

  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states initialized from URL params
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('q') || '');
  const [modeFilter, setModeFilter] = useState<string>(searchParams.get('mode') || 'All');
  const [stateFilter, setStateFilter] = useState<string>(searchParams.get('state') || 'All');
  const [categoryFilter, setCategoryFilter] = useState<string>(searchParams.get('category') || 'All');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'All');
  const [skillFilter, setSkillFilter] = useState<string>(searchParams.get('skill') || '');
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sort_by') || 'deadline');
  const [sortOrder, setSortOrder] = useState<string>(searchParams.get('order') || 'asc');
  const [currentPage, setCurrentPage] = useState<number>(Number(searchParams.get('page')) || 1);

  // Mobile filter drawer state
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const handleLiveSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await api.syncHackathons();
      setSyncMessage(`Live update complete (${res.synced_count} events refreshed)`);
      fetchHackathons();
      setTimeout(() => setSyncMessage(null), 4000);
    } catch (err: any) {
      setSyncMessage('Live sync error. Using cached records.');
      setTimeout(() => setSyncMessage(null), 4000);
    } finally {
      setSyncing(false);
    }
  };

  const fetchHackathons = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHackathons({
        q: searchQuery,
        mode: modeFilter,
        state: stateFilter,
        category: categoryFilter,
        status: statusFilter,
        skill: skillFilter,
        sort_by: sortBy,
        order: sortOrder,
        page: currentPage,
        page_size: 9,
      });
      setHackathons(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch hackathons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHackathons();
  }, [searchQuery, modeFilter, stateFilter, categoryFilter, statusFilter, skillFilter, sortBy, sortOrder, currentPage]);

  // Auto-refresh every 60 seconds for real-time status updates
  useEffect(() => {
    const interval = setInterval(() => {
      fetchHackathons();
    }, 60_000);
    return () => clearInterval(interval);
  }, [searchQuery, modeFilter, stateFilter, categoryFilter, statusFilter, skillFilter, sortBy, sortOrder, currentPage]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setModeFilter('All');
    setStateFilter('All');
    setCategoryFilter('All');
    setStatusFilter('All');
    setSkillFilter('');
    setSortBy('deadline');
    setSortOrder('asc');
    setCurrentPage(1);
    setSearchParams({});
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchHackathons();
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Title & Stats */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold image-background-copy tracking-tight">
              Discover Hackathons
            </h1>
            <p className="text-xs sm:text-sm image-background-copy mt-1">
              Showing {total} student hackathon opportunities from supported platforms and communities.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLiveSync}
              disabled={syncing}
              title="Fetch latest real-time hackathons from Unstop and Devfolio"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-brand-300 shadow-sm transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-brand-600 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Live Hackathons'}</span>
            </button>

            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 shadow-sm"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-500" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {syncMessage && (
          <div className="mb-4 px-4 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between animate-fadeIn">
            <span>{syncMessage}</span>
          </div>
        )}

        {deletionSuccess && (
          <div
            role="status"
            className="mb-4 px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold"
          >
            Hackathon deleted successfully.
          </div>
        )}

        {/* Search Bar & Primary Sort Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 mb-6 shadow-sm">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by event title, organizer, or keywords..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 bg-slate-50/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                className="text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 font-medium text-slate-700 focus:border-brand-500"
              >
                <option value="deadline">Sort: Registration Deadline</option>
                <option value="recent">Sort: Recently Added</option>
                <option value="event_date">Sort: Event Date</option>
                <option value="prize">Sort: Prize Pool</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => { setSortOrder(e.target.value); setCurrentPage(1); }}
                className="text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 font-medium text-slate-700 focus:border-brand-500"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>

              {(searchQuery || modeFilter !== 'All' || stateFilter !== 'All' || categoryFilter !== 'All' || statusFilter !== 'All' || skillFilter) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Reset all filters"
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Content Layout: Filters Sidebar + Results Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Filters Sidebar */}
          <aside
            className={`lg:block ${
              filtersOpen ? 'block' : 'hidden'
            } bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-6 self-start`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-brand-600" />
                Filter Opportunities
              </h3>
              <button
                onClick={handleResetFilters}
                className="text-xs text-brand-600 hover:text-brand-800 font-medium"
              >
                Reset All
              </button>
            </div>

            {/* Region / State Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Region / State in India
              </label>
              <select
                value={stateFilter}
                onChange={(e) => { setStateFilter(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2 font-medium text-slate-700 focus:border-brand-500"
              >
                <option value="All">All Over India</option>
                <option value="Pan-India">Pan-India (National / Online)</option>
                <option value="Karnataka">Karnataka (Bengaluru, Mangalore)</option>
                <option value="Maharashtra">Maharashtra (Mumbai, Pune)</option>
                <option value="Delhi">Delhi NCR (New Delhi)</option>
                <option value="Tamil Nadu">Tamil Nadu (Chennai, Vellore, Trichy)</option>
                <option value="Telangana">Telangana (Hyderabad)</option>
                <option value="Gujarat">Gujarat (Ahmedabad, Surat, Gandhinagar)</option>
                <option value="Rajasthan">Rajasthan (Jaipur)</option>
                <option value="Odisha">Odisha (Rourkela, Bhubaneswar)</option>
                <option value="West Bengal">West Bengal (Kharagpur, Kolkata)</option>
                <option value="Uttarakhand">Uttarakhand (Roorkee)</option>
                <option value="Goa">Goa</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Event Status
              </label>
              <div className="space-y-1.5 text-xs text-slate-600">
                {['All', 'REGISTRATION OPEN', 'UPCOMING', 'LIVE', 'REGISTRATION CLOSED', 'ENDED'].map((st) => (
                  <label key={st} className="flex items-center gap-2 cursor-pointer py-0.5">
                    <input
                      type="radio"
                      name="status"
                      checked={statusFilter === st}
                      onChange={() => { setStatusFilter(st); setCurrentPage(1); }}
                      className="text-brand-600 focus:ring-brand-500"
                    />
                    <span>{st === 'All' ? 'All Statuses' : st}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Mode Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Participation Mode
              </label>
              <div className="space-y-1.5 text-xs text-slate-600">
                {['All', 'Online', 'Offline', 'Hybrid'].map((m) => (
                  <label key={m} className="flex items-center gap-2 cursor-pointer py-0.5">
                    <input
                      type="radio"
                      name="mode"
                      checked={modeFilter === m}
                      onChange={() => { setModeFilter(m); setCurrentPage(1); }}
                      className="text-brand-600 focus:ring-brand-500"
                    />
                    <span>{m === 'All' ? 'All Modes' : m}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2 font-medium text-slate-700 focus:border-brand-500"
              >
                <option value="All">All Categories</option>
                <option value="Software">Software</option>
                <option value="Hardware">Hardware</option>
                <option value="Combined">Combined</option>
                <option value="AI/ML">AI / Machine Learning</option>
                <option value="Web3">Web3 & Blockchain</option>
                <option value="Open Innovation">Open Innovation</option>
              </select>
            </div>

            {/* Required Skill Quick Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Filter by Skill
              </label>
              <input
                type="text"
                value={skillFilter}
                onChange={(e) => { setSkillFilter(e.target.value); setCurrentPage(1); }}
                placeholder="e.g. React, Python, Solidity"
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700"
              />
            </div>
          </aside>

          {/* Results Grid */}
          <main className="lg:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse p-5 space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-6 bg-slate-200 rounded w-3/4" />
                    <div className="h-16 bg-slate-100 rounded" />
                    <div className="h-8 bg-slate-200 rounded mt-4" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-rose-200">
                <p className="text-sm font-semibold text-rose-700 mb-2">{error}</p>
                <button
                  onClick={fetchHackathons}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
                >
                  Retry Request
                </button>
              </div>
            ) : hackathons.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
                <Compass className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-800">No hackathons match your search</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try adjusting or resetting your filter criteria to discover more opportunities.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200 hover:bg-brand-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {hackathons.map((h) => (
                    <HackathonCard
                      key={h.id}
                      hackathon={h}
                      onAuthRequired={onOpenAuth}
                    />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <span className="text-xs text-slate-500">
                      Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage >= totalPages}
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>

      </div>
    </div>
  );
};
