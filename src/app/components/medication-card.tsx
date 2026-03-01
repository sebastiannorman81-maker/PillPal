"use client";

import {
    AlertTriangle,
    CalendarClock,
    Package,
    Settings,
    PlusSquare,
    ClipboardList,
    Bell,
    BellOff,
    Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Medication } from "@/lib/types";
import { cn, formatDate, getDaysLeft } from "@/lib/utils";
import EditMedicationDialog from "./edit-medication-dialog";
import AddStockDialog from "./add-stock-dialog";
import DosageScheduleView from "./dosage-schedule-view";
import { useToast } from "@/hooks/use-toast";

type MedicationCardProps = {
    medication: Medication;
    onDelete: (id: string) => void;
    onUpdate: (id: string, data: Omit<Medication, "id">) => void;
    onAddStock: (id: string, updates: { strength: number; amount: number }[], prescriptionUpdates?: { prescriptionId: string; strength: number; packageSize: number; quantityToDeduct: number }[]) => void;
    lowStockThreshold: number;
    allNotificationsEnabled: boolean;
    onToggleNotifications: (id: string) => void;
};

export default function MedicationCard({
    medication,
    onDelete,
    onUpdate,
    onAddStock,
    lowStockThreshold,
    allNotificationsEnabled,
    onToggleNotifications,
}: MedicationCardProps) {
    const { id, name, dosage, dosageUnit, strengths, dosageSchedule, prescriptions } = medication;
    const { toast } = useToast();

    const totalQuantity = strengths.reduce((acc, s) => acc + s.quantity, 0);
    const daysLeft = getDaysLeft(medication);

    const isLowStock = dosage > 0 && daysLeft <= lowStockThreshold;
    const isInfinite = daysLeft === Infinity;

    const expiryDate = new Date();
    if (!isInfinite) {
        expiryDate.setDate(expiryDate.getDate() + daysLeft);
    }

    const renderStockDetails = () => {
        if (dosageUnit === 'mg') {
            const details = strengths
                .filter(s => s.quantity > 0)
                .map(s => `${s.quantity}x ${s.strength}mg`)
                .join(', ');
            return `(${details})`;
        }
        return null;
    }

    const handleToggleNotifications = () => {
        if (!allNotificationsEnabled) {
            toast({
                title: "Powiadomienia są wyłączone",
                description: "Włącz powiadomienia w ustawieniach aplikacji, aby zarządzać powiadomieniami dla poszczególnych leków.",
                variant: "destructive",
            });
        } else {
            onToggleNotifications(id);
        }
    };

    const areNotificationsEnabledForThisMed = medication.lowStockNotificationEnabled || medication.doseDeductionNotificationEnabled;
    const showActiveBell = allNotificationsEnabled && areNotificationsEnabledForThisMed;

    return (
        <Card className={cn("transition-all duration-300 bg-background overflow-hidden hover:shadow-lg hover:-translate-y-1", isLowStock && "border-4 border-destructive/80")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 px-6 pt-2 pb-1">
                <CardTitle className="text-lg font-medium">{name}</CardTitle>
                <div className="flex items-center space-x-1 bg-secondary rounded-full">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground"
                        onClick={handleToggleNotifications}
                        title={areNotificationsEnabledForThisMed ? "Wyłącz powiadomienia" : "Włącz powiadomienia"}
                    >
                        {showActiveBell ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
                        <span className="sr-only">Przełącz powiadomienia</span>
                    </Button>
                    <AddStockDialog medication={medication} onAddStock={onAddStock}>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                        >
                            <PlusSquare className="h-4 w-4" />
                            <span className="sr-only">Dodaj zapas</span>
                        </Button>
                    </AddStockDialog>
                    <EditMedicationDialog medication={medication} onUpdate={onUpdate} onDelete={onDelete} allNotificationsEnabled={allNotificationsEnabled}>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                        >
                            <Settings className="h-4 w-4" />
                            <span className="sr-only">Ustawienia</span>
                        </Button>
                    </EditMedicationDialog>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="space-y-0">
                    <div className="px-6 py-4 text-sm space-y-4">
                        <div className="flex items-center text-muted-foreground">
                            <Package className="mr-2 h-4 w-4" />
                            <span>
                                Zostało: <strong>{totalQuantity}</strong> szt. {renderStockDetails()}
                            </span>
                        </div>
                        <div className={cn("flex items-center", isLowStock ? "text-destructive font-bold" : "text-muted-foreground")}>
                            {isLowStock ? (
                                <AlertTriangle className="mr-2 h-4 w-4" />
                            ) : (
                                <CalendarClock className="mr-2 h-4 w-4" />
                            )}
                            {isInfinite ? (
                                <span className="text-muted-foreground">Zapas na czas nieokreślony</span>
                            ) : (
                                <span>Starczy do: <strong>{formatDate(expiryDate)}</strong> ({daysLeft} dni)</span>
                            )}
                        </div>

                        {prescriptions && prescriptions.length > 0 && (
                            <div className="pt-4 border-t">
                                <div className="flex items-center text-muted-foreground">
                                    <ClipboardList className="mr-2 h-4 w-4" />
                                    <h4 className="font-medium">Recepty</h4>
                                </div>
                                <div className="pl-6 mt-2 space-y-2 text-xs">
                                    {prescriptions.map(p => (
                                        <div key={p.id} className="space-y-1">
                                            <div className="flex items-center gap-1.5">
                                                <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                                <p>Nr: <span className="font-semibold text-foreground">{p.number}</span></p>
                                            </div>
                                            {p.packages.length > 0 && (
                                                <ul className="pl-4">
                                                    {p.packages.map((pkg, index) => {
                                                        const strengthLabel = medication.dosageUnit === 'mg' && pkg.strength > 0 ? ` (${pkg.strength} mg)` : '';
                                                        return (
                                                            <li key={index} className="flex items-center gap-1.5">
                                                                <Package className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                                                <span>{pkg.quantity} x opak. {pkg.packageSize} szt.{strengthLabel}</span>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-2">
                        <DosageScheduleView schedule={dosageSchedule} dosageUnit={dosageUnit} totalDosage={dosage} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
