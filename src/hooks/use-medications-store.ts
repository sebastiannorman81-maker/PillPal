"use client";

import React, { useState, useEffect, useCallback, createContext, useContext, ReactNode, useMemo } from 'react';
import type { Medication, HistoryLog, MedicationStrength, AppSettings, Prescription, PrescriptionPackage } from '@/lib/types';
import { getDaysLeft } from '@/lib/utils';
import { showBrowserNotification } from '@/lib/notifications';
import { performDeduction, getDeductionStatus } from '@/lib/deduction';
import { loadStateFromStorage, saveStateToStorage, DEFAULT_SETTINGS, LOW_STOCK_CHECK_KEY } from '@/lib/storage';

// --- Types ---
type StoreState = {
    medications: Medication[];
    history: HistoryLog[];
    consumptionHistory: HistoryLog[];
    settings: AppSettings;
    isLoaded: boolean;
    lastDeduction: string | null;
    notificationPermission: NotificationPermission;
};

type MedicationsStore = StoreState & {
    setSettings: (newSettings: Partial<AppSettings>) => void;
    addMedication: (medication: Omit<Medication, 'id'>) => void;
    deleteMedication: (id: string) => void;
    updateMedication: (id: string, updatedData: Omit<Medication, 'id'>) => void;
    addStock: (id: string, stockUpdates: { strength: number; amount: number }[], prescriptionUpdates?: { prescriptionId: string; strength: number; packageSize: number; quantityToDeduct: number }[]) => void;
    clearHistory: () => void;
    clearConsumptionHistory: () => void;
    deleteHistoryLog: (id: string) => void;
    deleteConsumptionHistoryLog: (id: string) => void;
    manualDeductDose: () => void;
    deductionStatus: string;
    resetSettings: () => void;
    requestNotificationPermission: () => void;
    toggleMedicationNotifications: (id: string) => void;
    importMedications: (data: any) => void;
};

// --- React Context and Provider ---

const MedicationsContext = createContext<MedicationsStore | undefined>(undefined);

export function useMedicationsStore() {
    const context = useContext(MedicationsContext);
    if (!context) {
        throw new Error('useMedicationsStore must be used within a MedicationsProvider');
    }
    return context;
}

const serverInitialState: StoreState = {
    medications: [],
    history: [],
    consumptionHistory: [],
    settings: DEFAULT_SETTINGS,
    isLoaded: false,
    lastDeduction: null,
    notificationPermission: 'default',
};

export function MedicationsProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<StoreState>(serverInitialState);

    const processDeductions = useCallback(() => {
        setState(prevState => {
            if (!prevState.isLoaded) return prevState;

            const now = new Date();
            let lastDeductionDate = prevState.lastDeduction ? new Date(prevState.lastDeduction) : null;

            if (!lastDeductionDate) {
                lastDeductionDate = new Date();
                lastDeductionDate.setDate(lastDeductionDate.getDate() - 1);
            }

            let daysToDeduct = 0;
            let finalDeductionDate = new Date(lastDeductionDate);

            let currentDate = new Date(lastDeductionDate);
            currentDate.setDate(currentDate.getDate() + 1);
            currentDate.setHours(0, 0, 0, 0);

            while (currentDate <= now) {
                const deductionTimeForCurrentDay = new Date(currentDate);
                deductionTimeForCurrentDay.setHours(prevState.settings.deductionHour, 0, 0, 0);

                if (now >= deductionTimeForCurrentDay && lastDeductionDate < deductionTimeForCurrentDay) {
                    daysToDeduct++;
                    finalDeductionDate = deductionTimeForCurrentDay;
                }
                currentDate.setDate(currentDate.getDate() + 1);
            }

            if (daysToDeduct <= 0) return prevState;

            const { newMedications, newLogs } = performDeduction(prevState.medications, daysToDeduct, false, prevState.settings);

            if (newLogs.length === 0) {
                return {
                    ...prevState,
                    lastDeduction: finalDeductionDate.toISOString(),
                }
            }

            const newConsumptionHistory = isFinite(prevState.settings.consumptionHistoryLimit)
                ? [...newLogs, ...prevState.consumptionHistory].slice(0, prevState.settings.consumptionHistoryLimit)
                : prevState.consumptionHistory;

            return {
                ...prevState,
                medications: newMedications,
                consumptionHistory: newConsumptionHistory,
                lastDeduction: finalDeductionDate.toISOString(),
            };
        });
    }, []);

    useEffect(() => {
        const clientState = loadStateFromStorage();
        setState({
            ...clientState,
            notificationPermission: 'Notification' in window ? Notification.permission : 'denied',
            isLoaded: true
        });
    }, []);

    useEffect(() => {
        if (state.isLoaded) saveStateToStorage(state);
    }, [state]);

    useEffect(() => {
        if (!state.isLoaded) return;

        processDeductions();
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') processDeductions();
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        const intervalId = setInterval(processDeductions, 1000 * 60 * 5); // Check every 5 minutes

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            clearInterval(intervalId);
        };
    }, [state.isLoaded, processDeductions]);

    // Low Stock Notification Scheduler
    useEffect(() => {
        if (!state.isLoaded || !state.settings.allNotificationsEnabled) return;

        const checkLowStock = () => {
            const now = new Date();
            if (now.getHours() !== 12 || now.getMinutes() !== 0) return;

            const todayStr = now.toISOString().split('T')[0];
            const lastCheck = localStorage.getItem(LOW_STOCK_CHECK_KEY);
            if (lastCheck === todayStr) return;

            const lowStockMeds = state.medications.filter(med => {
                const daysLeft = getDaysLeft(med);
                const isLowStockSwitchOn = med.lowStockNotificationEnabled !== false;
                return isLowStockSwitchOn && daysLeft !== Infinity && daysLeft <= state.settings.lowStockThreshold;
            });

            if (lowStockMeds.length > 0) {
                const medNames = lowStockMeds.map(m => m.name).join(', ');
                showBrowserNotification('Niski stan zapasów!', { body: `Uzupełnij zapas dla: ${medNames}.` });
                localStorage.setItem(LOW_STOCK_CHECK_KEY, todayStr);
            }
        };

        const intervalId = setInterval(checkLowStock, 60000);
        return () => clearInterval(intervalId);
    }, [state.isLoaded, state.medications, state.settings]);


    // --- Actions ---
    const addHistoryLog = useCallback((log: Omit<HistoryLog, 'id'>, type: 'main' | 'consumption') => {
        setState(prevState => {
            const newLog = { ...log, id: crypto.randomUUID() };
            if (type === 'main') {
                if (!isFinite(prevState.settings.historyLimit)) return prevState;
                return { ...prevState, history: [newLog, ...prevState.history].slice(0, prevState.settings.historyLimit) };
            } else { // consumption
                if (!isFinite(prevState.settings.consumptionHistoryLimit)) return prevState;
                return { ...prevState, consumptionHistory: [newLog, ...prevState.consumptionHistory].slice(0, prevState.settings.consumptionHistoryLimit) };
            }
        });
    }, []);

    const addMedication = useCallback((medication: Omit<Medication, 'id'>) => {
        const newMedication: Medication = {
            ...medication,
            id: crypto.randomUUID(),
            lowStockNotificationEnabled: true,
            doseDeductionNotificationEnabled: true,
        };
        setState(s => ({ ...s, medications: [...s.medications, newMedication] }));
        addHistoryLog({ medicationName: newMedication.name, action: 'dodano', timestamp: new Date().toISOString() }, 'main');
    }, [addHistoryLog]);

    const deleteMedication = useCallback((id: string) => {
        setState(s => {
            const medToDelete = s.medications.find(med => med.id === id);
            if (medToDelete) {
                addHistoryLog({ medicationName: medToDelete.name, action: 'usunięto', timestamp: new Date().toISOString() }, 'main');
                return { ...s, medications: s.medications.filter(med => med.id !== id) };
            }
            return s;
        });
    }, [addHistoryLog]);

    const updateMedication = useCallback((id: string, updatedData: Omit<Medication, 'id'>) => {
        setState(s => {
            const oldMed = s.medications.find(m => m.id === id);
            if (!oldMed) return s;

            const changes: string[] = [];
            if (oldMed.name !== updatedData.name) changes.push(`- Nazwa: z "${oldMed.name}" na "${updatedData.name}"`);
            if (oldMed.dosage !== updatedData.dosage || oldMed.dosageUnit !== updatedData.dosageUnit) changes.push(`- Dawka dzienna: z ${oldMed.dosage} ${oldMed.dosageUnit} na ${updatedData.dosage} ${updatedData.dosageUnit}`);
            if (JSON.stringify(oldMed.strengths) !== JSON.stringify(updatedData.strengths)) changes.push(`- Zmieniono stan magazynowy.`);
            if (JSON.stringify(oldMed.dosageSchedule) !== JSON.stringify(updatedData.dosageSchedule)) changes.push(`- Zmieniono schemat dawkowania.`);
            if (JSON.stringify(oldMed.prescriptions) !== JSON.stringify(updatedData.prescriptions)) changes.push(`- Zmieniono dane o receptach.`);

            const oldLowStock = oldMed.lowStockNotificationEnabled !== false;
            const newLowStock = updatedData.lowStockNotificationEnabled !== false;
            if (oldLowStock !== newLowStock) changes.push(`- Powiadomienia o niskim stanie: ${oldLowStock ? 'włączone' : 'wyłączone'} -> ${newLowStock ? 'włączone' : 'wyłączone'}`);

            const oldDoseDeduction = oldMed.doseDeductionNotificationEnabled !== false;
            const newDoseDeduction = updatedData.doseDeductionNotificationEnabled !== false;
            if (oldDoseDeduction !== newDoseDeduction) changes.push(`- Powiadomienia o pobraniu dawki: ${oldDoseDeduction ? 'włączone' : 'wyłączone'} -> ${newDoseDeduction ? 'włączone' : 'wyłączone'}`);

            const details = changes.length > 0 ? changes.join('\n') : "Zaktualizowano lek, ale nie wykryto zmian w kluczowych danych.";
            addHistoryLog({ medicationName: updatedData.name, action: 'zmieniono', timestamp: new Date().toISOString(), details }, 'main');

            return { ...s, medications: s.medications.map(med => med.id === id ? { ...med, ...updatedData, id } : med) };
        });
    }, [addHistoryLog]);

    const addStock = useCallback((id: string, stockUpdates: { strength: number; amount: number }[], prescriptionUpdates?: { prescriptionId: string; strength: number; packageSize: number; quantityToDeduct: number }[]) => {
        setState(s => {
            const medToUpdate = s.medications.find(med => med.id === id);
            if (!medToUpdate || stockUpdates.length === 0) return s;

            const stockDetailsParts = stockUpdates.map(u => `+${u.amount} szt.${medToUpdate.dosageUnit === 'mg' && u.strength > 0 ? ` (${u.strength}mg)` : ''}`);
            let prescriptionDetails = '';
            if (prescriptionUpdates && prescriptionUpdates.length > 0) {
                const presDetailsParts = prescriptionUpdates.map(pu => {
                    const pres = medToUpdate.prescriptions?.find(p => p.id === pu.prescriptionId);
                    const strengthLabel = medToUpdate.dosageUnit === 'mg' && pu.strength > 0 ? ` (${pu.strength}mg)` : '';
                    return `${pu.quantityToDeduct}x opak. ${pu.packageSize}szt.${strengthLabel} z recepty #${pres?.number.slice(-6) || '?'}`;
                });
                prescriptionDetails = `\nZrealizowano z recept: ${presDetailsParts.join(', ')}`;
            }
            addHistoryLog({ medicationName: medToUpdate.name, action: 'dodano zapas', timestamp: new Date().toISOString(), details: `${stockDetailsParts.join(', ')}${prescriptionDetails}` }, 'main');

            const newMedications = s.medications.map(med => {
                if (med.id !== id) return med;
                const newMed = JSON.parse(JSON.stringify(med)); // Deep copy
                newMed.strengths.forEach((strength: MedicationStrength) => {
                    const update = stockUpdates.find(u => u.strength === strength.strength);
                    if (update) strength.quantity += update.amount;
                });
                if (prescriptionUpdates && newMed.prescriptions) {
                    prescriptionUpdates.forEach(pu => {
                        const prescription = newMed.prescriptions.find((p: Prescription) => p.id === pu.prescriptionId);
                        if (prescription) {
                            const pkg = prescription.packages.find((p: PrescriptionPackage) => p.strength === pu.strength && p.packageSize === pu.packageSize);
                            if (pkg && pkg.quantity >= pu.quantityToDeduct) {
                                pkg.quantity -= pu.quantityToDeduct;
                            }
                        }
                    });
                }
                return newMed;
            });
            return { ...s, medications: newMedications };
        });
    }, [addHistoryLog]);

    const manualDeductDose = useCallback(() => {
        const { newMedications, newLogs } = performDeduction(state.medications, 1, true, state.settings);
        if (newLogs.length > 0) {
            setState(s => ({ ...s, medications: newMedications }));
            newLogs.forEach(log => addHistoryLog(log, 'consumption'));
        }
    }, [state.medications, state.settings, addHistoryLog]);

    const requestNotificationPermission = useCallback(async () => {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            setState(s => ({ ...s, notificationPermission: permission }));
            if (permission !== 'granted') {
                setState(s => ({ ...s, settings: { ...s.settings, allNotificationsEnabled: false } }));
            }
        }
    }, []);

    const setSettings = useCallback((newSettings: Partial<AppSettings>) => {
        if (newSettings.allNotificationsEnabled === true && state.notificationPermission !== 'granted') {
            requestNotificationPermission();
        }
        setState(s => {
            const updatedSettings = { ...s.settings, ...newSettings };
            const newState = { ...s, settings: updatedSettings };
            if (newSettings.deductionHour !== undefined && newSettings.deductionHour !== s.settings.deductionHour) {
                setTimeout(() => processDeductions(), 0);
            }
            return newState;
        });
    }, [state.notificationPermission, requestNotificationPermission, processDeductions]);

    const toggleMedicationNotifications = useCallback((id: string) => {
        setState(s => ({
            ...s,
            medications: s.medications.map(med => {
                if (med.id !== id) return med;

                const isAnyOn = med.lowStockNotificationEnabled !== false || med.doseDeductionNotificationEnabled !== false;
                const areNowOn = !isAnyOn;

                return { ...med, lowStockNotificationEnabled: areNowOn, doseDeductionNotificationEnabled: areNowOn };
            })
        }));
    }, []);

    const importMedications = useCallback((data: any) => {
        const medsToImport = (Array.isArray(data) ? data : [data]) as Omit<Medication, 'id'>[];

        const newMeds = medsToImport.map(medData => {
            const newMed: Medication = {
                ...medData,
                id: crypto.randomUUID(),
                prescriptions: medData.prescriptions?.map(p => ({
                    ...(p as Omit<Prescription, 'id'>),
                    id: crypto.randomUUID()
                })),
                lowStockNotificationEnabled: medData.lowStockNotificationEnabled ?? true,
                doseDeductionNotificationEnabled: medData.doseDeductionNotificationEnabled ?? true,
            };
            addHistoryLog({ medicationName: newMed.name, action: 'dodano', timestamp: new Date().toISOString(), details: 'Zaimportowano z kodu.' }, 'main');
            return newMed;
        });

        setState(s => ({ ...s, medications: [...s.medications, ...newMeds] }));

    }, [addHistoryLog]);

    const resetSettings = useCallback(() => setState(s => ({ ...s, settings: { ...DEFAULT_SETTINGS, allNotificationsEnabled: s.settings.allNotificationsEnabled } })), []);
    const clearHistory = useCallback(() => setState(s => ({ ...s, history: [] })), []);
    const clearConsumptionHistory = useCallback(() => setState(s => ({ ...s, consumptionHistory: [] })), []);
    const deleteHistoryLog = useCallback((id: string) => setState(s => ({ ...s, history: s.history.filter(log => log.id !== id) })), []);
    const deleteConsumptionHistoryLog = useCallback((id: string) => setState(s => ({ ...s, consumptionHistory: s.consumptionHistory.filter(log => log.id !== id) })), []);

    const deductionStatus = useMemo(() => {
        const lastDeductionDate = state.lastDeduction ? new Date(state.lastDeduction) : null;
        return getDeductionStatus(lastDeductionDate, state.settings.deductionHour, state.isLoaded);
    }, [state.isLoaded, state.lastDeduction, state.settings.deductionHour]);

    const value: MedicationsStore = useMemo(() => ({
        ...state,
        setSettings,
        addMedication,
        deleteMedication,
        updateMedication,
        addStock,
        clearHistory,
        clearConsumptionHistory,
        deleteHistoryLog,
        deleteConsumptionHistoryLog,
        manualDeductDose,
        deductionStatus,
        resetSettings,
        requestNotificationPermission,
        toggleMedicationNotifications,
        importMedications,
    }), [
        state, setSettings, addMedication, deleteMedication, updateMedication, addStock,
        clearHistory, clearConsumptionHistory, deleteHistoryLog, deleteConsumptionHistoryLog,
        manualDeductDose, deductionStatus, resetSettings, requestNotificationPermission, toggleMedicationNotifications,
        importMedications
    ]);

    return React.createElement(MedicationsContext.Provider, { value: value }, children);
}
