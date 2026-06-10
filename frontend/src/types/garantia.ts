export interface Garantia {
    id: number;
    venta_id: number;
    detalle_venta_id: number;
    variante_id: number;
    cantidad: number;
    tipo: 'devolucion' | 'cambio';
    estado: 'pendiente' | 'completada';
    motivo: string;
    monto_reembolso: number;
    nueva_variante_id: number | null;
    excedente: number;
    diferencia_reembolso: number;
    fecha: string;
    // Campos JOIN
    producto_nombre?: string;
    sabor?: string;
    nuevo_producto_nombre?: string;
    nuevo_sabor?: string;
}
