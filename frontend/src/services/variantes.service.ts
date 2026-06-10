import api from "./api";
import type { Variante } from "../types/variante";

export const VariantesService = {
    getAll: async (): Promise<Variante[]> => {
        const response = await api.get("/variantes");
        return response.data;
    },

    getByProducto: async (productoId: number): Promise<Variante[]> => {
        const response = await api.get(`/variantes?producto_id=${productoId}`);
        return response.data;
    },

    create: async (payload: { producto_id: number; sabor: string }): Promise<{ id: number }> => {
        const response = await api.post("/variantes", payload);
        return response.data;
    },

    update: async (id: number, payload: { sabor: string }): Promise<{ changes: number }> => {
        const response = await api.put(`/variantes/${id}`, payload);
        return response.data;
    },

    delete: async (id: number): Promise<{ changes: number }> => {
        const response = await api.delete(`/variantes/${id}`);
        return response.data;
    }
};
