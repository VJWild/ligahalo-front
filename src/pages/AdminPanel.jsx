import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const AdminPanel = ({ onClose }) => {
    const [activeTab, setActiveTab] = useState('premios');
    const [settings, setSettings] = useState({
        premios: {}, kav_rules: {}, rangos: {}
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // 1. Descargar las reglas actuales al abrir el panel
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await api.get('/admin/settings');
                // Aseguramos que existan los objetos principales para evitar errores
                setSettings({
                    premios: res.data.settings.premios || {},
                    kav_rules: res.data.settings.kav_rules || {},
                    rangos: res.data.settings.rangos || {}
                });
            } catch (error) {
                console.error("Error descargando el reglamento:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    // 2. Función para manejar los cambios en los inputs
    const handleSettingChange = (category, key, subkey, value) => {
        setSettings(prev => {
            const newSettings = { ...prev };
            if (!newSettings[category]) newSettings[category] = {};

            if (subkey) {
                if (!newSettings[category][key]) newSettings[category][key] = {};
                newSettings[category][key][subkey] = Number(value);
            } else {
                newSettings[category][key] = Number(value);
            }
            return newSettings;
        });
    };

    // 3. Función para enviar las reglas a la base de datos
    const handleSaveSettings = async () => {
        setSaving(true);
        try {
            await api.post('/admin/settings', settings);
            alert("PROTOCOLOS ONI: Reglamento global actualizado con éxito en la red.");
        } catch (error) {
            alert("Error crítico al actualizar el reglamento.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-league-black border border-white/10 w-full max-w-5xl h-[85vh] rounded-lg shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col relative overflow-hidden">

                {/* Botón de Cierre */}
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-red-500 hover:rotate-90 transition-all duration-300 z-20">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>

                {/* CABECERA Y PESTAÑAS */}
                <div className="bg-black/60 border-b border-white/10 p-6 pb-0">
                    <h2 className="text-2xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-fuchsia-500 mb-6">
                        Panel de Control ONI
                    </h2>

                    <div className="flex gap-2 md:gap-4 overflow-x-auto pb-4">
                        <button onClick={() => setActiveTab('premios')} className={`px-4 py-2 uppercase tracking-widest font-bold text-xs rounded transition-all ${activeTab === 'premios' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}>
                            🏆 Tesorería (Premios)
                        </button>
                        <button onClick={() => setActiveTab('reglas')} className={`px-4 py-2 uppercase tracking-widest font-bold text-xs rounded transition-all ${activeTab === 'reglas' ? 'bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/50 shadow-[0_0_15px_rgba(192,38,211,0.3)]' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}>
                            ⚙️ Puntos KAV & Ranked
                        </button>
                    </div>
                </div>

                {/* ÁREA DE CONTENIDO */}
                <div className="flex-1 overflow-y-auto p-6 relative">
                    {loading ? (
                        <div className="flex justify-center items-center h-full">
                            <p className="text-blue-400 animate-pulse font-black tracking-widest uppercase">Desencriptando datos de la ONI...</p>
                        </div>
                    ) : (
                        <>
                            {/* --- PESTAÑA 1: VALORES DE PREMIOS --- */}
                            {activeTab === 'premios' && (
                                <div className="space-y-6 animate-fade-in">
                                    <h3 className="text-xl font-bold text-yellow-400 mb-2">Valores de Trofeos</h3>
                                    <p className="text-gray-400 text-sm mb-6">Define cuántos puntos ELO y de Liga otorga cada premio al asignarse a un Spartan.</p>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {/* AQUI ESTA LA COPA DEL MUNDO AÑADIDA AL INICIO */}
                                        {['copa_mundo', 'balon_oro', 'bota_oro', 'the_best', 'puskas', 'copa_america', 'eurocopa', 'champions', 'europa', 'mvp_america', 'mvp_europa'].map(premio => (
                                            <div key={premio} className={`bg-white/5 border ${premio === 'copa_mundo' ? 'border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.2)]' : 'border-white/10'} rounded-lg p-4 group hover:border-yellow-500/50 transition-colors`}>
                                                <h4 className={`text-sm font-black uppercase mb-4 border-b border-white/10 pb-2 ${premio === 'copa_mundo' ? 'text-yellow-400' : 'text-white'}`}>
                                                    {premio.replace('_', ' ')}
                                                </h4>
                                                <div className="space-y-3">
                                                    <div>
                                                        <label className="text-[10px] text-fuchsia-400 uppercase tracking-widest">Suma en ELO (Ranked)</label>
                                                        <input type="number" value={settings.premios?.[premio]?.elo || 0} onChange={(e) => handleSettingChange('premios', premio, 'elo', e.target.value)} className="w-full bg-black/50 border border-white/20 rounded p-2 text-white mt-1 outline-none focus:border-fuchsia-500 text-center font-bold" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] text-green-400 uppercase tracking-widest">Suma en Puntos Liga</label>
                                                        <input type="number" value={settings.premios?.[premio]?.liga || 0} onChange={(e) => handleSettingChange('premios', premio, 'liga', e.target.value)} className="w-full bg-black/50 border border-white/20 rounded p-2 text-white mt-1 outline-none focus:border-green-500 text-center font-bold" />
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* --- PESTAÑA 2: REGLAS KAV Y RANKED --- */}
                            {activeTab === 'reglas' && (
                                <div className="space-y-8 animate-fade-in">

                                    <div>
                                        <h3 className="text-xl font-bold text-fuchsia-400 mb-2">Umbrales de Rendimiento (K/A/V)</h3>
                                        <p className="text-gray-400 text-sm mb-6">Configura hasta 5 niveles de recompensas y penalizaciones basadas en el rendimiento de la partida.</p>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            {/* 5 Niveles Positivos */}
                                            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                                <h4 className="text-sm font-black uppercase text-green-400 mb-4 border-b border-white/10 pb-2 flex items-center gap-2"><span>📈</span> Recompensas (Positivas)</h4>
                                                <div className="grid grid-cols-2 gap-2 mb-2">
                                                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Meta K/A/V (Ej: &gt;= 20)</span>
                                                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Pts ELO a Sumar</span>
                                                </div>
                                                {[1, 2, 3, 4, 5].map(nivel => (
                                                    <div key={`pos_${nivel}`} className="grid grid-cols-2 gap-4 mb-3">
                                                        <input type="number" placeholder="Kills Min." value={settings.kav_rules?.[`pos_meta_${nivel}`] || ''} onChange={(e) => handleSettingChange('kav_rules', `pos_meta_${nivel}`, null, e.target.value)} className="w-full bg-black/50 border border-green-500/30 rounded p-2 text-white outline-none focus:border-green-400 text-center" />
                                                        <input type="number" placeholder="+ Pts" value={settings.kav_rules?.[`pos_pts_${nivel}`] || ''} onChange={(e) => handleSettingChange('kav_rules', `pos_pts_${nivel}`, null, e.target.value)} className="w-full bg-black/50 border border-green-500/30 rounded p-2 text-white outline-none focus:border-green-400 text-center text-green-400 font-bold" />
                                                    </div>
                                                ))}
                                            </div>

                                            {/* 5 Niveles Negativos */}
                                            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                                <h4 className="text-sm font-black uppercase text-red-400 mb-4 border-b border-white/10 pb-2 flex items-center gap-2"><span>📉</span> Penalizaciones (Negativas)</h4>
                                                <div className="grid grid-cols-2 gap-2 mb-2">
                                                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Meta K/A/V (Ej: &lt;= 10)</span>
                                                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Pts ELO a Restar</span>
                                                </div>
                                                {[1, 2, 3, 4, 5].map(nivel => (
                                                    <div key={`neg_${nivel}`} className="grid grid-cols-2 gap-4 mb-3">
                                                        <input type="number" placeholder="Kills Max." value={settings.kav_rules?.[`neg_meta_${nivel}`] || ''} onChange={(e) => handleSettingChange('kav_rules', `neg_meta_${nivel}`, null, e.target.value)} className="w-full bg-black/50 border border-red-500/30 rounded p-2 text-white outline-none focus:border-red-400 text-center" />
                                                        <input type="number" placeholder="- Pts" value={settings.kav_rules?.[`neg_pts_${nivel}`] || ''} onChange={(e) => handleSettingChange('kav_rules', `neg_pts_${nivel}`, null, e.target.value)} className="w-full bg-black/50 border border-red-500/30 rounded p-2 text-white outline-none focus:border-red-400 text-center text-red-400 font-bold" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Ligas y Escalafón Completo */}
                                    <div>
                                        <h3 className="text-xl font-bold text-yellow-400 mb-2 mt-8">Escalafón Ranked Completo</h3>
                                        <p className="text-gray-400 text-sm mb-6">Define el tope máximo de puntos necesarios para permanecer en cada liga.</p>

                                        <div className="bg-white/5 border border-white/10 rounded-lg p-6">
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                                {[
                                                    { key: 'bronce', label: 'Bronce (<=)' },
                                                    { key: 'plata', label: 'Plata (<=)' },
                                                    { key: 'oro', label: 'Oro (<=)' },
                                                    { key: 'cristal', label: 'Cristal (<=)' },
                                                    { key: 'maestro', label: 'Maestro (<=)' },
                                                    { key: 'campeon', label: 'Campeón (<=)' },
                                                    { key: 'camp_definitivo', label: 'Camp. Definitivo (<=)' },
                                                    { key: 'titan', label: 'Titán (<=)' },
                                                    { key: 'leyenda', label: 'Leyenda (<=)' },
                                                    { key: 'leyenda_maestro', label: 'Ley. Maestro (<=)' },
                                                    { key: 'leyenda_soldado', label: 'Ley. Soldado (<=)' },
                                                    { key: 'leyenda_veterano', label: 'Ley. Veterano (<=)' },
                                                    { key: 'leyenda_capitan', label: 'Ley. Capitán (<=)' }
                                                ].map(rango => (
                                                    <div key={rango.key} className="bg-black/40 p-3 rounded border border-white/5 hover:border-yellow-500/30 transition-all">
                                                        <label className="block text-[10px] text-gray-400 uppercase mb-2 h-6">{rango.label}</label>
                                                        <input type="number" value={settings.rangos?.[rango.key] || 0} onChange={(e) => handleSettingChange('rangos', rango.key, null, e.target.value)} className="w-full bg-black/80 border border-white/20 rounded p-2 text-white text-center font-black focus:border-yellow-400 outline-none transition-all" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* BOTONERA INFERIOR */}
                <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/60 rounded-b-lg shrink-0">
                    <button onClick={onClose} className="relative overflow-hidden bg-gray-900/40 border border-gray-500/50 text-gray-400 hover:text-white font-black uppercase tracking-[0.2em] px-6 py-3 rounded transition-all duration-500 hover:bg-gray-800/60 text-xs">
                        Cerrar Panel
                    </button>

                    <button onClick={handleSaveSettings} disabled={saving} className="relative overflow-hidden bg-yellow-950/40 border border-yellow-500/50 text-yellow-400 hover:text-white font-black uppercase tracking-[0.2em] px-8 py-3 rounded transition-all duration-500 hover:shadow-[0_0_25px_rgba(234,179,8,0.6)] hover:border-yellow-400 hover:bg-yellow-900/60 disabled:opacity-50 text-xs">
                        {saving ? 'Guardando...' : 'Guardar Reglamento'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AdminPanel;