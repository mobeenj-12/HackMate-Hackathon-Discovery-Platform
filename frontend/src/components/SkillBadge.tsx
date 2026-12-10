import React from 'react';

interface SkillBadgeProps {
  skill: string;
  isMatched?: boolean;
  isMissing?: boolean;
}

export const SkillBadge: React.FC<SkillBadgeProps> = ({ skill, isMatched, isMissing }) => {
  if (isMatched) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300">
        <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
        </svg>
        {skill}
      </span>
    );
  }

  if (isMissing) {
    return (
      <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
        {skill}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
      {skill}
    </span>
  );
};
