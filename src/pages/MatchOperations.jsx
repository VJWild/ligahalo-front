import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/axios';

const MatchOperations = ({ onClose, activeSeason, activeMatchDay, spartans }) => {
    const [activeTab, setActiveTab] = useState('partidas');
    const [matchStats, setMatchStats] = useState(
        spartans.map(s => ({ id: s.id, name: s.name, kills: 0, assassinations: 0, victory: false }))
    );

    const [tournaments, setTournaments] = useState([]);
    const [resolvingData, setResolvingData] = useState({});
    const [closingData, setClosingData] = useState({ puskas_id: '', puskas_category: '', balon_oro_id: '' });

    const dayNumber = activeMatchDay ? activeMatchDay.day_number : 0;
    // NUEVO: Array de torneos activos cargados desde la base de datos
    const activeTournamentsList = activeMatchDay?.active_tournaments || [];

    useEffect(() => {
        if (activeTab === 'torneos' && activeMatchDay) {
            fetchTournaments();
        }
    }, [activeTab, activeMatchDay]);

    const fetchTournaments = async () => {
        try {
            const res = await api.get(`/admin/operations/tournaments/${activeMatchDay.id}`);
            setTournaments(res.data.tournaments);
        } catch (error) {
            console.error("Error al obtener torneos:", error);
        }
    };

    const handleStatChange = (id, field, value) => {
        setMatchStats(prev => prev.map(stat => stat.id === id ? { ...stat, [field]: value } : stat));
    };

    const handleToggleVictory = (id) => {
        setMatchStats(prev => prev.map(stat => stat.id === id ? { ...stat, victory: !stat.victory } : stat));
    };

    const handleSaveRapidStats = async () => {
        try {
            const res = await api.post('/admin/operations/stats', {
                match_day_id: activeMatchDay.id,
                stats: matchStats
            });
            alert(res.data.message);
            setMatchStats(spartans.map(s => ({ id: s.id, name: s.name, kills: 0, assassinations: 0, victory: false })));
        } catch (error) {
            alert("Error al enviar el reporte de partida.");
        }
    };

    const generarSorteo = async (tipoTorneo, phase = 'final') => {
        if (!window.confirm("¿Generar y oficializar nuevo sorteo? Esto borrará cualquier sorteo pendiente de este tipo hoy.")) return;

        const mezclados = [...spartans].sort(() => Math.random() - 0.5);
        let draws = [];

        if (tipoTorneo === 'copa_america' || tipoTorneo === 'eurocopa') {
            for (let i = 0; i < mezclados.length; i += 2) {
                if (mezclados[i + 1]) {
                    draws.push({ team_1: [mezclados[i], mezclados[i + 1]], team_2: [] });
                }
            }
            let matchUps = [];
            for(let i = 0; i < draws.length; i += 2) {
                if(draws[i+1]) {
                    matchUps.push({ team_1: draws[i].team_1, team_2: draws[i+1].team_1 });
                } else {
                    matchUps.push({ team_1: draws[i].team_1, team_2: [{name: 'CPU 1'}, {name: 'CPU 2'}] });
                }
            }
            draws = matchUps;
        } else if (tipoTorneo === 'champions' || tipoTorneo === 'europa_league') {
            for (let i = 0; i < mezclados.length; i += 2) {
                if (mezclados[i + 1]) {
                    draws.push({ team_1: [mezclados[i]], team_2: [mezclados[i + 1]] });
                }
            }
        }

        try {
            await api.post('/admin/operations/tournaments/draw', {
                match_day_id: activeMatchDay.id,
                season_id: activeSeason.id,
                type: tipoTorneo,
                phase: phase,
                draws: draws
            });
            fetchTournaments();
        } catch (error) {
            alert("Error al registrar el sorteo.");
        }
    };

    const handleResolveMatch = async (tournamentId) => {
        const data = resolvingData[tournamentId];
        if (!data || !data.winner_team) {
            alert("Debes seleccionar un equipo ganador.");
            return;
        }

        try {
            const res = await api.post('/admin/operations/tournaments/resolve', {
                tournament_id: tournamentId,
                winner_team: parseInt(data.winner_team),
                mvp_id: data.mvp_id ? parseInt(data.mvp_id) : null
            });
            alert(res.data.message);
            fetchTournaments();
        } catch (error) {
            alert("Error al resolver la partida.");
        }
    };

    const handleCloseMatchDay = async () => {
        if (closingData.puskas_id && !closingData.puskas_category) {
            alert("⚠️ Debes seleccionar la Categoría del Premio Puskas (1 al 6).");
            return;
        }

        if (!window.confirm(`PROTOCOLOS ONI: ¿Confirmas el cierre definitivo de la Jornada ${dayNumber}? Esto evaluará los KAV y entregará los trofeos.`)) return;

        try {
            const res = await api.post('/admin/operations/close-day', {
                match_day_id: activeMatchDay.id,
                puskas_id: closingData.puskas_id || null,
                puskas_category: closingData.puskas_category ? parseInt(closingData.puskas_category) : null,
                balon_oro_id: closingData.balon_oro_id || null
            });
            alert(res.data.message);
            onClose();
        } catch (error) {
            alert(error.response?.data?.error || "Error crítico al cerrar la jornada.");
        }
    };

    const suggestedBalonOro = useMemo(() => {
        const hasActivity = matchStats.some(s => s.kills > 0 || s.assassinations > 0 || s.victory);
        if (!hasActivity) return null;
        const rankedStats = [...matchStats].sort((a, b) => {
            const scoreA = a.kills + (a.assassinations * 2) + (a.victory ? 5 : 0);
            const scoreB = b.kills + (b.assassinations * 2) + (b.victory ? 5 : 0);
            return scoreB - scoreA;
        });
        return rankedStats[0];
    }, [matchStats]);

    if (!activeMatchDay) return null;

    const renderTournamentBrackets = (type) => {
        const currentBrackets = tournaments.filter(t => t.type === type);

        if (currentBrackets.length === 0) {
            return <div className="border border-dashed border-white/20 rounded p-4 text-center text-gray-500 text-xs uppercase tracking-widest mt-4">Esperando Sorteo...</div>;
        }

        return (
            <div className="space-y-4 mt-4">
                {currentBrackets.map((t, index) => {
                    const tData = resolvingData[t.id] || { winner_team: '', mvp_id: '' };
                    const is2vs2 = type === 'copa_america' || type === 'eurocopa';
                    const allPlayers = [...(t.team_1 || []), ...(t.team_2 || [])];

                    return (
                        <div key={t.id} className={`bg-black/60 border ${t.status === 'completed' ? 'border-green-500/50' : 'border-white/10'} p-4 rounded-lg relative`}>
                            <h5 className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2 border-b border-white/10 pb-1">Enfrentamiento {index + 1} {t.status === 'completed' && <span className="text-green-400 float-right">✓ FINALIZADO</span>}</h5>

                            <div className="flex justify-between items-center text-sm font-bold uppercase tracking-widest mb-3">
                                <div className={`w-2/5 text-center p-2 rounded ${t.winner_team === 1 ? 'bg-green-900/30 text-green-400' : 'bg-white/5 text-blue-400'}`}>
                                    {t.team_1?.map(p => p.name).join(' + ')}
                                </div>
                                <span className="text-gray-600 text-xs">VS</span>
                                <div className={`w-2/5 text-center p-2 rounded ${t.winner_team === 2 ? 'bg-green-900/30 text-green-400' : 'bg-white/5 text-red-400'}`}>
                                    {t.team_2?.map(p => p.name).join(' + ')}
                                </div>
                            </div>

                            {t.status === 'pending' && (
                                <div className="bg-blue-900/10 p-3 rounded border border-blue-500/20 mt-3 flex flex-col gap-3">
                                    <div className="flex gap-4">
                                        <select value={tData.winner_team} onChange={(e) => setResolvingData({...resolvingData, [t.id]: { ...tData, winner_team: e.target.value }})} className="flex-1 bg-black border border-white/20 rounded p-2 text-xs text-white outline-none focus:border-yellow-400">
                                            <option value="">¿Qué equipo ganó?</option>
                                            <option value="1">Ganó Equipo 1 (Azul)</option>
                                            <option value="2">Ganó Equipo 2 (Rojo)</option>
                                        </select>
                                    </div>

                                    {is2vs2 && (
                                        <select value={tData.mvp_id} onChange={(e) => setResolvingData({...resolvingData, [t.id]: { ...tData, mvp_id: e.target.value }})} className="w-full bg-black border border-fuchsia-500/30 rounded p-2 text-xs text-white outline-none focus:border-fuchsia-400">
                                            <option value="">Elegir MVP del Partido (Opcional)...</option>
                                            {allPlayers.map((p, i) => p.id && <option key={i} value={p.id}>{p.name}</option>)}
                                        </select>
                                    )}

                                    <button onClick={() => handleResolveMatch(t.id)} className="w-full bg-yellow-600/20 text-yellow-400 border border-yellow-500/50 hover:bg-yellow-600/40 py-2 rounded font-bold uppercase tracking-widest text-xs transition-all">
                                        🏆 Declarar Resultado
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-league-black border border-white/10 w-full max-w-6xl h-[90vh] rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col relative overflow-hidden">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-red-500 hover:rotate-90 transition-all duration-300 z-20">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>

                <div className="bg-black/60 border-b border-white/10 p-6 pb-0">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-12 h-12 bg-fuchsia-500/20 rounded-lg flex items-center justify-center border border-fuchsia-500/50 shadow-[0_0_15px_rgba(192,38,211,0.3)]">
                            <span className="text-2xl">📝</span>
                        </div>
                        <div>
                            <h2 className="text-2xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-blue-500">Operaciones de Combate</h2>
                            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">{activeSeason.name} <span className="text-fuchsia-400">|</span> Jornada {dayNumber}</p>
                        </div>
                    </div>

                    <div className="flex gap-2 md:gap-4 overflow-x-auto pb-4">
                        <button onClick={() => setActiveTab('partidas')} className={`px-4 py-2 uppercase tracking-widest font-bold text-xs rounded transition-all ${activeTab === 'partidas' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}>⚔️ Partidas Rápidas</button>
                        <button onClick={() => setActiveTab('torneos')} className={`px-4 py-2 uppercase tracking-widest font-bold text-xs rounded transition-all ${activeTab === 'torneos' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}>🏆 Torneos del Día</button>
                        <button onClick={() => setActiveTab('cierre')} className={`px-4 py-2 uppercase tracking-widest font-bold text-xs rounded transition-all ${activeTab === 'cierre' ? 'bg-red-500/20 text-red-400 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}>🛑 Cierre de Jornada</button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-transparent to-black/50">

                    {activeTab === 'partidas' && (
                        <div className="animate-fade-in space-y-6">
                            <div className="bg-blue-900/10 border border-blue-500/20 p-4 rounded-lg">
                                <h3 className="text-lg font-black text-blue-400 uppercase tracking-widest mb-1">Registro de Stats (Modo Ráfaga)</h3>
                                <p className="text-xs text-gray-400 uppercase tracking-widest">Anota las kills y asesinatos al terminar una partida. Luego presiona Guardar.</p>
                            </div>
                            <div className="bg-black/40 border border-white/5 rounded-lg overflow-hidden">
                                <div className="grid grid-cols-12 gap-2 bg-white/5 p-3 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-white/10">
                                    <div className="col-span-5 md:col-span-6">Spartan</div>
                                    <div className="col-span-2 text-center">Kills</div>
                                    <div className="col-span-2 text-center">Asesinatos</div>
                                    <div className="col-span-3 md:col-span-2 text-center">¿Ganó?</div>
                                </div>
                                <div className="divide-y divide-white/5 max-h-[40vh] overflow-y-auto">
                                    {matchStats.map(stat => (
                                        <div key={stat.id} className={`grid grid-cols-12 gap-2 p-3 items-center transition-colors ${stat.victory ? 'bg-green-900/10 border-l-2 border-l-green-500' : 'hover:bg-white/5 border-l-2 border-l-transparent'}`}>
                                            <div className="col-span-5 md:col-span-6 font-bold text-sm text-gray-200 truncate">{stat.name}</div>
                                            <div className="col-span-2"><input type="number" min="0" value={stat.kills} onChange={(e) => handleStatChange(stat.id, 'kills', parseInt(e.target.value) || 0)} className="w-full bg-black/50 border border-white/10 rounded p-1.5 text-center text-white outline-none focus:border-blue-400" /></div>
                                            <div className="col-span-2"><input type="number" min="0" value={stat.assassinations} onChange={(e) => handleStatChange(stat.id, 'assassinations', parseInt(e.target.value) || 0)} className="w-full bg-black/50 border border-white/10 rounded p-1.5 text-center text-white outline-none focus:border-blue-400" /></div>
                                            <div className="col-span-3 md:col-span-2 flex justify-center">
                                                <button onClick={() => handleToggleVictory(stat.id)} className={`w-8 h-8 rounded flex items-center justify-center text-lg transition-all ${stat.victory ? 'bg-green-500/20 border border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]' : 'bg-white/5 border border-white/10 hover:border-gray-400'}`}>{stat.victory ? '👑' : ''}</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <button onClick={handleSaveRapidStats} className="bg-blue-600/20 text-blue-400 border border-blue-500/50 hover:bg-blue-600/40 hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] px-8 py-3 rounded font-black uppercase tracking-[0.2em] transition-all">Enviar Reporte de Partida</button>
                            </div>
                        </div>
                    )}

                    {/* NUEVA LÓGICA DE RENDERIZADO CONDICIONAL DE TORNEOS */}
                    {activeTab === 'torneos' && (
                        <div className="animate-fade-in space-y-8">
                            <div className="bg-yellow-900/10 border border-yellow-500/20 p-4 rounded-lg text-center">
                                <h3 className="text-xl font-black text-yellow-400 uppercase tracking-widest mb-1">Calendario Oficial: Jornada {dayNumber}</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {activeTournamentsList.includes('copa_america') && (
                                    <div className="bg-black/40 border border-yellow-500/30 rounded-lg p-5 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🏆</div>
                                        <h4 className="text-lg font-black text-white uppercase tracking-widest mb-1">Copa América</h4>
                                        <p className="text-xs text-yellow-400 font-bold uppercase tracking-widest mb-4">Modalidad: 2vs2 (Espada)</p>
                                        <button onClick={() => generarSorteo('copa_america')} className="w-full bg-white/5 border border-white/20 hover:border-yellow-400 text-gray-300 hover:text-yellow-400 p-3 rounded font-bold uppercase tracking-widest transition-all mb-4">🎲 Oficializar Sorteo</button>
                                        {renderTournamentBrackets('copa_america')}
                                    </div>
                                )}

                                {activeTournamentsList.includes('eurocopa') && (
                                    <div className="bg-black/40 border border-blue-500/30 rounded-lg p-5 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🌍</div>
                                        <h4 className="text-lg font-black text-white uppercase tracking-widest mb-1">Eurocopa</h4>
                                        <p className="text-xs text-blue-400 font-bold uppercase tracking-widest mb-4">Modalidad: 2vs2 (Disparos)</p>
                                        <button onClick={() => generarSorteo('eurocopa')} className="w-full bg-white/5 border border-white/20 hover:border-blue-400 text-gray-300 hover:text-blue-400 p-3 rounded font-bold uppercase tracking-widest transition-all mb-4">🎲 Oficializar Sorteo</button>
                                        {renderTournamentBrackets('eurocopa')}
                                    </div>
                                )}

                                {activeTournamentsList.includes('champions') && (
                                    <div className="bg-black/40 border border-slate-400/30 rounded-lg p-5 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">⭐</div>
                                        <h4 className="text-lg font-black text-white uppercase tracking-widest mb-1">Champions League</h4>
                                        <p className="text-xs text-slate-300 font-bold uppercase tracking-widest mb-4">Modalidad: 1vs1 (Espada)</p>
                                        <button onClick={() => generarSorteo('champions')} className="w-full bg-white/5 border border-white/20 hover:border-slate-400 text-gray-300 hover:text-slate-300 p-3 rounded font-bold uppercase tracking-widest transition-all mb-4">🎲 Sortear Llaves</button>
                                        {renderTournamentBrackets('champions')}
                                    </div>
                                )}

                                {activeTournamentsList.includes('europa_league') && (
                                    <div className="bg-black/40 border border-orange-500/30 rounded-lg p-5 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🔥</div>
                                        <h4 className="text-lg font-black text-white uppercase tracking-widest mb-1">Europa League</h4>
                                        <p className="text-xs text-orange-400 font-bold uppercase tracking-widest mb-4">Modalidad: 1vs1</p>
                                        <button onClick={() => generarSorteo('europa_league')} className="w-full bg-white/5 border border-white/20 hover:border-orange-400 text-gray-300 hover:text-orange-400 p-3 rounded font-bold uppercase tracking-widest transition-all mb-4">🎲 Sortear Llaves</button>
                                        {renderTournamentBrackets('europa_league')}
                                    </div>
                                )}

                                {activeTournamentsList.length === 0 && (
                                    <div className="col-span-1 md:col-span-2 text-center py-10 opacity-50 border border-dashed border-white/20 rounded-lg">
                                        <span className="text-4xl mb-2 block">⚔️</span>
                                        <p className="text-sm font-bold uppercase tracking-widest">Día de Entrenamiento</p>
                                        <p className="text-xs">No hay torneos habilitados para hoy. Solo se evaluará KAV.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'cierre' && (
                        <div className="animate-fade-in flex flex-col items-center justify-center h-full max-w-2xl mx-auto text-center space-y-6">
                            <div className="w-20 h-20 bg-red-500/10 border border-red-500/50 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.3)] mb-2">
                                <span className="text-3xl">⚠️</span>
                            </div>

                            <div>
                                <h3 className="text-3xl font-black text-white uppercase tracking-widest mb-2">Protocolo de Cierre</h3>
                                <p className="text-gray-400 text-xs leading-relaxed max-w-lg mx-auto">
                                    El sistema procesará las recompensas y penalizaciones K/A/V, registrará las votaciones y <span className="text-yellow-400 font-bold">otorgará la Copa del Mundo matemáticamente</span> al Spartan con más puntos del día.
                                </p>
                            </div>

                            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                <div className="bg-white/5 border border-white/10 p-5 rounded-lg flex flex-col gap-3">
                                    <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest">🏅 Asignar Premio Puskas (Mejor Jugada)</label>

                                    <select value={closingData.puskas_id} onChange={(e) => setClosingData({...closingData, puskas_id: e.target.value})} className="w-full bg-black border border-white/20 rounded p-2 text-sm text-white outline-none focus:border-yellow-400 cursor-pointer">
                                        <option value="">Selecciona al Spartan (Opcional)...</option>
                                        {spartans.map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>

                                    {closingData.puskas_id && (
                                        <select value={closingData.puskas_category} onChange={(e) => setClosingData({...closingData, puskas_category: e.target.value})} className="w-full bg-black border border-emerald-500/50 rounded p-2 text-sm text-emerald-400 outline-none focus:border-emerald-400 cursor-pointer animate-fade-in shadow-[0_0_15px_rgba(52,211,153,0.1)]">
                                            <option value="">Selecciona la Categoría de la Jugada...</option>
                                            {[1, 2, 3, 4, 5, 6].map(cat => (
                                                <option key={cat} value={cat}>Categoría {cat}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                <div className="bg-white/5 border border-yellow-500/30 p-5 rounded-lg shadow-[inset_0_0_20px_rgba(234,179,8,0.05)]">
                                    <label className="block text-[10px] font-bold text-yellow-400 uppercase tracking-widest mb-3">🏆 Asignar Balón de Oro (Votación)</label>

                                    {suggestedBalonOro && (
                                        <div className="mb-3 px-3 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded text-[9px] text-yellow-200 uppercase tracking-widest flex items-center gap-2">
                                            <span className="animate-pulse">💡</span> IA Táctica sugiere a <strong className="text-white">{suggestedBalonOro.name}</strong> por su rendimiento hoy.
                                        </div>
                                    )}

                                    <select value={closingData.balon_oro_id} onChange={(e) => setClosingData({...closingData, balon_oro_id: e.target.value})} className="w-full bg-black border border-yellow-500/50 rounded p-2 text-sm text-white outline-none focus:border-yellow-400 cursor-pointer">
                                        <option value="">Selecciona al ganador...</option>
                                        {spartans.map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <button onClick={handleCloseMatchDay} className="w-full relative overflow-hidden bg-red-950/40 border border-red-500/50 text-red-400 hover:text-white font-black uppercase tracking-[0.3em] px-8 py-5 rounded-lg transition-all duration-500 group/btn hover:shadow-[0_0_40px_rgba(239,68,68,0.6)] hover:border-red-400 hover:bg-red-900/80 mt-4">
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-red-400/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none"></div>
                                <span className="relative z-10 text-base md:text-lg drop-shadow-[0_0_5px_rgba(248,113,113,0.8)] flex items-center justify-center gap-3">
                                    <span className="animate-pulse">☢️</span> FINALIZAR JORNADA {dayNumber}
                                </span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MatchOperations;