import axios from 'axios';

// Creamos una instancia configurada de Axios
const api = axios.create({
    baseURL: 'http://localhost:8000/api',
    headers: {
        'Accept': 'application/json'
    }
});

// "Interceptor": Un vigilante que intercepta cada petición ANTES de que salga al backend
api.interceptors.request.use((config) => {
    // Si hay un token guardado en el traje (localStorage), lo inyecta en los Headers
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;