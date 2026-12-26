import React from 'react';
import { CalendarDays } from 'lucide-react';

const toInputDate = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const DateScrollPicker = ({ value, onChange, label = 'Data', disabled = false }) => {
  const today = toInputDate(new Date());

  return (
    <div className="flex items-center justify-between gap-3">
      <label className="flex min-w-0 items-center gap-2 text-sm font-medium text-gray-300">
        <CalendarDays size={17} className="shrink-0 text-blue-400" />
        <span className="truncate">{label}</span>
      </label>
      <input
        type="date"
        value={toInputDate(value)}
        max={today}
        disabled={disabled}
        onChange={event => {
          if (event.target.value) onChange(new Date(`${event.target.value}T12:00:00`));
        }}
        aria-label={label}
        className="h-10 min-w-0 rounded-xl border border-white/10 bg-[#0d0f13] px-3 text-sm text-white outline-none focus:border-blue-500 disabled:cursor-default disabled:opacity-80 [color-scheme:dark]"
      />
    </div>
  );
};

export default DateScrollPicker;
