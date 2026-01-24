'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store-db';
import { DndContext, DragOverlay, useDraggable, useDroppable, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { User, ChevronRight, ChevronDown, Wrench, Ruler, Component as ComponentIcon, Microscope, Trash2 } from 'lucide-react';
import { Projekt, Uzytkownik, Przypisanie, TypZadania } from '@/types';

// ----------------------------------------------------------------------
// 1. Utilities for Weeks
// ----------------------------------------------------------------------
function getCurrentWeek() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return { year: d.getFullYear(), week: weekNo };
}

function getNextWeeks(count: number) {
    const weeks = [];
    let { year, week } = getCurrentWeek();
    for (let i = 0; i < count; i++) {
        weeks.push({ year, week });
        week++;
        if (week > 52) { // Simple overflow check
            week = 1;
            year++;
        }
    }
    return weeks;
}

// ----------------------------------------------------------------------
// 2. Sidebar User (Draggable)
// ----------------------------------------------------------------------
function DraggableWorker({ user }: { user: Uzytkownik }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `sidebar-${user.id}`,
        data: { type: 'new-user', user }
    });

    const style = isDragging ? { opacity: 0.5 } : undefined;

    return (
        <div 
            ref={setNodeRef} 
            {...listeners} 
            {...attributes} 
            style={style}
            className="flex items-center gap-3 p-3 mb-2 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing transition-all hover:bg-slate-50"
        >
            <div className={`w-10 h-10 rounded-full ${user.kolor} flex items-center justify-center text-white font-bold border-2 border-white shadow-sm shrink-0`}>
                {user.imie.charAt(0).toUpperCase()}
            </div>
            <span className="font-semibold text-gray-700">{user.imie}</span>
        </div>
    );
}

// ----------------------------------------------------------------------
// 3. Assignment Chip (Draggable within Grid)
// ----------------------------------------------------------------------
function AssignedChip({ assignment, user, onRemove }: { assignment: Przypisanie, user: Uzytkownik, onRemove: (id: string) => void }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `assign-${assignment.id}`,
        data: { type: 'move-assign', assignment, user }
    });

    // Visual styles based on Task Type
    let borderClass = 'border-gray-200';
    let bgClass = 'bg-white';
    let icon = null;

    if (assignment.typZadania === 'przyczepnosc') {
        borderClass = 'border-orange-300';
        bgClass = 'bg-orange-50';
        icon = <Wrench className="w-3 h-3 text-orange-500" />;
    } else if (assignment.typZadania === 'messlehre') {
        borderClass = 'border-green-300';
        bgClass = 'bg-green-50';
        icon = <Ruler className="w-3 h-3 text-green-500" />;
    } else if (assignment.typZadania === 'czesc') {
        borderClass = 'border-blue-300';
        bgClass = 'bg-blue-50';
        icon = <ComponentIcon className="w-3 h-3 text-blue-500" />;
    } else {
        // Audyt / Default
        icon = <Microscope className="w-3 h-3 text-purple-400 opacity-50" />;
    }

    if (isDragging) return <div ref={setNodeRef} className="opacity-0" />;

    return (
        <div 
            ref={setNodeRef}
            {...listeners}
            {...attributes}
            className={`
                group relative flex items-center gap-2 px-2 py-1.5 rounded-full border shadow-sm transition-all cursor-grab active:cursor-grabbing
                ${borderClass} ${bgClass} hover:shadow-md min-w-[100px] max-w-[160px]
            `}
        >
            <div className={`w-6 h-6 rounded-full ${user.kolor} flex items-center justify-center text-white text-[10px] font-bold shrink-0 shadow-sm border border-white`}>
                {user.imie.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col overflow-hidden">
                <span className="text-xs font-bold text-gray-700 truncate">{user.imie}</span>
            </div>
            <div className="ml-auto">{icon}</div>

            <button
                 onClick={(e) => { e.stopPropagation(); onRemove(assignment.id); }}
                 className="absolute -top-1 -right-1 hidden group-hover:flex w-5 h-5 bg-red-500 text-white rounded-full items-center justify-center shadow-sm z-10 hover:bg-red-600"
            >
                <Trash2 className="w-3 h-3" />
            </button>
        </div>
    );
}

// ----------------------------------------------------------------------
// 4. Droppable Grid Cell
// ----------------------------------------------------------------------
function Cell({ 
    projId, 
    year, 
    week, 
    type, 
    czescId, 
    assignments, 
    users, 
    onRemove,
    children 
}: { 
    projId: string, 
    year: number, 
    week: number, 
    type?: TypZadania, // If set, this cell targets specific task type
    czescId?: string,
    assignments: Przypisanie[],
    users: Uzytkownik[],
    onRemove: (id: string) => void,
    children?: React.ReactNode
}) {
    // Unique ID: PROJ::YEAR::WEEK::TYPE[::PART_ID]
    const cellId = `${projId}::${year}::${week}::${type || 'general'}::${czescId || 'none'}`;

    const { isOver, setNodeRef } = useDroppable({
        id: cellId,
        data: { projId, year, week, type, czescId }
    });

    const isTargeted = isOver;

    return (
        <div 
            ref={setNodeRef}
            className={`
                h-full min-h-[60px] p-2 border-r border-gray-200 
                flex flex-wrap content-start gap-2 transition-colors
                ${isTargeted ? 'bg-indigo-50 ring-2 ring-indigo-300 ring-inset' : 'hover:bg-gray-50/50'}
            `}
        >
            {assignments.map(a => {
                const u = users.find(user => user.id === a.uzytkownikId);
                if (!u) return null;
                return <AssignedChip key={a.id} assignment={a} user={u} onRemove={onRemove} />;
            })}
            {children}
        </div>
    );
}

// ----------------------------------------------------------------------
// 5. Main Component
// ----------------------------------------------------------------------
export default function LongTermPlanner() {
    const { projekty, uzytkownicy, przypisania, dodajPrzypisanie, usunPrzypisanie, edytujUzytkownika } = useStore();
    const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
    
    // Config: How many weeks to show
    const weeks = getNextWeeks(5);

    const toggleExpand = (id: string) => {
        const next = new Set(expandedProjects);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setExpandedProjects(next);
    };

    // DND Handlers
    const [dragItem, setDragItem] = useState<any>(null);

    const handleDragStart = (e: DragStartEvent) => {
        setDragItem(e.active.data.current);
    };

    const handleDragEnd = (e: DragEndEvent) => {
        const { active, over } = e;
        setDragItem(null);

        if (!over) return;
        
        // Parse Drop Target
        const targetId = over.id as string;
        const parts = targetId.split('::');
        if (parts.length < 4) return;
        
        const [projId, yStr, wStr, typeStr, czescIdStr] = parts;
        const year = parseInt(yStr);
        const week = parseInt(wStr);
        const type = (typeStr === 'general' ? 'audyt' : typeStr) as TypZadania;
        const czescId = czescIdStr === 'none' ? undefined : czescIdStr;

        // Logic
        const sourceData = active.data.current;

        if (sourceData?.type === 'new-user') {
            // New Assignment
            const user = sourceData.user;
            dodajPrzypisanie({
                projektId: projId,
                uzytkownikId: user.id,
                rok: year,
                tydzien: week,
                typZadania: type,
                czescId
            });
        } else if (sourceData?.type === 'move-assign') {
            // Move Assignment
            const oldAssign = sourceData.assignment as Przypisanie;
            
            // Delete old, create new (simpler than update)
            usunPrzypisanie(oldAssign.id);
            dodajPrzypisanie({
                projektId: projId,
                uzytkownikId: oldAssign.uzytkownikId,
                rok: year,
                tydzien: week,
                typZadania: type,
                czescId
            });
        }
    };

    return (
        <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="flex h-full w-full bg-white overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                
                {/* SIDEBAR */}
                <div className="w-64 bg-slate-50 border-r border-gray-200 flex flex-col shrink-0 z-20">
                    <div className="p-5 border-b border-gray-200 bg-white">
                        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <User className="text-indigo-600 w-5 h-5"/> Pracownicy
                        </h2>
                        <p className="text-xs text-gray-500 mt-1">Przeciągnij na kalendarz</p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 content-start">
                        {uzytkownicy.map(u => <DraggableWorker key={u.id} user={u} />)}
                    </div>
                </div>

                {/* MAIN BOARD */}
                <div className="flex-1 overflow-auto bg-white relative">
                    <div className="min-w-max">
                        
                        {/* HEADER */}
                        <div className="sticky top-0 z-30 flex bg-white border-b border-gray-200 shadow-sm">
                            <div className="w-[300px] shrink-0 p-4 font-bold text-gray-600 bg-gray-50 border-r border-gray-200 flex items-end">
                                PROJEKT
                            </div>
                            {weeks.map(w => (
                                <div key={`${w.year}-${w.week}`} className="w-[220px] shrink-0 p-2 text-center border-r border-gray-200 bg-gray-50">
                                    <div className="text-xs uppercase font-bold text-gray-400">Tydzień</div>
                                    <div className="text-lg font-bold text-indigo-900">KW {w.week}</div>
                                    <div className="text-[10px] text-gray-400">{w.year}</div>
                                </div>
                            ))}
                        </div>

                        {/* ROWS */}
                        <div className="pb-20">
                            {projekty.map(proj => {
                                const isExpanded = expandedProjects.has(proj.id);

                                return (
                                    <div key={proj.id} className="group border-b border-gray-100">
                                        
                                        {/* 1. PROJECT ROW (MAIN) */}
                                        <div className="flex bg-white hover:bg-slate-50 transition-colors">
                                            {/* Project Info Column */}
                                            <div className="w-[300px] shrink-0 p-4 border-r border-gray-200 sticky left-0 bg-white z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] border-b border-gray-100">
                                                <div className="flex items-start gap-2">
                                                    <button 
                                                        onClick={() => toggleExpand(proj.id)}
                                                        className="mt-0.5 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-indigo-600 transition-colors"
                                                    >
                                                        {isExpanded ? <ChevronDown className="w-5 h-5"/> : <ChevronRight className="w-5 h-5"/>}
                                                    </button>
                                                    <div>
                                                        <div className="font-bold text-gray-900 text-lg leading-tight">{proj.nazwa}</div>
                                                        <div className="text-sm text-gray-500 font-medium">{proj.klient}</div>
                                                        <div className="mt-2 flex gap-2">
                                                            <div className="px-2 py-0.5 bg-slate-100 rounded text-[10px] uppercase font-bold text-slate-500">{proj.typ}</div>
                                                            <div className="px-2 py-0.5 bg-blue-50 rounded text-[10px] font-bold text-blue-600 flex items-center gap-1">
                                                                <ComponentIcon className="w-3 h-3"/> {proj.czesci.length} części
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Week Cells for Project */}
                                            {weeks.map(w => {
                                                // If NOT expanded, show ALL assignments (General + Parts)
                                                // If Expanded, show ONLY General assignments
                                                
                                                const projAssigns = przypisania.filter(a => 
                                                    a.projektId === proj.id && 
                                                    a.rok === w.year && 
                                                    a.tydzien === w.week
                                                );

                                                const shownAssigns = isExpanded 
                                                    ? projAssigns.filter(a => a.typZadania === 'audyt') // Only generic shown in main row if expanded
                                                    : projAssigns; // All shown if collapsed

                                                return (
                                                    <div key={`${w.year}-${w.week}`} className="w-[220px] shrink-0 border-r border-gray-200 bg-white min-h-[80px]">
                                                        <Cell 
                                                            projId={proj.id} 
                                                            year={w.year} 
                                                            week={w.week} 
                                                            type="audyt" 
                                                            assignments={shownAssigns}
                                                            users={uzytkownicy}
                                                            onRemove={usunPrzypisanie}
                                                        />
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* 2. EXPANDED DETAIL ROWS */}
                                        {isExpanded && (
                                            <div className="bg-slate-50/50 shadow-inner">
                                                
                                                {/* Specialized Task Rows */}
                                                <div className="flex border-b border-dashed border-gray-200">
                                                    <div className="w-[300px] shrink-0 p-3 pl-12 border-r border-gray-200 text-sm font-medium text-orange-700 flex items-center gap-2 bg-slate-50">
                                                        <Wrench className="w-4 h-4"/> Przyczepność
                                                    </div>
                                                    {weeks.map(w => (
                                                        <div key={`p-${w.week}`} className="w-[220px] shrink-0 border-r border-gray-200 border-dashed">
                                                            <Cell 
                                                                projId={proj.id} year={w.year} week={w.week} type="przyczepnosc"
                                                                assignments={przypisania.filter(a => a.projektId === proj.id && a.rok === w.year && a.tydzien === w.week && a.typZadania === 'przyczepnosc')}
                                                                users={uzytkownicy} onRemove={usunPrzypisanie}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="flex border-b border-dashed border-gray-200">
                                                    <div className="w-[300px] shrink-0 p-3 pl-12 border-r border-gray-200 text-sm font-medium text-green-700 flex items-center gap-2 bg-slate-50">
                                                        <Ruler className="w-4 h-4"/> Messlehre
                                                    </div>
                                                    {weeks.map(w => (
                                                        <div key={`m-${w.week}`} className="w-[220px] shrink-0 border-r border-gray-200 border-dashed">
                                                             <Cell 
                                                                projId={proj.id} year={w.year} week={w.week} type="messlehre"
                                                                assignments={przypisania.filter(a => a.projektId === proj.id && a.rok === w.year && a.tydzien === w.week && a.typZadania === 'messlehre')}
                                                                users={uzytkownicy} onRemove={usunPrzypisanie}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Project Parts Rows */}
                                                {proj.czesci.map(czesc => (
                                                     <div key={czesc.id} className="flex border-b border-dashed border-gray-200 last:border-b-0">
                                                        <div className="w-[300px] shrink-0 p-2 pl-12 border-r border-gray-200 flex items-center gap-3 bg-slate-50">
                                                            {czesc.zdjecie ? (
                                                                <img src={czesc.zdjecie} className="w-8 h-8 rounded object-cover shadow-sm bg-white" />
                                                            ) : <div className="w-8 h-8 rounded bg-blue-100 flex items-center justify-center text-blue-500"><ComponentIcon className="w-4 h-4"/></div>}
                                                            <span className="text-sm text-gray-600 truncate">{czesc.nazwa}</span>
                                                        </div>
                                                        {weeks.map(w => (
                                                            <div key={`c-${czesc.id}-${w.week}`} className="w-[220px] shrink-0 border-r border-gray-200 border-dashed">
                                                                <Cell 
                                                                    projId={proj.id} year={w.year} week={w.week} type="czesc" czescId={czesc.id}
                                                                    assignments={przypisania.filter(a => a.projektId === proj.id && a.rok === w.year && a.tydzien === w.week && a.czescId === czesc.id)}
                                                                    users={uzytkownicy} onRemove={usunPrzypisanie}
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                ))}

                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <DragOverlay>
                    {dragItem?.type === 'new-user' && (
                        <div className="flex items-center gap-2 p-2 bg-white border border-blue-600 rounded-full shadow-2xl opacity-90 scale-110 cursor-grabbing z-50">
                             <div className={`w-8 h-8 rounded-full ${dragItem.user.kolor} flex items-center justify-center text-white text-xs font-bold`}>{dragItem.user.imie.charAt(0)}</div>
                             <span className="font-bold">{dragItem.user.imie}</span>
                        </div>
                    )}
                     {dragItem?.type === 'move-assign' && (
                        <div className="flex items-center gap-2 p-2 bg-white border border-indigo-600 rounded-full shadow-2xl opacity-90 scale-110 cursor-grabbing z-50">
                             <div className={`w-8 h-8 rounded-full ${dragItem.user.kolor} flex items-center justify-center text-white text-xs font-bold`}>{dragItem.user.imie.charAt(0)}</div>
                             <span className="font-bold">{dragItem.user.imie}</span>
                        </div>
                    )}
                </DragOverlay>
            </div>
        </DndContext>
    );
}
