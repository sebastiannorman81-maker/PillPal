import type { Medication, HistoryLog, AppSettings } from './types';
import { showBrowserNotification } from './notifications';

export function performDeduction(medications: Medication[], daysToDeduct: number, isManual: boolean, settings: AppSettings): { newMedications: Medication[], newLogs: HistoryLog[] } {
    if (daysToDeduct <= 0) return { newMedications: medications, newLogs: [] };

    const newLogs: HistoryLog[] = [];
    const newMedications = medications.map(med => {
        if (med.dosage <= 0) return med;

        const updatedMed = JSON.parse(JSON.stringify(med)) as Medication;
        let hasChanged = false;
        let stockChangeDetails = '';
        let detailsPrefix = '';

        const originalTotalQuantity = med.strengths.reduce((sum, s) => sum + s.quantity, 0);
        let totalDeductedAmount = 0;

        if (med.dosageUnit === 'szt.') {
            const amountToDeduct = med.dosage * daysToDeduct;
            const originalQuantity = updatedMed.strengths[0].quantity;
            if (originalQuantity > 0) {
                totalDeductedAmount = Math.min(originalQuantity, amountToDeduct);
                if (totalDeductedAmount > 0) {
                    updatedMed.strengths[0].quantity -= totalDeductedAmount;
                    hasChanged = true;
                }
            }
        } else { // 'mg'
            let remainingMgToDeduct = med.dosage * daysToDeduct;
            const sortedStrengths = [...updatedMed.strengths].sort((a, b) => a.strength - b.strength);

            for (const strength of sortedStrengths) {
                if (remainingMgToDeduct <= 0 || strength.strength <= 0 || strength.quantity <= 0) continue;

                const pillsNeeded = Math.ceil(remainingMgToDeduct / strength.strength);
                const actualPillsToDeduct = Math.min(strength.quantity, pillsNeeded);

                if (actualPillsToDeduct > 0) {
                    strength.quantity -= actualPillsToDeduct;
                    remainingMgToDeduct -= actualPillsToDeduct * strength.strength;
                    totalDeductedAmount += actualPillsToDeduct;
                    hasChanged = true;
                }
            }
        }

        if (hasChanged) {
            const newTotalQuantity = updatedMed.strengths.reduce((sum, s) => sum + s.quantity, 0);
            stockChangeDetails = `Zapas: ${originalTotalQuantity} -> ${newTotalQuantity} szt.`;

            const deductedAmountText = `(-${totalDeductedAmount} szt.)`;
            detailsPrefix = isManual
                ? `Ręczna korekta dawki ${deductedAmountText}`
                : `Automatyczna korekta za ${daysToDeduct === 1 ? '1 dzień' : `${daysToDeduct} dni`} ${deductedAmountText}`;

            newLogs.push({
                id: crypto.randomUUID(),
                medicationName: med.name,
                action: 'korekta zapasu',
                timestamp: new Date().toISOString(),
                details: `${detailsPrefix}\n${stockChangeDetails}`,
            });

            if (settings.allNotificationsEnabled && updatedMed.doseDeductionNotificationEnabled !== false) {
                showBrowserNotification(`Pobrano dawkę: ${med.name}`, { body: stockChangeDetails });
            }

            return updatedMed;
        }
        return med;
    });

    return { newMedications, newLogs };
}

export function getDeductionStatus(lastDeductionDate: Date | null, deductionHour: number, isLoaded: boolean): string {
    if (!isLoaded) return "Ładowanie statusu...";

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (!lastDeductionDate) {
        return `Oczekiwanie na pobranie dawki o ${String(deductionHour).padStart(2, '0')}:00.`;
    }

    const lastDeductionDay = new Date(lastDeductionDate.getFullYear(), lastDeductionDate.getMonth(), lastDeductionDate.getDate());

    const hasDeductedForToday = lastDeductionDay.getTime() >= today.getTime();

    if (hasDeductedForToday) {
        return `Dawka za dzisiaj została pobrana.`;
    }

    const deductionTimeToday = new Date(today);
    deductionTimeToday.setHours(deductionHour, 0, 0, 0);

    if (now > deductionTimeToday) {
        return `Oczekiwanie na automatyczne pobranie dawki za dzisiaj...`;
    }

    return `Dawka za dzisiaj zostanie pobrana o ${String(deductionHour).padStart(2, '0')}:00.`;
}
