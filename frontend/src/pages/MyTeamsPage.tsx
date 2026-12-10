import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Sparkles,
  Inbox,
  Send
} from 'lucide-react';
import { Team } from '../types';
import { api } from '../services/api';
import { TeamCard } from '../components/TeamCard';
import { useAuth } from '../context/AuthContext';

interface MyTeamsPageProps {
  onOpenAuth: () => void;
}

export const MyTeamsPage: React.FC<MyTeamsPageProps> = ({ onOpenAuth }) => {
  const { isAuthenticated, studentProfile } = useAuth();

  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'teams' | 'received' | 'sent'>('teams');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadData = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await api.getMyTeamsAndRequests();
      setMyTeams(data.teams);
      setSentRequests(data.sent_requests);
      setReceivedRequests(data.received_requests);
    } catch (err: any) {
      console.error('Error loading my teams data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAuthenticated, studentProfile?.id]);

  const handleReview = async (requestId: string, status: 'ACCEPTED' | 'REJECTED') => {
    try {
      await api.reviewJoinRequest(requestId, status);
      setActionMsg(`Request ${status.toLowerCase()}!`);
      loadData();
    } catch (err: any) {
      alert(err?.message || 'Failed to review request.');
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (!window.confirm('Cancel this pending join request?')) return;
    try {
      await api.cancelJoinRequest(requestId);
      setActionMsg('Join request cancelled.');
      loadData();
    } catch (err: any) {
      alert(err?.message || 'Failed to cancel request.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <Users className="w-12 h-12 text-brand-600 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Student Authentication Required</h2>
        <p className="text-xs text-slate-500 mb-6">
          Sign in or test with a student persona to manage your squads and join applications.
        </p>
        <button
          onClick={onOpenAuth}
          className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md"
        >
          Student Login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold image-background-copy tracking-tight">
              My Teams & Applications
            </h1>
            <p className="text-xs sm:text-sm image-background-copy mt-1">
              Manage the squads you lead, active memberships, and incoming join applications.
            </p>
          </div>

          <Link
            to="/find-team"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Discover Teams</span>
          </Link>
        </div>

        {actionMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>{actionMsg}</span>
            <button onClick={() => setActionMsg(null)}>✕</button>
          </div>
        )}

        {/* Tab Controls */}
        <div className="flex border-b border-slate-200 gap-6">
          <button
            onClick={() => setActiveTab('teams')}
            className={`pb-3 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'teams'
                ? 'border-brand-600 image-background-copy'
                : 'border-transparent image-background-copy hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Active Squads ({myTeams.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('received')}
            className={`pb-3 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'received'
                ? 'border-brand-600 image-background-copy'
                : 'border-transparent image-background-copy hover:text-white'
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>Incoming Applications ({receivedRequests.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('sent')}
            className={`pb-3 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'sent'
                ? 'border-brand-600 image-background-copy'
                : 'border-transparent image-background-copy hover:text-white'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>My Sent Requests ({sentRequests.length})</span>
          </button>
        </div>

        {/* TAB 1: ACTIVE TEAMS */}
        {activeTab === 'teams' && (
          <div>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : myTeams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myTeams.map((team) => (
                  <TeamCard key={team.id} team={team} />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
                <Users className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-sm font-bold text-slate-700">You are not in any teams yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Discover open teams recruiting for your skills, or create your own squad for any hackathon.
                </p>
                <Link
                  to="/find-team"
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
                >
                  Find a Team
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INCOMING REQUESTS FOR LED TEAMS */}
        {activeTab === 'received' && (
          <div className="space-y-4">
            {receivedRequests.length > 0 ? (
              receivedRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                        Team: {req.team_name}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {req.applicant?.full_name}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      {req.applicant?.college} • {req.applicant?.academic_year}
                    </p>

                    {req.message && (
                      <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 italic">
                        "{req.message}"
                      </p>
                    )}

                    {req.skill_match && (
                      <div className="flex items-center gap-2 text-xs pt-1">
                        <span className="font-semibold text-slate-700">Skill Alignment:</span>
                        <span className="font-bold text-emerald-700">
                          {req.skill_match.match_percentage}%
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ({req.skill_match.explanation})
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleReview(req.id, 'REJECTED')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => handleReview(req.id, 'ACCEPTED')}
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm"
                    >
                      Accept Application
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">No pending join requests to review</p>
                <p className="text-xs text-slate-500 mt-1">
                  When students apply to teams you lead, their requests will appear here.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SENT REQUESTS */}
        {activeTab === 'sent' && (
          <div className="space-y-4">
            {sentRequests.length > 0 ? (
              sentRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{req.team_name}</span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          req.status === 'ACCEPTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : req.status === 'CANCELLED'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Hackathon: <strong>{req.hackathon_title}</strong> • Applied{' '}
                      {new Date(req.created_at).toLocaleDateString()}
                    </p>

                    {req.message && (
                      <p className="text-xs text-slate-600 italic">"{req.message}"</p>
                    )}
                  </div>

                  {req.status === 'PENDING' && (
                    <button
                      onClick={() => handleCancelRequest(req.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 hover:bg-slate-100"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                <Send className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">No sent applications</p>
                <p className="text-xs text-slate-500 mt-1">
                  You haven't requested to join any teams yet.
                </p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
