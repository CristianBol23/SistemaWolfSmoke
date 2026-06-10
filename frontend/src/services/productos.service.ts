import api from "./api";
import type { Producto } from "../types/producto";

export const ProductosService = {
    getAll: async (): Promise<Producto[]> => {
        const response = await api.get("/productos");
        return response.data;
    },

    create: async (payload: Omit<Producto, "id">): Promise<Producto> => {
        const response = await api.post("/productos", payload);
        return response.data;
    },

    update: async (id: number, payload: Omit<Producto, "id">): Promise<void> => {
        await api.put(`/productos/${id}`, payload);
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/productos/${id}`);
    }
};
