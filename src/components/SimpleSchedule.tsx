'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store-db';
import { DndContext, DragOverlay, useDraggable, useDroppable, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { 
  MessageSquare, X, Briefcase, Wrench, 
  ChevronLeft, ChevronRight, PauseCircle, Search, Users,
  Sun, Sunset, Moon, Calendar, CalendarRange, LayoutGrid, Eye, BarChart3, Clock,
  UserCheck, FolderOpen, Filter, FilterX, Palmtree, Edit3, AlertTriangle
} from 'lucide-react';

// --- Helpers ---
function getCurrentWeek() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { year: d.getFullYear(), week: weekNo };
}

function getWeeksFrom(startYear: number, startWeek: number, count: number) {
  const weeks = [];
  let year = startYear;
  let week = startWeek;
  for (let i = 0; i < count; i++) {
    weeks.push({ year, week });
    week++;
    if (week > 52) { week = 1; year++; }
  }
  return weeks;
}

type ViewMode = 'audyt' | 'przyczepnosc';
type TimeScale = '2kw' | 'month' | 'year';
type Zmiana = 1 | 2 | 3;

const ZMIANY: { id: Zmiana; label: string; icon: React.ReactNode; color: string }[] = [
  { id: 1, label: 'I', icon: <Sun className="w-4 h-4" />, color: 'bg-amber-50' },
  { id: 2, label: 'II', icon: <Sunset className="w-4 h-4" />, color: 'bg-orange-50' },
  { id: 3, label: 'III', icon: <Moon className="w-4 h-4" />, color: 'bg-indigo-50' },
];

const TIME_SCALES: { id: TimeScale; label: string; icon: React.ReactNode; weeks: number }[] = [
  { id: '2kw', label: '2 KW', icon: <Calendar className="w-4 h-4" />, weeks: 2 },
  { id: 'month', label: 'Miesiąc', icon: <CalendarRange className="w-4 h-4" />, weeks: 5 },
  { id: 'year', label: 'Rok', icon: <LayoutGrid className="w-4 h-4" />, weeks: 52 },
];

// --- Draggable Worker Card (Sidebar) ---
function WorkerCard({ 
  user, 
  compact = false,
  isSelected = false,
  isOnVacation = false,
  hasComment = false,
  comment = '',
  hasConflict = false,
  conflictShifts = [],
  suggestedShift,
  onFilterClick,
  onVacationClick,
  onCommentClick
}: { 
  user: { id: string; imie: string; kolor: string }; 
  compact?: boolean;
  isSelected?: boolean;
  isOnVacation?: boolean;
  hasComment?: boolean;
  comment?: string;
  hasConflict?: boolean;
  conflictShifts?: number[];
  suggestedShift?: 1 | 2 | null;
  onFilterClick?: () => void;
  onVacationClick?: () => void;
  onCommentClick?: () => void;
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const cardRef = React.useRef<HTMLDivElement>(null);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `worker-${user.id}`,
    data: { type: 'worker', user }
  });

  const hasTooltipContent = comment || hasConflict;

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (hasTooltipContent && cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      setTooltipPos({ x: rect.right + 8, y: rect.top });
      setShowTooltip(true);
    }
  };

  if (compact) {
    return (
      <>
        <div 
          ref={cardRef}
          className={`flex items-center gap-1 mb-1 ${isSelected ? 'ring-2 ring-blue-500 rounded-lg' : ''}`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={() => setShowTooltip(false)}
        >
          <div
            ref={setNodeRef}
            {...listeners}
            {...attributes}
            className={`
              flex-1 flex items-center gap-2 p-2 rounded-lg border cursor-grab active:cursor-grabbing transition-all relative
              ${isDragging ? 'opacity-50' : 'hover:shadow-md hover:scale-[1.02]'}
              ${hasConflict ? 'bg-red-50 border-red-400' : isOnVacation ? 'bg-yellow-50 border-yellow-300 opacity-60' : isSelected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:border-gray-300'}
            `}
          >
            <div className={`w-8 h-8 rounded-full ${user.kolor} flex items-center justify-center text-white text-sm font-bold shadow relative`}>
              {user.imie.charAt(0).toUpperCase()}
              {isOnVacation && <Palmtree className="absolute -bottom-1 -right-1 w-3.5 h-3.5 text-yellow-500 bg-white rounded-full p-0.5" />}
              {hasConflict && <AlertTriangle className="absolute -top-1 -right-1 w-3.5 h-3.5 text-red-500 bg-white rounded-full p-0.5" />}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className={`font-semibold text-sm truncate ${isOnVacation ? 'text-gray-400 line-through' : hasConflict ? 'text-red-700' : 'text-gray-800'}`}>{user.imie}</span>
              {suggestedShift && !hasConflict && !isOnVacation && (
                <span className={`text-[9px] font-medium ${suggestedShift === 1 ? 'text-amber-600' : 'text-orange-600'}`}>
                  🔄 {suggestedShift === 1 ? '☀️I' : '🌅II'}
                </span>
              )}
            </div>
            {hasComment && <MessageSquare className="w-3 h-3 text-blue-500 shrink-0" />}
            {hasConflict && <span className="text-[10px] text-red-600 font-bold">⚠️ zm.{conflictShifts.join(',')}</span>}
          </div>
          <div className="flex flex-col gap-0.5">
            <button
              onClick={onVacationClick}
              className={`p-1 rounded transition-colors ${isOnVacation ? 'bg-yellow-400 text-white' : 'bg-gray-100 text-gray-400 hover:bg-yellow-100 hover:text-yellow-600'}`}
              title={isOnVacation ? 'Zakończ urlop' : 'Oznacz urlop'}
            >
              <Palmtree className="w-3 h-3" />
            </button>
            <button
              onClick={onCommentClick}
              className={`p-1 rounded transition-colors ${hasComment ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-400 hover:bg-blue-100 hover:text-blue-600'}`}
              title="Komentarz"
            >
              <Edit3 className="w-3 h-3" />
            </button>
          </div>
          <button
            onClick={onFilterClick}
            className={`p-1.5 rounded-lg transition-colors ${isSelected ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
            title={isSelected ? 'Wyłącz filtr' : 'Filtruj wg pracownika'}
          >
            {isSelected ? <FilterX className="w-3.5 h-3.5" /> : <Filter className="w-3.5 h-3.5" />}
          </button>
        </div>
        {/* Fixed position tooltip */}
        {showTooltip && hasTooltipContent && (
          <div 
            className="fixed z-[9999] w-52 p-3 bg-slate-800 text-white text-sm rounded-lg shadow-xl pointer-events-none"
            style={{ left: tooltipPos.x, top: tooltipPos.y }}
          >
            <div className="font-bold mb-1">{user.imie}</div>
            {hasConflict && <div className="text-red-300">⚠️ Konflikt: zmiany {conflictShifts.join(', ')} w tym KW</div>}
            {comment && <div className="text-blue-300 mt-1 whitespace-pre-wrap">💬 {comment}</div>}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div 
        ref={cardRef}
        className={`flex items-center gap-2 mb-3 ${isSelected ? 'ring-2 ring-blue-500 rounded-xl' : ''}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <div
          ref={setNodeRef}
          {...listeners}
          {...attributes}
          className={`
            flex-1 flex items-center gap-3 p-3 rounded-xl border-2 cursor-grab active:cursor-grabbing transition-all relative
            ${isDragging ? 'opacity-50' : 'hover:shadow-lg hover:scale-[1.02]'}
            ${hasConflict ? 'bg-red-50 border-red-400' : isOnVacation ? 'bg-yellow-50 border-yellow-300 opacity-60' : isSelected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:border-gray-300'}
          `}
        >
          <div className={`w-10 h-10 rounded-full ${user.kolor} flex items-center justify-center text-white text-lg font-bold shadow-md relative`}>
            {user.imie.charAt(0).toUpperCase()}
            {isOnVacation && <Palmtree className="absolute -bottom-1 -right-1 w-4 h-4 text-yellow-500 bg-white rounded-full p-0.5" />}
            {hasConflict && <AlertTriangle className="absolute -top-1 -right-1 w-4 h-4 text-red-500 bg-white rounded-full p-0.5" />}
          </div>
          <div className="flex-1 min-w-0">
            <span className={`font-bold text-sm block truncate ${isOnVacation ? 'text-gray-400 line-through' : hasConflict ? 'text-red-700' : 'text-gray-800'}`}>{user.imie}</span>
            {hasConflict && <span className="text-[10px] text-red-600 font-bold">⚠️ Konflikt: zm. {conflictShifts.join(', ')}</span>}
            {isOnVacation && !hasConflict && <span className="text-[10px] text-yellow-600">🏖️ Urlop</span>}
            {!hasConflict && !isOnVacation && suggestedShift && (
              <span className={`text-[10px] font-medium ${suggestedShift === 1 ? 'text-amber-600' : 'text-orange-600'}`}>
                🔄 Sugerowana: {suggestedShift === 1 ? '☀️ I' : '🌅 II'} zmiana
              </span>
            )}
            {hasComment && !isOnVacation && !hasConflict && !suggestedShift && <span className="text-[10px] text-blue-500">💬 Komentarz</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <button
            onClick={onVacationClick}
            className={`p-1.5 rounded-lg transition-colors ${isOnVacation ? 'bg-yellow-400 text-white' : 'bg-gray-100 text-gray-400 hover:bg-yellow-100 hover:text-yellow-600'}`}
            title={isOnVacation ? 'Zakończ urlop' : 'Oznacz urlop'}
          >
            <Palmtree className="w-4 h-4" />
          </button>
          <button
            onClick={onCommentClick}
            className={`p-1.5 rounded-lg transition-colors ${hasComment ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-400 hover:bg-blue-100 hover:text-blue-600'}`}
            title="Komentarz"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
        <button
          onClick={onFilterClick}
          className={`p-2 rounded-xl transition-colors ${isSelected ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
          title={isSelected ? 'Wyłącz filtr' : 'Filtruj wg pracownika'}
        >
          {isSelected ? <FilterX className="w-4 h-4" /> : <Filter className="w-4 h-4" />}
        </button>
      </div>
      {/* Fixed position tooltip */}
      {showTooltip && hasTooltipContent && (
        <div 
          className="fixed z-[9999] w-52 p-3 bg-slate-800 text-white text-sm rounded-lg shadow-xl pointer-events-none"
          style={{ left: tooltipPos.x, top: tooltipPos.y }}
        >
          <div className="font-bold mb-1">{user.imie}</div>
          {hasConflict && <div className="text-red-300">⚠️ Konflikt: zmiany {conflictShifts.join(', ')} w tym KW</div>}
          {comment && <div className="text-blue-300 mt-1 whitespace-pre-wrap">💬 {comment}</div>}
        </div>
      )}
    </>
  );
}

// --- Assignment Chip (Person assigned to project) ---
function AssignmentChip({ 
  assignment, 
  user, 
  onRemove,
  onComment,
  compact = false
}: { 
  assignment: any; 
  user: any;
  onRemove: () => void;
  onComment: () => void;
  compact?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `assign-${assignment.id}`,
    data: { type: 'move', assignment, user }
  });

  const [showTooltip, setShowTooltip] = useState(false);
  const hasComment = !!assignment.komentarz;

  if (isDragging) return <div ref={setNodeRef} className="opacity-0 h-0" />;

  if (compact) {
    return (
      <div
        ref={setNodeRef}
        className="group relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <div 
          {...listeners} 
          {...attributes}
          className={`
            w-7 h-7 rounded-full cursor-grab active:cursor-grabbing transition-all shadow
            ${user?.kolor || 'bg-gray-400'} flex items-center justify-center text-white text-[10px] font-bold
            ${hasComment ? 'ring-2 ring-blue-400 ring-offset-1 animate-pulse' : ''}
          `}
          title={user?.imie || '?'}
        >
          {user?.imie?.charAt(0).toUpperCase() || '?'}
        </div>
        
        {/* Tooltip */}
        {showTooltip && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-40 p-2 bg-slate-800 text-white text-xs rounded-lg shadow-xl">
            <div className="font-bold">{user?.imie || '?'}</div>
            {hasComment && <div className="text-blue-300 mt-1">💬 {assignment.komentarz}</div>}
          </div>
        )}

        {/* Action buttons */}
        <div className="absolute -top-1 -right-1 hidden group-hover:flex gap-0.5 z-20">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center shadow hover:bg-red-600"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      className="group relative"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div 
        {...listeners} 
        {...attributes}
        className={`
          flex items-center gap-2 px-2.5 py-1.5 rounded-lg border-2 cursor-grab active:cursor-grabbing transition-all
          ${user?.kolor ? 'border-gray-300 bg-white hover:bg-gray-50 hover:shadow-md' : 'border-gray-200 bg-gray-100'}
          ${hasComment ? 'ring-2 ring-blue-400 animate-pulse' : ''}
        `}
      >
        <div className={`w-8 h-8 rounded-full ${user?.kolor || 'bg-gray-400'} flex items-center justify-center text-white text-sm font-bold shadow`}>
          {user?.imie?.charAt(0).toUpperCase() || '?'}
        </div>
        <span className="text-sm font-bold text-gray-800 truncate max-w-[100px]">{user?.imie || '?'}</span>
        {hasComment && (
          <MessageSquare className="w-4 h-4 text-blue-500 flex-shrink-0" />
        )}
      </div>

      {/* Tooltip for comment */}
      {showTooltip && hasComment && (
        <div className="absolute bottom-full left-0 mb-2 z-50 w-64 p-4 bg-slate-800 text-white text-base rounded-xl shadow-2xl">
          <div className="font-bold mb-2 flex items-center gap-2 text-lg">
            <MessageSquare className="w-5 h-5" /> Komentarz:
          </div>
          <div className="whitespace-pre-wrap leading-relaxed">{assignment.komentarz}</div>
          <div className="absolute bottom-0 left-6 transform translate-y-1/2 rotate-45 w-3 h-3 bg-slate-800"></div>
        </div>
      )}
      
      {/* Action buttons */}
      <div className="absolute -top-2 -right-2 hidden group-hover:flex gap-1 z-20">
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onComment(); }}
          className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-blue-600"
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// --- Droppable Shift Cell (for 2KW view) ---
function ShiftCell({ 
  projectId, 
  year, 
  week,
  zmiana,
  children 
}: { 
  projectId: string;
  year: number;
  week: number;
  zmiana: Zmiana;
  children: React.ReactNode;
}) {
  const cellId = `${projectId}::${year}::${week}::${zmiana}`;
  const { isOver, setNodeRef } = useDroppable({
    id: cellId,
    data: { projectId, year, week, zmiana }
  });

  const zmianaInfo = ZMIANY.find(z => z.id === zmiana)!;

  return (
    <div
      ref={setNodeRef}
      className={`
        min-h-[70px] h-full p-2 transition-colors flex flex-col gap-1
        ${isOver ? 'bg-green-100 ring-2 ring-green-400 ring-inset' : ''}
        ${zmianaInfo.color}
      `}
    >
      {children}
    </div>
  );
}

// --- Droppable Week Cell (for month/year view) ---
function WeekCell({ 
  projectId, 
  year, 
  week,
  isCurrentWeek,
  hasComment,
  assignmentCount,
  children,
  compact = false,
  onClick
}: { 
  projectId: string;
  year: number;
  week: number;
  isCurrentWeek: boolean;
  hasComment: boolean;
  assignmentCount: number;
  children: React.ReactNode;
  compact?: boolean;
  onClick?: () => void;
}) {
  const cellId = `${projectId}::${year}::${week}::1`;
  const { isOver, setNodeRef } = useDroppable({
    id: cellId,
    data: { projectId, year, week, zmiana: 1 }
  });

  if (compact) {
    return (
      <div
        ref={setNodeRef}
        onClick={onClick}
        className={`
          h-10 flex items-center justify-center transition-all cursor-pointer
          ${isOver ? 'bg-green-200 ring-2 ring-green-400' : ''}
          ${isCurrentWeek ? 'bg-yellow-200' : 'hover:bg-gray-100'}
          ${hasComment ? 'ring-2 ring-blue-400 animate-pulse' : ''}
        `}
        title={`KW ${week}`}
      >
        {assignmentCount > 0 && (
          <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs font-bold flex items-center justify-center">
            {assignmentCount}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      className={`
        h-[70px] p-2 transition-colors cursor-pointer
        ${isOver ? 'bg-green-100 ring-2 ring-green-400 ring-inset' : ''}
        ${isCurrentWeek ? 'bg-yellow-50' : 'hover:bg-gray-50'}
        ${hasComment ? 'ring-2 ring-blue-400 ring-inset animate-pulse' : ''}
      `}
    >
      <div className="flex flex-wrap gap-1">
        {children}
      </div>
    </div>
  );
}

// --- Project Row Header ---
function ProjectRowHeader({ 
  projekt, 
  viewMode,
  activeYear,
  activeWeek,
  onTogglePause,
  onEditComment,
  compact = false
}: { 
  projekt: any;
  viewMode: ViewMode;
  activeYear: number;
  activeWeek: number;
  onTogglePause: () => void;
  onEditComment: () => void;
  compact?: boolean;
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  const isPaused = projekt.status === 'postoj';
  const isPrzyczepnosc = viewMode === 'przyczepnosc';
  
  const kwKey = `${activeYear}_${activeWeek}`;
  const kwComment = projekt.uwagiPerKw?.[kwKey] || '';

  if (compact) {
    return (
      <div 
        className={`
          group h-10 w-[180px] shrink-0 px-2 flex items-center gap-1.5 bg-white sticky left-0 z-10
          ${isPaused ? 'opacity-50' : ''}
          ${kwComment ? 'bg-blue-50' : ''}
        `}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <div className={`p-1 rounded ${isPrzyczepnosc ? 'bg-orange-100' : 'bg-blue-100'}`}>
          {isPrzyczepnosc ? (
            <Wrench className={`w-3 h-3 ${isPaused ? 'text-gray-400' : 'text-orange-600'}`} />
          ) : (
            <Briefcase className={`w-3 h-3 ${isPaused ? 'text-gray-400' : 'text-blue-600'}`} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-xs truncate ${isPaused ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
            {projekt.nazwa}
          </div>
        </div>
        {kwComment && <MessageSquare className="w-3 h-3 text-blue-500 animate-pulse" />}

        {showTooltip && (
          <div className="absolute top-0 left-full ml-1 z-[100] w-52 p-2 bg-slate-800 text-white text-xs rounded-lg shadow-xl pointer-events-none">
            <div className="font-bold">{projekt.nazwa}</div>
            <div className="text-gray-300">{projekt.klient}</div>
            {kwComment && <div className="text-blue-300 mt-1">💬 {kwComment}</div>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div 
      className={`
        group min-h-[70px] h-full w-[200px] shrink-0 p-3 bg-white sticky left-0 z-10 flex flex-col justify-center
        ${isPaused ? 'opacity-50' : ''}
        ${kwComment ? 'bg-blue-50/50' : ''}
      `}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className="flex items-start gap-2">
        <div className={`p-1.5 rounded-lg ${isPrzyczepnosc ? 'bg-orange-100' : 'bg-blue-100'}`}>
          {isPrzyczepnosc ? (
            <Wrench className={`w-4 h-4 ${isPaused ? 'text-gray-400' : 'text-orange-600'}`} />
          ) : (
            <Briefcase className={`w-4 h-4 ${isPaused ? 'text-gray-400' : 'text-blue-600'}`} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-sm leading-tight ${isPaused ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
            {projekt.nazwa}
          </div>
          <div className="text-xs text-gray-500 truncate">{projekt.klient}</div>
        </div>
      </div>
      {kwComment && (
        <div className="text-xs text-blue-600 mt-1 font-medium truncate animate-pulse">
          💬 {kwComment}
        </div>
      )}

      {showTooltip && kwComment && (
        <div className="absolute top-0 left-full ml-2 z-[100] w-64 p-3 bg-slate-800 text-white text-sm rounded-lg shadow-xl pointer-events-none">
          <div className="font-bold mb-1">📋 Notatka KW {activeWeek}:</div>
          <div className="whitespace-pre-wrap">{kwComment}</div>
        </div>
      )}

      <div className="absolute top-1 right-1 hidden group-hover:flex gap-1">
        <button
          onClick={onEditComment}
          className={`w-6 h-6 ${kwComment ? 'bg-blue-600' : 'bg-blue-500'} text-white rounded-lg flex items-center justify-center shadow hover:bg-blue-700`}
          title={`Notatka KW ${activeWeek}`}
        >
          <MessageSquare className="w-3 h-3" />
        </button>
        <button
          onClick={onTogglePause}
          className={`w-6 h-6 rounded-lg flex items-center justify-center shadow ${isPaused ? 'bg-green-500 hover:bg-green-600' : 'bg-yellow-500 hover:bg-yellow-600'} text-white`}
          title={isPaused ? 'Wznów' : 'Postój'}
        >
          <PauseCircle className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

// --- Week Detail Panel (for month/year view when clicking on KW) ---
function WeekDetailPanel({
  year,
  week,
  projekty,
  assignments,
  users,
  viewMode,
  onClose,
  onRemoveAssignment,
  onNavigate
}: {
  year: number;
  week: number;
  projekty: any[];
  assignments: any[];
  users: any[];
  viewMode: ViewMode;
  onClose: () => void;
  onRemoveAssignment: (id: string) => void;
  onNavigate?: (year: number, week: number) => void;
}) {
  const weekAssignments = assignments.filter(a => a.rok === year && a.tydzien === week && a.typZadania === viewMode);
  
  // Group by project
  const projectsWithAssignments = projekty.filter(p => 
    weekAssignments.some(a => a.projektId === p.id)
  );

  // Get assignments for a specific project and shift
  const getAssignmentsForCell = (projektId: string, zmiana: number) => {
    return weekAssignments.filter(a => a.projektId === projektId && (a.zmiana || 1) === zmiana);
  };

  // Stats for this week
  const uniqueWorkers = new Set(weekAssignments.map(a => a.uzytkownikId)).size;
  const totalAssignments = weekAssignments.length;
  
  // Workers on vacation this week
  const vacationKey = `${year}_${week}`;
  const workersOnVacation = users.filter(u => u.urlopPerKw?.[vacationKey]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className={`bg-white rounded-2xl shadow-2xl w-[95vw] max-w-6xl max-h-[90vh] overflow-hidden border-4 ${viewMode === 'przyczepnosc' ? 'border-orange-400' : 'border-blue-400'}`}>
        {/* Header */}
        <div className={`p-4 ${viewMode === 'przyczepnosc' ? 'bg-gradient-to-r from-orange-500 to-orange-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'} text-white`}>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="text-3xl font-bold">KW {week}</div>
              <div className="text-lg opacity-80">{year}</div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${viewMode === 'przyczepnosc' ? 'bg-orange-400' : 'bg-blue-400'}`}>
                {viewMode === 'audyt' ? '🔍 Audyt' : '🔧 Przyczepność'}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm opacity-80">
                👥 {uniqueWorkers} pracowników • 📋 {totalAssignments} przypisań • 📁 {projectsWithAssignments.length} projektów
              </div>
              <button 
                onClick={onClose} 
                className="p-2 hover:bg-white/20 rounded-xl transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
          
          {/* Workers on vacation */}
          {workersOnVacation.length > 0 && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              <Palmtree className="w-4 h-4" />
              <span className="opacity-80">Na urlopie:</span>
              {workersOnVacation.map(u => (
                <span key={u.id} className="px-2 py-0.5 bg-white/20 rounded-full text-xs">
                  {u.imie}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Content - Table like 2KW view */}
        <div className="overflow-auto max-h-[calc(90vh-120px)]">
          {projectsWithAssignments.length === 0 ? (
            <div className="p-12 text-center text-gray-400 text-lg">
              Brak przypisań w tym tygodniu
            </div>
          ) : (
            <table className="border-collapse w-full">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className={`w-[220px] min-w-[220px] p-3 text-left font-bold text-gray-700 border-b-2 border-r-2 border-gray-300 ${viewMode === 'przyczepnosc' ? 'bg-orange-50' : 'bg-blue-50'}`}>
                    📋 Projekt
                  </th>
                  {ZMIANY.map(z => (
                    <th 
                      key={z.id} 
                      className={`min-w-[200px] p-3 text-center border-b-2 border-r border-gray-200 ${z.color}`}
                    >
                      <div className="flex items-center justify-center gap-2 text-sm font-semibold">
                        {z.icon}
                        <span>{z.id === 1 ? 'I zmiana' : z.id === 2 ? 'II zmiana' : 'III zmiana'}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {projectsWithAssignments.map(projekt => (
                  <tr key={projekt.id} className="hover:bg-slate-50/50">
                    <td className="p-0 border-b border-r-2 border-gray-300 bg-white">
                      <div className="p-3">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full shrink-0" 
                            style={{ backgroundColor: projekt.kolor || '#6366f1' }}
                          />
                          <div>
                            <div className="font-bold text-sm text-gray-900">{projekt.nazwa}</div>
                            <div className="text-xs text-gray-500">{projekt.klient}</div>
                          </div>
                        </div>
                        {projekt.czasPrzewidywany && (
                          <div className="text-xs text-gray-400 mt-1">
                            ⏱️ {projekt.czasPrzewidywany} min
                          </div>
                        )}
                      </div>
                    </td>
                    {ZMIANY.map(z => {
                      const cellAssignments = getAssignmentsForCell(projekt.id, z.id);
                      return (
                        <td 
                          key={`${projekt.id}-${z.id}`} 
                          className={`p-2 border-b border-r border-gray-200 align-top ${z.color}`}
                        >
                          <div className="flex flex-wrap gap-2 min-h-[40px]">
                            {cellAssignments.map(assign => {
                              const user = users.find(u => u.id === assign.uzytkownikId);
                              return (
                                <div 
                                  key={assign.id}
                                  className="group flex items-center gap-2 bg-white px-3 py-2 rounded-lg border shadow-sm hover:shadow-md transition-shadow"
                                >
                                  <div className={`w-8 h-8 rounded-full ${user?.kolor || 'bg-gray-400'} flex items-center justify-center text-white text-sm font-bold`}>
                                    {user?.imie?.charAt(0).toUpperCase() || '?'}
                                  </div>
                                  <span className="font-medium text-sm">{user?.imie || 'Nieznany'}</span>
                                  {assign.komentarz && (
                                    <div className="relative group/tooltip">
                                      <MessageSquare className="w-4 h-4 text-blue-500" />
                                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none z-50">
                                        {assign.komentarz}
                                      </div>
                                    </div>
                                  )}
                                  <button 
                                    onClick={() => onRemoveAssignment(assign.id)}
                                    className="w-6 h-6 bg-red-100 text-red-500 rounded-full hidden group-hover:flex items-center justify-center hover:bg-red-200 transition-colors"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                            {cellAssignments.length === 0 && (
                              <div className="text-gray-300 text-sm w-full text-center py-2">—</div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className={`p-3 border-t ${viewMode === 'przyczepnosc' ? 'bg-orange-50' : 'bg-blue-50'} flex justify-between items-center`}>
          <div className="text-sm text-gray-500">
            💡 Kliknij X przy pracowniku aby usunąć przypisanie
          </div>
          <div className="flex gap-2">
            {onNavigate && (
              <button
                onClick={() => {
                  onNavigate(year, week);
                  onClose();
                }}
                className={`px-4 py-2 rounded-lg font-medium border-2 ${viewMode === 'przyczepnosc' ? 'border-orange-500 text-orange-600 hover:bg-orange-50' : 'border-blue-500 text-blue-600 hover:bg-blue-50'} transition-colors`}
              >
                🚀 Przejdź do KW {week}
              </button>
            )}
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-lg font-medium text-white ${viewMode === 'przyczepnosc' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-500 hover:bg-blue-600'} transition-colors`}
            >
              Zamknij
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Get current shift based on time ---
function getCurrentShift(): Zmiana {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 14) return 1;  // I zmiana: 6:00-14:00
  if (hour >= 14 && hour < 22) return 2; // II zmiana: 14:00-22:00
  return 3; // III zmiana: 22:00-6:00
}

// --- Calculate project time in minutes ---
function getProjectTimeMinutes(projekt: any): number {
  // If project has parts with time, sum them up
  if (projekt.czesci && projekt.czesci.length > 0) {
    return projekt.czesci.reduce((sum: number, czesc: any) => {
      // Nowy format: iloscAudyt * czasAudyt + iloscPrzyczepnosc * czasPrzyczepnosc
      const czasAudyt = (czesc.iloscAudyt || 0) * (czesc.czasAudyt || 0);
      const czasPrzyczepnosc = (czesc.iloscPrzyczepnosc || 0) * (czesc.czasPrzyczepnosc || 0);
      // Fallback do starego formatu
      const staraIlosc = czesc.ilosc || 0;
      const staryCzas = czesc.czasNaCzesc || 0;
      return sum + czasAudyt + czasPrzyczepnosc + (staraIlosc * staryCzas);
    }, 0);
  }
  // Fallback to czasPrzewidywany if no parts
  return projekt.czasPrzewidywany || 0;
}

// --- Format minutes to hours and minutes ---
function formatTime(minutes: number): string {
  if (minutes === 0) return '0 min';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}min`;
}

// --- Stats Panel for current KW ---
function StatsPanel({ 
  activeYear,
  activeWeek,
  assignments, 
  users,
  projekty,
  viewMode 
}: { 
  activeYear: number;
  activeWeek: number;
  assignments: any[];
  users: any[];
  projekty: any[];
  viewMode: ViewMode;
}) {
  const currentShift = getCurrentShift();
  const currentShiftInfo = ZMIANY.find(z => z.id === currentShift)!;
  
  // Filter only for the active week
  const weekAssignments = assignments.filter(a => 
    a.rok === activeYear && a.tydzien === activeWeek && a.typZadania === viewMode
  );

  // Calculate minutes per user based on project time
  const userStats = users.map(u => {
    const userAssignments = weekAssignments.filter(a => a.uzytkownikId === u.id);
    
    // Calculate total minutes from assigned projects
    let totalMinutes = 0;
    const projectMinutes: { projektId: string; nazwa: string; minutes: number }[] = [];
    
    userAssignments.forEach(a => {
      const projekt = projekty.find(p => p.id === a.projektId);
      if (projekt) {
        const projectTime = getProjectTimeMinutes(projekt);
        // Divide by number of people assigned to same project/week/shift to distribute work
        const sameAssignments = weekAssignments.filter(
          wa => wa.projektId === a.projektId && wa.rok === a.rok && wa.tydzien === a.tydzien && (wa.zmiana || 1) === (a.zmiana || 1)
        );
        const sharedTime = Math.round(projectTime / sameAssignments.length);
        totalMinutes += sharedTime;
        
        const existing = projectMinutes.find(pm => pm.projektId === projekt.id);
        if (existing) {
          existing.minutes += sharedTime;
        } else {
          projectMinutes.push({ projektId: projekt.id, nazwa: projekt.nazwa, minutes: sharedTime });
        }
      }
    });

    const byShift = [1, 2, 3].map(z => userAssignments.filter(a => (a.zmiana || 1) === z).length);
    return { user: u, total: userAssignments.length, totalMinutes, byShift, projectMinutes };
  }).sort((a, b) => b.totalMinutes - a.totalMinutes);

  // Find most loaded worker
  const maxMinutes = Math.max(...userStats.map(s => s.totalMinutes), 1);

  // KW key for vacation check
  const kwKey = `${activeYear}_${activeWeek}`;

  // Free workers (no assignments in these weeks AND not on vacation)
  const freeWorkers = users.filter(u => 
    !weekAssignments.some(a => a.uzytkownikId === u.id) && 
    !u.urlopPerKw?.[kwKey]
  );

  // Workers on vacation
  const vacationWorkers = users.filter(u => u.urlopPerKw?.[kwKey]);

  // Workers with conflicts (assigned to DIFFERENT shifts in same KW)
  // OK: multiple projects on same shift, CONFLICT: different shifts
  const workersWithConflicts = users.map(u => {
    const userAssignments = weekAssignments.filter(a => a.uzytkownikId === u.id);
    const uniqueShifts = [...new Set(userAssignments.map(a => a.zmiana || 1))].sort();
    return { user: u, conflictShifts: uniqueShifts };
  }).filter(w => w.conflictShifts.length > 1);

  // Projects without assignments
  const projectsWithoutAssignments = projekty.filter(p => 
    p.status !== 'postoj' && !weekAssignments.some(a => a.projektId === p.id)
  );

  const totalAssignments = weekAssignments.length;
  const totalMinutes = userStats.reduce((sum, s) => sum + s.totalMinutes, 0);
  const withComments = weekAssignments.filter(a => a.komentarz).length;

  return (
    <div className="bg-white border-2 border-gray-200 rounded-xl p-4 w-72 shrink-0 overflow-y-auto">
      <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
        <BarChart3 className="w-5 h-5" />
        KW {activeWeek} / {activeYear}
      </h3>

      {/* Current Shift */}
      <div className={`p-3 rounded-lg mb-3 ${currentShiftInfo.color} border-2 border-current`}>
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          {currentShiftInfo.icon}
          <span>Teraz: {currentShiftInfo.label} zmiana</span>
        </div>
        <div className="text-xs text-gray-500 mt-1">
          {currentShift === 1 && '6:00 - 14:00'}
          {currentShift === 2 && '14:00 - 22:00'}
          {currentShift === 3 && '22:00 - 6:00'}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="p-2 bg-gray-50 rounded-lg text-center">
          <div className="text-2xl font-bold text-gray-800">{totalAssignments}</div>
          <div className="text-xs text-gray-500">przypisań</div>
        </div>
        <div className="p-2 bg-blue-50 rounded-lg text-center">
          <div className="text-xl font-bold text-blue-600">{formatTime(totalMinutes)}</div>
          <div className="text-xs text-gray-500">łącznie pracy</div>
        </div>
      </div>

      {/* Workers Load - sorted by time */}
      <div className="mb-3">
        <h4 className="font-semibold text-gray-700 text-sm mb-2 flex items-center gap-1">
          <Clock className="w-4 h-4" />
          Obciążenie pracowników
        </h4>
        <div className="space-y-2 max-h-52 overflow-y-auto">
          {userStats.filter(s => s.total > 0).map(({ user, total, totalMinutes, byShift, projectMinutes }) => {
            const loadPercent = maxMinutes > 0 ? (totalMinutes / maxMinutes) * 100 : 0;
            const isHighLoad = loadPercent > 80;
            
            return (
              <div key={user.id} className="group">
                <div className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${isHighLoad ? 'bg-red-50' : 'bg-gray-50'} hover:bg-gray-100`}>
                  <div className={`w-7 h-7 rounded-full ${user.kolor} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                    {user.imie.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm truncate">{user.imie}</span>
                      <span className={`text-sm font-bold ${isHighLoad ? 'text-red-600' : 'text-gray-700'}`}>
                        {formatTime(totalMinutes)}
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1">
                      <div 
                        className={`h-full rounded-full transition-all ${isHighLoad ? 'bg-red-500' : 'bg-blue-500'}`}
                        style={{ width: `${loadPercent}%` }}
                      />
                    </div>
                    <div className="flex gap-1.5 text-[9px] text-gray-400 mt-1">
                      <span>☀️{byShift[0]}</span>
                      <span>🌅{byShift[1]}</span>
                      <span>🌙{byShift[2]}</span>
                      <span className="text-gray-300">|</span>
                      <span>{total} proj.</span>
                    </div>
                  </div>
                </div>
                {/* Tooltip with project breakdown - show on hover */}
                {projectMinutes.length > 0 && (
                  <div className="hidden group-hover:block ml-9 mt-1 p-2 bg-slate-700 text-white text-xs rounded-lg shadow-lg">
                    {projectMinutes.map(pm => (
                      <div key={pm.projektId} className="flex justify-between gap-2">
                        <span className="truncate">{pm.nazwa}</span>
                        <span className="font-medium">{formatTime(pm.minutes)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {userStats.filter(s => s.total > 0).length === 0 && (
            <div className="text-gray-400 text-sm text-center py-2">Brak przypisań</div>
          )}
        </div>
      </div>

      {/* Free Workers */}
      {freeWorkers.length > 0 && (
        <div className="mb-3">
          <h4 className="font-semibold text-gray-700 text-sm mb-2 flex items-center gap-1">
            <UserCheck className="w-4 h-4 text-green-600" />
            Wolni pracownicy ({freeWorkers.length})
          </h4>
          <div className="flex flex-wrap gap-1">
            {freeWorkers.map(u => (
              <div key={u.id} className={`w-7 h-7 rounded-full ${u.kolor} flex items-center justify-center text-white text-[10px] font-bold`} title={u.imie}>
                {u.imie.charAt(0).toUpperCase()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Workers on vacation */}
      {vacationWorkers.length > 0 && (
        <div className="mb-3">
          <h4 className="font-semibold text-gray-700 text-sm mb-2 flex items-center gap-1">
            <Palmtree className="w-4 h-4 text-yellow-500" />
            Na urlopie ({vacationWorkers.length})
          </h4>
          <div className="flex flex-wrap gap-1">
            {vacationWorkers.map(u => (
              <div key={u.id} className={`w-7 h-7 rounded-full ${u.kolor} flex items-center justify-center text-white text-[10px] font-bold opacity-50`} title={`${u.imie} - urlop`}>
                {u.imie.charAt(0).toUpperCase()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Workers with conflicts */}
      {workersWithConflicts.length > 0 && (
        <div className="mb-3">
          <h4 className="font-semibold text-red-600 text-sm mb-2 flex items-center gap-1">
            <AlertTriangle className="w-4 h-4" />
            Konflikty ({workersWithConflicts.length})
          </h4>
          <div className="space-y-1">
            {workersWithConflicts.map(({ user, conflictShifts }) => (
              <div key={user.id} className="flex items-center gap-2 p-1.5 bg-red-50 rounded-lg">
                <div className={`w-6 h-6 rounded-full ${user.kolor} flex items-center justify-center text-white text-[10px] font-bold`}>
                  {user.imie.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-red-700">{user.imie}</span>
                <span className="text-xs text-red-500 ml-auto">⚠️ zm. {conflictShifts.join(', ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Projects without assignments */}
      {projectsWithoutAssignments.length > 0 && (
        <div className="mb-3">
          <h4 className="font-semibold text-gray-700 text-sm mb-2 flex items-center gap-1">
            <FolderOpen className="w-4 h-4 text-yellow-600" />
            Bez przypisań ({projectsWithoutAssignments.length})
          </h4>
          <div className="space-y-1 max-h-20 overflow-y-auto">
            {projectsWithoutAssignments.slice(0, 5).map(p => (
              <div key={p.id} className="text-xs text-gray-600 truncate flex justify-between">
                <span>• {p.nazwa}</span>
                <span className="text-gray-400">{formatTime(getProjectTimeMinutes(p))}</span>
              </div>
            ))}
            {projectsWithoutAssignments.length > 5 && (
              <div className="text-xs text-gray-400">...i {projectsWithoutAssignments.length - 5} więcej</div>
            )}
          </div>
        </div>
      )}

      {/* Comments count */}
      {withComments > 0 && (
        <div className="p-2 bg-blue-50 rounded-lg">
          <div className="flex items-center gap-1 text-blue-600 text-sm">
            <MessageSquare className="w-4 h-4" />
            <span className="font-medium">{withComments} z komentarzami</span>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Comment Modal ---
function CommentModal({ 
  isOpen, 
  onClose, 
  title,
  value, 
  onChange, 
  onSave,
  onDelete,
  showDelete = false
}: { 
  isOpen: boolean;
  onClose: () => void;
  title: string;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onDelete?: () => void;
  showDelete?: boolean;
}) {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-[480px] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="px-5 py-4 bg-slate-800 text-white font-bold flex justify-between items-center">
          <span className="text-xl">💬 {title}</span>
          <button onClick={onClose} className="hover:text-gray-300"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-6">
          <textarea
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Dodaj notatkę..."
            className="w-full h-40 p-4 border-2 border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
          />
          <div className="flex gap-3 mt-5">
            {showDelete && value && (
              <button 
                onClick={onDelete} 
                className="px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 font-bold flex items-center gap-2"
              >
                <X className="w-5 h-5" /> Usuń
              </button>
            )}
            <button onClick={onClose} className="flex-1 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 font-semibold text-lg">
              Anuluj
            </button>
            <button onClick={onSave} className="flex-1 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold text-lg">
              Zapisz
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Main Component ---
export default function SimpleSchedule() {
  const { uzytkownicy, projekty, przypisania, dodajPrzypisanie, usunPrzypisanie, edytujPrzypisanie, edytujProjekt, edytujUzytkownika } = useStore();
  
  const current = getCurrentWeek();
  const [activeYear, setActiveYear] = useState(current.year);
  const [activeWeek, setActiveWeek] = useState(current.week);
  const [timeScale, setTimeScale] = useState<TimeScale>('2kw');
  
  const scaleInfo = TIME_SCALES.find(s => s.id === timeScale)!;
  const weeks = timeScale === 'year' 
    ? getWeeksFrom(activeYear, 1, 52) 
    : getWeeksFrom(activeYear, activeWeek, scaleInfo.weeks);
  
  const [viewMode, setViewMode] = useState<ViewMode>('audyt');
  const [dragItem, setDragItem] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Worker filter
  const [filterByWorker, setFilterByWorker] = useState<string | null>(null);
  
  // Detail panel for month/year view
  const [detailWeek, setDetailWeek] = useState<{ year: number; week: number } | null>(null);
  
  // Comment modals
  const [assignmentCommentModal, setAssignmentCommentModal] = useState<{ isOpen: boolean; assignmentId: string | null; value: string }>({
    isOpen: false, assignmentId: null, value: ''
  });
  const [projectCommentModal, setProjectCommentModal] = useState<{ isOpen: boolean; projectId: string | null; year: number; week: number; value: string }>({
    isOpen: false, projectId: null, year: 0, week: 0, value: ''
  });
  const [workerCommentModal, setWorkerCommentModal] = useState<{ isOpen: boolean; userId: string | null; value: string }>({
    isOpen: false, userId: null, value: ''
  });

  // Current KW key for vacation/comments
  const currentKwKey = `${activeYear}_${activeWeek}`;

  const filteredAssignments = przypisania.filter(a => a.typZadania === viewMode);

  const displayedProjects = useMemo(() => {
    let result = [...projekty];
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(p => 
        p.nazwa.toLowerCase().includes(term) || 
        p.klient.toLowerCase().includes(term)
      );
    }
    
    // Filter by selected worker - show only projects where this worker is assigned IN VISIBLE WEEKS
    if (filterByWorker) {
      const visibleWeekKeys = new Set(weeks.map(w => `${w.year}_${w.week}`));
      const workerProjectIds = new Set(
        filteredAssignments
          .filter(a => 
            a.uzytkownikId === filterByWorker && 
            visibleWeekKeys.has(`${a.rok}_${a.tydzien}`)
          )
          .map(a => a.projektId)
      );
      result = result.filter(p => workerProjectIds.has(p.id));
    }
    
    result.sort((a, b) => {
      if (a.status === 'postoj' && b.status !== 'postoj') return 1;
      if (a.status !== 'postoj' && b.status === 'postoj') return -1;
      return 0;
    });
    
    return result;
  }, [projekty, searchTerm, filterByWorker, filteredAssignments, weeks]);

  // Navigation
  const goToPrev = () => {
    if (timeScale === 'year') {
      setActiveYear(activeYear - 1);
    } else {
      let newWeek = activeWeek - scaleInfo.weeks;
      let newYear = activeYear;
      while (newWeek < 1) { newWeek += 52; newYear--; }
      setActiveWeek(newWeek);
      setActiveYear(newYear);
    }
    setDetailWeek(null);
  };

  const goToNext = () => {
    if (timeScale === 'year') {
      setActiveYear(activeYear + 1);
    } else {
      let newWeek = activeWeek + scaleInfo.weeks;
      let newYear = activeYear;
      while (newWeek > 52) { newWeek -= 52; newYear++; }
      setActiveWeek(newWeek);
      setActiveYear(newYear);
    }
    setDetailWeek(null);
  };

  const goToCurrent = () => {
    setActiveYear(current.year);
    setActiveWeek(current.week);
    setDetailWeek(null);
  };

  const goToWeek = (year: number, week: number) => {
    setActiveYear(year);
    setActiveWeek(week);
    setDetailWeek(null);
  };

  // DnD handlers
  const handleDragStart = (e: DragStartEvent) => {
    setDragItem(e.active.data.current);
  };

  const handleDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    setDragItem(null);
    
    if (!over) return;

    const targetId = over.id as string;
    const [projectId, yearStr, weekStr, zmianaStr] = targetId.split('::');
    const year = parseInt(yearStr);
    const week = parseInt(weekStr);
    const zmiana = parseInt(zmianaStr) as Zmiana;

    const sourceData = active.data.current;

    try {
      if (sourceData?.type === 'worker') {
        console.log('🎯 Dodaję przypisanie:', { projektId: projectId, uzytkownikId: sourceData.user.id, rok: year, tydzien: week, zmiana });
        await dodajPrzypisanie({
          projektId: projectId,
          uzytkownikId: sourceData.user.id,
          rok: year,
          tydzien: week,
          typZadania: viewMode,
          zmiana: zmiana
        });
        console.log('✅ Przypisanie dodane');
      } else if (sourceData?.type === 'move') {
        const oldAssign = sourceData.assignment;
        console.log('🔄 Przenoszę przypisanie:', oldAssign.id);
        await usunPrzypisanie(oldAssign.id);
        await dodajPrzypisanie({
          projektId: projectId,
          uzytkownikId: oldAssign.uzytkownikId,
          rok: year,
          tydzien: week,
          typZadania: viewMode,
          komentarz: oldAssign.komentarz,
          zmiana: zmiana
        });
        console.log('✅ Przypisanie przeniesione');
      }
    } catch (error) {
      console.error('❌ Błąd podczas zapisywania przypisania:', error);
    }
  };

  // Comment handlers
  const openAssignmentComment = (assignmentId: string, currentComment: string) => {
    setAssignmentCommentModal({ isOpen: true, assignmentId, value: currentComment || '' });
  };

  const saveAssignmentComment = () => {
    if (assignmentCommentModal.assignmentId) {
      edytujPrzypisanie(assignmentCommentModal.assignmentId, { komentarz: assignmentCommentModal.value });
    }
    setAssignmentCommentModal({ isOpen: false, assignmentId: null, value: '' });
  };

  const deleteAssignmentComment = () => {
    if (assignmentCommentModal.assignmentId) {
      edytujPrzypisanie(assignmentCommentModal.assignmentId, { komentarz: '' });
    }
    setAssignmentCommentModal({ isOpen: false, assignmentId: null, value: '' });
  };

  const openProjectComment = (projectId: string, year: number, week: number) => {
    const projekt = projekty.find(p => p.id === projectId);
    const kwKey = `${year}_${week}`;
    const currentComment = projekt?.uwagiPerKw?.[kwKey] || '';
    setProjectCommentModal({ isOpen: true, projectId, year, week, value: currentComment });
  };

  const saveProjectComment = () => {
    if (projectCommentModal.projectId) {
      const projekt = projekty.find(p => p.id === projectCommentModal.projectId);
      const kwKey = `${projectCommentModal.year}_${projectCommentModal.week}`;
      const newUwagiPerKw = { ...(projekt?.uwagiPerKw || {}), [kwKey]: projectCommentModal.value };
      edytujProjekt(projectCommentModal.projectId, { uwagiPerKw: newUwagiPerKw });
    }
    setProjectCommentModal({ isOpen: false, projectId: null, year: 0, week: 0, value: '' });
  };

  const deleteProjectComment = () => {
    if (projectCommentModal.projectId) {
      const projekt = projekty.find(p => p.id === projectCommentModal.projectId);
      const kwKey = `${projectCommentModal.year}_${projectCommentModal.week}`;
      const newUwagiPerKw = { ...(projekt?.uwagiPerKw || {}) };
      delete newUwagiPerKw[kwKey];
      edytujProjekt(projectCommentModal.projectId, { uwagiPerKw: newUwagiPerKw });
    }
    setProjectCommentModal({ isOpen: false, projectId: null, year: 0, week: 0, value: '' });
  };

  // Worker comment handlers
  const openWorkerComment = (userId: string) => {
    const user = uzytkownicy.find(u => u.id === userId);
    const currentComment = user?.komentarzPerKw?.[currentKwKey] || '';
    setWorkerCommentModal({ isOpen: true, userId, value: currentComment });
  };

  const saveWorkerComment = () => {
    if (workerCommentModal.userId) {
      const user = uzytkownicy.find(u => u.id === workerCommentModal.userId);
      const newKomentarzPerKw = { ...(user?.komentarzPerKw || {}), [currentKwKey]: workerCommentModal.value };
      edytujUzytkownika(workerCommentModal.userId, { komentarzPerKw: newKomentarzPerKw });
    }
    setWorkerCommentModal({ isOpen: false, userId: null, value: '' });
  };

  const deleteWorkerComment = () => {
    if (workerCommentModal.userId) {
      const user = uzytkownicy.find(u => u.id === workerCommentModal.userId);
      const newKomentarzPerKw = { ...(user?.komentarzPerKw || {}) };
      delete newKomentarzPerKw[currentKwKey];
      edytujUzytkownika(workerCommentModal.userId, { komentarzPerKw: newKomentarzPerKw });
    }
    setWorkerCommentModal({ isOpen: false, userId: null, value: '' });
  };

  // Get suggested shift for worker based on previous week
  // Pattern: if worked shift 1 last week -> suggest shift 2, and vice versa
  const getSuggestedShift = (userId: string): 1 | 2 | null => {
    // Get previous week
    let prevWeek = activeWeek - 1;
    let prevYear = activeYear;
    if (prevWeek < 1) {
      prevWeek = 52;
      prevYear -= 1;
    }
    
    // Find what shift the worker had in previous week (for current viewMode)
    const prevWeekAssignments = przypisania.filter(
      a => a.uzytkownikId === userId && 
           a.rok === prevYear && 
           a.tydzien === prevWeek &&
           a.typZadania === viewMode
    );
    
    if (prevWeekAssignments.length === 0) return null;
    
    // Get the shift(s) from previous week
    const prevShifts = [...new Set(prevWeekAssignments.map(a => a.zmiana || 1))];
    
    // If had multiple shifts, no clear suggestion
    if (prevShifts.length > 1) return null;
    
    const lastShift = prevShifts[0];
    // Rotate: 1 -> 2, 2 -> 1
    return lastShift === 1 ? 2 : 1;
  };
  // Worker vacation toggle
  const toggleWorkerVacation = (userId: string) => {
    const user = uzytkownicy.find(u => u.id === userId);
    const isOnVacation = user?.urlopPerKw?.[currentKwKey];
    const newUrlopPerKw = { ...(user?.urlopPerKw || {}) };
    if (isOnVacation) {
      delete newUrlopPerKw[currentKwKey];
    } else {
      newUrlopPerKw[currentKwKey] = true;
    }
    edytujUzytkownika(userId, { urlopPerKw: newUrlopPerKw });
  };

  const toggleProjectPause = (projectId: string, currentStatus?: string) => {
    const newStatus = currentStatus === 'postoj' ? 'planowany' : 'postoj';
    edytujProjekt(projectId, { status: newStatus });
  };

  const isCompact = timeScale === 'month' || timeScale === 'year';
  const isYearView = timeScale === 'year';

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex flex-col h-full gap-3">
        
        {/* TOP BAR */}
        <div className="flex items-center justify-between gap-3 shrink-0 flex-wrap">
          {/* View Mode Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('audyt')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all ${viewMode === 'audyt' ? 'bg-blue-600 text-white shadow-lg scale-105' : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50'}`}
            >
              <Briefcase className="w-5 h-5" />
              Audyt
            </button>
            <button
              onClick={() => setViewMode('przyczepnosc')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all ${viewMode === 'przyczepnosc' ? 'bg-orange-500 text-white shadow-lg scale-105' : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50'}`}
            >
              <Wrench className="w-5 h-5" />
              Przyczepność
            </button>
          </div>

          {/* Time Scale Selector */}
          <div className="flex gap-1 bg-white border-2 border-gray-200 rounded-xl p-1">
            {TIME_SCALES.map(scale => (
              <button
                key={scale.id}
                onClick={() => { setTimeScale(scale.id); setDetailWeek(null); }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold text-sm transition-all ${
                  timeScale === scale.id 
                    ? 'bg-slate-700 text-white shadow' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {scale.icon}
                {scale.label}
              </button>
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-2 bg-white border-2 border-gray-200 rounded-xl px-2 py-1">
            <button onClick={goToPrev} className="p-2 hover:bg-gray-100 rounded-lg">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button 
              onClick={goToCurrent}
              className="px-4 py-2 font-bold hover:bg-gray-100 rounded-lg min-w-[140px] text-center"
              title="Idź do teraz"
            >
              {timeScale === 'year' ? activeYear : `KW ${activeWeek} / ${activeYear}`}
            </button>
            <button onClick={goToNext} className="p-2 hover:bg-gray-100 rounded-lg">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Szukaj..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
            />
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="flex flex-1 gap-3 min-h-0">
          
          {/* SIDEBAR - Workers */}
          <div className={`${isCompact ? 'w-56' : 'w-64'} bg-white border-2 border-gray-200 rounded-2xl shadow-sm flex flex-col shrink-0`}>
            <div className="p-3 border-b-2 border-gray-200 bg-slate-50 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-slate-600" />
                  <h2 className="font-bold text-gray-800">Pracownicy</h2>
                </div>
                {filterByWorker && (
                  <button
                    onClick={() => setFilterByWorker(null)}
                    className="text-xs flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
                    title="Wyłącz filtr"
                  >
                    <FilterX className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>
              {filterByWorker && (
                <div className="mt-2 text-xs text-blue-600 font-medium">
                  🔍 Filtr aktywny: {uzytkownicy.find(u => u.id === filterByWorker)?.imie}
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2 overflow-x-visible">
              {uzytkownicy.length === 0 ? (
                <div className="text-center text-gray-400 py-6 text-sm">
                  Brak pracowników
                </div>
              ) : (
                uzytkownicy.map(u => {
                  const isOnVacation = u.urlopPerKw?.[currentKwKey] || false;
                  const workerComment = u.komentarzPerKw?.[currentKwKey] || '';
                  const hasComment = !!workerComment;
                  // Check for conflicts: same worker assigned to DIFFERENT shifts in same KW
                  // OK: Marcin on shift 1 for project A and shift 1 for project B
                  // CONFLICT: Marcin on shift 1 for project A and shift 2 for project B
                  const assignmentsThisWeek = przypisania.filter(
                    a => a.uzytkownikId === u.id && 
                         a.rok === activeYear && 
                         a.tydzien === activeWeek &&
                         a.typZadania === viewMode
                  );
                  const uniqueShifts = [...new Set(assignmentsThisWeek.map(a => a.zmiana || 1))];
                  const hasConflict = uniqueShifts.length > 1;
                  const conflictShifts = hasConflict ? uniqueShifts.sort() : [];
                  
                  // Get suggested shift based on previous week
                  const suggestedShift = getSuggestedShift(u.id);
                  
                  return (
                    <WorkerCard 
                      key={u.id} 
                      user={u} 
                      compact={isCompact}
                      isSelected={filterByWorker === u.id}
                      onFilterClick={() => setFilterByWorker(filterByWorker === u.id ? null : u.id)}
                      isOnVacation={isOnVacation}
                      hasComment={hasComment}
                      comment={workerComment}
                      hasConflict={hasConflict}
                      conflictShifts={conflictShifts}
                      suggestedShift={suggestedShift}
                      onVacationClick={() => toggleWorkerVacation(u.id)}
                      onCommentClick={() => openWorkerComment(u.id)}
                    />
                  );
                })
              )}
            </div>
          </div>

          {/* CENTER - Schedule */}
          <div className="flex flex-col flex-1 gap-3 min-w-0">
            {/* MAIN SCHEDULE GRID */}
            <div className={`flex-1 bg-white border-2 rounded-2xl shadow-sm overflow-hidden ${viewMode === 'przyczepnosc' ? 'border-orange-300' : 'border-blue-300'}`}>
              <div className="overflow-auto h-full">
                
                {/* === 2 KW VIEW (with shifts) === */}
                {timeScale === '2kw' && (
                  <table className="border-collapse w-full">
                    <thead className="sticky top-0 z-30">
                      <tr>
                        <th className={`w-[200px] min-w-[200px] p-3 text-left font-bold text-gray-700 border-b-2 border-r-2 border-gray-300 ${viewMode === 'przyczepnosc' ? 'bg-orange-50' : 'bg-blue-50'}`}>
                          📋 Projekt
                        </th>
                        {weeks.map((w) => (
                          <th 
                            key={`${w.year}-${w.week}`} 
                            colSpan={3}
                            className={`text-center border-b-2 border-r-2 border-gray-300 p-0 ${viewMode === 'przyczepnosc' ? 'bg-orange-100' : 'bg-blue-100'}`}
                          >
                            <div 
                              className="p-2 cursor-pointer hover:bg-opacity-80 transition-colors"
                              onClick={() => goToWeek(w.year, w.week)}
                              title="Kliknij aby nawigować do tego tygodnia"
                            >
                              <div className={`text-xl font-bold ${viewMode === 'przyczepnosc' ? 'text-orange-700' : 'text-blue-700'}`}>
                                KW {w.week} <span className="text-base">●</span>
                              </div>
                              <div className="text-xs text-gray-500">{w.year}</div>
                            </div>
                          </th>
                        ))}
                      </tr>
                      <tr>
                        <th className={`w-[200px] min-w-[200px] border-b-2 border-r-2 border-gray-300 ${viewMode === 'przyczepnosc' ? 'bg-orange-50' : 'bg-blue-50'}`}></th>
                        {weeks.map((w) => (
                          ZMIANY.map(z => (
                            <th key={`${w.year}-${w.week}-${z.id}`} className={`w-[140px] min-w-[140px] p-2 border-b-2 border-r border-gray-200 last:border-r-2 last:border-gray-300 ${z.color}`}>
                              <div className="flex items-center justify-center gap-1.5 text-sm font-semibold">
                                {z.icon}
                                <span>{z.label} zmiana</span>
                              </div>
                            </th>
                          ))
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {displayedProjects.length === 0 ? (
                        <tr>
                          <td colSpan={1 + weeks.length * 3} className="p-12 text-center text-gray-400 text-lg">
                            {searchTerm ? 'Brak wyników.' : 'Brak projektów.'}
                          </td>
                        </tr>
                      ) : (
                        displayedProjects.map(projekt => (
                          <tr key={projekt.id} className="hover:bg-slate-50/30">
                            <td className="p-0 border-b border-r-2 border-gray-300 bg-white sticky left-0 z-10">
                              <ProjectRowHeader
                                projekt={projekt}
                                viewMode={viewMode}
                                activeYear={activeYear}
                                activeWeek={activeWeek}
                                onTogglePause={() => toggleProjectPause(projekt.id, projekt.status)}
                                onEditComment={() => openProjectComment(projekt.id, activeYear, activeWeek)}
                              />
                            </td>
                            {weeks.map((w) => (
                              ZMIANY.map(z => {
                                const cellAssignments = filteredAssignments.filter(
                                  a => a.projektId === projekt.id && 
                                       a.rok === w.year && 
                                       a.tydzien === w.week &&
                                       (a.zmiana === z.id || (!a.zmiana && z.id === 1))
                                );
                                
                                return (
                                  <td key={`${projekt.id}-${w.week}-${z.id}`} className="p-0 border-b border-r border-gray-200 last:border-r-2 last:border-gray-300">
                                    <ShiftCell 
                                      projectId={projekt.id} 
                                      year={w.year} 
                                      week={w.week}
                                      zmiana={z.id}
                                    >
                                      {cellAssignments.map(assign => {
                                        const user = uzytkownicy.find(u => u.id === assign.uzytkownikId);
                                        return (
                                          <AssignmentChip
                                            key={assign.id}
                                            assignment={assign}
                                            user={user}
                                            onRemove={() => usunPrzypisanie(assign.id)}
                                            onComment={() => openAssignmentComment(assign.id, assign.komentarz || '')}
                                          />
                                        );
                                      })}
                                    </ShiftCell>
                                  </td>
                                );
                              })
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {/* === MONTH VIEW === */}
                {timeScale === 'month' && (
                  <table className="border-collapse w-full">
                    <thead className="sticky top-0 z-30">
                      <tr>
                        <th className={`w-[180px] min-w-[180px] p-2 text-left font-bold text-gray-700 text-sm border-b-2 border-r-2 border-gray-300 ${viewMode === 'przyczepnosc' ? 'bg-orange-50' : 'bg-blue-50'}`}>
                          📋 Projekt
                        </th>
                        {weeks.map((w) => (
                          <th 
                            key={`${w.year}-${w.week}`} 
                            className={`w-[100px] min-w-[100px] p-2 text-center border-b-2 border-r border-gray-200 cursor-pointer transition-colors
                              ${w.week === current.week && w.year === current.year 
                                ? (viewMode === 'przyczepnosc' ? 'bg-orange-200 hover:bg-orange-300' : 'bg-blue-200 hover:bg-blue-300') 
                                : (viewMode === 'przyczepnosc' ? 'bg-orange-50 hover:bg-orange-100' : 'bg-blue-50 hover:bg-blue-100')
                              }`}
                            onClick={() => setDetailWeek({ year: w.year, week: w.week })}
                            title="Kliknij aby zobaczyć szczegóły tygodnia"
                          >
                            <div className={`text-base font-bold ${viewMode === 'przyczepnosc' ? 'text-orange-700' : 'text-blue-700'}`}>
                              KW {w.week}
                            </div>
                            <div className="text-[10px] text-gray-500">{w.year}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {displayedProjects.length === 0 ? (
                        <tr>
                          <td colSpan={1 + weeks.length} className="p-12 text-center text-gray-400 text-lg">
                            {searchTerm ? 'Brak wyników.' : 'Brak projektów.'}
                          </td>
                        </tr>
                      ) : (
                        displayedProjects.map(projekt => (
                          <tr key={projekt.id} className="hover:bg-slate-50/30">
                            <td className="p-0 border-b border-r-2 border-gray-300 bg-white sticky left-0 z-10">
                              <ProjectRowHeader
                                projekt={projekt}
                                viewMode={viewMode}
                                activeYear={activeYear}
                                activeWeek={activeWeek}
                                onTogglePause={() => toggleProjectPause(projekt.id, projekt.status)}
                                onEditComment={() => openProjectComment(projekt.id, activeYear, activeWeek)}
                                compact={true}
                              />
                            </td>
                            {weeks.map((w) => {
                              const cellAssignments = filteredAssignments.filter(
                                a => a.projektId === projekt.id && a.rok === w.year && a.tydzien === w.week
                              );
                              const kwKey = `${w.year}_${w.week}`;
                              const hasComment = !!(projekt.uwagiPerKw?.[kwKey]);
                              const hasAssignmentComment = cellAssignments.some(a => a.komentarz);
                              
                              return (
                                <td key={`${projekt.id}-${w.year}-${w.week}`} className="p-0 border-b border-r border-gray-200">
                                  <WeekCell
                                    projectId={projekt.id}
                                    year={w.year}
                                    week={w.week}
                                    isCurrentWeek={w.week === current.week && w.year === current.year}
                                    hasComment={hasComment || hasAssignmentComment}
                                    assignmentCount={cellAssignments.length}
                                    onClick={() => setDetailWeek({ year: w.year, week: w.week })}
                                  >
                                    {cellAssignments.map(assign => {
                                      const user = uzytkownicy.find(u => u.id === assign.uzytkownikId);
                                      return (
                                        <AssignmentChip
                                          key={assign.id}
                                          assignment={assign}
                                          user={user}
                                          onRemove={() => usunPrzypisanie(assign.id)}
                                          onComment={() => openAssignmentComment(assign.id, assign.komentarz || '')}
                                          compact={true}
                                        />
                                      );
                                    })}
                                  </WeekCell>
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {/* === YEAR VIEW === */}
                {timeScale === 'year' && (
                  <table className="border-collapse w-full">
                    <thead className="sticky top-0 z-30">
                      <tr>
                        <th className={`w-[180px] min-w-[180px] p-2 text-left font-bold text-gray-700 text-sm border-b-2 border-r-2 border-gray-300 ${viewMode === 'przyczepnosc' ? 'bg-orange-50' : 'bg-blue-50'}`}>
                          📋 {activeYear}
                        </th>
                        {weeks.map((w) => (
                          <th 
                            key={`${w.year}-${w.week}`} 
                            className={`w-10 min-w-[40px] p-1 text-center text-xs font-bold border-b-2 border-r border-gray-200 cursor-pointer transition-colors
                              ${w.week === current.week && w.year === current.year 
                                ? (viewMode === 'przyczepnosc' ? 'bg-orange-300 hover:bg-orange-400' : 'bg-blue-300 hover:bg-blue-400') 
                                : (viewMode === 'przyczepnosc' ? 'bg-orange-50 hover:bg-orange-100' : 'bg-blue-50 hover:bg-blue-100')
                              }`}
                            onClick={() => setDetailWeek({ year: w.year, week: w.week })}
                            title={`KW ${w.week} - kliknij aby zobaczyć szczegóły`}
                          >
                            {w.week}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {displayedProjects.length === 0 ? (
                        <tr>
                          <td colSpan={1 + weeks.length} className="p-12 text-center text-gray-400 text-lg">
                            {searchTerm ? 'Brak wyników.' : 'Brak projektów.'}
                          </td>
                        </tr>
                      ) : (
                        displayedProjects.map(projekt => (
                          <tr key={projekt.id} className="hover:bg-slate-50/30">
                            <td className="p-0 border-b border-r-2 border-gray-300 bg-white sticky left-0 z-10">
                              <ProjectRowHeader
                                projekt={projekt}
                                viewMode={viewMode}
                                activeYear={activeYear}
                                activeWeek={activeWeek}
                                onTogglePause={() => toggleProjectPause(projekt.id, projekt.status)}
                                onEditComment={() => openProjectComment(projekt.id, activeYear, activeWeek)}
                                compact={true}
                              />
                            </td>
                            {weeks.map((w) => {
                              const cellAssignments = filteredAssignments.filter(
                                a => a.projektId === projekt.id && a.rok === w.year && a.tydzien === w.week
                              );
                              const kwKey = `${w.year}_${w.week}`;
                              const hasComment = !!(projekt.uwagiPerKw?.[kwKey]);
                              const hasAssignmentComment = cellAssignments.some(a => a.komentarz);
                              
                              return (
                                <td key={`${projekt.id}-${w.year}-${w.week}`} className="p-0 border-b border-r border-gray-200">
                                  <WeekCell
                                    projectId={projekt.id}
                                    year={w.year}
                                    week={w.week}
                                    isCurrentWeek={w.week === current.week && w.year === current.year}
                                    hasComment={hasComment || hasAssignmentComment}
                                    assignmentCount={cellAssignments.length}
                                    compact={true}
                                    onClick={() => setDetailWeek({ year: w.year, week: w.week })}
                                  >
                                    {null}
                                  </WeekCell>
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR - Stats (only for 2KW view) */}
          {timeScale === '2kw' && (
            <StatsPanel 
              activeYear={activeYear}
              activeWeek={activeWeek}
              assignments={przypisania}
              users={uzytkownicy}
              projekty={projekty}
              viewMode={viewMode}
            />
          )}
        </div>

        {/* DETAIL MODAL (for month/year view) - moved outside layout to overlay properly */}
        {detailWeek && (timeScale === 'month' || timeScale === 'year') && (
          <WeekDetailPanel
            year={detailWeek.year}
            week={detailWeek.week}
            projekty={projekty}
            assignments={przypisania}
            users={uzytkownicy}
            viewMode={viewMode}
            onClose={() => setDetailWeek(null)}
            onRemoveAssignment={usunPrzypisanie}
            onNavigate={(y, w) => {
              setActiveYear(y);
              setActiveWeek(w);
              setTimeScale('2kw');
            }}
          />
        )}
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {dragItem?.type === 'worker' && (
          <div className="flex items-center gap-3 p-3 bg-white border-2 border-indigo-500 rounded-xl shadow-2xl">
            <div className={`w-10 h-10 rounded-full ${dragItem.user.kolor} flex items-center justify-center text-white font-bold shadow-lg`}>
              {dragItem.user.imie.charAt(0).toUpperCase()}
            </div>
            <span className="font-bold text-base">{dragItem.user.imie}</span>
          </div>
        )}
        {dragItem?.type === 'move' && (
          <div className="flex items-center gap-2 p-3 bg-white border-2 border-indigo-500 rounded-xl shadow-2xl">
            <div className={`w-8 h-8 rounded-full ${dragItem.user?.kolor || 'bg-gray-400'} flex items-center justify-center text-white text-sm font-bold`}>
              {dragItem.user?.imie?.charAt(0).toUpperCase() || '?'}
            </div>
            <span className="font-bold">{dragItem.user?.imie || '?'}</span>
          </div>
        )}
      </DragOverlay>

      {/* Assignment Comment Modal */}
      <CommentModal
        isOpen={assignmentCommentModal.isOpen}
        onClose={() => setAssignmentCommentModal({ isOpen: false, assignmentId: null, value: '' })}
        title="Komentarz do przypisania"
        value={assignmentCommentModal.value}
        onChange={(v) => setAssignmentCommentModal(prev => ({ ...prev, value: v }))}
        onSave={saveAssignmentComment}
        onDelete={deleteAssignmentComment}
        showDelete={true}
      />

      {/* Project Comment Modal */}
      <CommentModal
        isOpen={projectCommentModal.isOpen}
        onClose={() => setProjectCommentModal({ isOpen: false, projectId: null, year: 0, week: 0, value: '' })}
        title={`Notatka do projektu (KW ${projectCommentModal.week})`}
        value={projectCommentModal.value}
        onChange={(v) => setProjectCommentModal(prev => ({ ...prev, value: v }))}
        onSave={saveProjectComment}
        onDelete={deleteProjectComment}
        showDelete={true}
      />

      {/* Worker Comment Modal */}
      <CommentModal
        isOpen={workerCommentModal.isOpen}
        onClose={() => setWorkerCommentModal({ isOpen: false, userId: null, value: '' })}
        title={`Komentarz pracownika (KW ${activeWeek})`}
        value={workerCommentModal.value}
        onChange={(v) => setWorkerCommentModal(prev => ({ ...prev, value: v }))}
        onSave={saveWorkerComment}
        onDelete={deleteWorkerComment}
        showDelete={true}
      />
    </DndContext>
  );
}
