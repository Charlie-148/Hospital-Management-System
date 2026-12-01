import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Sparkles } from 'lucide-react';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const parseLocalDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  const parts = dateStr.trim().split('-');
  if (parts.length !== 3) return new Date();
  const [y, m, d] = parts.map(Number);
  return new Date(y, m - 1, d);
};

export const formatLocalDateKey = (d) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const AppointmentCalendar = ({
  selectedDate,
  onSelectDate,
  minDate,
  availableCount,
  isLoadingSlots = false,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatLocalDateKey(today), [today]);
  const activeMinKey = minDate || todayKey;

  // Track the currently displayed month/year
  const [viewDate, setViewDate] = useState(() => {
    return selectedDate ? parseLocalDate(selectedDate) : new Date();
  });

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  // Quick Preset Handlers
  const setQuickDate = (offsetDays) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    const key = formatLocalDateKey(target);
    setViewDate(new Date(target.getFullYear(), target.getMonth(), 1));
    onSelectDate?.(key);
  };

  // Month navigation guards
  const minMonthDate = parseLocalDate(activeMinKey);
  const isPrevMonthDisabled =
    viewYear < minMonthDate.getFullYear() ||
    (viewYear === minMonthDate.getFullYear() && viewMonth <= minMonthDate.getMonth());

  const handlePrevMonth = () => {
    if (isPrevMonthDisabled) return;
    setViewDate(new Date(viewYear, viewMonth - 1, 1));
  };

  const handleNextMonth = () => {
    // Restrict max browsing to 3 months forward
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    if (viewYear > maxDate.getFullYear() || (viewYear === maxDate.getFullYear() && viewMonth >= maxDate.getMonth())) {
      return;
    }
    setViewDate(new Date(viewYear, viewMonth + 1, 1));
  };

  // Generate day matrix for the calendar month
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    // Preceding month trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      cells.push({
        dayNumber: d,
        isCurrentMonth: false,
        dateKey: formatLocalDateKey(new Date(viewYear, viewMonth - 1, d)),
        isPast: true,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = formatLocalDateKey(new Date(viewYear, viewMonth, d));
      const isPast = dateKey < activeMinKey;
      const isToday = dateKey === todayKey;
      const isSelected = dateKey === selectedDate;

      cells.push({
        dayNumber: d,
        isCurrentMonth: true,
        dateKey,
        isPast,
        isToday,
        isSelected,
      });
    }

    // Trailing month leading days to complete week rows (multiples of 7)
    const remaining = 7 - (cells.length % 7);
    if (remaining < 7) {
      for (let d = 1; d <= remaining; d++) {
        cells.push({
          dayNumber: d,
          isCurrentMonth: false,
          dateKey: formatLocalDateKey(new Date(viewYear, viewMonth + 1, d)),
          isPast: false,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth, activeMinKey, todayKey, selectedDate]);

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* Quick Date Presets */}
      <div className="p-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center gap-1.5 overflow-x-auto text-xs">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 flex items-center">
          <Sparkles className="w-3 h-3 mr-1 text-sky-500" /> Quick:
        </span>
        <button
          type="button"
          onClick={() => setQuickDate(0)}
          className={`px-2.5 py-1 rounded-md font-semibold transition-colors flex-shrink-0 ${
            selectedDate === todayKey
              ? 'bg-sky-600 text-white shadow-2xs'
              : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200'
          }`}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setQuickDate(1)}
          className={`px-2.5 py-1 rounded-md font-semibold transition-colors flex-shrink-0 ${
            selectedDate === formatLocalDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1))
              ? 'bg-sky-600 text-white shadow-2xs'
              : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200'
          }`}
        >
          Tomorrow
        </button>
        <button
          type="button"
          onClick={() => setQuickDate(2)}
          className={`px-2.5 py-1 rounded-md font-semibold transition-colors flex-shrink-0 ${
            selectedDate === formatLocalDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2))
              ? 'bg-sky-600 text-white shadow-2xs'
              : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200'
          }`}
        >
          In 2 Days
        </button>
        <button
          type="button"
          onClick={() => setQuickDate(7)}
          className={`px-2.5 py-1 rounded-md font-semibold transition-colors flex-shrink-0 ${
            selectedDate === formatLocalDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7))
              ? 'bg-sky-600 text-white shadow-2xs'
              : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200'
          }`}
        >
          +7 Days
        </button>
      </div>

      {/* Month & Navigation Header */}
      <div className="px-3 py-2.5 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center space-x-1.5">
          <CalendarIcon className="w-4 h-4 text-sky-600" />
          <h4 className="text-xs sm:text-sm font-bold text-slate-800">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h4>
        </div>

        <div className="flex items-center space-x-1">
          <button
            type="button"
            disabled={isPrevMonthDisabled}
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed text-slate-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="p-1 rounded hover:bg-slate-100 text-slate-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Grid Header */}
      <div className="grid grid-cols-7 text-center border-b border-slate-100 bg-slate-50/50 py-1.5">
        {WEEKDAYS.map((w, idx) => (
          <div
            key={w}
            className={`text-[11px] font-bold ${
              idx === 0 || idx === 6 ? 'text-amber-600' : 'text-slate-500'
            }`}
          >
            {w}
          </div>
        ))}
      </div>

      {/* Calendar Day Grid */}
      <div className="p-2 grid grid-cols-7 gap-1 text-center">
        {calendarCells.map((cell, idx) => {
          if (!cell.isCurrentMonth) {
            return (
              <div
                key={`pad-${idx}`}
                className="h-8 flex items-center justify-center text-xs text-slate-300 select-none"
              >
                {cell.dayNumber}
              </div>
            );
          }

          if (cell.isPast) {
            return (
              <div
                key={cell.dateKey}
                title="Date has passed"
                className="h-8 flex items-center justify-center text-xs text-slate-300 cursor-not-allowed line-through select-none"
              >
                {cell.dayNumber}
              </div>
            );
          }

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate?.(cell.dateKey)}
              aria-label={`Select ${cell.dateKey}`}
              className={`h-8 w-full rounded-lg text-xs font-semibold flex items-center justify-center relative transition-all duration-150 ${
                cell.isSelected
                  ? 'bg-sky-600 text-white font-bold shadow-xs scale-105 z-10'
                  : cell.isToday
                  ? 'border-2 border-sky-500 text-sky-700 bg-sky-50/60 font-bold hover:bg-sky-100'
                  : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              <span>{cell.dayNumber}</span>
              {cell.isToday && !cell.isSelected && (
                <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-sky-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Summary & Availability Pill */}
      <div className="px-3 py-2 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-600 font-medium">
          Selected: <strong className="text-slate-900">{selectedDate}</strong>
        </span>

        {isLoadingSlots ? (
          <span className="text-[11px] text-sky-600 italic">Checking slots...</span>
        ) : availableCount !== undefined ? (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              availableCount > 0
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}
          >
            {availableCount > 0 ? `${availableCount} open slots` : 'No slots open'}
          </span>
        ) : null}
      </div>
    </div>
  );
};

export default AppointmentCalendar;

