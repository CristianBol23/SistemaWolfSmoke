import type { ReactNode } from "react";

interface MetricCardProps {
    title: string;
    value: string | number;
    icon: ReactNode;
    color?: "amber" | "emerald" | "rose" | "indigo" | "zinc";
    trend?: {
        value: string;
        label: string;
        positive: boolean;
    };
}

export default function MetricCard({ title, value, icon, color = "zinc", trend }: MetricCardProps) {
    const colorClasses = {
        amber: "border-amber-500/20 hover:border-amber-500/40 text-amber-400 bg-amber-500/5",
        emerald: "border-emerald-500/20 hover:border-emerald-500/40 text-emerald-400 bg-emerald-500/5",
        rose: "border-rose-500/20 hover:border-rose-500/40 text-rose-400 bg-rose-500/5",
        indigo: "border-indigo-500/20 hover:border-indigo-500/40 text-indigo-400 bg-indigo-500/5",
        zinc: "border-zinc-800 hover:border-zinc-700 text-zinc-400 bg-zinc-900/50",
    };

    return (
        <div className={`p-6 bg-zinc-900/40 backdrop-blur-md border rounded-2xl transition-all duration-300 transform hover:-translate-y-1 ${colorClasses[color]}`}>
            <div className="flex justify-between items-start">
                <div>
                    <span className="text-sm font-medium text-zinc-400">{title}</span>
                    <h3 className="text-3xl font-extrabold text-white mt-2 tracking-tight">
                        {value}
                    </h3>
                </div>
                <div className={`p-3 rounded-xl bg-zinc-800/80 text-white shadow-inner`}>
                    {icon}
                </div>
            </div>
            {trend && (
                <div className="flex items-center gap-2 mt-4 text-xs">
                    <span className={`font-semibold ${trend.positive ? "text-emerald-400" : "text-rose-400"}`}>
                        {trend.positive ? "↑" : "↓"} {trend.value}
                    </span>
                    <span className="text-zinc-500">{trend.label}</span>
                </div>
            )}
        </div>
    );
}
