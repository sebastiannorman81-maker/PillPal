"use client";

import { useState } from "react";
import type { Medication } from "@/lib/types";
import MedicationCard from "./medication-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pill, PlusCircle, Upload, Share2 } from "lucide-react";
import MedicationForm from "./medication-form";
import { getDaysLeft } from "@/lib/utils";
import ImportDialog from "./import-dialog";
import ShareDialog from "./share-dialog";

type MedicationListProps = {
    medications: Medication[];
    onAddMedication: (medication: Omit<Medication, "id">) => void;
    onDeleteMedication: (id: string) => void;
    onUpdateMedication: (id: string, data: Omit<Medication, "id">) => void;
    onAddStock: (id: string, updates: { strength: number; amount: number }[], prescriptionUpdates?: { prescriptionId: string; strength: number; packageSize: number; quantityToDeduct: number }[]) => void;
    lowStockThreshold: number;
    allNotificationsEnabled: boolean;
    onToggleNotifications: (id: string) => void;
    onImportMedications: (data: any) => void;
};

export default function MedicationList({
    medications,
    onAddMedication,
    onDeleteMedication,
    onUpdateMedication,
    onAddStock,
    lowStockThreshold,
    allNotificationsEnabled,
    onToggleNotifications,
    onImportMedications,
}: MedicationListProps) {
    const [showForm, setShowForm] = useState(false);

    const handleAddMedication = (medication: Omit<Medication, "id">) => {
        onAddMedication(medication);
        setShowForm(false);
    };

    return (
        <Card>
            <CardHeader>
                <div className="relative">
                    <CardTitle className="text-center">Twoje Leki</CardTitle>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2">
                        {medications.length > 0 && (
                            <ShareDialog
                                data={medications}
                                title="Udostępnij wszystkie leki"
                                description="Skopiuj poniższy kod, aby udostępnić całą swoją listę leków."
                                trigger={
                                    <Button variant="ghost" size="icon" title="Udostępnij listę">
                                        <Share2 className="h-5 w-5" />
                                        <span className="sr-only">Udostępnij listę</span>
                                    </Button>
                                }
                            />
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {medications.length > 0 ? (
                        <div className="space-y-4">
                            {medications
                                .slice()
                                .sort((a, b) => getDaysLeft(a) - getDaysLeft(b))
                                .map((medication) => (
                                    <MedicationCard
                                        key={medication.id}
                                        medication={medication}
                                        onDelete={onDeleteMedication}
                                        onUpdate={onUpdateMedication}
                                        onAddStock={onAddStock}
                                        lowStockThreshold={lowStockThreshold}
                                        onToggleNotifications={onToggleNotifications}
                                        allNotificationsEnabled={allNotificationsEnabled}
                                    />
                                ))}
                        </div>
                    ) : (
                        !showForm && (
                            <div className="flex h-[200px] flex-col items-center justify-center rounded-md border-2 border-dashed text-center">
                                <Pill className="mb-4 h-10 w-10 text-muted-foreground" />
                                <p className="text-muted-foreground">Nie dodano jeszcze żadnych leków.</p>
                                <p className="text-sm text-muted-foreground">Dodaj lek, aby go śledzić.</p>
                            </div>
                        )
                    )}
                    {showForm && (
                        <div className="mt-4">
                            <MedicationForm
                                onSubmit={handleAddMedication}
                                onCancel={() => setShowForm(false)}
                                buttonText="Zapisz lek"
                                allNotificationsEnabled={allNotificationsEnabled}
                            />
                        </div>
                    )}
                </div>
                {!showForm && (
                    <div className="mt-4 border-t pt-4 flex flex-col sm:flex-row gap-2">
                        <Button onClick={() => setShowForm(true)} className="w-full">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Dodaj nowy lek
                        </Button>
                        <ImportDialog
                            onImport={onImportMedications}
                            trigger={
                                <Button variant="outline" className="w-full">
                                    <Upload className="mr-2 h-4 w-4" />
                                    Importuj z kodu
                                </Button>
                            }
                        />
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
