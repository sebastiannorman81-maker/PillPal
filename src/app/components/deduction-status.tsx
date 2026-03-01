"use client";

import { cn } from "@/lib/utils";

type DeductionStatusProps = {
    statusText: string;
};

export default function DeductionStatus({ statusText }: DeductionStatusProps) {
    const getStatusBorderColor = () => {
        if (statusText.includes("pobrana")) {
            return "border-green-500";
        }
        if (statusText.includes("Oczekiwanie")) {
            return "border-yellow-500";
        }
        if (statusText.includes("zostanie pobrana")) {
            return "border-blue-500";
        }
        return "border-gray-400";
    };

    const getStatusIndicatorColor = () => {
        if (statusText.includes("pobrana")) {
            return "bg-green-500";
        }
        if (statusText.includes("Oczekiwanie")) {
            return "bg-yellow-500";
        }
        if (statusText.includes("zostanie pobrana")) {
            return "bg-blue-500";
        }
        return "bg-gray-400";
    };

    return (
        <div className={cn("mb-4 rounded-lg border-2 bg-card p-4", getStatusBorderColor())}>
            <div className="flex items-center gap-2">
                <span className={cn("h-2.5 w-2.5 rounded-full", getStatusIndicatorColor())}></span>
                <span className="text-sm font-medium text-foreground">{statusText}</span>
            </div>
        </div>
    );
}
