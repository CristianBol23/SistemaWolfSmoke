export interface Gasto {
    id: number;
    fecha: string;
    tipo: string;
    descripcion: string;
    valor: number;
}

export interface GastoPayload {
    tipo: string;
    descripcion: string;
    valor: number;
}