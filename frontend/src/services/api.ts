import axios from "axios";

let baseURL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// Asegurar que la URL termine en /api
if (baseURL && !baseURL.endsWith("/api") && !baseURL.endsWith("/api/")) {
    baseURL = baseURL.replace(/\/$/, "") + "/api";
}

const api = axios.create({
    baseURL
});

export default api;