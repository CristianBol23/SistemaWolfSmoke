import api from "./api";
import type { Proveedor } from "../types/proveedor";

export const ProveedoresService = {
    getAll: async (): Promise<Proveedor[]> => {
        const response = await api.get("/proveedores");
        return response.data;
    },

    create: async (payload: Omit<Proveedor, "id">): Promise<Proveedor> => {
        const response = await api.post("/proveedores", payload);
        return response.data;
    },

    update: async (id: number, payload: Omit<Proveedor, "id">): Promise<void> => {
        await api.put(`/proveedores/${id}`, payload);
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/proveedores/${id}`);
    }
};
