export interface CompraDetalle {
    producto_id: number;
    nombre: string;
    referencia: string;
    cajas: number;
    unidades_por_caja: number;
    costo_caja: number;
    unidades_recibidas?: number;
    unidades_compradas?: number;
}

export interface CompraCompleta {
    id: number;
    fecha: string;
    costoEnvio: number;
    total: number;
    proveedor: string;
    productos: CompraDetalle[];
    unidades_compradas: number;
    unidades_recibidas: number;
}