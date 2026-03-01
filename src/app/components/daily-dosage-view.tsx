"use client";

import type { Medication } from "@/lib/types";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { ClipboardList, Pill, AlertTriangle } from "lucide-react";
import { cn, formatDate, getDaysLeft } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import DosageScheduleView from "./dosage-schedule-view";

const MAX_DAYS_FOR_PROGRESS = 30;

type DailyDosageViewProps = {
    medications: Medication[];
    lowStockThreshold: number;
};

export default function DailyDosageView({ medications, lowStockThreshold }: DailyDosageViewProps) {
    const medsWithDosage = medications
        .filter((med) => med.dosage > 0)
        .sort((a, b) => getDaysLeft(a) - getDaysLeft(b));

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-center">Dawka dzienna</CardTitle>
            </CardHeader>
            <CardContent>
                {medsWithDosage.length > 0 ? (
                    <ul className="space-y-4">
                        {medsWithDosage.map((med) => {
                            const daysLeft = getDaysLeft(med);
                            const isLowStock = daysLeft <= lowStockThreshold;
                            const isInfinite = daysLeft === Infinity;

                            const expiryDate = new Date();
                            if (!isInfinite) {
                                expiryDate.setDate(expiryDate.getDate() + daysLeft);
                            }

                            const progress = isInfinite ? 100 : Math.min((daysLeft / MAX_DAYS_FOR_PROGRESS) * 100, 100);
                            const isHighStock = !isInfinite && daysLeft >= MAX_DAYS_FOR_PROGRESS;


                            return (
                                <li key={med.id} className={cn("transition-all duration-300 flex flex-col rounded-lg border shadow-sm bg-background hover:shadow-lg hover:-translate-y-1", isLowStock && "border-4 border-destructive/80")}>
                                    <div className="flex items-start justify-between p-4 pb-0">
                                        <div className="flex items-center gap-4">
                                            {isLowStock ? <AlertTriangle className="h-6 w-6 text-destructive" /> : <Pill className="h-6 w-6 text-primary" />}
                                            <p className="font-semibold text-card-foreground">{med.name}</p>
                                        </div>
                                        <div className="text-sm text-right">
                                            {isInfinite ? (
                                                <p className="text-muted-foreground">Zapas na ∞ dni</p>
                                            ) : (
                                                <p className={cn("text-sm", isLowStock ? "text-destructive" : "text-muted-foreground")}>
                                                    do <span className={cn("font-bold", isLowStock ? "text-destructive" : "text-foreground")}>{formatDate(expiryDate)}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="py-0">
                                        <DosageScheduleView schedule={med.dosageSchedule} dosageUnit={med.dosageUnit} totalDosage={med.dosage} />
                                    </div>

                                    {!isInfinite && (
                                        <div className="relative pb-10 px-6 pt-2">
                                            <div className="flex items-center gap-4">
                                                <span className="text-[10px] text-muted-foreground w-8">0 dni</span>
                                                <div className="relative flex-1 h-2">
                                                    {/* Background track */}
                                                    <div className="absolute w-full h-full bg-secondary rounded-full" />

                                                    {/* Progress Fill */}
                                                    <div
                                                        className={cn(
                                                            "absolute h-full transition-all duration-500",
                                                            isLowStock ? "bg-destructive" : isHighStock ? "bg-chart-2" : "bg-primary",
                                                            "rounded-full"
                                                        )}
                                                        style={{ width: `${progress}%` }}
                                                    />

                                                    {/* Indicator */}
                                                    <div
                                                        className="absolute top-full mt-1 flex flex-col items-center transition-all duration-500"
                                                        style={{
                                                            left: `${progress}%`,
                                                            transform: 'translateX(-50%)',
                                                        }}
                                                    >
                                                        <div className={cn("w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[4px]", isLowStock ? "border-b-destructive" : isHighStock ? "border-b-chart-2" : "border-b-foreground")} />
                                                        <p className={cn("text-xs font-bold whitespace-nowrap pt-1", isLowStock ? "text-destructive" : isHighStock ? "text-chart-2" : "text-foreground")}>{daysLeft} dni</p>
                                                    </div>
                                                </div>
                                                <span className="text-[10px] text-muted-foreground w-12 text-right">{MAX_DAYS_FOR_PROGRESS}+ dni</span>
                                            </div>
                                        </div>
                                    )}
                                </li>
                            )
                        })}
                    </ul>
                ) : (
                    <div className="flex h-[200px] flex-col items-center justify-center rounded-md border-2 border-dashed text-center">
                        <ClipboardList className="mb-4 h-10 w-10 text-muted-foreground" />
                        <p className="text-muted-foreground">Brak leków z określoną dawką dzienną.</p>
                        <p className="text-sm text-muted-foreground">Zaktualizuj swoje leki, aby zobaczyć podsumowanie.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
