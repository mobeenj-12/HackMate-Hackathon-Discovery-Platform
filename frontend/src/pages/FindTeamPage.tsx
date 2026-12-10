import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  PlusCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X
} from 'lucide-react';
import { Team, Hackathon } from '../types';
import { api } from '../services/api';
import { TeamCard } from '../components/TeamCard';
import { useAuth } from '../context/AuthContext';

interface FindTeamPageProps {
  onOpenAuth: () => void;
}

export const FindTeamPage: React.FC<FindTeamPageProps> = ({ onOpenAuth }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, studentProfile } = useAuth();

  const [teams, setTeams] = useState<Team[]>([]);
  const [hackathonsList, setHackathonsList] = useState<Hackathon[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedHackathon, setSelectedHackathon] = useState<string>(
    searchParams.get('hackathon_id') || ''
  );
  const [skillFilter, setSkillFilter] = useState<string>(searchParams.get('skill') || '');
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('recruitment_status') || 'OPEN'
  );
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Create Team Modal State
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(
    Boolean(searchParams.get('create_for'))
  );
  const [newTeamName, setNewTeamName] = useState<string>('');
  const [newTeamHackathon, setNewTeamHackathon] = useState<string>(
    searchParams.get('create_for') || ''
  );
  const [newTeamMax, setNewTeamMax] = useState<number>(4);
  const [newTeamDesc, setNewTeamDesc] = useState<string>('');
  const [newTeamSkills, setNewTeamSkills] = useState<string>('');
  const [creating, setCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    // Load hackathons for dropdown
    api.getHackathons({ page_size: 50 }).then((res) => {
      setHackathonsList(res.items);
      if (searchParams.get('create_for')) {
        setNewTeamHackathon(searchParams.get('create_for') || '');
      }
    }).catch(() => {});
  }, []);

  const fetchTeams = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getTeams({
        hackathon_id: selectedHackathon,
        skill: skillFilter,
        recruitment_status: statusFilter,
        page: currentPage,
        page_size: 9,
      });
      setTeams(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err: any) {
      setError(err?.message || 'Could not load teams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [selectedHackathon, skillFilter, statusFilter, currentPage, studentProfile?.id]);

  const handleOpenCreateModal = () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    setCreateModalOpen(true);
  };

  const handleCreateTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamHackathon) {
      setCreateError('Please select a hackathon for your team.');
      return;
    }
    setCreating(true);
    setCreateError(null);

    const skillsArray = newTeamSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const created = await api.createTeam({
        name: newTeamName,
        hackathon_id: newTeamHackathon,
        max_team_size: Number(newTeamMax),
        description: newTeamDesc,
        required_skills: skillsArray,
      });
      setCreateModalOpen(false);
      navigate(`/teams/${created.id}`);
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create team.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header & Create Team CTA */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold image-background-copy tracking-tight">
              Find a Team
            </h1>
            <p className="text-xs sm:text-sm image-background-copy mt-1">
              Connect with open squads recruiting builders. See explainable rule-based skill alignment.
            </p>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-brand-500/20 transition-all self-start sm:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Team</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 mb-6 shadow-sm flex flex-col sm:flex-row gap-3 items-center">
          
          {/* Hackathon Select */}
          <div className="w-full sm:w-1/3">
            <select
              value={selectedHackathon}
              onChange={(e) => { setSelectedHackathon(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-medium text-slate-700 focus:border-brand-500"
            >
              <option value="">All Hackathons</option>
              {hackathonsList.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title}
                </option>
              ))}
            </select>
          </div>

          {/* Skill Filter */}
          <div className="w-full sm:w-1/3">
            <input
              type="text"
              value={skillFilter}
              onChange={(e) => { setSkillFilter(e.target.value); setCurrentPage(1); }}
              placeholder="Filter by needed skill (e.g. React, IoT, UI/UX)..."
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-700 focus:border-brand-500"
            />
          </div>

          {/* Status Select */}
          <div className="w-full sm:w-1/4">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-medium text-slate-700 focus:border-brand-500"
            >
              <option value="OPEN">Recruitment Open</option>
              <option value="FULL">Team Full</option>
              <option value="CLOSED">Recruitment Closed</option>
              <option value="All">All Teams</option>
            </select>
          </div>

          {(selectedHackathon || skillFilter || statusFilter !== 'OPEN') && (
            <button
              onClick={() => {
                setSelectedHackathon('');
                setSkillFilter('');
                setStatusFilter('OPEN');
                setCurrentPage(1);
              }}
              className="p-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl"
              title="Reset Filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Teams Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-rose-200">
            <p className="text-sm font-semibold text-rose-700 mb-2">{error}</p>
            <button
              onClick={fetchTeams}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
            >
              Retry
            </button>
          </div>
        ) : teams.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
            <Users className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No teams matching criteria found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Be the first to start a team for this hackathon or broaden your search filters.
            </p>
            <button
              onClick={handleOpenCreateModal}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Create Team Now
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teams.map((team) => (
                <TeamCard
                  key={team.id}
                  team={team}
                  onRequestJoin={() => navigate(`/teams/${team.id}`)}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <span className="text-xs text-slate-500">
                  Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({total} total teams)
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
      </div>

      {/* CREATE TEAM MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Create a New Team</h3>
                <p className="text-xs text-slate-500">You will become the team leader.</p>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 mb-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTeamSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Hackathon <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={newTeamHackathon}
                  onChange={(e) => setNewTeamHackathon(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5 font-medium"
                >
                  <option value="">Select a Hackathon...</option>
                  {hackathonsList.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title} ({h.max_team_size} max)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Team Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g. Code Catalysts, Neural Ninjas"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Maximum Team Size <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={2}
                  max={20}
                  value={newTeamMax}
                  onChange={(e) => setNewTeamMax(Number(e.target.value))}
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
                <span className="text-[11px] text-slate-400">
                  Ensure this adheres to the official hackathon limits.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Required Teammate Skills (Comma-separated)
                </label>
                <input
                  type="text"
                  value={newTeamSkills}
                  onChange={(e) => setNewTeamSkills(e.target.value)}
                  placeholder="e.g. React, IoT, Arduino, UI/UX"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
                <span className="text-[11px] text-slate-400">
                  Used by our explainable matcher to calculate match percentages for candidates.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Project Vision & Pitch Description
                </label>
                <textarea
                  rows={3}
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  placeholder="Describe what problem you plan to tackle and the kind of teammates you're looking for..."
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm disabled:opacity-50"
                >
                  {creating ? 'Creating Team...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
