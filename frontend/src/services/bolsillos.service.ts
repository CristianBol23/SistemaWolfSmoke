import api from "./api";
import type { Bolsillo, MovimientoBolsillo, AjustePayload, BolsilloPersonalizadoPayload } from "../types/bolsillo";

export const BolsillosService = {
    getAll: async (): Promise<Bolsillo[]> => {
        const response = await api.get("/bolsillos");
        return response.data;
    },

    getMovimientos: async (id: number): Promise<MovimientoBolsillo[]> => {
        const response = await api.get(`/bolsillos/${id}/movimientos`);
        return response.data;
    },

    ajustar: async (id: number, payload: AjustePayload): Promise<Bolsillo> => {
        const response = await api.post(`/bolsillos/${id}/ajuste`, payload);
        return response.data;
    },

    inicializar: async (): Promise<{ message: string }> => {
        const response = await api.post("/bolsillos/inicializar");
        return response.data;
    },

    crearPersonalizado: async (payload: BolsilloPersonalizadoPayload): Promise<Bolsillo> => {
        const response = await api.post("/bolsillos/personalizado", payload);
        return response.data;
    },

    eliminar: async (id: number): Promise<{ message: string }> => {
        const response = await api.delete(`/bolsillos/${id}`);
        return response.data;
    }
};
