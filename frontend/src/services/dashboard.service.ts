import api from "./api";
import type { DashboardData } from "../types/dashboard";

export const DashboardService = {
    getMetrics: async (): Promise<DashboardData> => {
        const response = await api.get("/dashboard");
        return response.data;
    }
};
