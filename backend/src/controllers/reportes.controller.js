const ReportesService = require("../services/reportes.service");

const getResumenReporte = async (req, res) => {
    try {
        const result = await ReportesService.getResumenReporte();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener reporte" });
    }
};

module.exports = {
    getResumenReporte
};
