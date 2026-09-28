import api from "./api";
import type { Garantia } from "../types/garantia";

export const GarantiasService = {
    getAll: async (): Promise<Garantia[]> => {
        const response = await api.get("/garantias");
        return response.data;
    },

    create: async (payload: {
        venta_id: number;
        detalle_venta_id: number;
        variante_id: number;
        cantidad: number;
        tipo: "devolucion" | "cambio";
        motivo: string;
        nueva_variante_id?: number | null;
        precio_nuevo?: number | null;
        metodo_pago_reembolso?: string;
        metodo_pago_excedente?: string;
    }): Promise<{
        id: number;
        tipo: string;
        monto_reembolso: number;
        excedente: number;
        diferencia_reembolso: number;
    }> => {
        const response = await api.post("/garantias", payload);
        return response.data;
    },

    updateStatus: async (id: number, estado: "pendiente" | "completada"): Promise<void> => {
        await api.put(`/garantias/${id}`, { estado });
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/garantias/${id}`);
    }
};
