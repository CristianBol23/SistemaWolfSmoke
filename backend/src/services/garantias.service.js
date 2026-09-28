const { dbGet, dbAll, dbRun } = require("../config/database");
const BolsillosService = require("./bolsillos.service");

async function getOrCreateBolsilloReferencia(productoId) {
    let bolsillo = await dbGet(
        `SELECT * FROM bolsillos WHERE tipo = 'referencia' AND producto_id = ?`,
        [productoId]
    );
    if (!bolsillo) {
        const { lastID } = await dbRun(
            `INSERT INTO bolsillos (tipo, producto_id, saldo_nequi, saldo_efectivo) VALUES (?, ?, 0, 0)`,
            ['referencia', productoId]
        );
        bolsillo = await dbGet(`SELECT * FROM bolsillos WHERE id = ?`, [lastID]);
    }
    return bolsillo;
}

const GarantiasService = {
    listarGarantias: async () => {
        return await dbAll(`
            SELECT g.*,
                   p.nombre as producto_nombre,
                   v.sabor,
                   p2.nombre as nuevo_producto_nombre,
                   v2.sabor as nuevo_sabor
            FROM garantias g
            JOIN variantes v ON g.variante_id = v.id
            JOIN productos p ON v.producto_id = p.id
            LEFT JOIN variantes v2 ON g.nueva_variante_id = v2.id
            LEFT JOIN productos p2 ON v2.producto_id = p2.id
            ORDER BY g.fecha DESC
        `);
    },

    crearGarantia: async ({
        venta_id,
        detalle_venta_id,
        variante_id,
        cantidad,
        tipo,
        motivo,
        nueva_variante_id,
        precio_nuevo,
        metodo_pago_reembolso,
        metodo_pago_excedente
    }) => {
        const fecha = new Date().toISOString();

        const detalleOriginal = await dbGet(
            `SELECT dv.*, v.sabor, v.producto_id, p.nombre as producto_nombre
             FROM detalle_venta dv
             JOIN variantes v ON dv.variante_id = v.id
             JOIN productos p ON v.producto_id = p.id
             WHERE dv.id = ?`,
            [detalle_venta_id]
        );

        if (!detalleOriginal) {
            const error = new Error("Detalle de venta no encontrado");
            error.statusCode = 404;
            throw error;
        }

        if (cantidad > detalleOriginal.cantidad) {
            const error = new Error(`La cantidad máxima para garantía es ${detalleOriginal.cantidad}`);
            error.statusCode = 400;
            throw error;
        }

        let monto_reembolso = 0;
        let excedente = 0;
        let diferencia_reembolso = 0;

        const metodoReembolsoFinal = (metodo_pago_reembolso || 'efectivo').toLowerCase();
        const metodoExcedenteFinal = (metodo_pago_excedente || 'efectivo').toLowerCase();

        if (tipo === "devolucion") {
            monto_reembolso = detalleOriginal.precio_unitario * cantidad;

            // Ajustar bolsillo del producto original (Egreso)
            const bolsilloOriginal = await getOrCreateBolsilloReferencia(detalleOriginal.producto_id);
            await BolsillosService.ajustarSaldo(bolsilloOriginal.id, {
                monto: monto_reembolso,
                metodo_pago: metodoReembolsoFinal,
                tipo: 'egreso',
                descripcion: `Garantía Reembolso Venta #${venta_id}`
            });
        } else if (tipo === "cambio") {
            if (!nueva_variante_id) {
                const error = new Error("Debe seleccionar el producto de reemplazo");
                error.statusCode = 400;
                throw error;
            }

            const varianteNueva = await dbGet(`SELECT * FROM variantes WHERE id = ?`, [nueva_variante_id]);
            if (!varianteNueva || varianteNueva.stock < cantidad) {
                const error = new Error(`Stock insuficiente del producto de reemplazo. Disponible: ${varianteNueva?.stock || 0}`);
                error.statusCode = 400;
                throw error;
            }

            const precioOriginal = detalleOriginal.precio_unitario;
            const precioNuevoUnit = precio_nuevo || precioOriginal;

            if (precioNuevoUnit > precioOriginal) {
                excedente = (precioNuevoUnit - precioOriginal) * cantidad;
                // El cliente paga un excedente -> Ingreso al bolsillo del NUEVO producto
                const bolsilloNuevo = await getOrCreateBolsilloReferencia(varianteNueva.producto_id);
                await BolsillosService.ajustarSaldo(bolsilloNuevo.id, {
                    monto: excedente,
                    metodo_pago: metodoExcedenteFinal,
                    tipo: 'ingreso',
                    descripcion: `Garantía Excedente Cambio Venta #${venta_id}`
                });
            } else if (precioNuevoUnit < precioOriginal) {
                diferencia_reembolso = (precioOriginal - precioNuevoUnit) * cantidad;
                // Se devuelve la diferencia al cliente -> Egreso del bolsillo del producto ORIGINAL
                const bolsilloOriginal = await getOrCreateBolsilloReferencia(detalleOriginal.producto_id);
                await BolsillosService.ajustarSaldo(bolsilloOriginal.id, {
                    monto: diferencia_reembolso,
                    metodo_pago: metodoReembolsoFinal,
                    tipo: 'egreso',
                    descripcion: `Garantía Devolución Diferencia Venta #${venta_id}`
                });
            }

            await dbRun(`UPDATE variantes SET stock = stock - ? WHERE id = ?`, [cantidad, nueva_variante_id]);
        }

        const { lastID: garantiaId } = await dbRun(
            `INSERT INTO garantias
             (venta_id, detalle_venta_id, variante_id, cantidad, tipo, estado, motivo,
              monto_reembolso, nueva_variante_id, excedente, diferencia_reembolso,
              metodo_pago_reembolso, metodo_pago_excedente, fecha)
             VALUES (?, ?, ?, ?, ?, 'pendiente', ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                venta_id,
                detalle_venta_id,
                variante_id,
                cantidad,
                tipo,
                motivo,
                monto_reembolso,
                nueva_variante_id || null,
                excedente,
                diferencia_reembolso,
                metodoReembolsoFinal,
                metodoExcedenteFinal,
                fecha
            ]
        );

        return { id: garantiaId, tipo, monto_reembolso, excedente, diferencia_reembolso };
    },

    actualizarEstadoGarantia: async (id, estado) => {
        await dbRun(`UPDATE garantias SET estado = ? WHERE id = ?`, [estado, id]);
        return { message: "Estado de garantía actualizado" };
    },

    eliminarGarantia: async (id) => {
        const garantia = await dbGet(`SELECT * FROM garantias WHERE id = ?`, [id]);
        if (!garantia) {
            const error = new Error("Garantía no encontrada");
            error.statusCode = 404;
            throw error;
        }

        if (garantia.tipo === "devolucion" && garantia.monto_reembolso > 0) {
            const detalle = await dbGet(
                `SELECT v.producto_id FROM detalle_venta dv JOIN variantes v ON dv.variante_id = v.id WHERE dv.id = ?`,
                [garantia.detalle_venta_id]
            );
            if (detalle) {
                const bolsillo = await getOrCreateBolsilloReferencia(detalle.producto_id);
                const metodo = garantia.metodo_pago_reembolso || 'efectivo';
                await BolsillosService.ajustarSaldo(bolsillo.id, {
                    monto: garantia.monto_reembolso,
                    metodo_pago: metodo,
                    tipo: 'ingreso',
                    descripcion: `Reversión Garantía Reembolso #${id}`
                });
            }
        } else if (garantia.tipo === "cambio") {
            if (garantia.nueva_variante_id) {
                await dbRun(`UPDATE variantes SET stock = stock + ? WHERE id = ?`, [garantia.cantidad, garantia.nueva_variante_id]);
            }

            if (garantia.excedente > 0) {
                const varNueva = await dbGet(`SELECT producto_id FROM variantes WHERE id = ?`, [garantia.nueva_variante_id]);
                if (varNueva) {
                    const bolsilloNuevo = await getOrCreateBolsilloReferencia(varNueva.producto_id);
                    const metodo = garantia.metodo_pago_excedente || 'efectivo';
                    await BolsillosService.ajustarSaldo(bolsilloNuevo.id, {
                        monto: garantia.excedente,
                        metodo_pago: metodo,
                        tipo: 'egreso',
                        descripcion: `Reversión Excedente Garantía #${id}`
                    });
                }
            }

            if (garantia.diferencia_reembolso > 0) {
                const detalle = await dbGet(
                    `SELECT v.producto_id FROM detalle_venta dv JOIN variantes v ON dv.variante_id = v.id WHERE dv.id = ?`,
                    [garantia.detalle_venta_id]
                );
                if (detalle) {
                    const bolsilloOriginal = await getOrCreateBolsilloReferencia(detalle.producto_id);
                    const metodo = garantia.metodo_pago_reembolso || 'efectivo';
                    await BolsillosService.ajustarSaldo(bolsilloOriginal.id, {
                        monto: garantia.diferencia_reembolso,
                        metodo_pago: metodo,
                        tipo: 'ingreso',
                        descripcion: `Reversión Diferencia Garantía #${id}`
                    });
                }
            }
        }

        await dbRun(`DELETE FROM garantias WHERE id = ?`, [id]);
        return { message: "Garantía eliminada" };
    }
};

module.exports = GarantiasService;
