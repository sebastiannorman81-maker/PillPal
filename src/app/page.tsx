"use client";

import Header from "@/app/components/header";
import MedicationList from "@/app/components/medication-list";
import MedicationHistory from "@/app/components/medication-history";
import DailyDosageView from "@/app/components/daily-dosage-view";
import ConsumptionHistory from "@/app/components/consumption-history";
import { MedicationsProvider, useMedicationsStore } from "@/hooks/use-medications-store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pill, History, ClipboardList, BarChartHorizontal } from "lucide-react";
import DeductionStatus from "./components/deduction-status";

function HomeContent() {
    const {
        medications,
        history,
        consumptionHistory,
        settings,
        addMedication,
        deleteMedication,
        updateMedication,
        addStock,
        isLoaded,
        clearHistory,
        clearConsumptionHistory,
        manualDeductDose,
        deductionStatus,
        deleteHistoryLog,
        deleteConsumptionHistoryLog,
        toggleMedicationNotifications,
        importMedications,
    } = useMedicationsStore();

    if (!isLoaded) {
        return (
            <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background">
                <Pill className="h-12 w-12 animate-pulse text-primary" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex flex-1 justify-center">
                <div className="w-full max-w-6xl">
                    <Tabs defaultValue="daily-dosage" className="w-full">
                        <div className="sticky top-0 z-10 bg-background/95 px-4 pt-4 backdrop-blur-sm md:px-10">
                            <TabsList className="grid w-full grid-cols-4">
                                <TabsTrigger value="daily-dosage" aria-label="Dawka dzienna">
                                    <ClipboardList className="h-5 w-5 sm:mr-2" />
                                    <span className="hidden sm:inline">Podsumowanie</span>
                                </TabsTrigger>
                                <TabsTrigger value="medications" aria-label="Leki">
                                    <Pill className="h-5 w-5 sm:mr-2" />
                                    <span className="hidden sm:inline">Leki</span>
                                </TabsTrigger>
                                <TabsTrigger value="consumption" aria-label="Zużycie">
                                    <BarChartHorizontal className="h-5 w-5 sm:mr-2" />
                                    <span className="hidden sm:inline">Zużycie</span>
                                </TabsTrigger>
                                <TabsTrigger value="history" aria-label="Historia">
                                    <History className="h-5 w-5 sm:mr-2" />
                                    <span className="hidden sm:inline">Historia</span>
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="px-4 pb-4 pt-4 md:px-10 md:pb-10">
                            <TabsContent value="medications">
                                <DeductionStatus statusText={deductionStatus} />
                                <MedicationList
                                    medications={medications}
                                    onAddMedication={addMedication}
                                    onDeleteMedication={deleteMedication}
                                    onUpdateMedication={updateMedication}
                                    onAddStock={addStock}
                                    lowStockThreshold={settings.lowStockThreshold}
                                    onToggleNotifications={toggleMedicationNotifications}
                                    allNotificationsEnabled={settings.allNotificationsEnabled}
                                    onImportMedications={importMedications}
                                />
                            </TabsContent>
                            <TabsContent value="daily-dosage">
                                <DailyDosageView medications={medications} lowStockThreshold={settings.lowStockThreshold} />
                            </TabsContent>
                            <TabsContent value="consumption">
                                <ConsumptionHistory
                                    history={consumptionHistory}
                                    limit={settings.consumptionHistoryLimit}
                                    isAdmin={settings.isAdmin}
                                    onClearHistory={clearConsumptionHistory}
                                    onManualDeduct={manualDeductDose}
                                    onDeleteLog={deleteConsumptionHistoryLog}
                                />
                            </TabsContent>
                            <TabsContent value="history">
                                <MedicationHistory
                                    history={history}
                                    limit={settings.historyLimit}
                                    isAdmin={settings.isAdmin}
                                    onClearHistory={clearHistory}
                                    onDeleteLog={deleteHistoryLog}
                                />
                            </TabsContent>
                        </div>
                    </Tabs>
                </div>
            </main>
        </div>
    );
}

export default function Home() {
    return (
        <MedicationsProvider>
            <HomeContent />
        </MedicationsProvider>
    )
}
