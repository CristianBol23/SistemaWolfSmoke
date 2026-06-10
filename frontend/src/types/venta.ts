export interface ProductoVenta {
    variante_id: number;
    cantidad: number;
    precio_unitario: number;
}

export interface VentaPayload {
    metodo_pago: string;
    ganancia_domicilio: number;
    productos: ProductoVenta[]; 
}

export interface DetalleVentaCompleta {
    id: number;
    venta_id: number;
    variante_id: number;
    cantidad: number;
    precio_unitario: number;
    sabor: string;
    producto_nombre: string;
    referencia: string;
}

export interface VentaCompleta {
    id: number;
    fecha: string;
    total: number;
    metodo_pago: string;
    ganancia_domicilio: number;
    ganancia: number;
    productos: DetalleVentaCompleta[];
}