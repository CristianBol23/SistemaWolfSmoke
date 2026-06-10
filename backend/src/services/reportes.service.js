const { dbGet } = require("../config/database");

const ReportesService = {
    getResumenReporte: async () => {
        const ventasData = await dbGet(`SELECT SUM(ganancia) as total_ganancias FROM ventas`);
        const totalGanancias = ventasData.total_ganancias || 0;

        const gastosData = await dbGet(`SELECT SUM(valor) as total_gastos FROM gastos`);
        const totalGastos = gastosData.total_gastos || 0;

        return {
            ganancias: totalGanancias,
            gastos: totalGastos,
            utilidad: totalGanancias - totalGastos
        };
    }
};

module.exports = ReportesService;
