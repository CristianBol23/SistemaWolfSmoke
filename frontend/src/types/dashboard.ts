export interface VentaRecienteProd {
    cantidad: number;
    precio_unitario: number;
    producto_nombre: string;
    sabor: string;
}

export interface VentaReciente {
    id: number;
    fecha: string;
    total: number;
    metodo_pago: string;
    ganancia_domicilio: number;
    ganancia: number;
    productos: VentaRecienteProd[];
}

export interface ProductoVendido {
    id?: number;
    producto_nombre: string;
    referencia?: string;
    sabor?: string;
    total_vendido: number;
}

export interface Actividad {
    tipo: 'venta' | 'compra' | 'garantia';
    id: number;
    fecha: string;
    descripcion: string;
}

export interface ProductoStockBajo {
    id: number;
    nombre: string;
    stock_total: number;
}

export interface ProductoVentas {
    id: number;
    nombre: string;
    referencia: string;
    total_ventas: number;
    total_nequi: number;
    total_efectivo: number;
}

export interface DashboardData {
    ventas: number;
    ganancias: number;
    gastos: number;
    utilidad: number;
    total_stock: number;
    productos_stock_bajo: number;
    productos_stock_bajo_lista: ProductoStockBajo[];
    total_garantias: number;
    total_reembolsos: number;
    ventas_recientes: VentaReciente[];
    productos_mas_vendidos: ProductoVendido[];
    actividad_reciente: Actividad[];
    ventas_mes: number;
    cantidad_ventas_mes: number;
    caja_nequi: number;
    caja_efectivo: number;
    caja_domicilio: number;
    caja_total: number;
    ventas_por_producto: ProductoVentas[];
}