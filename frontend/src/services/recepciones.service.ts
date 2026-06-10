import api from "./api";
import type { RecepcionPayload } from "../types/recepcion";

export const RecepcionesService = {
    create: async (payload: RecepcionPayload): Promise<{ recepcionId: number }> => {
        const response = await api.post("/recepciones", payload);
        return response.data;
    }
};
