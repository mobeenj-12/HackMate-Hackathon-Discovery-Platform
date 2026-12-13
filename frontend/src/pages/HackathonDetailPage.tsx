import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Users,
  Bookmark,
  Share2,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  PlusCircle,
  ArrowLeft,
  Check,
  Trash2
} from 'lucide-react';
import { Hackathon, Team } from '../types';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { SourceBadge } from '../components/SourceBadge';
import { SkillBadge } from '../components/SkillBadge';
import { TeamCard } from '../components/TeamCard';
import { useAuth } from '../context/AuthContext';

interface HackathonDetailPageProps {
  onOpenAuth: () => void;
}

export const HackathonDetailPage: React.FC<HackathonDetailPageProps> = ({ onOpenAuth }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Report Modal State
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>('Broken Link');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportSuccess, setReportSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [hackData, teamsData] = await Promise.all([
          api.getHackathonById(id),
          api.getTeams({ hackathon_id: id, recruitment_status: 'OPEN' }),
        ]);
        setHackathon(hackData);
        setIsSaved(Boolean(hackData.is_saved));
        setTeams(teamsData.items);
      } catch (err: any) {
        setError(err?.message || 'Could not load hackathon details.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  // Auto-refresh every 60 seconds for real-time status updates
  useEffect(() => {
    if (!id) return;
    const refreshData = async () => {
      try {
        const [hackData, teamsData] = await Promise.all([
          api.getHackathonById(id),
          api.getTeams({ hackathon_id: id, recruitment_status: 'OPEN' }),
        ]);
        setHackathon(hackData);
        setIsSaved(Boolean(hackData.is_saved));
        setTeams(teamsData.items);
      } catch (err) {
        console.error('Error refreshing hackathon detail:', err);
      }
    };
    const interval = setInterval(refreshData, 60_000);
    return () => clearInterval(interval);
  }, [id]);

  const handleSaveToggle = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    if (!hackathon) return;
    const target = !isSaved;
    setIsSaved(target);
    try {
      if (target) {
        await api.saveHackathon(hackathon.id);
      } else {
        await api.removeSavedHackathon(hackathon.id);
      }
    } catch (_) {
      setIsSaved(!target);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDelete = async () => {
    if (!hackathon || deleting) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteHackathon(hackathon.id);
      setDeleteModalOpen(false);
      navigate('/hackathons', {
        replace: true,
        state: { deletionSuccess: true },
      });
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete the hackathon. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hackathon) return;
    try {
      await api.reportHackathon(hackathon.id, {
        reason: reportReason,
        details: reportDetails,
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportModalOpen(false);
        setReportSuccess(false);
        setReportDetails('');
      }, 2000);
    } catch (err: any) {
      alert(err?.message || 'Failed to submit issue report.');
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'Not specified';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (_) {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-64 bg-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !hackathon) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Hackathon Not Found</h2>
        <p className="text-sm text-slate-500 mb-6">{error || 'This event listing does not exist.'}</p>
        <Link
          to="/hackathons"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Back Link */}
        <Link
          to="/hackathons"
          className="inline-flex items-center gap-1.5 text-xs font-semibold image-background-copy hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Hackathon Directory
        </Link>

        {/* Hero Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={hackathon.status} label={hackathon.status_label} />
                <SourceBadge label={hackathon.source_label} />
                <span className="text-xs font-medium px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                  {hackathon.mode} Mode
                </span>
                <span className="text-xs font-medium px-2.5 py-1 rounded bg-brand-50 text-brand-700 border border-brand-100">
                  {hackathon.category}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                {hackathon.title}
              </h1>

              <p className="text-sm font-semibold text-brand-600">
                Organized by {hackathon.organizer}
              </p>
            </div>

            {/* Actions: Save, Share, Official Registration */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handleSaveToggle}
                className={`p-3 rounded-xl border transition-all flex items-center gap-2 text-xs font-bold ${
                  isSaved
                    ? 'bg-brand-50 border-brand-300 text-brand-600'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-brand-600' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                onClick={handleShare}
                className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-all flex items-center gap-2 text-xs font-bold"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                <span>{copied ? 'Link Copied!' : 'Share'}</span>
              </button>

              {hackathon.is_owner && (
                <button
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteModalOpen(true);
                  }}
                  className="p-3 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 transition-all flex items-center gap-2 text-xs font-bold"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )}

              {/* Official Registration CTA Redirect */}
              {hackathon.is_quarantined ? (
                <div
                  title="This link was automatically quarantined due to multiple community safety reports."
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-sm cursor-not-allowed"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Link Quarantined by Community Safety</span>
                </div>
              ) : hackathon.status === 'ENDED' || hackathon.status === 'REGISTRATION CLOSED' ? (
                <a
                  href={hackathon.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (hackathon.is_suspicious) {
                      if (!window.confirm("Caution: This link was flagged by community members as suspicious or inaccurate.\nDestination: " + hackathon.official_url + "\nDo you wish to proceed?")) {
                        e.preventDefault();
                      }
                    }
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all border border-slate-200"
                >
                  <span>View Official Portal ({hackathon.status === 'ENDED' ? 'Ended' : 'Closed'})</span>
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                </a>
              ) : (
                <a
                  href={hackathon.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (hackathon.is_suspicious) {
                      if (!window.confirm("Caution: This link was flagged by community members as suspicious or inaccurate.\nDestination: " + hackathon.official_url + "\nDo you wish to proceed?")) {
                        e.preventDefault();
                      }
                    }
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all"
                >
                  <span>Register on Official Site</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Automated Community Warning Banner */}
          {hackathon.is_quarantined ? (
            <div className="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-rose-900">Link Automatically Quarantined</h4>
                <p className="text-xs text-rose-700 mt-1">
                  Multiple students have reported this registration link as broken, deceptive, or suspicious ({hackathon.report_count} reports). For student safety, direct external redirects are disabled pending administrator review.
                </p>
              </div>
            </div>
          ) : hackathon.is_suspicious ? (
            <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-amber-900">Community Safety Alert: Under Review</h4>
                <p className="text-xs text-amber-800 mt-1">
                  A student reported this hackathon's information or link ({hackathon.report_count} report). Please inspect the destination domain carefully before entering credentials.
                </p>
              </div>
            </div>
          ) : null}

          {/* Quick Specs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Registration Deadline
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {formatDate(hackathon.registration_deadline)}
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Event Timeline
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {formatDate(hackathon.event_start)}
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Prize Pool
              </span>
              <p className="text-sm font-bold text-amber-600 mt-1">
                {hackathon.prize_pool || 'Not specified'}
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Team Size Rules
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {hackathon.min_team_size === hackathon.max_team_size
                  ? `Exactly ${hackathon.max_team_size} members`
                  : `${hackathon.min_team_size} – ${hackathon.max_team_size} members`}
              </p>
            </div>
          </div>

          {/* Description & Eligibility */}
          <div className="py-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-2">About the Hackathon</h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {hackathon.description}
              </p>
            </div>

            {hackathon.eligibility && (
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-2">Eligibility Criteria</h3>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {hackathon.eligibility}
                </p>
              </div>
            )}

            {/* Required Skills */}
            {hackathon.required_skills && hackathon.required_skills.length > 0 && (
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-2">Recommended Tech Stack & Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {hackathon.required_skills.map((skill) => (
                    <SkillBadge key={skill} skill={skill} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Source Attribution & Data Freshness */}
          <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-slate-500 gap-2">
            <div>
              Source: <strong>{hackathon.source_name}</strong> • Status Engine:{' '}
              <span className="text-slate-700">Asia/Kolkata (IST)</span>
            </div>
            <button
              onClick={() => setReportModalOpen(true)}
              className="text-slate-400 hover:text-rose-600 flex items-center gap-1 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Report broken link or inaccurate info
            </button>
          </div>
        </div>

        {/* SECTION: TEAMS FOR THIS HACKATHON */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Teams Recruiting for this Hackathon
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Looking for teammates or need a squad to join? Connect directly with student builders.
              </p>
            </div>

            <Link
              to={`/find-team?create_for=${hackathon.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold hover:bg-brand-100 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              Create Team for This Hackathon
            </Link>
          </div>

          {teams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teams.map((t) => (
                <TeamCard
                  key={t.id}
                  team={t}
                  onRequestJoin={() => navigate(`/teams/${t.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl p-6">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">No open teams recruiting right now</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                Be the first to start a team for {hackathon.title} and recruit students matching your needed skills.
              </p>
              <Link
                to={`/find-team?create_for=${hackathon.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
              >
                <PlusCircle className="w-4 h-4" />
                Create Team Now
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* REPORT ISSUE MODAL */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-1">Report Listing Issue</h3>
            <p className="text-xs text-slate-500 mb-4">
              Help us maintain honest and accurate records. What seems incorrect?
            </p>

            {reportSuccess ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-medium text-center">
                Thank you! Your report has been submitted.
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Category</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2 font-medium"
                  >
                    <option value="Broken Link">Broken or Unreachable Official Link</option>
                    <option value="Inaccurate Information">Inaccurate Dates or Prize Information</option>
                    <option value="Duplicate Listing">Duplicate Listing</option>
                    <option value="Expired Event">Event Has Already Ended</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Details (Optional)</label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide corrected URL or details..."
                    className="w-full text-xs rounded-xl border border-slate-300 p-2"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-hackathon-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 id="delete-hackathon-title" className="text-base font-bold text-slate-900">
                Delete this hackathon?
              </h3>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              Are you sure you want to delete this hackathon? This action cannot be undone.
            </p>

            {deleteError && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
