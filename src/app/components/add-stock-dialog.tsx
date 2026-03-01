"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Medication } from "@/lib/types";
import { ReactNode, useState } from "react";
import { Plus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


type AddStockDialogProps = {
    medication: Medication;
    children: ReactNode;
    onAddStock: (id: string, stockUpdates: { strength: number; amount: number }[], prescriptionUpdates?: { prescriptionId: string; strength: number; packageSize: number; quantityToDeduct: number }[]) => void;
};

export default function AddStockDialog({ medication, children, onAddStock }: AddStockDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [amounts, setAmounts] = useState<Record<string, number | ''>>({});
    const [prescriptionSelections, setPrescriptionSelections] = useState<Record<string, string>>({});
    const [addMode, setAddMode] = useState<'sztuki' | 'opakowania'>('sztuki');

    const handleAmountChange = (key: string, value: string) => {
        setAmounts(prev => ({
            ...prev,
            [key]: value === '' ? '' : Number(value)
        }));
    };

    const handlePrescriptionChange = (key: string, value: string) => {
        setPrescriptionSelections(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const handleAddStock = () => {
        const stockUpdates: { strength: number; amount: number }[] = [];
        const prescriptionUpdates: { prescriptionId: string; strength: number; packageSize: number; quantityToDeduct: number }[] = [];

        const processedStrengths = new Map<number, number>();

        if (addMode === 'sztuki') {
            processedStrengths.set(0, (processedStrengths.get(0) || 0) + (typeof amounts['szt-0'] === 'number' ? amounts['szt-0'] : 0));
            medication.strengths.forEach(s => {
                const key = `szt-${s.strength}`;
                const amount = amounts[key];
                if (typeof amount === 'number' && amount > 0) {
                    processedStrengths.set(s.strength, (processedStrengths.get(s.strength) || 0) + amount);
                }
            });
        } else { // 'opakowania'
            medication.strengths.forEach(s => {
                s.packageSizes?.forEach(pkgSize => {
                    const key = `pkg-${s.strength}-${pkgSize}`;
                    const pkgAmount = amounts[key];
                    if (typeof pkgAmount === 'number' && pkgAmount > 0) {
                        const amountToAdd = pkgAmount * pkgSize;
                        processedStrengths.set(s.strength, (processedStrengths.get(s.strength) || 0) + amountToAdd);

                        const selectedPrescriptionId = prescriptionSelections[key];
                        if (selectedPrescriptionId && selectedPrescriptionId !== 'none') {
                            prescriptionUpdates.push({
                                prescriptionId: selectedPrescriptionId,
                                strength: s.strength,
                                packageSize: pkgSize,
                                quantityToDeduct: pkgAmount,
                            });
                        }
                    }
                });
            });
        }

        processedStrengths.forEach((amount, strength) => {
            if (amount > 0) {
                stockUpdates.push({ strength, amount });
            }
        });

        if (stockUpdates.length > 0) {
            onAddStock(medication.id, stockUpdates, prescriptionUpdates.length > 0 ? prescriptionUpdates : undefined);
            setIsOpen(false);
        }
    };

    const isAnythingToAdd = Object.values(amounts).some(amount => typeof amount === 'number' && amount > 0);

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);
        if (!open) {
            setAmounts({});
            setPrescriptionSelections({});
            setAddMode('sztuki');
        }
    }

    const canAddByPackage = medication.strengths.some(s => s.packageSizes && s.packageSizes.length > 0);

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Dodaj do zapasów: {medication.name}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    {canAddByPackage && (
                        <RadioGroup value={addMode} onValueChange={(value) => setAddMode(value as 'sztuki' | 'opakowania')} className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="sztuki" id="sztuki" />
                                <Label htmlFor="sztuki">Sztuki</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="opakowania" id="opakowania" />
                                <Label htmlFor="opakowania">Opakowania</Label>
                            </div>
                        </RadioGroup>
                    )}

                    {medication.strengths.map((s) => (
                        <div key={s.strength} className="grid grid-cols-4 items-start gap-4">
                            <div className="text-right pt-2">
                                <Label>
                                    {medication.dosageUnit === 'mg' ? `${s.strength} mg` : 'Ilość'}
                                </Label>
                                <p className="text-xs text-muted-foreground">Aktualnie: {s.quantity} szt.</p>
                            </div>

                            <div className="col-span-3 space-y-2">
                                {addMode === 'opakowania' && s.packageSizes && s.packageSizes.length > 0 ? (
                                    s.packageSizes.map(pkgSize => {
                                        const key = `pkg-${s.strength}-${pkgSize}`;
                                        const relevantPrescriptions = medication.prescriptions?.filter(p =>
                                            p.packages.some(pkg => pkg.strength === s.strength && pkg.packageSize === pkgSize && pkg.quantity > 0)
                                        ) || [];

                                        return (
                                            <div key={pkgSize} className="space-y-2 rounded-md border p-3">
                                                <div className="grid grid-cols-[1fr_2fr] items-center gap-2">
                                                    <Label htmlFor={`amount-${key}`} className="text-right text-sm">
                                                        Opak. ({pkgSize} szt.)
                                                    </Label>
                                                    <Input
                                                        id={`amount-${key}`}
                                                        type="number"
                                                        value={amounts[key] ?? ''}
                                                        onChange={(e) => handleAmountChange(key, e.target.value)}
                                                        placeholder="Ilość opakowań"
                                                        min="0"
                                                    />
                                                </div>
                                                {relevantPrescriptions.length > 0 && (
                                                    <div className="grid grid-cols-[1fr_2fr] items-center gap-2">
                                                        <Label htmlFor={`prescription-${key}`} className="text-right text-sm">Recepta</Label>
                                                        <Select
                                                            value={prescriptionSelections[key] || ''}
                                                            onValueChange={(value) => handlePrescriptionChange(key, value)}
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Odejmij z recepty (opcjonalnie)" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="none">Nie odejmuj</SelectItem>
                                                                {relevantPrescriptions.map(p => {
                                                                    const pkgOnPrescription = p.packages.find(pkg => pkg.strength === s.strength && pkg.packageSize === pkgSize);
                                                                    return (
                                                                        <SelectItem key={p.id} value={p.id}>
                                                                            #{p.number.slice(-6)} (zostało: {pkgOnPrescription?.quantity})
                                                                        </SelectItem>
                                                                    )
                                                                })}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })
                                ) : (
                                    <Input
                                        id={`amount-szt-${s.strength}`}
                                        type="number"
                                        value={amounts[`szt-${s.strength}`] ?? ''}
                                        onChange={(e) => handleAmountChange(`szt-${s.strength}`, e.target.value)}
                                        placeholder="Ilość sztuk do dodania"
                                        min="0"
                                    />
                                )}
                            </div>
                        </div>
                    )
                    )}
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Anuluj</Button>
                    </DialogClose>
                    <Button onClick={handleAddStock} disabled={!isAnythingToAdd}>
                        <Plus className="mr-2 h-4 w-4" />
                        Dodaj
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
