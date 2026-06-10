import api from "./api";
import type { Gasto, GastoPayload } from "../types/gasto";

export const GastosService = {
    getAll: async (): Promise<Gasto[]> => {
        const response = await api.get("/gastos");
        return response.data;
    },

    create: async (payload: GastoPayload): Promise<{ gastoId: number }> => {
        const response = await api.post("/gastos", payload);
        return response.data;
    }
};
