import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowLeft,
  Send,
  Lock,
  Unlock,
  LogOut,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { Team, JoinRequest } from '../types';
import { api } from '../services/api';
import { SkillBadge } from '../components/SkillBadge';
import { useAuth } from '../context/AuthContext';

interface TeamDetailPageProps {
  onOpenAuth: () => void;
}

export const TeamDetailPage: React.FC<TeamDetailPageProps> = ({ onOpenAuth }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, studentProfile } = useAuth();

  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Apply Modal
  const [applyModalOpen, setApplyModalOpen] = useState<boolean>(false);
  const [applyMessage, setApplyMessage] = useState<string>('');
  const [submittingApply, setSubmittingApply] = useState<boolean>(false);

  // Leader Management state
  const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
  const [transferModalOpen, setTransferModalOpen] = useState<boolean>(false);
  const [selectedNewLeader, setSelectedNewLeader] = useState<string>('');

  const loadTeamData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTeamById(id);
      setTeam(data);

      // If current user is the leader, load incoming pending requests
      if (studentProfile?.id === data.leader_id) {
        const myAll = await api.getMyTeamsAndRequests();
        const pendingForThisTeam = myAll.received_requests.filter((r) => r.team_id === data.id);
        setIncomingRequests(pendingForThisTeam);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load team details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeamData();
  }, [id, studentProfile?.id]);

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    if (!team) return;
    setSubmittingApply(true);
    try {
      await api.sendJoinRequest(team.id, applyMessage);
      setApplyModalOpen(false);
      setActionMessage('Join request sent successfully to the team leader!');
      loadTeamData();
    } catch (err: any) {
      alert(err?.message || 'Failed to submit join request.');
    } finally {
      setSubmittingApply(false);
    }
  };

  const handleReviewRequest = async (requestId: string, decision: 'ACCEPTED' | 'REJECTED') => {
    try {
      await api.reviewJoinRequest(requestId, decision);
      setActionMessage(`Join request ${decision.toLowerCase()}!`);
      loadTeamData();
    } catch (err: any) {
      alert(err?.message || 'Failed to process request.');
    }
  };

  const handleToggleRecruitment = async () => {
    if (!team) return;
    try {
      if (team.recruitment_status === 'OPEN') {
        await api.closeTeamRecruitment(team.id);
      } else {
        await api.openTeamRecruitment(team.id);
      }
      loadTeamData();
    } catch (err: any) {
      alert(err?.message || 'Failed to update recruitment status.');
    }
  };

  const handleTransferLeadership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team || !selectedNewLeader) return;
    try {
      await api.transferLeadership(team.id, selectedNewLeader);
      setTransferModalOpen(false);
      setActionMessage('Leadership transferred successfully.');
      loadTeamData();
    } catch (err: any) {
      alert(err?.message || 'Failed to transfer leadership.');
    }
  };

  const handleLeaveTeam = async () => {
    if (!team) return;
    if (!window.confirm(`Are you sure you want to leave team '${team.name}'?`)) return;
    try {
      await api.leaveTeam(team.id);
      navigate('/find-team');
    } catch (err: any) {
      alert(err?.message || 'Failed to leave team.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="h-64 bg-slate-200 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Team Not Found</h2>
        <p className="text-xs text-slate-500 mb-4">{error || 'This squad does not exist.'}</p>
        <Link to="/find-team" className="text-xs font-bold text-brand-600 hover:underline">
          Return to Team Directory
        </Link>
      </div>
    );
  }

  const isLeader = studentProfile?.id === team.leader_id;
  const isMember = Boolean(team.user_membership_role);
  const isFull = team.current_size >= team.max_team_size;

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Back Link */}
        <Link
          to="/find-team"
          className="inline-flex items-center gap-1.5 text-xs font-semibold image-background-copy hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Team Discovery
        </Link>

        {actionMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>{actionMessage}</span>
            <button onClick={() => setActionMessage(null)} className="text-emerald-600 hover:text-emerald-800">
              ✕
            </button>
          </div>
        )}

        {/* Team Overview Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <Link
                to={`/hackathons/${team.hackathon_id}`}
                className="text-xs font-bold text-brand-600 hover:underline inline-flex items-center gap-1 mb-1.5"
              >
                <span>Target: {team.hackathon_title}</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {team.name}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Formed on {new Date(team.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>

            {/* Status & Capacity Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  team.recruitment_status === 'OPEN'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : team.recruitment_status === 'FULL'
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {team.recruitment_status === 'OPEN'
                  ? `${team.open_positions} ${team.open_positions === 1 ? 'Slot' : 'Slots'} Open`
                  : team.recruitment_status}
              </span>

              <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                {team.current_size} / {team.max_team_size} Members
              </span>
            </div>
          </div>

          {/* Description */}
          {team.description && (
            <div className="py-6 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Project Vision & Team Goals
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {team.description}
              </p>
            </div>
          )}

          {/* Skills Required */}
          {team.required_skills && team.required_skills.length > 0 && (
            <div className="py-6 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Desired Teammate Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {team.required_skills.map((skill) => (
                  <SkillBadge
                    key={skill}
                    skill={skill}
                    isMatched={!isLeader && !isMember && team.skill_match?.matching_skills?.some(
                      (s) => s.toLowerCase() === skill.toLowerCase()
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Skill Alignment Box for Visitor (Only when NOT a member or leader) */}
          {!isLeader && !isMember && team.skill_match && team.skill_match.status === 'CALCULATED' && (
            <div className="my-6 p-4 rounded-2xl bg-brand-50/60 border border-brand-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-brand-900">Your Calculated Skill Alignment</h4>
                <p className="text-xs text-brand-700 mt-0.5">{team.skill_match.explanation}</p>
              </div>
              <div className="text-xl font-extrabold text-brand-700">
                {team.skill_match.match_percentage}%
              </div>
            </div>
          )}

          {/* User Controls: Apply, Leave, or Leader Actions */}
          <div className="pt-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              {isLeader ? (
                <span className="text-xs font-bold text-slate-500">
                  You are the <strong>Team Leader</strong>
                </span>
              ) : isMember ? (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                  You are an active member
                </span>
              ) : team.user_has_pending_request ? (
                <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-lg border border-amber-200">
                  Your application is pending leader review
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {isLeader ? (
                <>
                  <button
                    onClick={handleToggleRecruitment}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {team.recruitment_status === 'OPEN' ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                        <span>Close Recruitment</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-slate-500" />
                        <span>Open Recruitment</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setTransferModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <span>Transfer Leadership</span>
                  </button>
                </>
              ) : isMember ? (
                <button
                  onClick={handleLeaveTeam}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Leave Team</span>
                </button>
              ) : team.recruitment_status === 'OPEN' && !isFull && !team.user_has_pending_request ? (
                <button
                  onClick={() => setApplyModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Request to Join Team</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Members Roster Section */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-600" />
              <span>Team Roster ({team.current_size}/{team.max_team_size})</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {team.members.map((member) => (
              <div
                key={member.id}
                className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        member.role === 'leader'
                          ? 'bg-brand-100 text-brand-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {member.role}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Joined {new Date(member.joined_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900">
                    {member.user?.full_name || 'Student Member'}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                    {member.user?.college || 'College Student'}
                  </p>

                  {/* Member skills */}
                  {member.user?.skills && member.user.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {member.user.skills.slice(0, 3).map((s) => (
                        <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Empty Slots */}
            {Array.from({ length: team.open_positions }).map((_, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center text-slate-400"
              >
                <Users className="w-6 h-6 mb-1 text-slate-300" />
                <span className="text-xs font-semibold text-slate-500">Open Slot #{team.current_size + idx + 1}</span>
                <span className="text-[10px] text-slate-400 mt-0.5">Accepting join requests</span>
              </div>
            ))}
          </div>
        </div>

        {/* LEADER ONLY: INCOMING JOIN REQUESTS */}
        {isLeader && incomingRequests.length > 0 && (
          <div className="bg-white rounded-3xl border border-brand-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900 mb-2">
              Pending Join Requests ({incomingRequests.length})
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Review applicants' skill sets and add them to your roster.
            </p>

            <div className="space-y-4">
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{req.applicant?.full_name}</span>
                      <span className="text-xs text-slate-500">• {req.applicant?.college}</span>
                    </div>

                    {req.message && (
                      <p className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                        "{req.message}"
                      </p>
                    )}

                    {/* Skill Match Breakdown */}
                    {req.skill_match && (
                      <div className="flex items-center gap-2 text-xs pt-1">
                        <span className="font-semibold text-slate-700">Skill Alignment:</span>
                        <span className="font-bold text-emerald-700">{req.skill_match.match_percentage}%</span>
                        <span className="text-slate-500 text-[11px]">({req.skill_match.explanation})</span>
                      </div>
                    )}
                  </div>

                  {/* Decision Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleReviewRequest(req.id, 'REJECTED')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => handleReviewRequest(req.id, 'ACCEPTED')}
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm"
                    >
                      Accept to Team
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* REQUEST TO JOIN MODAL */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Request to Join {team.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Introduce yourself and your skills to the team leader.
            </p>

            <form onSubmit={handleApplySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Introductory Message & Role Intent
                </label>
                <textarea
                  required
                  rows={4}
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value)}
                  placeholder="Hi! I have experience with React and FastAPI, and I'd love to contribute to the frontend and APIs..."
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApply}
                  className="px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm disabled:opacity-50"
                >
                  {submittingApply ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TRANSFER LEADERSHIP MODAL */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-1">Transfer Team Leadership</h3>
            <p className="text-xs text-slate-500 mb-4">
              Select an existing team member to pass leadership to.
            </p>

            <form onSubmit={handleTransferLeadership} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Member</label>
                <select
                  required
                  value={selectedNewLeader}
                  onChange={(e) => setSelectedNewLeader(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5 font-medium"
                >
                  <option value="">Choose a member...</option>
                  {team.members
                    .filter((m) => m.user_id !== team.leader_id)
                    .map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.user?.full_name || m.user_id} ({m.user?.college})
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedNewLeader}
                  className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl disabled:opacity-50"
                >
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
