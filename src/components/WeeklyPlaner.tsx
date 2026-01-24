'use client';

import React from 'react';
import { useStore } from '@/lib/store-db';
import { DndContext, DragOverlay, useDraggable, useDroppable, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { HelpCircle, Trash2, Clock, User, ImageIcon } from 'lucide-react';
import { Projekt, Uzytkownik, Przypisanie } from '@/types';
import { useState } from 'react';

// Draggable Sidebar User Item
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
            className={`flex items-center gap-2 p-2 mb-2 bg-white border border-gray-200 rounded-md shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing`}
        >
            <div className={`w-8 h-8 rounded-full ${user.kolor} flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm shrink-0`}>
                {user.imie.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-gray-700 truncate select-none">{user.imie}</span>
        </div>
    );
}

// Assignment Item (Assigned User in a Slot)
function AssignedWorker({ assignment, user, onRemove }: { assignment: Przypisanie, user: Uzytkownik, onRemove: (id: string) => void }) {
    return (
         <div className={`
            group relative flex items-center gap-1.5 p-1 px-2 rounded-full border border-gray-200 text-xs font-medium shadow-sm bg-white
            hover:border-red-200 transition-colors
         `}>
             <div className={`w-4 h-4 rounded-full ${user.kolor} flex items-center justify-center text-white text-[9px] shrink-0`}>
                 {user.imie.charAt(0).toUpperCase()}
             </div>
             <span className="truncate max-w-[60px]">{user.imie}</span>
             <button
                 onClick={(e) => { e.stopPropagation(); onRemove(assignment.id); }}
                 className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-red-50 text-red-400 hover:text-red-600 rounded-full transition-all"
             >
                 <Trash2 className="w-3 h-3" />
             </button>
         </div>
    );
}

// Droppable Slot (Cell)
function PlanerCell({ project, dayIndex, shift, assignments, users, onRemove }: { 
    project: Projekt; 
    dayIndex: number; 
    shift: number; 
    assignments: Przypisanie[];
    users: Uzytkownik[];
    onRemove: (id: string) => void;
}) {
    const { isOver, setNodeRef } = useDroppable({
        id: `${project.id}|${dayIndex}|${shift}`, 
        data: { projectId: project.id, dayInd: dayIndex, shiftNum: shift }
    });

    const shiftColors = {
        1: 'bg-white',
        2: 'bg-slate-50/50',
        3: 'bg-gray-100/50'
    };

    const isOverClass = isOver ? 'ring-2 ring-inset ring-blue-500 bg-blue-50' : '';

    return (
        <div 
            ref={setNodeRef}
            className={`
                h-full min-h-[60px] p-1 border-r border-gray-100 flex flex-wrap content-start gap-1 transition-colors
                ${shiftColors[shift as 1|2|3]}
                ${isOverClass}
            `}
        >
            {assignments.length > 0 ? (
                assignments.map(a => {
                    const u = users.find(user => user.id === a.uzytkownikId);
                    if (!u) return null;
                    return <AssignedWorker key={a.id} assignment={a} user={u} onRemove={onRemove} />;
                })
            ) : (
                <div className="w-full h-full flex items-center justify-center opacity-0 hover:opacity-100">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-200"></div>
                </div>
            )}
        </div>
    );
}

const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek'];
const SHIFTS = [1, 2, 3] as const;

export default function WeeklyPlaner() {
    const { projekty, uzytkownicy, przypisania, dodajPrzypisanie, usunPrzypisanie } = useStore();
    const [activeDragUser, setActiveDragUser] = useState<Uzytkownik | null>(null);

    // Sortowanie projektów alfabetycznie
    const sortedProjects = [...projekty].sort((a, b) => a.nazwa.localeCompare(b.nazwa));

    // Handle Drag End
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveDragUser(null);

        if (!over) return;

        // active.id is "user-ID", over.id is "PROJECTID|DAY|SHIFT"
        const userId = active.data.current?.user?.id;
        
        if (userId && over.id) {
            const [projId, dIndex, sNum] = (over.id as string).split('|');
            
            // Prosta walidacja czy użytkownik już tam nie jest?
            // Na razie pozwalamy na duplikaty, ale można to zablokować.
            
            // TODO: Dodać wybór roku i tygodnia z kontekstu
            const currentDate = new Date();
            const currentYear = currentDate.getFullYear();
            const currentWeek = Math.ceil((currentDate.getTime() - new Date(currentYear, 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000));
            
            dodajPrzypisanie({
                projektId: projId,
                uzytkownikId: userId,
                typZadania: 'audyt',
                rok: currentYear,
                tydzien: currentWeek,
                zmiana: parseInt(sNum) as 1|2|3,
            });
        }
    };

    const handleDragStart = (event: DragStartEvent) => {
        if (event.active.data.current?.type === 'user') {
            setActiveDragUser(event.active.data.current.user);
        }
    }

    return (
        <DndContext onDragEnd={handleDragEnd} onDragStart={handleDragStart}>
            <div className="flex h-full overflow-hidden bg-white rounded-lg shadow-sm border border-gray-200">
                
                {/* 1. Sidebar - Pracownicy */}
                <div className="w-64 bg-slate-50 border-r border-gray-200 flex flex-col shrink-0">
                    <div className="p-4 border-b border-gray-200 bg-white">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                             <User className="w-5 h-5 text-indigo-600" /> Zasoby
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">Przeciągnij pracownika na grafik</p>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-3">
                        {uzytkownicy.length === 0 ? (
                            <div className="text-center py-8 text-gray-400 text-xs">Brak pracowników. Dodaj ich w ustawieniach.</div>
                        ) : (
                            uzytkownicy.map(u => <DraggableWorker key={u.id} user={u} />)
                        )}
                    </div>
                </div>

                {/* 2. Main Planer Table */}
                <div className="flex-1 overflow-auto bg-white relative">
                   <div className="min-w-[1500px]"> {/* Szeroki kontener żeby zmieścić kolumny dni */}
                        
                        {/* Table Header */}
                        <div className="sticky top-0 z-20 bg-white shadow-sm border-b border-gray-200 flex">
                            {/* Sticky Left Column Header */}
                            <div className="w-[350px] shrink-0 sticky left-0 z-30 bg-gray-100 border-r border-gray-300 p-3 font-bold text-gray-700 text-sm flex items-center">
                                Projekt / Części
                            </div>

                            {/* Days Headers */}
                            {DAYS.map((day, dIdx) => (
                                <div key={day} className="flex-1 border-r border-gray-300 last:border-r-0">
                                    <div className="p-2 text-center text-sm font-bold bg-slate-100 border-b border-gray-300 text-slate-800 uppercase tracking-wide">
                                        {day}
                                    </div>
                                    <div className="grid grid-cols-3">
                                        <div className="text-[10px] text-center bg-white text-gray-500 py-1 border-r border-gray-100">Zm 1</div>
                                        <div className="text-[10px] text-center bg-slate-50 text-gray-500 py-1 border-r border-gray-100">Zm 2</div>
                                        <div className="text-[10px] text-center bg-gray-100 text-gray-500 py-1">Zm 3</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Table Body */}
                        <div className="divide-y divide-gray-200">
                            {sortedProjects.map((proj) => (
                                <div key={proj.id} className="flex group hover:bg-slate-50/30 transition-colors">
                                    
                                    {/* Projekt Info (Sticky Left) */}
                                    <div className="w-[350px] shrink-0 sticky left-0 z-10 bg-white border-r border-gray-300 p-4 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] group-hover:bg-slate-50 transition-colors">
                                        <div className="flex items-start justify-between mb-1">
                                            <div>
                                                <div className="text-sm font-bold text-slate-900 leading-tight">{proj.nazwa}</div>
                                                <div className="text-xs text-slate-500 font-medium">{proj.klient}</div>
                                            </div>
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold uppercase whitespace-nowrap">
                                                {proj.typ}
                                            </span>
                                        </div>
                                        
                                        <div className="mt-3 space-y-2">
                                            {/* Info O czasie */}
                                            {(proj.czasPrzewidywany ?? 0) > 0 && (
                                                <div className="flex items-center gap-1.5 text-xs text-orange-600 font-semibold bg-orange-50 px-2 py-1 rounded w-fit">
                                                    <Clock className="w-3 h-3" />
                                                    {Math.floor((proj.czasPrzewidywany ?? 0) / 60)}h {(proj.czasPrzewidywany ?? 0) % 60}m
                                                </div>
                                            )}

                                            {/* Lista części */}
                                            {proj.czesci.length > 0 && (
                                                <div className="mt-2 text-xs text-gray-600 bg-gray-50 rounded p-2 border border-gray-100">
                                                    <div className="font-semibold mb-1.5 text-gray-500 uppercase text-[9px]">Lista Części:</div>
                                                    {proj.czesci.map(c => (
                                                        <div key={c.id} className="flex items-center justify-between py-0.5 border-b border-gray-200/50 last:border-0 hover:bg-white pl-1 rounded">
                                                            <div className="flex items-center gap-2 overflow-hidden">
                                                                {c.zdjecie ? (
                                                                    <img src={c.zdjecie} className="w-4 h-4 rounded object-cover border border-gray-300 shrink-0" />
                                                                ) : <div className="w-4 h-4 shrink-0" />}
                                                                <span className="truncate">{c.nazwa}</span>
                                                                {c.sapNumer && <span className="text-[9px] text-gray-400">({c.sapNumer})</span>}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Grid Cells */}
                                    {DAYS.map((_, dayIdx) => (
                                        <div key={dayIdx} className="flex-1 border-r border-gray-300 grid grid-cols-3 last:border-r-0">
                                            {SHIFTS.map((shift) => (
                                                <div key={shift} className="relative">
                                                     <PlanerCell 
                                                        project={proj} 
                                                        dayIndex={dayIdx} 
                                                        shift={shift} 
                                                        users={uzytkownicy}
                                                        onRemove={usunPrzypisanie}
                                                        assignments={przypisania.filter(a => 
                                                            a.projektId === proj.id && 
                                                            a.zmiana === shift
                                                        )}
                                                     />
                                                </div>
                                            ))}
                                        </div>
                                    ))}

                                </div>
                            ))}
                        </div>
                        
                        {/* Empty State */}
                        {projekty.length === 0 && (
                            <div className="p-12 text-center text-gray-400">
                                <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>Brak projektów do zaplanowania.</p>
                            </div>
                        )}
                   </div>
                </div>

                {/* Drag Overlay - To co lata za kursorem */}
                <DragOverlay>
                    {activeDragUser ? (
                       <div className="flex items-center gap-2 p-2 bg-white border border-blue-500 rounded-lg shadow-xl opacity-90 scale-105 rotate-3 cursor-grabbing">
                            <div className={`w-8 h-8 rounded-full ${activeDragUser.kolor} flex items-center justify-center text-white text-xs font-bold`}>
                                {activeDragUser.imie.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-bold text-gray-800">{activeDragUser.imie}</span>
                        </div>
                    ) : null}
                </DragOverlay>

            </div>
        </DndContext>
    );
}
