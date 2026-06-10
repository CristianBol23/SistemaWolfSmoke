export const handleNumChange = (valueStr: string, setter: (val: number | "") => void) => {
    const cleaned = valueStr.replace(/^0+(?=\d)/, '');
    setter(cleaned === "" ? "" : Number(cleaned));
};

export const formatCurrency = (value: number): string => {
    return value.toLocaleString();
};

export const formatDate = (dateStr: string): string => {
    const d = new Date(dateStr);
    return d.toLocaleString("es-CO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};
