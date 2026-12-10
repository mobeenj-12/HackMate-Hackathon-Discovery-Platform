import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Trophy,
  Users,
  Bookmark,
  ExternalLink,
  Clock,
  ArrowRight,
  AlertTriangle,
  AlertCircle
} from 'lucide-react';
import { Hackathon } from '../types';
import { StatusBadge } from './StatusBadge';
import { SourceBadge } from './SourceBadge';
import { SkillBadge } from './SkillBadge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface HackathonCardProps {
  hackathon: Hackathon;
  onSaveToggle?: (id: string, isSaved: boolean) => void;
  onAuthRequired?: () => void;
}

export const HackathonCard: React.FC<HackathonCardProps> = ({
  hackathon,
  onSaveToggle,
  onAuthRequired
}) => {
  const { isAuthenticated } = useAuth();
  const [isSaved, setIsSaved] = useState<boolean>(Boolean(hackathon.is_saved));
  const [saving, setSaving] = useState<boolean>(false);

  const handleSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      onAuthRequired?.();
      return;
    }

    setSaving(true);
    const targetState = !isSaved;
    setIsSaved(targetState);

    try {
      if (targetState) {
        await api.saveHackathon(hackathon.id);
      } else {
        await api.removeSavedHackathon(hackathon.id);
      }
      onSaveToggle?.(hackathon.id, targetState);
    } catch (err) {
      setIsSaved(!targetState); // Revert on failure
      console.error('Error saving hackathon:', err);
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'Not specified';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (_) {
      return dateStr;
    }
  };

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/90 hover:border-brand-300 hover:shadow-xl hover:shadow-brand-500/5 transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <div>
        {/* Header & Badges */}
        <div className="p-5 pb-3">
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={hackathon.status} label={hackathon.status_label} size="sm" />
              <SourceBadge label={hackathon.source_label} />
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {hackathon.mode}
              </span>
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveClick}
              disabled={saving}
              title={isSaved ? "Remove from Saved" : "Save Hackathon"}
              aria-label={isSaved ? "Remove from Saved" : "Save Hackathon"}
              className={`p-2 rounded-xl transition-all ${
                isSaved
                  ? 'bg-brand-50 text-brand-600 hover:bg-brand-100'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-brand-600' : ''}`} />
            </button>
          </div>

          {/* Organizer */}
          <p className="text-xs font-semibold text-brand-600 mb-1 line-clamp-1">
            {hackathon.organizer}
          </p>

          {/* Title */}
          <Link to={`/hackathons/${hackathon.id}`}>
            <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2 leading-snug">
              {hackathon.title}
            </h3>
          </Link>

          {/* Description */}
          <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
            {hackathon.description}
          </p>

          {/* Automated Community Safety & Phishing Warning Banner */}
          {hackathon.is_quarantined ? (
            <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Quarantined: Multiple students reported this link as suspicious.</span>
            </div>
          ) : hackathon.is_suspicious ? (
            <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Community Flagged: Under review by community safety.</span>
            </div>
          ) : null}
        </div>

        {/* Key Attributes Grid */}
        <div className="px-5 py-3 bg-slate-50/70 border-y border-slate-100 grid grid-cols-2 gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              Deadline: <strong>{formatDate(hackathon.registration_deadline)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 truncate">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              Starts: <strong>{formatDate(hackathon.event_start)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 truncate">
            <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate font-semibold text-slate-800">
              {hackathon.prize_pool || 'Prize Not Specified'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {hackathon.mode === 'Online'
                ? 'Online Global'
                : [hackathon.city, hackathon.state].filter(Boolean).join(', ') || 'In-Person'}
            </span>
          </div>
        </div>

        {/* Skills Tag Cloud */}
        {hackathon.required_skills && hackathon.required_skills.length > 0 && (
          <div className="px-5 pt-3 pb-1 flex flex-wrap gap-1.5">
            {hackathon.required_skills.slice(0, 3).map((skill) => (
              <SkillBadge key={skill} skill={skill} />
            ))}
            {hackathon.required_skills.length > 3 && (
              <span className="text-[11px] text-slate-400 self-center">
                +{hackathon.required_skills.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-5 pt-3 border-t border-slate-100 flex flex-col gap-3 mt-3">
        {/* Open teams badge */}
        <Link
          to={`/find-team?hackathon_id=${hackathon.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          <Users className="w-3.5 h-3.5" />
          <span>{hackathon.open_teams_count} {hackathon.open_teams_count === 1 ? 'team' : 'teams'} recruiting</span>
        </Link>

        <div className="flex items-center justify-between gap-2">
          {/* View Details CTA */}
          <Link
            to={`/hackathons/${hackathon.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-all"
          >
            <span>Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {/* Register or View Page — external redirect to official_url */}
          {hackathon.is_quarantined ? (
            <span
              title="This link was automatically quarantined due to multiple community safety reports."
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-3.5 py-1.5 rounded-lg cursor-not-allowed"
            >
              <span>Quarantined</span>
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
          ) : hackathon.status === 'ENDED' || hackathon.status === 'REGISTRATION CLOSED' ? (
            <a
              href={hackathon.official_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                if (hackathon.is_suspicious) {
                  if (!window.confirm("Caution: This link was flagged by community members. Destination: " + hackathon.official_url + "\nDo you wish to proceed?")) {
                    e.preventDefault();
                  }
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-3.5 py-1.5 rounded-lg transition-all"
            >
              <span>{hackathon.status === 'ENDED' ? 'Ended' : 'Closed'}</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          ) : (
            <a
              href={hackathon.official_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                if (hackathon.is_suspicious) {
                  if (!window.confirm("Caution: This link was flagged by community members. Destination: " + hackathon.official_url + "\nDo you wish to proceed?")) {
                    e.preventDefault();
                  }
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 px-3.5 py-1.5 rounded-lg shadow-sm shadow-brand-500/20 transition-all"
            >
              <span>Register</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
