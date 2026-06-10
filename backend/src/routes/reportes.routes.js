const express = require("express");
const router = express.Router();
const reportesController = require("../controllers/reportes.controller");

router.get("/resumen", reportesController.getResumenReporte);

module.exports = router;
