const router = require("express").Router();
const controller = require("../controllers/bolsillos.controller");

router.get("/", controller.obtenerBolsillos);
router.get("/:id/movimientos", controller.obtenerMovimientos);
router.post("/inicializar", controller.inicializarBolsillos);
router.post("/personalizado", controller.crearBolsilloPersonalizado);
router.post("/:id/ajuste", controller.ajustarSaldo);
router.delete("/:id", controller.eliminarBolsillo);

module.exports = router;
