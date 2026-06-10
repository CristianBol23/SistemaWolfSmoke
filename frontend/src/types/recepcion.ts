export interface ProductoRecepcion {
    variante_id: number;
    cantidad: number;
}

export interface RecepcionPayload {
    compra_id: number;
    costo_unitario: number;
    productos: ProductoRecepcion[];
}