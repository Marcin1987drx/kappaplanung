'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store-db';
import { DndContext, DragOverlay, useDraggable, useDroppable, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { User, Trash2, ChevronRight, ChevronDown, Wrench, Ruler, Component as ComponentIcon, Microscope, LayoutGrid, Clock } from 'lucide-react';
import { Projekt, Uzytkownik, Przypisanie, TypZadania, CzescProjektu } from '@/types';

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
// 2. Assigned Worker Chip
// ----------------------------------------------------------------------
function AssignedWorker({ assignment, user, onRemove }: { assignment: Przypisanie, user: Uzytkownik, onRemove: (id: string) => void }) {
    return (
         <div 
            title={user.imie}
            className={`
                group/chip relative flex items-center justify-center w-6 h-6 rounded-full border border-gray-200 shadow-sm bg-white
                hover:scale-110 transition-transform cursor-default z-10
            `}
         >
             <div className={`w-full h-full rounded-full ${user.kolor} flex items-center justify-center text-white text-[9px] font-bold`}>
                 {user.imie.charAt(0).toUpperCase()}
             </div>
             
             {/* Delete Button (Visible on Hover) */}
             <button
                 onClick={(e) => { e.stopPropagation(); onRemove(assignment.id); }}
                 className="absolute -top-2 -right-2 hidden group-hover/chip:flex w-4 h-4 bg-red-500 text-white rounded-full items-center justify-center shadow-md hover:bg-red-600 z-20"
             >
                 <Trash2 className="w-2.5 h-2.5" />
             </button>
         </div>
    );
}

// ----------------------------------------------------------------------
// 3. Droppable Slot (Cell)
// ----------------------------------------------------------------------
// ID Format: "PROJ_ID::TYP::CZESC_ID::DAY::SHIFT"
function PlanerCell({ 
    projId, 
    typ, 
    czescId, 
    dayIndex, 
    shift, 
    assignments, 
    users, 
    onRemove 
}: { 
    projId: string;
    typ: TypZadania;
    czescId?: string;
    dayIndex: number; 
    shift: number; 
    assignments: Przypisanie[];
    users: Uzytkownik[];
    onRemove: (id: string) => void;
}) {
    // Generate unique ID for dnd-kit
    const slotId = `${projId}::${typ}::${czescId || 'null'}::${dayIndex}::${shift}`;

    const { isOver, setNodeRef } = useDroppable({
        id: slotId,
        data: { projId, typ, czescId, dayIndex, shift }
    });

    const shiftBg = shift === 1 ? 'bg-white' : shift === 2 ? 'bg-slate-50/70' : 'bg-gray-100/70';
    const isOverClass = isOver ? '!bg-blue-100 ring-inset ring-2 ring-blue-500' : '';

    return (
        <div 
            ref={setNodeRef}
            className={`
                h-full min-h-[42px] px-1 py-1 border-r border-gray-200/60
                flex flex-wrap items-center content-center gap-1 transition-colors
                ${shiftBg} ${isOverClass}
            `}
        >
            {assignments.map(a => {
                const u = users.find(user => user.id === a.uzytkownikId);
                if (!u) return null;
                return <AssignedWorker key={a.id} assignment={a} user={u} onRemove={onRemove} />;
            })}
        </div>
    );
}

// ----------------------------------------------------------------------
// 4. Constants
// ----------------------------------------------------------------------
const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek'];
const SHIFTS = [1, 2, 3] as const;

// ----------------------------------------------------------------------
// 5. Main Component
// ----------------------------------------------------------------------
export default function WeeklyPlaner() {
    const { projekty, uzytkownicy, przypisania, dodajPrzypisanie, usunPrzypisanie } = useStore();
    const [activeDragUser, setActiveDragUser] = useState<Uzytkownik | null>(null);
    const [openProjects, setOpenProjects] = useState<Set<string>>(new Set());

    // Toggle project collapse
    const toggleProject = (pid: string) => {
        const newSet = new Set(openProjects);
        if (newSet.has(pid)) newSet.delete(pid);
        else newSet.add(pid);
        setOpenProjects(newSet);
    };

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

        // Parse Slot ID: "PROJ_ID::TYP::CZESC_ID::DAY::SHIFT"
        const parts = (over.id as string).split('::');
        if (parts.length !== 5) return;

        const [pId, typeStr, cIdStr, dIdxStr, sNumStr] = parts;

        // TODO: Dodać wybór roku i tygodnia z kontekstu
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentWeek = Math.ceil((currentDate.getTime() - new Date(currentYear, 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000));

        dodajPrzypisanie({
            projektId: pId,
            uzytkownikId: userId,
            typZadania: typeStr as TypZadania,
            czescId: cIdStr !== 'null' ? cIdStr : undefined,
            rok: currentYear,
            tydzien: currentWeek,
            zmiana: parseInt(sNumStr) as 1|2|3
        });
    };

    // Helper to render a full row (label + 5 days * 3 shifts)
    const renderRow = (
        projId: string, 
        label: React.ReactNode, 
        typ: TypZadania, 
        czescId: string | undefined, 
        icon: React.ReactNode,
        bgColor = "bg-white"
    ) => {
        return (
            <div className={`flex hover:bg-slate-50 transition-colors border-b border-gray-100 ${bgColor}`}>
                {/* Left Label */}
                <div className="w-[350px] shrink-0 sticky left-0 z-10 bg-inherit border-r border-gray-300 flex items-center px-4 py-2 text-sm shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                     <span className="text-gray-400 mr-2 shrink-0">{icon}</span>
                     <span className="truncate text-gray-700 font-medium">{label}</span>
                </div>

                {/* Grid Cells */}
                {DAYS.map((_, dIdx) => (
                    <div key={dIdx} className="flex-1 border-r border-gray-300 grid grid-cols-3 last:border-r-0">
                        {SHIFTS.map(shift => (
                            <PlanerCell 
                                key={shift}
                                projId={projId}
                                typ={typ}
                                czescId={czescId}
                                dayIndex={dIdx}
                                shift={shift}
                                users={uzytkownicy}
                                assignments={przypisania.filter(a => 
                                    a.projektId === projId &&
                                    a.zmiana === shift &&
                                    a.typZadania === typ &&
                                    (typ === 'czesc' ? a.czescId === czescId : true)
                                )}
                                onRemove={usunPrzypisanie}
                            />
                        ))}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <DndContext onDragEnd={handleDragEnd} onDragStart={handleDragStart}>
            <div className="flex h-full overflow-hidden bg-white rounded-lg shadow-sm border border-gray-200">
                
                {/* LEFT SIDEBAR: USERS */}
                <div className="w-64 bg-slate-50 border-r border-gray-200 flex flex-col shrink-0 z-40">
                    <div className="p-4 border-b border-gray-200 bg-white">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                             <User className="w-5 h-5 text-indigo-600" /> Zespół
                        </h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3">
                        {uzytkownicy.length === 0 ? (
                            <div className="text-center py-8 text-gray-400 text-xs">Dodaj pracowników w ustawieniach</div>
                        ) : (
                            uzytkownicy.map(u => <DraggableWorker key={u.id} user={u} />)
                        )}
                    </div>
                </div>

                {/* MAIN PLANNER AREA */}
                <div className="flex-1 overflow-auto bg-white relative" id="planner-scroll-container">
                    <div className="min-w-[1600px]">
                        
                        {/* 1. HEADER ROW */}
                        <div className="sticky top-0 z-30 bg-white shadow-sm border-b border-gray-200 flex">
                            <div className="w-[350px] shrink-0 sticky left-0 z-40 bg-gray-100 border-r border-gray-300 p-3 font-bold text-gray-700 text-sm flex items-center justify-between">
                                <span>Projekt / Zadanie</span>
                                <span className="text-[10px] text-gray-400 font-normal">Kliknij projekt, aby rozwinąć</span>
                            </div>
                            {DAYS.map(day => (
                                <div key={day} className="flex-1 border-r border-gray-300 last:border-r-0">
                                    <div className="p-1.5 text-center text-xs font-bold bg-slate-100 border-b border-gray-300 text-slate-800 uppercase tracking-wide">
                                        {day}
                                    </div>
                                    <div className="grid grid-cols-3">
                                        <div className="text-[9px] text-center bg-white text-gray-400 py-0.5 border-r border-gray-100">Zm 1</div>
                                        <div className="text-[9px] text-center bg-slate-50 text-gray-400 py-0.5 border-r border-gray-100">Zm 2</div>
                                        <div className="text-[9px] text-center bg-gray-100 text-gray-400 py-0.5">Zm 3</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* 2. PROJECT LIST */}
                        <div className="pb-20">
                            {sortedProjects.map(proj => {
                                const isOpen = openProjects.has(proj.id);

                                return (
                                    <React.Fragment key={proj.id}>
                                        {/* PROJECT HEADER ROW */}
                                        <div 
                                            onClick={() => toggleProject(proj.id)}
                                            className="sticky left-0 z-20 flex items-center w-full border-b border-gray-300 bg-white hover:bg-slate-50 cursor-pointer group"
                                        >
                                            {/* Project Name Cell (Sticky Left) */}
                                            <div className="w-[350px] shrink-0 sticky left-0 z-20 bg-slate-100 border-r border-gray-300 p-3 flex items-center shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                                <button className="mr-2 p-1 rounded hover:bg-gray-200 text-gray-500">
                                                    {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                                </button>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-sm text-slate-800 truncate">{proj.nazwa}</span>
                                                        <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 rounded-full font-bold uppercase">{proj.typ}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
                                                        <span className="truncate max-w-[120px]">{proj.klient}</span>
                                                        {(proj.czasPrzewidywany ?? 0) > 0 && (
                                                            <span className="flex items-center gap-1 text-orange-600 bg-orange-50 px-1 rounded">
                                                                <Clock className="w-3 h-3" /> {Math.floor((proj.czasPrzewidywany ?? 0)/60)}h {(proj.czasPrzewidywany ?? 0)%60}m
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Empty Placeholder for grid area next to header (Optional: could put summary here) */}
                                            <div className="flex-1 bg-slate-50/50 h-full min-h-[50px] flex items-center px-4 text-xs text-gray-400 italic border-b border-gray-200">
                                                {isOpen ? '' : `${proj.czesci.length} części | Rozwiń aby planować`}
                                            </div>
                                        </div>

                                        {/* EXPANDED ROWS */}
                                        {isOpen && (
                                            <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                                
                                                {/* 1. OGÓLNE / AUDYT */}
                                                {renderRow(proj.id, "Audyt / Ogólne", 'audyt', undefined, <Microscope className="w-4 h-4 text-purple-500"/>, "bg-purple-50/10")}

                                                {/* 2. CZĘŚCI (Iteracja) */}
                                                {proj.czesci.map(czesc => (
                                                    renderRow(
                                                        proj.id, 
                                                        <div className="flex items-center gap-2">
                                                            {czesc.zdjecie ? (
                                                                <img src={czesc.zdjecie} className="w-5 h-5 object-cover rounded border border-gray-200" />
                                                            ) : <div className="w-5 h-5 bg-gray-100 rounded border border-gray-200" />}
                                                            <span>{czesc.nazwa}</span>
                                                            {czesc.sapNumer && <span className="text-[9px] text-gray-400 font-mono">({czesc.sapNumer})</span>}
                                                        </div>, 
                                                        'czesc', 
                                                        czesc.id, 
                                                        <ComponentIcon className="w-4 h-4 text-blue-500" />
                                                    )
                                                ))}
                                                
                                                {/* 3. PRZYCZEPNOŚĆ */}
                                                {renderRow(proj.id, "Przyczepność", 'przyczepnosc', undefined, <Wrench className="w-4 h-4 text-orange-500"/>, "bg-orange-50/10")}

                                                {/* 4. MESSLEHRE */}
                                                {renderRow(proj.id, "Messlehre", 'messlehre', undefined, <Ruler className="w-4 h-4 text-green-500"/>, "bg-green-50/10")}
                                            </div>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>

                    </div>
                </div>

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

            </div>
        </DndContext>
    );
}
