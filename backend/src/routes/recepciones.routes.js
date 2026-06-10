const express = require("express");
const router = express.Router();
const recepcionesController = require("../controllers/recepciones.controller");

router.post("/", recepcionesController.registrarRecepcion);
router.get("/", recepcionesController.listarRecepciones);

module.exports = router;
