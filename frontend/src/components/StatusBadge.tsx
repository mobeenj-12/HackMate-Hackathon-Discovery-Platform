import React from 'react';
import { HackathonStatus } from '../types';

interface StatusBadgeProps {
  status: HackathonStatus;
  label?: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, size = 'md' }) => {
  const displayLabel = label || status;
  const isSm = size === 'sm';
  const sizeClasses = isSm ? 'text-xs px-2 py-0.5' : 'text-xs font-semibold px-2.5 py-1';

  switch (status) {
    case 'REGISTRATION OPEN':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          {displayLabel}
        </span>
      );

    case 'UPCOMING':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          {displayLabel}
        </span>
      );

    case 'LIVE':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 ${sizeClasses}`}>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-600"></span>
          </span>
          {displayLabel}
        </span>
      );

    case 'REGISTRATION CLOSED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          {displayLabel}
        </span>
      );

    case 'ENDED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          {displayLabel}
        </span>
      );

    case 'UNAVAILABLE':
    default:
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full bg-gray-100 text-gray-500 border border-gray-200 ${sizeClasses}`}>
          {displayLabel || 'Status Unavailable'}
        </span>
      );
  }
};
