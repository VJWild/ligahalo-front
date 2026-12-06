import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login } = useContext(AuthContext);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await login(email, password);
        } catch (error) {
            alert("Credenciales incorrectas o error en la red ONI.");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-league-black bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-league-black to-black relative overflow-hidden">

            {/* Fondo Holográfico */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:100%_4px] pointer-events-none z-0"></div>
            <div className="absolute top-1/2 left-1/2 w-full h-full bg-blue-600/10 rounded-full blur-[150px] -z-10 -translate-x-1/2 -translate-y-1/2 mix-blend-screen animate-pulse"></div>

            <div className="w-full max-w-md relative z-10 p-4">
                <div className="bg-black/40 backdrop-blur-2xl border border-blue-500/30 rounded-xl p-8 shadow-[0_0_40px_rgba(37,99,235,0.2)_inset,0_8px_32px_rgba(0,0,0,0.8)] relative group overflow-hidden">

                    {/* Luz superior del cristal */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>

                    <div className="text-center mb-8">
                        {/* TÍTULO CAMBIADO */}
                        <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter drop-shadow-[0_0_10px_rgba(56,189,248,0.5)] mb-2">
                            <span className="text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]">Halo:</span> <br/>
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Liga Oficial</span>
                        </h1>
                        <p className="text-[10px] text-blue-300/70 uppercase tracking-[0.2em] font-bold mt-3">Terminal de Acceso Spartan</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="group/input relative">
                            <label className="block text-[10px] text-blue-400 uppercase tracking-widest mb-1 transition-colors group-focus-within/input:text-blue-300 group-focus-within/input:drop-shadow-[0_0_5px_rgba(96,165,250,0.8)]">Identificador (Correo)</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-black/50 border border-blue-900/50 rounded px-4 py-3 text-white focus:border-blue-400 focus:bg-blue-900/20 outline-none transition-all duration-300 shadow-[inset_0_0_10px_rgba(0,0,0,0.5)] focus:shadow-[0_0_15px_rgba(96,165,250,0.3),inset_0_0_15px_rgba(96,165,250,0.1)] font-medium"
                                placeholder="spartan@ligahalo.com"
                                required
                            />
                        </div>

                        <div className="group/input relative">
                            <label className="block text-[10px] text-blue-400 uppercase tracking-widest mb-1 transition-colors group-focus-within/input:text-blue-300 group-focus-within/input:drop-shadow-[0_0_5px_rgba(96,165,250,0.8)]">Código de Acceso</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-black/50 border border-blue-900/50 rounded px-4 py-3 text-white focus:border-blue-400 focus:bg-blue-900/20 outline-none transition-all duration-300 shadow-[inset_0_0_10px_rgba(0,0,0,0.5)] focus:shadow-[0_0_15px_rgba(96,165,250,0.3),inset_0_0_15px_rgba(96,165,250,0.1)] tracking-widest"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        {/* BOTÓN REDISEÑADO TIPO INTERFAZ TÁCTICA */}
                        <button
                            type="submit"
                            className="relative w-full overflow-hidden bg-blue-950/40 border border-blue-500/50 text-blue-400 hover:text-white font-black uppercase tracking-[0.3em] py-4 rounded mt-8 transition-all duration-500 group/btn hover:shadow-[0_0_30px_rgba(59,130,246,0.4)] hover:border-blue-400 hover:bg-blue-900/60"
                        >
                            {/* Efecto de Escáner (Sweep) */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none"></div>

                            {/* Brackets de las esquinas */}
                            <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-blue-500 opacity-50 group-hover/btn:opacity-100 group-hover/btn:border-white transition-all duration-300"></span>
                            <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-blue-500 opacity-50 group-hover/btn:opacity-100 group-hover/btn:border-white transition-all duration-300"></span>

                            {/* Texto brillante */}
                            <span className="relative z-10 text-xs md:text-sm drop-shadow-[0_0_5px_rgba(96,165,250,0.8)] group-hover/btn:drop-shadow-[0_0_10px_rgba(255,255,255,1)] transition-all duration-300">
                Iniciar Sesión
              </span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;