import React from 'react';
import { Trophy } from 'lucide-react';
import { RECORD_LABELS } from '../utils/workoutRecords';

const RecordBadges = ({ records = [], compact = false }) => {
  const types = [...new Set(records.map(record => record.type))];
  if (!types.length) return null;
  return <span className="inline-flex flex-wrap items-center gap-1.5">
    {types.map(type => <span key={type} title={RECORD_LABELS[type]}
      className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-300">
      <Trophy size={13} className="shrink-0" />
      {!compact && RECORD_LABELS[type]}
      {compact && <span className="sr-only">{RECORD_LABELS[type]}</span>}
    </span>)}
  </span>;
};

export default RecordBadges;
