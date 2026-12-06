import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';

// DICCIONARIO VISUAL DE TROFEOS
const TROPHY_DICTIONARY = {
    copa_mundo: { name: "Copa del Mundo", fallback: "🏆", color: "text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]", bg: "bg-yellow-500/10 border-yellow-500/50", image: "/trophies/copa-mundo.png" },
    balon_oro: { name: "Balón de Oro", fallback: "⚽", color: "text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.8)]", bg: "bg-amber-500/10 border-amber-500/50", image: "/trophies/balon-oro.png" },
    puskas: { name: "Premio Puskas", fallback: "🏅", color: "text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]", bg: "bg-emerald-500/10 border-emerald-500/50", image: "/trophies/puskas.png" },
    champions: { name: "Champions League", fallback: "⭐", color: "text-slate-300 drop-shadow-[0_0_10px_rgba(203,213,225,0.8)]", bg: "bg-slate-400/10 border-slate-400/50", image: "/trophies/champions.png" },
    copa_america: { name: "Copa América", fallback: "🌎", color: "text-red-400 drop-shadow-[0_0_10px_rgba(248,113,113,0.8)]", bg: "bg-red-500/10 border-red-500/50", image: "/trophies/copa-america.png" },
    eurocopa: { name: "Eurocopa", fallback: "🌍", color: "text-blue-400 drop-shadow-[0_0_10px_rgba(96,165,250,0.8)]", bg: "bg-blue-500/10 border-blue-500/50", image: "/trophies/eurocopa.png" },
    europa_league: { name: "Europa League", fallback: "🔥", color: "text-orange-500 drop-shadow-[0_0_10px_rgba(249,115,22,0.8)]", bg: "bg-orange-500/10 border-orange-500/50", image: "/trophies/europa.png" },
    mvp_america: { name: "MVP América", fallback: "🎖️", color: "text-red-300", bg: "bg-red-900/20 border-red-500/30", image: "/trophies/mvp-america.png" },
    mvp_europa: { name: "MVP Eurocopa", fallback: "🎖️", color: "text-blue-300", bg: "bg-blue-900/20 border-blue-500/30", image: "/trophies/mvp-europa.png" },
    bota_oro: { name: "Bota de Oro", fallback: "👟", color: "text-yellow-200", bg: "bg-yellow-900/20 border-yellow-500/30", image: "/trophies/bota-oro.png" },
    the_best: { name: "The Best", fallback: "🏆", color: "text-cyan-400", bg: "bg-cyan-900/20 border-cyan-500/30", image: "/trophies/the-best.png" },
};

const SpartanProfile = ({ spartan, rankInfo, goBack }) => {
    const { user } = useContext(AuthContext);
    const isAdmin = user?.role === 'admin';

    const [currentSpartan, setCurrentSpartan] = useState(spartan);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [globalSettings, setGlobalSettings] = useState(null);

    const defaultTrophies = {
        copa_mundo: 0, champions: 0, europa: 0, balon_oro: 0, bota_oro: 0,
        the_best: 0, puskas: 0, copa_america: 0, eurocopa: 0,
        mvp_america: 0, mvp_europa: 0
    };

    const userTrophies = currentSpartan.legacy_trophies || defaultTrophies;

    const [formData, setFormData] = useState({
        bio: currentSpartan.bio || '',
        profile_picture: currentSpartan.profile_picture || '',
        favorite_weapon_img: currentSpartan.favorite_weapon_img || '',
        ranked_points: currentSpartan.ranked_points || 0,
        world_cup_points: currentSpartan.world_cup_points || 0,
        kills: currentSpartan.kills || 0,
        assassinations: currentSpartan.assassinations || 0,
        victories: currentSpartan.victories || 0,
        legacy_trophies: userTrophies
    });

    // --- ESTADO ESTRUCTURADO PARA REGLAS INDIVIDUALES (FORMULARIO VISUAL) ---
    const initializeRules = (rules) => {
        const base = {
            premios: { balon_oro: { elo: '', liga: '' }, bota_oro: { elo: '', liga: '' }, the_best: { elo: '', liga: '' } },
            kav: { positivas: Array(5).fill({ meta: '', puntos: '' }), negativas: Array(5).fill({ meta: '', puntos: '' }) }
        };
        if (!rules) return base;

        if (rules.premios) {
            ['balon_oro', 'bota_oro', 'the_best'].forEach(t => {
                if (rules.premios[t]) {
                    base.premios[t].elo = rules.premios[t].elo ?? '';
                    base.premios[t].liga = rules.premios[t].liga ?? '';
                }
            });
        }
        if (rules.kav) {
            if (rules.kav.positivas) rules.kav.positivas.forEach((item, i) => { if (i < 5) base.kav.positivas[i] = { meta: item.meta, puntos: item.puntos }; });
            if (rules.kav.negativas) rules.kav.negativas.forEach((item, i) => { if (i < 5) base.kav.negativas[i] = { meta: item.meta, puntos: item.puntos }; });
        }
        return base;
    };

    const [customRules, setCustomRules] = useState(initializeRules(currentSpartan.custom_rules));

    const defaultAvatar = "https://i.pinimg.com/736x/2b/38/20/2b382021570d5e81014e7a8e52e50c40.jpg";
    const defaultWeapon = "https://i.pinimg.com/originals/17/dc/57/17dc57b9ddcf532afda5dd87a1d137bc.png";
    const defaultRankEmblem = "https://i.imgur.com/kP1f8y3.png";

    useEffect(() => {
        if (isAdmin) {
            api.get('/admin/settings')
                .then(res => setGlobalSettings(res.data.settings))
                .catch(err => console.error("Error descargando el reglamento:", err));
        }
    }, [isAdmin]);

    // MANEJADORES DE ESTADO GENERAL Y MATEMÁTICO
    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleTrophyChange = (e) => {
        const trophyKey = e.target.name;
        const newValue = parseInt(e.target.value) || 0;
        const oldValue = parseInt(formData.legacy_trophies[trophyKey]) || 0;
        const diff = newValue - oldValue;

        const individualPremios = customRules.premios || {};
        const globalPremios = globalSettings?.premios || {};

        const indElo = individualPremios[trophyKey]?.elo;
        const indLiga = individualPremios[trophyKey]?.liga;

        const eloVal = (indElo !== '' && indElo !== undefined) ? Number(indElo) : (Number(globalPremios[trophyKey]?.elo) || 0);
        const ligaVal = (indLiga !== '' && indLiga !== undefined) ? Number(indLiga) : (Number(globalPremios[trophyKey]?.liga) || 0);

        setFormData(prev => ({
            ...prev,
            ranked_points: Number(prev.ranked_points) + (diff * eloVal),
            world_cup_points: Number(prev.world_cup_points) + (diff * ligaVal),
            legacy_trophies: { ...prev.legacy_trophies, [trophyKey]: newValue }
        }));
    };

    // MANEJADORES DEL NUEVO FORMULARIO DE REGLAS
    const handlePremioRuleChange = (trophy, field, value) => {
        setCustomRules(prev => ({
            ...prev,
            premios: { ...prev.premios, [trophy]: { ...prev.premios[trophy], [field]: value } }
        }));
    };

    const handleKavRuleChange = (type, index, field, value) => {
        setCustomRules(prev => {
            const newArray = [...prev.kav[type]];
            newArray[index] = { ...newArray[index], [field]: value };
            return { ...prev, kav: { ...prev.kav, [type]: newArray } };
        });
    };

    // EMPAQUETADO PARA EL BACKEND (Ignorar campos vacíos)
    const handleSave = async (e) => {
        e.preventDefault();

        let hasData = false;
        const cleanedRules = { premios: {}, kav: { positivas: [], negativas: [] } };

        ['balon_oro', 'bota_oro', 'the_best'].forEach(t => {
            if (customRules.premios[t].elo !== '' || customRules.premios[t].liga !== '') {
                cleanedRules.premios[t] = {
                    elo: customRules.premios[t].elo !== '' ? Number(customRules.premios[t].elo) : 0,
                    liga: customRules.premios[t].liga !== '' ? Number(customRules.premios[t].liga) : 0
                };
                hasData = true;
            }
        });

        customRules.kav.positivas.forEach(item => {
            if (item.meta !== '' && item.puntos !== '') {
                cleanedRules.kav.positivas.push({ meta: Number(item.meta), puntos: Number(item.puntos) });
                hasData = true;
            }
        });

        customRules.kav.negativas.forEach(item => {
            if (item.meta !== '' && item.puntos !== '') {
                cleanedRules.kav.negativas.push({ meta: Number(item.meta), puntos: Number(item.puntos) });
                hasData = true;
            }
        });

        const finalRulesPayload = hasData ? cleanedRules : null;

        setIsSaving(true);
        try {
            const payload = { ...formData, custom_rules: finalRulesPayload };
            const res = await api.put(`/admin/players/${currentSpartan.id}`, payload);
            setCurrentSpartan(res.data.player);
            setIsEditing(false);
            alert("¡Expediente y Reglas Únicas actualizados correctamente!");
        } catch (error) {
            console.error("Error al actualizar el Spartan:", error);
            alert("Error al actualizar los datos tácticos.");
        } finally {
            setIsSaving(false);
        }
    };

    const mappedTrophies = [
        { id: 1, name: "Champions League", count: userTrophies.champions, img: "/trophies/champions.png" },
        { id: 2, name: "Europa League", count: userTrophies.europa, img: "/trophies/europa.png" },
        { id: 3, name: "Balon de Oro", count: userTrophies.balon_oro, img: "/trophies/balon-oro.png" },
        { id: 4, name: "Bota de Oro", count: userTrophies.bota_oro, img: "/trophies/bota-oro.png" },
        { id: 5, name: "The Best", count: userTrophies.the_best, img: "/trophies/the-best.png" },
        { id: 6, name: "Premio Puskas", count: userTrophies.puskas, img: "/trophies/puskas.png" },
        { id: 7, name: "Copa America", count: userTrophies.copa_america, img: "/trophies/copa-america.png" },
        { id: 8, name: "Euro Copa", count: userTrophies.eurocopa, img: "/trophies/eurocopa.png" }
    ];

    const mappedMVPs = [
        { id: 1, name: "MVP America", count: userTrophies.mvp_america, img: "/trophies/mvp-america.png" },
        { id: 2, name: "MVP Europa", count: userTrophies.mvp_europa, img: "/trophies/mvp-europa.png" }
    ];

    return (
        <div className="min-h-screen bg-league-black bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-league-black to-black text-white p-4 md:p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:100%_4px] pointer-events-none z-0"></div>
            <div className="absolute top-1/4 left-1/2 w-full h-full bg-blue-500/10 rounded-full blur-[150px] -z-10 -translate-x-1/2 -translate-y-1/2 mix-blend-screen"></div>

            <div className="max-w-6xl mx-auto mb-4 flex justify-between items-center relative z-10">
                <button onClick={goBack} className="relative overflow-hidden bg-blue-950/40 border border-blue-500/50 text-blue-400 hover:text-white font-black uppercase tracking-[0.2em] px-4 py-2 rounded transition-all duration-500 group/btn hover:shadow-[0_0_20px_rgba(59,130,246,0.4)] hover:border-blue-400 hover:bg-blue-900/60">
                    <span className="relative z-10 text-[10px] md:text-xs drop-shadow-[0_0_5px_rgba(96,165,250,0.8)] group-hover/btn:drop-shadow-[0_0_10px_rgba(255,255,255,1)] transition-all duration-300 flex items-center">
                        ◄ Mando Central
                    </span>
                </button>

                {isAdmin && (
                    <button onClick={() => setIsEditing(true)} className="relative overflow-hidden bg-fuchsia-950/40 border border-fuchsia-500/50 text-fuchsia-400 hover:text-white font-black uppercase tracking-[0.2em] px-4 py-2 rounded transition-all duration-500 group/btn hover:shadow-[0_0_20px_rgba(192,38,211,0.4)] hover:border-fuchsia-400 hover:bg-fuchsia-900/60">
                        <span className="relative z-10 text-[10px] md:text-xs drop-shadow-[0_0_5px_rgba(232,121,249,0.8)] group-hover/btn:drop-shadow-[0_0_10px_rgba(255,255,255,1)] transition-all duration-300 flex items-center gap-2">
                            <span className="animate-pulse">⚙️</span> Editar Expediente
                        </span>
                    </button>
                )}
            </div>

            {/* MODAL DE EDICIÓN CON LA NUEVA INTERFAZ VISUAL */}
            {isEditing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl overflow-y-auto">
                    <div className="w-full max-w-6xl bg-black/80 border border-fuchsia-500/50 shadow-[0_0_40px_rgba(192,38,211,0.4)_inset,0_0_50px_rgba(192,38,211,0.5)] p-6 md:p-8 relative rounded-xl backdrop-blur-2xl my-8">
                        <h2 className="text-2xl font-black text-fuchsia-400 uppercase tracking-widest mb-6 border-b border-fuchsia-500/30 pb-2 drop-shadow-[0_0_10px_rgba(192,38,211,0.8)]">
                            Panel de Mando Táctico: {currentSpartan.name}
                        </h2>

                        <form onSubmit={handleSave}>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                                {/* COLUMNA 1: Stats y Vitrina Básica */}
                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-bold text-blue-400 uppercase tracking-widest mb-2 border-b border-white/10 pb-1">Estadísticas de Combate</h3>
                                        <div>
                                            <label className="block text-[10px] text-gray-400 uppercase tracking-widest mb-1">Reseña Táctica (Bio)</label>
                                            <textarea name="bio" value={formData.bio} onChange={handleChange} className="w-full bg-white/5 border border-white/20 rounded p-2 text-sm text-white focus:border-fuchsia-500 outline-none h-16 transition-all" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[10px] text-fuchsia-400 uppercase tracking-widest mb-1">PTS Ranked (ELO)</label>
                                                <input type="number" name="ranked_points" value={formData.ranked_points} onChange={handleChange} className="w-full bg-black/50 border border-fuchsia-500/50 rounded p-2 text-white outline-none focus:border-fuchsia-400 font-black" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-green-400 uppercase tracking-widest mb-1">PTS Liga (Copa Mundo)</label>
                                                <input type="number" name="world_cup_points" value={formData.world_cup_points} onChange={handleChange} className="w-full bg-black/50 border border-green-500/50 rounded p-2 text-white outline-none focus:border-green-400 font-black" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-blue-400 uppercase tracking-widest mb-1">Kills Totales</label>
                                                <input type="number" name="kills" value={formData.kills} onChange={handleChange} className="w-full bg-white/5 border border-white/20 rounded p-2 text-white outline-none focus:border-blue-500 transition-all" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-blue-400 uppercase tracking-widest mb-1">Asesinatos (Ninja)</label>
                                                <input type="number" name="assassinations" value={formData.assassinations} onChange={handleChange} className="w-full bg-white/5 border border-white/20 rounded p-2 text-white outline-none focus:border-blue-500 transition-all" />
                                            </div>
                                            <div className="col-span-2">
                                                <label className="block text-[10px] text-league-neon uppercase tracking-widest mb-1">Victorias Totales</label>
                                                <input type="number" name="victories" value={formData.victories} onChange={handleChange} className="w-full bg-white/5 border border-white/20 rounded p-2 text-white outline-none focus:border-league-neon transition-all" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="text-sm font-bold text-yellow-400 uppercase tracking-widest mb-2 border-b border-white/10 pb-1">Gestión de Vitrina (Manual)</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                            {[
                                                { key: 'copa_mundo', label: 'Copa del Mundo', color: 'text-yellow-400 font-bold' },
                                                { key: 'champions', label: 'Champions' },
                                                { key: 'europa', label: 'Europa League' },
                                                { key: 'balon_oro', label: 'Balón de Oro' },
                                                { key: 'bota_oro', label: 'Bota de Oro' },
                                                { key: 'the_best', label: 'The Best' },
                                                { key: 'puskas', label: 'Premio Puskas' },
                                                { key: 'copa_america', label: 'Copa América' },
                                                { key: 'eurocopa', label: 'Eurocopa' },
                                                // --- AÑADIDOS LOS MVP ---
                                                { key: 'mvp_america', label: 'MVP América', color: 'text-blue-400' },
                                                { key: 'mvp_europa', label: 'MVP Europa', color: 'text-blue-400' }
                                            ].map(trophy => (
                                                <div key={trophy.key}>
                                                    <label className={`block text-[9px] uppercase tracking-widest mb-1 truncate ${trophy.color || 'text-yellow-200'}`}>{trophy.label}</label>
                                                    <input type="number" name={trophy.key} value={formData.legacy_trophies[trophy.key]} onChange={handleTrophyChange} min="0" className="w-full bg-yellow-900/10 border border-yellow-500/30 rounded p-1.5 text-white outline-none focus:border-yellow-400 text-center text-sm" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* COLUMNA 2: Reglas KAV y Premios Individuales (MODO AMIGABLE) */}
                                <div className="space-y-4 bg-fuchsia-900/10 p-4 rounded-lg border border-fuchsia-500/30 overflow-y-auto max-h-[60vh] custom-scrollbar">
                                    <h3 className="text-sm font-bold text-fuchsia-400 uppercase tracking-widest border-b border-fuchsia-500/30 pb-2 mb-2 sticky top-0 bg-[#2b102b] z-10 shadow-[0_5px_10px_rgba(0,0,0,0.5)]">
                                        Contratos y Multiplicadores Únicos
                                    </h3>
                                    <p className="text-[10px] text-gray-400 uppercase leading-relaxed mb-4">
                                        Deja en blanco los campos numéricos si deseas que el sistema aplique automáticamente el reglamento global.
                                    </p>

                                    {/* PREMIOS ESPECIALES */}
                                    <div className="space-y-2 mb-6">
                                        <h4 className="text-xs font-bold text-yellow-400 uppercase border-b border-yellow-500/20 pb-1">Valores de Trofeos Individuales</h4>
                                        {['balon_oro', 'bota_oro', 'the_best'].map(trophy => (
                                            <div key={trophy} className="flex gap-2 items-center bg-black/40 p-2 rounded border border-white/5 hover:border-yellow-500/30 transition-colors">
                                                <span className="text-[10px] font-bold uppercase w-1/3 text-gray-300">{trophy.replace('_', ' ')}</span>
                                                <div className="w-1/3">
                                                    <input type="number" value={customRules.premios[trophy].elo} onChange={(e) => handlePremioRuleChange(trophy, 'elo', e.target.value)} className="w-full bg-black/80 border border-fuchsia-500/50 rounded px-2 py-1 text-xs text-fuchsia-200 placeholder-gray-600 focus:border-yellow-400 outline-none" placeholder="ELO Global" />
                                                </div>
                                                <div className="w-1/3">
                                                    <input type="number" value={customRules.premios[trophy].liga} onChange={(e) => handlePremioRuleChange(trophy, 'liga', e.target.value)} className="w-full bg-black/80 border border-fuchsia-500/50 rounded px-2 py-1 text-xs text-fuchsia-200 placeholder-gray-600 focus:border-yellow-400 outline-none" placeholder="Liga Global" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* KAV POSITIVO */}
                                    <div className="space-y-2 mb-6">
                                        <h4 className="text-xs font-bold text-green-400 uppercase border-b border-green-500/20 pb-1">KAV Positivo (Escala de Bonos)</h4>
                                        {customRules.kav.positivas.map((rule, idx) => (
                                            <div key={idx} className="flex gap-2 items-center bg-black/40 p-2 rounded border border-green-500/20 hover:border-green-500/50 transition-colors">
                                                <span className="text-[10px] text-green-500/50 font-bold w-6">#{idx+1}</span>
                                                <div className="w-1/2 flex items-center gap-2">
                                                    <span className="text-[9px] text-gray-500 uppercase">Kills</span>
                                                    <input type="number" value={rule.meta} onChange={(e) => handleKavRuleChange('positivas', idx, 'meta', e.target.value)} className="w-full bg-black/80 border border-green-500/30 rounded px-2 py-1 text-xs text-white placeholder-gray-700 outline-none focus:border-green-400" placeholder="Meta" />
                                                </div>
                                                <div className="w-1/2 flex items-center gap-2">
                                                    <span className="text-[9px] text-gray-500 uppercase">Pts</span>
                                                    <input type="number" value={rule.puntos} onChange={(e) => handleKavRuleChange('positivas', idx, 'puntos', e.target.value)} className="w-full bg-black/80 border border-green-500/30 rounded px-2 py-1 text-xs text-green-400 placeholder-gray-700 outline-none focus:border-green-400" placeholder="+ ELO" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* KAV NEGATIVO */}
                                    <div className="space-y-2">
                                        <h4 className="text-xs font-bold text-red-400 uppercase border-b border-red-500/20 pb-1">KAV Negativo (Escala de Castigos)</h4>
                                        {customRules.kav.negativas.map((rule, idx) => (
                                            <div key={idx} className="flex gap-2 items-center bg-black/40 p-2 rounded border border-red-500/20 hover:border-red-500/50 transition-colors">
                                                <span className="text-[10px] text-red-500/50 font-bold w-6">#{idx+1}</span>
                                                <div className="w-1/2 flex items-center gap-2">
                                                    <span className="text-[9px] text-gray-500 uppercase truncate">Kills ≤</span>
                                                    <input type="number" value={rule.meta} onChange={(e) => handleKavRuleChange('negativas', idx, 'meta', e.target.value)} className="w-full bg-black/80 border border-red-500/30 rounded px-2 py-1 text-xs text-white placeholder-gray-700 outline-none focus:border-red-400" placeholder="Meta" />
                                                </div>
                                                <div className="w-1/2 flex items-center gap-2">
                                                    <span className="text-[9px] text-gray-500 uppercase">Pts</span>
                                                    <input type="number" value={rule.puntos} onChange={(e) => handleKavRuleChange('negativas', idx, 'puntos', e.target.value)} className="w-full bg-black/80 border border-red-500/30 rounded px-2 py-1 text-xs text-red-400 placeholder-gray-700 outline-none focus:border-red-400" placeholder="- ELO" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-white/10">
                                <button type="button" onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-white font-black uppercase tracking-[0.2em] px-6 py-3 transition-all duration-500">
                                    Cancelar
                                </button>
                                <button type="submit" disabled={isSaving} className="bg-fuchsia-950/80 border border-fuchsia-500 hover:bg-fuchsia-900 hover:shadow-[0_0_20px_rgba(192,38,211,0.6)] text-fuchsia-300 hover:text-white uppercase font-black tracking-widest px-8 py-3 rounded transition-all">
                                    {isSaving ? 'Actualizando Sistema...' : 'Confirmar Expediente'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* SECCIÓN VISUAL DEL PERFIL SIGUE INTACTA */}
            <div className="max-w-6xl mx-auto space-y-6 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-4 flex flex-col gap-4">
                        <div className="bg-black/40 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-blue-500 p-4 rounded-lg shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]">
                            <h3 className="text-center font-bold text-lg uppercase tracking-widest mb-2 border-b border-white/10 pb-2 text-blue-300 drop-shadow-[0_0_8px_rgba(96,165,250,0.5)]">Clasificación</h3>
                            <p className="text-sm font-bold text-gray-200 text-center leading-tight uppercase text-shadow-sm">
                                {currentSpartan.bio || "INFORMACIÓN CLASIFICADA. EL REGISTRO TÁCTICO AÚN NO HA SIDO ACTUALIZADO EN LA RED ONI."}
                            </p>
                        </div>

                        <div className="bg-black/40 backdrop-blur-xl border border-white/10 border-t-blue-400/50 p-4 rounded-lg shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] flex gap-4 h-full relative group hover:border-blue-400 transition-all duration-500">
                            <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-lg"></div>

                            <div className="flex-1 flex flex-col justify-between items-center bg-white/5 rounded p-2 border border-white/10 relative z-10">
                                <h2 className="text-2xl font-black uppercase tracking-tighter w-full text-center border-b border-white/10 pb-1 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">{currentSpartan.name}</h2>
                                <div className="text-center w-full mt-2">
                                    <p className={`text-xs font-bold uppercase tracking-widest ${rankInfo.color} drop-shadow-[0_0_5px_currentColor]`}>{rankInfo.name}</p>
                                    <div className="h-20 w-20 mx-auto my-2 drop-shadow-[0_0_12px_rgba(255,255,255,0.4)] flex items-center justify-center">
                                        <img src={defaultRankEmblem} alt="Rank" className="max-h-full max-w-full object-contain" />
                                    </div>
                                    <p className="text-xl font-black italic drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]">{currentSpartan.ranked_points} PTS</p>
                                </div>
                            </div>
                            <div className="w-[45%] rounded border border-white/20 overflow-hidden bg-white/10 relative z-10 group-hover:shadow-[0_0_20px_rgba(96,165,250,0.4)] transition-all duration-500">
                                <img src={currentSpartan.profile_picture || defaultAvatar} alt={currentSpartan.name} className="w-full h-full object-cover mix-blend-luminosity opacity-80 group-hover:mix-blend-normal group-hover:opacity-100 transition-all duration-500" />
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-4">
                        <div className="bg-black/30 backdrop-blur-xl p-3 border border-white/10 rounded-lg flex justify-between items-center shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]">
                            <h3 className="text-xl font-black uppercase tracking-widest text-blue-200 ml-4 drop-shadow-[0_0_8px_rgba(96,165,250,0.4)]">Perfil del Jugador</h3>
                            <div className="w-10 h-10 bg-green-900/30 rounded border border-green-500/50 flex items-center justify-center text-xl shadow-[0_0_15px_rgba(34,197,94,0.3)]">🪖</div>
                        </div>

                        <div className="flex gap-4 h-full">
                            <div className="flex-1 flex flex-col gap-3">
                                <div className="flex bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-lg overflow-hidden shadow-lg h-1/3 group hover:-translate-y-1 hover:bg-blue-800/40 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(96,165,250,0.4)] transition-all duration-300 relative cursor-default">
                                    <div className="w-1/2 bg-blue-950/80 p-3 flex items-center justify-end border-r border-blue-800/50 group-hover:bg-blue-900/80 transition-colors">
                                        <span className="font-bold uppercase tracking-widest text-xs md:text-sm italic text-gray-300 group-hover:text-white">Kills:</span>
                                    </div>
                                    <div className="w-1/2 bg-white/5 p-3 flex items-center justify-center relative">
                                        <span className="text-2xl font-black text-white group-hover:text-blue-200 group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(96,165,250,0.8)] transition-all duration-300">{currentSpartan.kills}</span>
                                    </div>
                                </div>

                                <div className="flex bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-lg overflow-hidden shadow-lg h-1/3 group hover:-translate-y-1 hover:bg-blue-800/40 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(96,165,250,0.4)] transition-all duration-300 relative cursor-default">
                                    <div className="w-1/2 bg-blue-950/80 p-3 flex items-center justify-end border-r border-blue-800/50 group-hover:bg-blue-900/80 transition-colors">
                                        <span className="font-bold uppercase tracking-widest text-xs md:text-sm italic text-gray-300 group-hover:text-white">Asesinatos:</span>
                                    </div>
                                    <div className="w-1/2 bg-white/5 p-3 flex items-center justify-center relative">
                                        <span className="text-2xl font-black text-white group-hover:text-blue-200 group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(96,165,250,0.8)] transition-all duration-300">{currentSpartan.assassinations}</span>
                                    </div>
                                </div>

                                <div className="flex bg-blue-900/20 backdrop-blur-md border border-blue-500/30 rounded-lg overflow-hidden shadow-lg h-1/3 group hover:-translate-y-1 hover:bg-blue-800/40 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(96,165,250,0.4)] transition-all duration-300 relative cursor-default">
                                    <div className="w-1/2 bg-blue-950/80 p-3 flex flex-col items-end justify-center border-r border-blue-800/50 leading-tight group-hover:bg-blue-900/80 transition-colors">
                                        <span className="font-bold uppercase tracking-widest text-[10px] md:text-xs italic text-gray-300 group-hover:text-white">Partidas</span>
                                        <span className="font-bold uppercase tracking-widest text-[10px] md:text-xs italic text-gray-300 group-hover:text-white">Ganadas:</span>
                                    </div>
                                    <div className="w-1/2 bg-white/5 p-3 flex items-center justify-center relative">
                                        <span className="text-2xl font-black text-white group-hover:text-blue-200 group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(96,165,250,0.8)] transition-all duration-300">{currentSpartan.victories}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="w-24 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg flex items-center justify-center drop-shadow-[0_0_10px_rgba(255,255,255,0.2)] hover:bg-white/10 hover:shadow-[inset_0_0_20px_rgba(255,255,255,0.1)] transition-all duration-300 group cursor-crosshair">
                                <img src={currentSpartan.favorite_weapon_img || defaultWeapon} alt="Arma" className="h-[200px] object-contain filter invert opacity-70 group-hover:opacity-100 group-hover:drop-shadow-[0_0_12px_rgba(255,255,255,0.8)] group-hover:scale-105 transition-all duration-300" />
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-3 flex flex-col gap-4">
                        <div className="flex-1 bg-black/50 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-yellow-500 rounded-lg p-0 overflow-hidden flex flex-col relative group shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] hover:shadow-[0_0_25px_rgba(234,179,8,0.3)] transition-all duration-500">
                            <div className="bg-yellow-500/10 py-2 border-b border-yellow-500/30 text-center relative z-10">
                                <h3 className="font-bold text-sm uppercase tracking-widest text-yellow-400 drop-shadow-[0_0_5px_rgba(234,179,8,0.8)] whitespace-nowrap">Copa del Mundo</h3>
                            </div>
                            <div className="flex-1 flex items-center justify-center p-4 relative cursor-pointer">
                                <div className="absolute w-32 h-32 bg-yellow-500/20 blur-[40px] rounded-full group-hover:bg-yellow-400/40 group-hover:blur-[50px] transition-all duration-500"></div>
                                <img src="/trophies/copa-mundo.png" alt="Copa del Mundo" className={`h-32 lg:h-40 object-contain relative z-10 group-hover:scale-110 group-hover:drop-shadow-[0_0_20px_rgba(250,204,21,0.8)] transition-all duration-500 ${userTrophies.copa_mundo === 0 ? 'opacity-30 grayscale' : 'opacity-100 grayscale-0'}`} onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
                                <span className="hidden text-6xl relative z-10 group-hover:scale-110 transition-all">🌎</span>
                            </div>
                            <div className={`absolute bottom-2 right-4 text-4xl font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] group-hover:text-yellow-300 group-hover:drop-shadow-[0_0_10px_rgba(250,204,21,1)] transition-all duration-300 z-20 ${userTrophies.copa_mundo === 0 ? 'text-gray-600' : 'text-white'}`}>
                                {userTrophies.copa_mundo}
                            </div>
                        </div>

                        <div className="shrink-0 bg-black/50 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-fuchsia-500 rounded-lg p-0 text-center overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] group hover:shadow-[0_0_20px_rgba(192,38,211,0.3)] transition-all">
                            <div className="bg-fuchsia-900/30 py-2 px-2 border-b border-fuchsia-500/30">
                                <h3 className="font-bold text-[10px] lg:text-xs uppercase tracking-widest text-fuchsia-300 drop-shadow-[0_0_5px_rgba(192,38,211,0.6)] whitespace-nowrap">PTS DE LIGA (COPA MUNDO)</h3>
                            </div>
                            <div className="py-4 bg-white/5 backdrop-blur-sm group-hover:bg-fuchsia-500/10 transition-colors">
                                <p className="text-4xl font-black group-hover:text-white group-hover:drop-shadow-[0_0_12px_rgba(192,38,211,0.8)] transition-all duration-300">{currentSpartan.world_cup_points}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mt-6">
                    <div className="lg:col-span-8 bg-black/40 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-slate-400 rounded-lg p-0 overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]">
                        <div className="bg-slate-400/10 py-3 border-b border-slate-400/20 text-center">
                            <h2 className="text-xl font-black uppercase tracking-widest text-slate-300 drop-shadow-[0_0_8px_rgba(148,163,184,0.5)]">Museo de Trofeos y Copas</h2>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4">
                            {mappedTrophies.map((trophy, idx) => {
                                const bgColors = ["bg-blue-900/10", "bg-gray-100/5", "bg-green-900/10", "bg-amber-900/10"];
                                const bgColor = bgColors[idx % 4];

                                return (
                                    <div key={trophy.id} className={`flex flex-col border-r border-b border-white/5 ${bgColor} group hover:bg-white/10 hover:shadow-[inset_0_0_30px_rgba(255,255,255,0.05)] transition-all duration-500 cursor-pointer relative overflow-hidden`}>

                                        <div className="h-32 flex items-center justify-center p-4 relative z-10">
                                            <img src={trophy.img} alt={trophy.name} className={`max-h-full max-w-full object-contain ${trophy.count === 0 ? 'opacity-20 grayscale' : 'opacity-90 drop-shadow-[0_0_8px_rgba(255,255,255,0.1)]'} group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0 group-hover:drop-shadow-[0_0_20px_rgba(250,204,21,0.6)] transition-all duration-500`} onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
                                            <span className="hidden text-4xl group-hover:scale-125 transition-transform duration-300">🏆</span>
                                            <span className={`absolute bottom-1 right-2 text-2xl font-black ${trophy.count === 0 ? 'text-gray-600' : 'text-gray-300'} drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] group-hover:text-yellow-400 group-hover:drop-shadow-[0_0_10px_rgba(250,204,21,1)] transition-colors duration-300`}>{trophy.count}</span>
                                        </div>

                                        <div className="bg-black/60 backdrop-blur-md border-t border-white/5 py-1 px-2 text-center h-10 flex items-center justify-center relative z-10 group-hover:bg-black/40 transition-colors duration-300">
                                            <p className={`text-[10px] font-bold uppercase tracking-widest leading-tight ${trophy.count === 0 ? 'text-gray-500' : 'text-gray-400'} group-hover:text-white group-hover:drop-shadow-[0_0_5px_rgba(255,255,255,0.8)] transition-all duration-300 whitespace-nowrap`}>{trophy.name}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="lg:col-span-4 bg-black/40 backdrop-blur-xl border border-white/10 border-t-[4px] border-t-blue-500 rounded-lg p-0 overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]">
                        <div className="bg-blue-500/10 py-2 border-b border-blue-500/30 text-center">
                            <h2 className="text-sm font-black uppercase tracking-widest text-blue-300 drop-shadow-[0_0_8px_rgba(96,165,250,0.5)]">MVP'S DE COPAS</h2>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500/70">AMERICA / EUROPA</p>
                        </div>

                        <div className="grid grid-cols-2 p-6 gap-4 h-full items-center">
                            {mappedMVPs.map((mvp) => (
                                <div key={mvp.id} className="flex flex-col items-center group relative cursor-pointer hover:bg-white/5 p-4 rounded-lg transition-all duration-500 hover:shadow-[inset_0_0_20px_rgba(96,165,250,0.1)]">
                                    <div className="h-28 flex items-center justify-center">
                                        <img src={mvp.img} alt={mvp.name} className={`max-h-full max-w-full object-contain ${mvp.count === 0 ? 'opacity-20 grayscale' : 'opacity-90 drop-shadow-[0_0_10px_rgba(250,204,21,0.2)]'} group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0 group-hover:drop-shadow-[0_0_25px_rgba(250,204,21,0.8)] transition-all duration-500`} onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
                                        <span className="hidden text-4xl group-hover:scale-125 transition-transform duration-300">🏅</span>
                                    </div>
                                    <span className={`text-3xl font-black mt-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${mvp.count === 0 ? 'text-gray-600' : 'text-gray-300'} group-hover:text-yellow-400 group-hover:drop-shadow-[0_0_15px_rgba(250,204,21,1)] transition-colors duration-300`}>{mvp.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default SpartanProfile;