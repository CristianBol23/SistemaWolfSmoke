const { dbGet, dbAll } = require("../config/database");

const DashboardService = {
    getDashboardData: async () => {
        const ventasData = await dbGet(`SELECT COALESCE(SUM(total), 0) as total_ventas FROM ventas`);
        const gananciasData = await dbGet(`SELECT COALESCE(SUM(ganancia), 0) as total_ganancias FROM ventas`);
        const gastosData = await dbGet(`SELECT COALESCE(SUM(valor), 0) as total_gastos FROM gastos`);

        const stockData = await dbGet(`SELECT COALESCE(SUM(stock), 0) as total_stock FROM variantes`);
        
        const productosStockBajo = await dbAll(`
            SELECT p.id, p.nombre, SUM(v.stock) as stock_total
            FROM productos p
            JOIN variantes v ON v.producto_id = p.id
            GROUP BY p.id, p.nombre
            HAVING SUM(v.stock) <= 3
        `);

        const garantiasData = await dbGet(`SELECT COUNT(*) as total FROM garantias`);
        const reembolsosData = await dbGet(`
            SELECT COALESCE(SUM(monto_reembolso), 0) + COALESCE(SUM(diferencia_reembolso), 0) as total
            FROM garantias
        `);

        const ventasRecientes = await dbAll(`
            SELECT v.id, v.fecha, v.total, v.metodo_pago, v.ganancia_domicilio, v.ganancia
            FROM ventas v
            ORDER BY v.fecha DESC
            LIMIT 5
        `);

        for (const venta of ventasRecientes) {
            const productos = await dbAll(`
                SELECT dv.cantidad, dv.precio_unitario, p.nombre as producto_nombre, var.sabor
                FROM detalle_venta dv
                JOIN variantes var ON dv.variante_id = var.id
                JOIN productos p ON var.producto_id = p.id
                WHERE dv.venta_id = ?
            `, [venta.id]);
            venta.productos = productos;
        }

        const productosMasVendidos = await dbAll(`
            SELECT p.id, p.nombre as producto_nombre, p.referencia, SUM(dv.cantidad) as total_vendido
            FROM detalle_venta dv
            JOIN variantes var ON dv.variante_id = var.id
            JOIN productos p ON var.producto_id = p.id
            GROUP BY p.id, p.nombre, p.referencia
            ORDER BY total_vendido DESC
            LIMIT 5
        `);

        const actividadVentas = await dbAll(`SELECT 'venta' as tipo, id, fecha, '$' || CAST(total AS TEXT) as descripcion FROM ventas ORDER BY fecha DESC LIMIT 4`);
        const actividadCompras = await dbAll(`SELECT 'compra' as tipo, c.id, c.fecha, prov.nombre as descripcion FROM compras c LEFT JOIN proveedores prov ON c.proveedor_id = prov.id ORDER BY c.fecha DESC LIMIT 4`);
        const actividadGarantias = await dbAll(`SELECT 'garantia' as tipo, g.id, g.fecha, g.tipo || ': ' || p.nombre as descripcion FROM garantias g JOIN variantes v ON g.variante_id = v.id JOIN productos p ON v.producto_id = p.id ORDER BY g.fecha DESC LIMIT 4`);

        const actividad = [...actividadVentas, ...actividadCompras, ...actividadGarantias]
            .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
            .slice(0, 8);

        const now = new Date();
        const mesActual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const ventasMesData = await dbGet(`SELECT COALESCE(SUM(total), 0) as total, COUNT(*) as cantidad FROM ventas WHERE fecha LIKE ?`, [`${mesActual}%`]);

        // Desglose de Caja (Efectivo, Nequi, Domicilios)
        const cajaData = await dbGet(`
            SELECT 
                COALESCE(SUM(CASE WHEN metodo_pago = 'nequi' THEN total ELSE 0 END), 0) as total_nequi,
                COALESCE(SUM(CASE WHEN metodo_pago = 'efectivo' THEN total ELSE 0 END), 0) as total_efectivo,
                COALESCE(SUM(ganancia_domicilio), 0) as total_domicilio,
                COALESCE(SUM(total), 0) as total_dinero
            FROM ventas
        `);

        // Ventas totales por producto con desglose por método de pago
        const ventasPorProducto = await dbAll(`
            SELECT 
                p.id, 
                p.nombre, 
                p.referencia,
                COALESCE(SUM(dv.cantidad * dv.precio_unitario), 0) as total_ventas,
                COALESCE(SUM(CASE WHEN ve.metodo_pago = 'nequi' THEN dv.cantidad * dv.precio_unitario ELSE 0 END), 0) as total_nequi,
                COALESCE(SUM(CASE WHEN ve.metodo_pago = 'efectivo' THEN dv.cantidad * dv.precio_unitario ELSE 0 END), 0) as total_efectivo
            FROM productos p
            LEFT JOIN variantes var ON var.producto_id = p.id
            LEFT JOIN detalle_venta dv ON dv.variante_id = var.id
            LEFT JOIN ventas ve ON dv.venta_id = ve.id
            GROUP BY p.id, p.nombre, p.referencia
            ORDER BY total_ventas DESC
        `);

        return {
            ventas: ventasData.total_ventas,
            ganancias: gananciasData.total_ganancias,
            gastos: gastosData.total_gastos,
            utilidad: gananciasData.total_ganancias - gastosData.total_gastos,
            total_stock: stockData.total_stock,
            productos_stock_bajo: productosStockBajo.length,
            productos_stock_bajo_lista: productosStockBajo,
            total_garantias: garantiasData.total,
            total_reembolsos: reembolsosData.total,
            ventas_recientes: ventasRecientes,
            productos_mas_vendidos: productosMasVendidos,
            actividad_reciente: actividad,
            ventas_mes: ventasMesData.total,
            cantidad_ventas_mes: ventasMesData.cantidad,
            caja_nequi: cajaData.total_nequi,
            caja_efectivo: cajaData.total_efectivo,
            caja_domicilio: cajaData.total_domicilio,
            caja_total: cajaData.total_dinero,
            ventas_por_producto: ventasPorProducto
        };
    }
};

module.exports = DashboardService;
