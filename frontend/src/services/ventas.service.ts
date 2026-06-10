import api from "./api";
import type { VentaPayload, VentaCompleta } from "../types/venta";

export const VentasService = {
    getAll: async (): Promise<VentaCompleta[]> => {
        const response = await api.get("/ventas");
        return response.data;
    },
    
    create: async (payload: VentaPayload) => {
        const response = await api.post("/ventas", payload);
        return response.data;
    },
    
    update: async (id: number, payload: VentaPayload) => {
        const response = await api.put(`/ventas/${id}`, payload);
        return response.data;
    },
    
    delete: async (id: number) => {
        const response = await api.delete(`/ventas/${id}`);
        return response.data;
    }
};
