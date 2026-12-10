import React from 'react';

interface SourceBadgeProps {
  label: string;
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({ label }) => {
  let style = 'bg-slate-100 text-slate-700 border-slate-200';

  if (label === 'Source Listed') {
    style = 'bg-blue-50 text-blue-700 border-blue-200/80';
  } else if (label === 'Community Submitted') {
    style = 'bg-purple-50 text-purple-700 border-purple-200/80';
  } else if (label === 'Manually Seeded Development Record') {
    style = 'bg-amber-50 text-amber-800 border-amber-200/80';
  } else if (label === 'Link Check Failed') {
    style = 'bg-rose-50 text-rose-700 border-rose-200/80';
  }

  return (
    <span className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded border ${style}`}>
      {label}
    </span>
  );
};
