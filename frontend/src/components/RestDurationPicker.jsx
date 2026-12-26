import React from 'react';

const REST_DURATION_OPTIONS = Array.from({ length: 61 }, (_, index) => index * 5);

export const formatRestDuration = (seconds) => {
  if (seconds === 0) return 'Desativado';
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (minutes === 0) return `${remainder}s`;
  if (remainder === 0) return `${minutes}min`;
  return `${minutes}min ${remainder}s`;
};

const RestDurationPicker = ({ value, onChange, disabled = false, className = '', id, ariaLabel }) => {
  const normalizedValue = Math.max(0, Math.min(300, Math.round((Number(value) || 0) / 5) * 5));

  return (
    <select
      id={id}
      value={normalizedValue}
      disabled={disabled}
      aria-label={ariaLabel || 'Tempo de descanso'}
      onChange={event => onChange(Number(event.target.value))}
      className={`h-11 w-full appearance-none rounded-xl border border-white/10 bg-[#0d0f13] px-3 text-sm text-white outline-none transition focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {REST_DURATION_OPTIONS.map(seconds => (
        <option key={seconds} value={seconds} className="bg-[#111319] text-white">
          {formatRestDuration(seconds)}
        </option>
      ))}
    </select>
  );
};

export default RestDurationPicker;
