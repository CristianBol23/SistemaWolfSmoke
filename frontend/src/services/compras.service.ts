import api from "./api";
import type { CompraPayload } from "../types/compra";
import type { CompraCompleta } from "../types/compraCompleta";

export const ComprasService = {
    getAll: async (): Promise<CompraCompleta[]> => {
        const response = await api.get("/compras");
        return response.data;
    },

    create: async (payload: CompraPayload): Promise<{ compraId: number; total: number }> => {
        const response = await api.post("/compras", payload);
        return response.data;
    },

    getPendientes: async (): Promise<CompraCompleta[]> => {
        const response = await api.get("/compras/pendientes");
        return response.data;
    }
};
