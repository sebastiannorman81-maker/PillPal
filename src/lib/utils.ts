import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Medication } from "./types";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function formatDate(date: Date) {
    return date.toLocaleDateString('pl-PL', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

export function getDaysLeft(medication: Medication): number {
    const { dosage, dosageUnit, strengths } = medication;
    if (dosage <= 0) {
        return Infinity;
    }
    if (dosageUnit === 'mg') {
        const totalMg = strengths.reduce((sum, s) => sum + (s.strength * s.quantity), 0);
        return Math.floor(totalMg / dosage);
    }
    // dosageUnit === 'szt.'
    const totalQuantity = strengths.reduce((acc, s) => acc + s.quantity, 0);
    return Math.floor(totalQuantity / dosage);
}
