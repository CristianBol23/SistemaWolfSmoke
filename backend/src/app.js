const express = require("express");
const cors = require("cors");

const app = express();

const allowedOrigins = process.env.FRONTEND_URL
    ? [process.env.FRONTEND_URL, "http://localhost:5173"]
    : undefined; // undefined = allow all origins in dev

app.use(cors(allowedOrigins ? { origin: allowedOrigins } : {}));
app.use(express.json());

// Middlewares
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Rutas
app.use("/api/productos", require("./routes/productos.routes"));
app.use("/api/variantes", require("./routes/variantes.routes"));
app.use("/api/proveedores", require("./routes/proveedores.routes"));
app.use("/api/compras", require("./routes/compras.routes"));
app.use("/api/recepciones", require("./routes/recepciones.routes"));
app.use("/api/ventas", require("./routes/ventas.routes"));
app.use("/api/gastos", require("./routes/gastos.routes"));
app.use("/api/garantias", require("./routes/garantias.routes"));
app.use("/api/reportes", require("./routes/reportes.routes"));
app.use("/api/dashboard", require("./routes/dashboard.routes"));
app.use("/api/bolsillos", require("./routes/bolsillos.routes"));

// Root endpoint
app.get("/api", (req, res) => {
    res.json({ message: "API WOLF SMOKE V2 FUNCIONANDO" });
});

module.exports = app;
