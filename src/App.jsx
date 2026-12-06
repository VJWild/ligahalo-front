import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import SpartanProfile from './pages/SpartanProfile';
import api from './api/axios';
import AdminPanel from './pages/AdminPanel';
import MatchOperations from './pages/MatchOperations';

const getRankInfo = (points, rangos) => {
  if (!rangos) return { name: "Calculando...", color: "text-gray-500 bg-gray-500/10" };
  if (points < 0) return { name: "Plástico", color: "text-stone-400 border-stone-500 bg-stone-500/10 opacity-70" };
  if (points <= (rangos.bronce || 25)) return { name: "Bronce", color: "text-amber-700 border-amber-700/50 bg-amber-700/10" };
  if (points <= (rangos.plata || 50)) return { name: "Plata", color: "text-slate-300 border-slate-400/50 bg-slate-400/10" };
  if (points <= (rangos.oro || 80)) return { name: "Oro", color: "text-yellow-400 border-yellow-400/50 bg-yellow-400/10 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]" };
  if (points <= (rangos.cristal || 120)) return { name: "Cristal", color: "text-cyan-300 border-cyan-300/50 bg-cyan-300/10 drop-shadow-[0_0_8px_rgba(103,232,249,0.5)]" };
  if (points <= (rangos.maestro || 160)) return { name: "Maestro", color: "text-fuchsia-400 border-fuchsia-400/50 bg-fuchsia-400/10 drop-shadow-[0_0_8px_rgba(232,121,249,0.5)]" };
  if (points <= (rangos.campeon || 200)) return { name: "Campeón", color: "text-rose-500 border-rose-500/50 bg-rose-500/10 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]" };
  if (points <= (rangos.camp_definitivo || 250)) return { name: "Camp. Definitivo", color: "text-red-600 border-red-600 bg-red-600/20 shadow-[0_0_15px_rgba(220,38,38,0.6)] font-bold" };
  if (points <= (rangos.titan || 310)) return { name: "Titán", color: "text-emerald-400 border-emerald-400 bg-emerald-400/20 shadow-[0_0_15px_rgba(52,211,153,0.6)] font-bold" };
  if (points <= (rangos.leyenda || 370)) return { name: "Leyenda", color: "text-orange-500 border-orange-500 bg-orange-500/20 shadow-[0_0_15px_rgba(249,115,22,0.6)] font-bold" };
  if (points <= (rangos.leyenda_maestro || 440)) return { name: "Leyenda Maestro", color: "text-orange-400 border-orange-400 bg-orange-400/20 shadow-[0_0_20px_rgba(251,146,60,0.7)] font-black" };
  if (points <= (rangos.leyenda_soldado || 500)) return { name: "Leyenda Soldado", color: "text-orange-300 border-orange-300 bg-orange-300/20 shadow-[0_0_20px_rgba(253,186,116,0.8)] font-black" };
  if (points <= (rangos.leyenda_veterano || 600)) return { name: "Leyenda Veterano", color: "text-orange-200 border-orange-200 bg-orange-200/30 shadow-[0_0_25px_rgba(254,215,170,0.9)] font-black" };
  if (points <= (rangos.leyenda_capitan || 700)) return { name: "Leyenda Capitán", color: "text-yellow-100 border-yellow-200 bg-yellow-200/30 shadow-[0_0_30px_rgba(254,240,138,0.9)] font-black" };
  return { name: "Leyenda General", color: "text-white border-white bg-white/30 shadow-[0_0_35px_rgba(255,255,255,1)] font-black animate-pulse" };
};

function App() {
  const { user, logout, loading: isCheckingSession } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';

  const [spartans, setSpartans] = useState([]);
  const [activeSeason, setActiveSeason] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedSpartan, setSelectedSpartan] = useState(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showOperations, setShowOperations] = useState(false);
  const [systemRanks, setSystemRanks] = useState(null);

  // NUEVOS ESTADOS PARA INICIAR JORNADA MANUALMENTE
  const [showStartDayModal, setShowStartDayModal] = useState(false);
  const [selectedTournaments, setSelectedTournaments] = useState([]);

  const defaultAvatar = "https://i.pinimg.com/736x/2b/38/20/2b382021570d5e81014e7a8e52e50c40.jpg";

  const fetchDashboardData = async () => {
    if (user) {
      try {
        const resSpartans = await api.get('/leaderboard');
        setSpartans(resSpartans.data.leaderboard);
        const resSeason = await api.get('/season/active');
        setActiveSeason(resSeason.data.season);
        const resSettings = await api.get('/admin/settings');
        setSystemRanks(resSettings.data.settings.rangos);
      } catch (error) {
        console.error("Error al obtener datos tácticos:", error);
      } finally {
        setLoadingData(false);
      }
    } else {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user, selectedSpartan]);

  const handleStartSeason = async () => {
    if (!window.confirm("PROTOCOLOS ONI: ¿Confirmar inicio de nueva temporada? Se generarán 4 jornadas en estado pendiente.")) return;
    try {
      await api.post('/admin/season/start');
      fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.error || "Error crítico al iniciar la temporada.");
    }
  };

  const activeMatchDay = activeSeason?.match_days?.find(day => day.status === 'active');
  const pendingMatchDay = activeSeason?.match_days?.find(day => day.status === 'pending');

  const toggleTournament = (tourney) => {
    setSelectedTournaments(prev =>
        prev.includes(tourney) ? prev.filter(t => t !== tourney) : [...prev, tourney]
    );
  };

  const handleStartMatchDay = async () => {
    try {
      await api.post('/admin/operations/start-day', {
        match_day_id: pendingMatchDay.id,
        tournaments: selectedTournaments
      });
      setShowStartDayModal(false);
      setSelectedTournaments([]);
      fetchDashboardData();
      alert(`¡Jornada ${pendingMatchDay.day_number} iniciada con éxito!`);
    } catch (error) {
      alert("Error al iniciar la jornada.");
    }
  };

  if (isCheckingSession) {
    return (
        <div className="min-h-screen bg-league-black flex items-center justify-center relative overflow-hidden">
          <p className="text-blue-400 text-xl font-black uppercase tracking-widest animate-pulse drop-shadow-[0_0_15px_rgba(96,165,250,0.8)]">
            Enlace Seguro con Mando Central...
          </p>
        </div>
    );
  }

  if (!user) return <Login />;

  if (selectedSpartan) {
    return (
        <SpartanProfile
            spartan={selectedSpartan}
            rankInfo={getRankInfo(selectedSpartan.ranked_points, systemRanks)}
            goBack={() => { setSelectedSpartan(null); fetchDashboardData(); }}
        />
    );
  }

  return (
      <div className="min-h-screen bg-league-black bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-league-black to-black text-white p-4 md:p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:100%_4px] pointer-events-none z-0"></div>
        <div className="max-w-6xl mx-auto relative z-10 space-y-6">

          {/* Cabecera del Usuario */}
          <div className="flex justify-between items-center bg-black/40 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-blue-500 p-4 lg:p-6 rounded-lg shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]">
            <div>
              <h1 className="text-3xl lg:text-4xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                MANDO CENTRAL
              </h1>
              <p className="text-blue-400 text-xs uppercase tracking-widest font-bold mt-1 drop-shadow-[0_0_5px_rgba(96,165,250,0.8)]">
                Spartan Activo: <span className="text-white">{user.name}</span>
              </p>
            </div>
            <button onClick={logout} className="relative overflow-hidden bg-red-950/40 border border-red-500/50 text-red-400 hover:text-white font-black uppercase tracking-[0.2em] px-4 py-3 rounded transition-all duration-500 hover:bg-red-900/60">
              <span className="relative z-10 text-[10px] md:text-xs drop-shadow-[0_0_5px_rgba(248,113,113,0.8)]">Desconectar</span>
            </button>
          </div>

          {/* PANEL DE CONTROL DE TEMPORADA */}
          {!loadingData && (
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-yellow-500 p-4 lg:p-6 rounded-lg shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] flex flex-col md:flex-row justify-between items-center gap-4">
                {activeSeason ? (
                    <>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-yellow-500/20 rounded-full flex items-center justify-center border border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                          <span className="text-2xl animate-pulse">⚔️</span>
                        </div>
                        <div>
                          <h2 className="text-xl font-black uppercase tracking-widest text-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.8)]">
                            {activeSeason.name}
                          </h2>
                          <p className="text-xs font-bold text-gray-300 uppercase tracking-widest mt-1">
                            {activeMatchDay ? `Jornada ${activeMatchDay.day_number} en Curso` : pendingMatchDay ? `Jornada ${pendingMatchDay.day_number} Pendiente` : "Temporada Finalizada - Esperando Clausura"}
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                          <div className="flex flex-col sm:flex-row gap-3 mt-4 md:mt-0">
                            <button onClick={() => setShowAdminPanel(true)} className="bg-blue-950/40 border border-blue-500/50 text-blue-400 hover:text-white font-black uppercase tracking-[0.2em] px-6 py-3 rounded hover:bg-blue-900/60 text-[10px] md:text-xs">
                              ⚙️ Reglas
                            </button>

                            {/* Lógica de los botones de Jornada */}
                            {activeMatchDay ? (
                                <button onClick={() => setShowOperations(true)} className="bg-fuchsia-950/40 border border-fuchsia-500/50 text-fuchsia-400 hover:text-white font-black uppercase tracking-[0.2em] px-6 py-3 rounded hover:bg-fuchsia-900/60 text-[10px] md:text-xs">
                                  Registrar Partidas
                                </button>
                            ) : pendingMatchDay ? (
                                <button onClick={() => setShowStartDayModal(true)} className="bg-green-950/40 border border-green-500/50 text-green-400 hover:text-white font-black uppercase tracking-[0.2em] px-6 py-3 rounded hover:bg-green-900/60 text-[10px] md:text-xs animate-pulse">
                                  ▶ Iniciar Jornada {pendingMatchDay.day_number}
                                </button>
                            ) : null}
                          </div>
                      )}
                    </>
                ) : (
                    <div className="w-full flex flex-col md:flex-row justify-between items-center gap-4">
                      <div>
                        <h2 className="text-xl font-black uppercase tracking-widest text-gray-400">Estado de Liga: <span className="text-red-400 animate-pulse">INACTIVA</span></h2>
                      </div>
                      {isAdmin && (
                          <button onClick={handleStartSeason} className="bg-green-950/40 border border-green-500/50 text-green-400 hover:text-white font-black uppercase tracking-[0.2em] px-8 py-4 rounded hover:bg-green-900/60 text-xs md:text-sm">
                            INICIAR NUEVA TEMPORADA
                          </button>
                      )}
                    </div>
                )}
              </div>
          )}

          {/* RADAR DE ESCALAFÓN */}
          <div className="space-y-4">
            {spartans.map((spartan, index) => {
              const rank = getRankInfo(spartan.ranked_points, systemRanks);
              return (
                  <div key={spartan.id} onClick={() => setSelectedSpartan(spartan)} className="group flex items-center justify-between bg-black/40 backdrop-blur-xl border border-white/5 rounded-lg p-3 md:p-4 hover:bg-white/5 hover:border-blue-500/50 cursor-pointer">
                    <div className="flex items-center flex-1">
                      <div className="w-8 md:w-12 text-center text-xl md:text-2xl font-black text-gray-300">{index + 1}</div>
                      <div className="ml-2 flex items-center gap-3 flex-1">
                        <img src={spartan.profile_picture || defaultAvatar} alt={spartan.name} className="w-10 h-10 md:w-12 md:h-12 rounded object-cover" />
                        <div>
                          <h2 className="text-base font-black uppercase tracking-widest text-white group-hover:text-blue-100">{spartan.name}</h2>
                          <span className={`text-[9px] font-bold uppercase tracking-widest border px-2 py-0.5 rounded ${rank.color}`}>{rank.name}</span>
                        </div>
                      </div>
                    </div>
                    <div className="w-12 text-center hidden lg:block"><span className="text-sm font-bold text-gray-400">{spartan.kills}</span></div>
                    <div className="w-12 text-center hidden lg:block"><span className="text-sm font-bold text-gray-400">{spartan.assassinations}</span></div>
                    <div className="w-12 text-center hidden lg:block"><span className="text-sm font-black text-green-500/70">{spartan.victories}</span></div>
                    <div className="w-16 md:w-20 text-center hidden sm:block"><span className="text-base font-black text-fuchsia-500/70">{spartan.world_cup_points}</span></div>
                    <div className="w-16 md:w-20 text-center"><span className="text-lg font-black italic text-blue-500/80">{spartan.ranked_points}</span></div>
                  </div>
              );
            })}
          </div>
        </div>

        {/* MODAL: INICIAR JORNADA MANUALMENTE */}
        {showStartDayModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-black border border-green-500/50 w-full max-w-md p-6 rounded-xl shadow-[0_0_40px_rgba(34,197,94,0.3)]">
                <h2 className="text-xl font-black uppercase tracking-widest text-green-400 mb-2">Configurar Jornada {pendingMatchDay?.day_number}</h2>
                <p className="text-xs text-gray-400 uppercase tracking-widest mb-6 border-b border-white/10 pb-4">Selecciona los torneos que se disputarán hoy. Si no seleccionas ninguno, solo se jugarán partidas rápidas (F4A).</p>

                <div className="space-y-3 mb-8">
                  {[
                    { id: 'copa_america', name: 'Copa América (2vs2)', icon: '🏆' },
                    { id: 'eurocopa', name: 'Eurocopa (2vs2)', icon: '🌍' },
                    { id: 'champions', name: 'Champions League (1vs1)', icon: '⭐' },
                    { id: 'europa_league', name: 'Europa League (1vs1)', icon: '🔥' }
                  ].map(torneo => (
                      <label key={torneo.id} className="flex items-center gap-3 p-3 border border-white/10 rounded-lg cursor-pointer hover:bg-white/5 transition-colors">
                        <input type="checkbox" checked={selectedTournaments.includes(torneo.id)} onChange={() => toggleTournament(torneo.id)} className="w-4 h-4 accent-green-500" />
                        <span className="text-lg">{torneo.icon}</span>
                        <span className="font-bold text-sm text-gray-200 uppercase tracking-widest">{torneo.name}</span>
                      </label>
                  ))}
                </div>

                <div className="flex justify-end gap-3">
                  <button onClick={() => setShowStartDayModal(false)} className="px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white">Cancelar</button>
                  <button onClick={handleStartMatchDay} className="px-6 py-2 text-xs font-black uppercase tracking-widest bg-green-600/30 text-green-400 border border-green-500/50 hover:bg-green-500 hover:text-black rounded transition-all">Iniciar Ahora</button>
                </div>
              </div>
            </div>
        )}

        {showAdminPanel && <AdminPanel onClose={() => setShowAdminPanel(false)} />}
        {showOperations && <MatchOperations onClose={() => { setShowOperations(false); fetchDashboardData(); }} activeSeason={activeSeason} activeMatchDay={activeMatchDay} spartans={spartans} />}
      </div>
  );
}

export default App;