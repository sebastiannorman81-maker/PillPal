import type { AppSettings, HistoryLog, Medication } from './types';

// --- CONSTANTS ---
export const MEDICATIONS_KEY = 'pillpal-medications';
export const HISTORY_KEY = 'pillpal-history';
export const CONSUMPTION_HISTORY_KEY = 'pillpal-consumption-history';
export const LAST_DEDUCTION_KEY = 'pillpal-last-deduction';
export const SETTINGS_KEY = 'pillpal-settings';
export const LOW_STOCK_CHECK_KEY = 'pillpal-last-low-stock-check';

export const DEFAULT_SETTINGS: AppSettings = {
    historyLimit: 50,
    consumptionHistoryLimit: 50,
    deductionHour: 20,
    isAdmin: false,
    lowStockThreshold: 7,
    allNotificationsEnabled: false,
};

// --- TYPES ---
export type StoredState = {
    medications: Medication[];
    history: HistoryLog[];
    consumptionHistory: HistoryLog[];
    settings: AppSettings;
    lastDeduction: string | null;
}

// --- FUNCTIONS ---
export function loadStateFromStorage(): StoredState {
    try {
        const storedMedications = localStorage.getItem(MEDICATIONS_KEY);
        const storedHistory = localStorage.getItem(HISTORY_KEY);
        const storedConsumptionHistory = localStorage.getItem(CONSUMPTION_HISTORY_KEY);
        const storedSettings = localStorage.getItem(SETTINGS_KEY);
        const storedLastDeduction = localStorage.getItem(LAST_DEDUCTION_KEY);

        let settings = { ...DEFAULT_SETTINGS };
        if (storedSettings) {
            const parsedSettings = JSON.parse(storedSettings);
            settings = { ...DEFAULT_SETTINGS, ...parsedSettings };
            if (parsedSettings.historyLimit === null || parsedSettings.historyLimit === Infinity) settings.historyLimit = Infinity;
            if (parsedSettings.consumptionHistoryLimit === null || parsedSettings.consumptionHistoryLimit === Infinity) settings.consumptionHistoryLimit = Infinity;
        }

        return {
            medications: storedMedications ? JSON.parse(storedMedications) : [],
            history: storedHistory ? JSON.parse(storedHistory) : [],
            consumptionHistory: storedConsumptionHistory ? JSON.parse(storedConsumptionHistory) : [],
            settings: settings,
            lastDeduction: storedLastDeduction,
        };
    } catch (error) {
        console.error("Failed to load data from localStorage", error);
        return {
            settings: DEFAULT_SETTINGS,
            medications: [],
            history: [],
            consumptionHistory: [],
            lastDeduction: null,
        };
    }
}

export function saveStateToStorage(state: StoredState & { isLoaded?: boolean }): void {
    if (state.isLoaded === false) return; // Don't save if not loaded
    localStorage.setItem(MEDICATIONS_KEY, JSON.stringify(state.medications));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));

    if (isFinite(state.settings.historyLimit)) {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
    } else {
        localStorage.removeItem(HISTORY_KEY);
    }
    if (isFinite(state.settings.consumptionHistoryLimit)) {
        localStorage.setItem(CONSUMPTION_HISTORY_KEY, JSON.stringify(state.consumptionHistory));
    } else {
        localStorage.removeItem(CONSUMPTION_HISTORY_KEY);
    }
    if (state.lastDeduction) {
        localStorage.setItem(LAST_DEDUCTION_KEY, state.lastDeduction);
    } else {
        localStorage.removeItem(LAST_DEDUCTION_KEY);
    }
}
