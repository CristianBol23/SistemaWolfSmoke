export interface Bolsillo {
    id: number;
    tipo: 'referencia' | 'domicilio' | 'ganancia' | 'personalizado';
    nombre: string | null;
    producto_id: number | null;
    producto_nombre: string | null;
    producto_referencia: string | null;
    saldo_nequi: number;
    saldo_efectivo: number;
    saldo_total: number;
}

export interface MovimientoBolsillo {
    id: number;
    bolsillo_id: number;
    tipo: 'ingreso' | 'egreso' | 'transferencia';
    monto: number;
    metodo_pago: 'nequi' | 'efectivo';
    descripcion: string;
    fecha: string;
}

export interface AjustePayload {
    monto: number;
    metodo_pago: 'nequi' | 'efectivo';
    tipo: 'ingreso' | 'egreso';
    descripcion: string;
}

export interface BolsilloPersonalizadoPayload {
    nombre: string;
}
