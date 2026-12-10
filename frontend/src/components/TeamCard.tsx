import React from 'react';
import { Link } from 'react-router-dom';
import { Users, User, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { Team } from '../types';
import { SkillBadge } from './SkillBadge';

interface TeamCardProps {
  team: Team;
  onRequestJoin?: (team: Team) => void;
}

export const TeamCard: React.FC<TeamCardProps> = ({ team, onRequestJoin }) => {
  const isFull = team.current_size >= team.max_team_size;
  const matchInfo = team.skill_match;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-brand-300 hover:shadow-xl hover:shadow-brand-500/5 transition-all p-5 flex flex-col justify-between">
      <div>
        {/* Top Header: Hackathon Name & Recruitment Status */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <span className="text-xs font-semibold text-brand-600 truncate max-w-[200px]" title={team.hackathon_title || ''}>
            {team.hackathon_title || 'Hackathon Team'}
          </span>

          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              team.recruitment_status === 'OPEN'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : team.recruitment_status === 'FULL'
                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            {team.recruitment_status === 'OPEN'
              ? `${team.open_positions} ${team.open_positions === 1 ? 'Slot' : 'Slots'} Open`
              : team.recruitment_status}
          </span>
        </div>

        {/* Team Name */}
        <Link to={`/teams/${team.id}`}>
          <h3 className="text-base font-bold text-slate-900 hover:text-brand-600 transition-colors">
            {team.name}
          </h3>
        </Link>

        {/* Leader Info */}
        <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
          <div className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
            {team.leader?.full_name ? team.leader.full_name[0] : 'L'}
          </div>
          <span className="font-medium text-slate-700">{team.leader?.full_name || 'Team Leader'}</span>
          <span>•</span>
          <span className="truncate">{team.leader?.college || 'College Student'}</span>
        </div>

        {/* Description */}
        {team.description && (
          <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
            {team.description}
          </p>
        )}

        {/* Capacity Bar */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex justify-between items-center text-xs text-slate-600 mb-1.5 font-medium">
            <span>Roster</span>
            <span>
              <strong>{team.current_size}</strong> / {team.max_team_size} members
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all duration-500 ${
                isFull ? 'bg-amber-500' : 'bg-brand-600'
              }`}
              style={{ width: `${Math.min(100, (team.current_size / team.max_team_size) * 100)}%` }}
            />
          </div>
        </div>

        {/* Explainable Skill Match or Squad Status */}
        {team.user_membership_role ? (
          <div className="mt-3.5 p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-950 flex items-center gap-1">
                Squad Status:
              </span>
              <span className="font-bold px-2 py-0.5 rounded text-[11px] bg-white text-indigo-700 border border-indigo-200 uppercase tracking-wide">
                You are a {team.user_membership_role}
              </span>
            </div>
            <p className="text-[11px] text-indigo-800/90 mt-1">
              {team.open_positions > 0
                ? `Actively recruiting ${team.open_positions} teammate${team.open_positions > 1 ? 's' : ''} with the desired skills below.`
                : 'Your squad roster is currently full.'}
            </p>
          </div>
        ) : matchInfo && matchInfo.status === 'CALCULATED' ? (
          <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                Your Skill Alignment:
              </span>
              <span
                className={`font-bold px-2 py-0.5 rounded text-xs ${
                  (matchInfo.match_percentage || 0) >= 60
                    ? 'bg-emerald-100 text-emerald-800'
                    : (matchInfo.match_percentage || 0) > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {matchInfo.match_percentage}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">{matchInfo.explanation}</p>
          </div>
        ) : null}

        {/* Required Skills Cloud */}
        {team.required_skills && team.required_skills.length > 0 && (
          <div className="mt-3">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Looking for:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {team.required_skills.map((skill) => {
                const isMatched = !team.user_membership_role && matchInfo?.matching_skills?.some(
                  (s) => s.toLowerCase() === skill.toLowerCase()
                );
                const isMissing = !team.user_membership_role && matchInfo?.missing_skills?.some(
                  (s) => s.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <SkillBadge
                    key={skill}
                    skill={skill}
                    isMatched={isMatched}
                    isMissing={isMissing}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        {team.user_membership_role ? (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            You are a {team.user_membership_role}
          </span>
        ) : team.user_has_pending_request ? (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
            Join Request Pending
          </span>
        ) : team.recruitment_status === 'OPEN' && !isFull ? (
          <button
            onClick={() => onRequestJoin?.(team)}
            className="text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 px-3 py-1.5 rounded-lg shadow-sm transition-all"
          >
            Request to Join
          </button>
        ) : (
          <span className="text-xs text-slate-400 font-medium">Recruitment closed</span>
        )}

        <Link
          to={`/teams/${team.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-brand-600 transition-colors"
        >
          <span>View Team</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
