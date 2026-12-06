import React, { createContext, useState, useEffect } from 'react';
import api from '../api/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true); // Nuevo estado para saber si estamos verificando la sesión

    // Este efecto se ejecuta una sola vez al abrir o recargar la página
    useEffect(() => {
        const checkSession = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    // Si hay token, pedimos los datos de este Spartan al backend
                    // Esta ruta ya la creamos ayer en routes/api.php
                    const res = await api.get('/user');
                    setUser(res.data);
                } catch (error) {
                    console.error("Token expirado o inválido");
                    localStorage.removeItem('token'); // Limpiamos la basura si falló
                    setUser(null);
                }
            }
            // Ya terminamos de verificar, quitamos la pantalla de carga
            setLoading(false);
        };

        checkSession();
    }, []);

    const login = async (email, password) => {
        const res = await api.post('/login', { email, password });
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
    };

    return (
        // Pasamos también el 'loading' para que App.jsx lo pueda leer
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};