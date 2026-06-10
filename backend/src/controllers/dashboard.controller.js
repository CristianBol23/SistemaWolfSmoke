const DashboardService = require("../services/dashboard.service");

const getDashboardData = async (req, res) => {
    try {
        const result = await DashboardService.getDashboardData();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener dashboard" });
    }
};

module.exports = { getDashboardData };
