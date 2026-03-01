"use client";

import type { Medication } from "@/lib/types";
import { Sunrise, Sun, Sunset, Clock } from "lucide-react";

type DosageScheduleViewProps = {
    schedule: Medication["dosageSchedule"];
    dosageUnit: Medication["dosageUnit"];
    totalDosage: number;
};

export default function DosageScheduleView({
    schedule,
    dosageUnit,
    totalDosage,
}: DosageScheduleViewProps) {
    if (!schedule || totalDosage <= 0) {
        return (
            <div className="text-xs text-muted-foreground px-4 py-3 sm:px-6">
                Brak dawki dziennej.
            </div>
        );
    }

    const formatAmount = (amount: number) => {
        if (amount === 0) return null;
        return `${amount}\u00A0${dosageUnit}`;
    };

    if (schedule.type === "structured") {
        const parts = [
            { amount: schedule.morning, icon: Sunrise, label: "Rano" },
            { amount: schedule.noon, icon: Sun, label: "W południe" },
            { amount: schedule.evening, icon: Sunset, label: "Wieczorem" },
        ].filter((p) => p.amount > 0);

        return (
            <div
                className="grid items-start gap-12 bg-secondary px-4 py-3 sm:px-6 rounded-lg"
                style={{
                    gridTemplateColumns: `repeat(${parts.length > 0 ? parts.length : 1
                        }, minmax(0, 1fr))`,
                }}
            >
                {parts.map((part) => (
                    <div
                        key={part.label}
                        className="flex items-start justify-center gap-2"
                    >
                        <part.icon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        <div>
                            <p className="text-xs text-muted-foreground whitespace-nowrap">
                                {part.label}
                            </p>
                            <p className="font-bold text-sm">{formatAmount(part.amount)}</p>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (schedule.type === "custom") {
        const sortedTimes = schedule.times
            .filter((t) => t.amount > 0)
            .sort((a, b) => a.time.localeCompare(b.time));

        const chunkedTimes = [];
        for (let i = 0; i < sortedTimes.length; i += 3) {
            chunkedTimes.push(sortedTimes.slice(i, i + 3));
        }

        return (
            <div className="space-y-2 bg-secondary px-4 py-3 sm:px-6 rounded-lg">
                {chunkedTimes.map((chunk, index) => (
                    <div key={index} className="flex flex-row items-start justify-around gap-12">
                        {chunk.map((t, i) => (
                            <div key={i} className="flex items-start gap-2">
                                <Clock className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                <div>
                                    <p className="text-xs text-muted-foreground">{t.time}</p>
                                    <p className="font-bold text-sm">{formatAmount(t.amount)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        );
    }

    return null;
}
