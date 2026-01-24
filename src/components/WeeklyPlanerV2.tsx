'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store-db';
import { DndContext, DragOverlay, useDraggable, useDroppable, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { User, Trash2, Clock, Wrench, Ruler, Component as ComponentIcon, Microscope, Check, X, HelpCircle } from 'lucide-react';
import { Projekt, Uzytkownik, Przypisanie, TypZadania } from '@/types';

// ----------------------------------------------------------------------
// 1. Draggable Sidebar User Item
// ----------------------------------------------------------------------
function DraggableWorker({ user }: { user: Uzytkownik }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `user-${user.id}`,
        data: { type: 'user', user: user }
    });

    const style = isDragging ? { opacity: 0.5 } : undefined;

    return (
        <div 
            ref={setNodeRef} 
            {...listeners} 
            {...attributes} 
            style={style}
            className={`flex items-center gap-2 p-2 mb-2 bg-white border border-gray-200 rounded-md shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing select-none group transition-all`}
        >
            <div className={`w-8 h-8 rounded-full ${user.kolor} flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm shrink-0`}>
                {user.imie.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-gray-700 truncate group-hover:text-blue-600">{user.imie}</span>
        </div>
    );
}

// ----------------------------------------------------------------------
// 2. Assigned Worker Chip (With Visual Context)
// ----------------------------------------------------------------------
function AssignedWorker({ assignment, user, onRemove, project }: { assignment: Przypisanie, user: Uzytkownik, onRemove: (id: string) => void, project: Projekt }) {
    
    // Determine Visual Style based on Context
    let borderClass = 'border-gray-200';
    let bgClass = 'bg-white';
    let icon = null;
    let label = null;

    if (assignment.typZadania === 'przyczepnosc') {
        borderClass = 'border-orange-300';
        bgClass = 'bg-orange-50';
        icon = <Wrench className="w-2.5 h-2.5 text-orange-500" />;
        label = "Przyczepność";
    } else if (assignment.typZadania === 'messlehre') {
        borderClass = 'border-green-300';
        bgClass = 'bg-green-50';
        icon = <Ruler className="w-2.5 h-2.5 text-green-500" />;
        label = "Messlehre";
    } else if (assignment.typZadania === 'czesc' && assignment.czescId) {
        borderClass = 'border-blue-300';
        bgClass = 'bg-blue-50';
        icon = <ComponentIcon className="w-2.5 h-2.5 text-blue-500" />;
        const czesc = project.czesci.find(c => c.id === assignment.czescId);
        label = czesc ? czesc.nazwa : 'Część';
    } else {
        // Audyt / Default
        icon = <Microscope className="w-2.5 h-2.5 text-purple-400 opacity-50" />;
    }

    return (
         <div 
            title={`${user.imie} ${label ? `(${label})` : ''}`}
            className={`
                group/chip relative flex items-center gap-1.5 p-0.5 pr-2 rounded-full border shadow-sm transition-all
                ${borderClass} ${bgClass} hover:shadow-md
            `}
         >
             <div className={`w-5 h-5 rounded-full ${user.kolor} flex items-center justify-center text-white text-[9px] font-bold shrink-0`}>
                 {user.imie.charAt(0).toUpperCase()}
             </div>
             
             <div className="flex flex-col leading-none">
                 <span className="text-[10px] font-semibold text-gray-700">{user.imie}</span>
                 {label && (
                    <span className="text-[8px] text-gray-500 truncate max-w-[60px]">{label}</span>
                 )}
             </div>

             {icon && !label && <div className="ml-auto opacity-70">{icon}</div>}
             
             {/* Delete Button (Visible on Hover) */}
             <button
                 onClick={(e) => { e.stopPropagation(); onRemove(assignment.id); }}
                 className="absolute -top-1 -right-1 hidden group-hover/chip:flex w-4 h-4 bg-red-500 text-white rounded-full items-center justify-center shadow-md hover:bg-red-600 z-20"
             >
                 <Trash2 className="w-2.5 h-2.5" />
             </button>
         </div>
    );
}

// ----------------------------------------------------------------------
// 3. Droppable Slot (Cell)
// ----------------------------------------------------------------------
// ID Format: "PROJ_ID::DAY::SHIFT"
function PlanerCell({ 
    projId, 
    project,
    dayIndex, 
    shift, 
    assignments, 
    users, 
    onRemove 
}: { 
    projId: string;
    project: Projekt;
    dayIndex: number; 
    shift: number; 
    assignments: Przypisanie[];
    users: Uzytkownik[];
    onRemove: (id: string) => void;
}) {
    // Unique ID for dnd-kit
    const slotId = `${projId}::${dayIndex}::${shift}`;

    const { isOver, setNodeRef } = useDroppable({
        id: slotId,
        data: { projId, dayIndex, shift }
    });

    const shiftBg = shift === 1 ? 'bg-white' : shift === 2 ? 'bg-slate-50/70' : 'bg-gray-100/70';
    const isOverClass = isOver ? '!bg-indigo-50 ring-inset ring-2 ring-indigo-400' : '';

    return (
        <div 
            ref={setNodeRef}
            className={`
                h-full min-h-[50px] px-1 py-1 border-r border-gray-200/60
                flex flex-wrap content-start gap-1 transition-colors
                ${shiftBg} ${isOverClass}
            `}
        >
            {assignments.map(a => {
                const u = users.find(user => user.id === a.uzytkownikId);
                if (!u) return null;
                return <AssignedWorker key={a.id} assignment={a} user={u} onRemove={onRemove} project={project} />;
            })}
        </div>
    );
}

// ----------------------------------------------------------------------
// 4. Modal for Task Selection
// ----------------------------------------------------------------------
function TaskSelectionModal({ 
    isOpen, 
    onClose, 
    onConfirm, 
    project 
}: { 
    isOpen: boolean; 
    onClose: () => void; 
    onConfirm: (data: { typ: TypZadania, czescId?: string }) => void;
    project: Projekt | undefined;
}) {
    if (!isOpen || !project) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm border border-gray-200 animate-in fade-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-slate-50 rounded-t-xl">
                    <h3 className="font-bold text-gray-800">Wybierz zadanie</h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full text-gray-500"><X className="w-4 h-4"/></button>
                </div>
                
                <div className="p-3 space-y-2">
                    <button 
                        onClick={() => onConfirm({ typ: 'audyt' })}
                        className="w-full flex items-center gap-3 p-3 text-left border border-gray-200 rounded-lg hover:border-purple-400 hover:bg-purple-50 transition-all group"
                    >
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 group-hover:bg-purple-200">
                            <Microscope className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="font-semibold text-gray-800">Audyt / Ogólne</div>
                            <div className="text-xs text-gray-500">Domyślne przypisanie do projektu</div>
                        </div>
                    </button>

                    <button 
                        onClick={() => onConfirm({ typ: 'przyczepnosc' })}
                        className="w-full flex items-center gap-3 p-3 text-left border border-gray-200 rounded-lg hover:border-orange-400 hover:bg-orange-50 transition-all group"
                    >
                         <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 group-hover:bg-orange-200">
                            <Wrench className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="font-semibold text-gray-800">Przyczepność</div>
                            <div className="text-xs text-gray-500">Specyficzne zadania warsztatowe</div>
                        </div>
                    </button>

                     <button 
                        onClick={() => onConfirm({ typ: 'messlehre' })}
                        className="w-full flex items-center gap-3 p-3 text-left border border-gray-200 rounded-lg hover:border-green-400 hover:bg-green-50 transition-all group"
                    >
                         <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 group-hover:bg-green-200">
                            <Ruler className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="font-semibold text-gray-800">Messlehre</div>
                            <div className="text-xs text-gray-500">Pomiary i kontrola</div>
                        </div>
                    </button>
                    
                    {project.czesci.length > 0 && (
                        <div className="pt-2">
                             <div className="text-xs font-bold text-gray-400 uppercase mb-2 px-1">Konkretne Części</div>
                             <div className="grid grid-cols-2 gap-2">
                                {project.czesci.map(c => (
                                    <button 
                                        key={c.id}
                                        onClick={() => onConfirm({ typ: 'czesc', czescId: c.id })}
                                        className="flex items-center gap-2 p-2 text-xs border border-gray-200 rounded hover:border-blue-400 hover:bg-blue-50 transition-colors text-left"
                                    >
                                        {c.zdjecie ? (
                                            <img src={c.zdjecie} className="w-5 h-5 object-cover rounded shrink-0" />
                                        ) : <ComponentIcon className="w-4 h-4 text-gray-400 shrink-0"/>}
                                        <span className="truncate">{c.nazwa}</span>
                                    </button>
                                ))}
                             </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// ----------------------------------------------------------------------
// 5. Constants
// ----------------------------------------------------------------------
const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek'];
const SHIFTS = [1, 2, 3] as const;

// ----------------------------------------------------------------------
// 6. Main Component
// ----------------------------------------------------------------------
export default function WeeklyPlaner() {
    const { projekty, uzytkownicy, przypisania, dodajPrzypisanie, usunPrzypisanie } = useStore();
    const [activeDragUser, setActiveDragUser] = useState<Uzytkownik | null>(null);

    // Modal State
    const [modalOpen, setModalOpen] = useState(false);
    const [pendingAssignment, setPendingAssignment] = useState<{
        userId: string, 
        projId: string, 
        dayIdx: number, 
        shift: number
    } | null>(null);

    // Sort projects alphabetically
    const sortedProjects = [...projekty].sort((a, b) => a.nazwa.localeCompare(b.nazwa));

    const handleDragStart = (e: DragStartEvent) => {
        if (e.active.data.current?.type === 'user') {
            setActiveDragUser(e.active.data.current.user);
        }
    };

    const handleDragEnd = (e: DragEndEvent) => {
        const { active, over } = e;
        setActiveDragUser(null);
        if (!over) return;

        const userId = active.data.current?.user?.id;
        if (!userId) return;

        // Parse Slot ID: "PROJ_ID::DAY::SHIFT"
        const parts = (over.id as string).split('::');
        if (parts.length !== 3) return;

        const [pId, dIdxStr, sNumStr] = parts;

        // Prepare Pending and Open Modal
        setPendingAssignment({
            userId,
            projId: pId,
            dayIdx: parseInt(dIdxStr),
            shift: parseInt(sNumStr)
        });
        setModalOpen(true);
    };

    const confirmAssignment = (details: { typ: TypZadania, czescId?: string }) => {
        if (!pendingAssignment) return;
        
        dodajPrzypisanie({
            projektId: pendingAssignment.projId,
            uzytkownikId: pendingAssignment.userId,
            rok: new Date().getFullYear(),
            tydzien: 1, // TODO: aktualny tydzień
            zmiana: pendingAssignment.shift as 1|2|3,
            typZadania: details.typ,
            czescId: details.czescId
        });
        
        setModalOpen(false);
        setPendingAssignment(null);
    };

    const activeProjectForModal = pendingAssignment 
        ? projekty.find(p => p.id === pendingAssignment.projId) 
        : undefined;

    return (
        <DndContext onDragEnd={handleDragEnd} onDragStart={handleDragStart}>
            <div className="flex h-full overflow-hidden bg-white rounded-lg shadow-sm border border-gray-200">
                
                {/* LEFT SIDEBAR: USERS */}
                <div className="w-56 bg-white border-r border-gray-200 flex flex-col shrink-0 z-40 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)]">
                    <div className="p-4 border-b border-gray-100 bg-white">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm uppercase tracking-wide">
                             <User className="w-4 h-4 text-indigo-600" /> Dostępni
                        </h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 bg-slate-50/50">
                        {uzytkownicy.length === 0 ? (
                            <div className="text-center py-8 text-gray-400 text-xs">Brak pracowników</div>
                        ) : (
                            uzytkownicy.map(u => <DraggableWorker key={u.id} user={u} />)
                        )}
                    </div>
                </div>

                {/* MAIN PLANNER AREA */}
                <div className="flex-1 overflow-auto bg-white relative" id="planner-scroll-container">
                    <div className="min-w-[1300px]">
                        
                        {/* 1. HEADER ROW */}
                        <div className="sticky top-0 z-30 bg-white shadow-sm border-b border-gray-200 flex">
                            <div className="w-[300px] shrink-0 sticky left-0 z-40 bg-gray-100 border-r border-gray-300 p-3 font-bold text-gray-700 text-sm flex items-center justify-between shadow-[4px_0_5px_-4px_rgba(0,0,0,0.1)]">
                                <span>PROJEKT</span>
                                <span className="text-[10px] text-gray-400 font-normal">KW {new Date().toISOString().slice(0,4)}</span>
                            </div>
                            {DAYS.map(day => (
                                <div key={day} className="flex-1 border-r border-gray-300 last:border-r-0">
                                    <div className="p-1.5 text-center text-xs font-bold bg-slate-100 border-b border-gray-300 text-slate-800 uppercase tracking-wide">
                                        {day}
                                    </div>
                                    <div className="grid grid-cols-3">
                                        <div className="text-[9px] text-center bg-white text-gray-400 py-1 border-r border-gray-100">I</div>
                                        <div className="text-[9px] text-center bg-slate-50 text-gray-400 py-1 border-r border-gray-100">II</div>
                                        <div className="text-[9px] text-center bg-gray-100 text-gray-400 py-1">III</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* 2. PROJECT LIST */}
                        <div className="pb-20">
                            {sortedProjects.map(proj => (
                                <div key={proj.id} className="flex border-b border-gray-200 hover:bg-slate-50 transition-colors">
                                    
                                    {/* Project Header (Sticky Left) */}
                                    <div className="w-[300px] shrink-0 sticky left-0 z-20 bg-white border-r border-gray-300 p-3 shadow-[4px_0_5px_-4px_rgba(0,0,0,0.1)] flex flex-col justify-center group">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-bold text-sm text-slate-900 leading-tight">{proj.nazwa}</span>
                                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-bold uppercase whitespace-nowrap group-hover:bg-blue-100 group-hover:text-blue-700 transition-colors">
                                                {proj.typ}
                                            </span>
                                        </div>
                                        <div className="text-xs text-slate-500 font-medium truncate">{proj.klient}</div>
                                        
                                        {/* Optional details line */}
                                        <div className="flex gap-2 mt-2 opacity-50 group-hover:opacity-100 transition-opacity">
                                            {(proj.czasPrzewidywany ?? 0) > 0 && (
                                                 <div className="flex items-center gap-1 text-[10px] text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded">
                                                    <Clock className="w-3 h-3" />
                                                    {Math.floor((proj.czasPrzewidywany ?? 0) / 60)}h
                                                </div>
                                            )}
                                            {proj.czesci.length > 0 && (
                                                <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded" title="Liczba części">
                                                    <ComponentIcon className="w-3 h-3" />
                                                    {proj.czesci.length}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Grid Slots */}
                                    {DAYS.map((_, dIdx) => (
                                        <div key={dIdx} className="flex-1 border-r border-gray-300 grid grid-cols-3 last:border-r-0">
                                            {SHIFTS.map(shift => (
                                                <PlanerCell 
                                                    key={shift}
                                                    projId={proj.id}
                                                    project={proj}
                                                    dayIndex={dIdx}
                                                    shift={shift}
                                                    users={uzytkownicy}
                                                    assignments={przypisania.filter(a => 
                                                        a.projektId === proj.id &&
                                                        a.zmiana === shift
                                                    )}
                                                    onRemove={usunPrzypisanie}
                                                />
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            ))}

                            {/* Empty State */}
                             {projekty.length === 0 && (
                                <div className="p-12 text-center text-gray-400">
                                    <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                    <p>Brak projektów. Dodaj je w ustawieniach.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Drag Overlay */}
                <DragOverlay>
                    {activeDragUser ? (
                       <div className="flex items-center gap-2 p-2 bg-white border border-blue-600 rounded-full shadow-2xl opacity-90 scale-110 cursor-grabbing z-50">
                            <div className={`w-8 h-8 rounded-full ${activeDragUser.kolor} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                                {activeDragUser.imie.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-bold text-gray-800 pr-2">{activeDragUser.imie}</span>
                        </div>
                    ) : null}
                </DragOverlay>

                {/* Task Selection Modal */}
                <TaskSelectionModal 
                    isOpen={modalOpen} 
                    onClose={() => { setModalOpen(false); setPendingAssignment(null); }}
                    onConfirm={confirmAssignment}
                    project={activeProjectForModal}
                />

            </div>
        </DndContext>
    );
}
