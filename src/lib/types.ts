export type MedicationStrength = {
  strength: number; // in mg. For 'szt' it is irrelevant, can be 0.
  quantity: number;
  packageSizes?: number[];
};

export type PrescriptionPackage = {
    strength: number;
    packageSize: number;
    quantity: number;
};

export type Prescription = {
    id: string;
    number: string;
    packages: PrescriptionPackage[];
};

export type Medication = {
  id: string;
  name: string;
  strengths: MedicationStrength[];
  dosage: number;
  dosageUnit: 'szt.' | 'mg';
  dosageSchedule?: {
      type: 'structured';
      morning: number;
      noon: number;
      evening: number;
  } | {
      type: 'custom';
      times: { time: string; amount: number }[];
  };
  prescriptions?: Prescription[];
  lowStockNotificationEnabled?: boolean;
  doseDeductionNotificationEnabled?: boolean;
};

export type HistoryLog = {
  id: string;
  medicationName: string;
  action: 'dodano' | 'usunięto' | 'zmieniono' | 'dodano zapas' | 'korekta zapasu';
  timestamp: string;
  details?: string;
};

export type AppSettings = {
  historyLimit: number;
  consumptionHistoryLimit: number;
  deductionHour: number;
  isAdmin: boolean;
  lowStockThreshold: number;
  allNotificationsEnabled: boolean;
};
