export interface ProductoCompra {
    producto_id: number;
    cajas: number;
    unidades_por_caja: number;
    costo_caja: number;
}

export interface CompraPayload {
    proveedor_id: number;
    costo_envio?: number;
    productos: ProductoCompra[];
}