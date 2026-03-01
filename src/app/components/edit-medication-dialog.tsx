"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogDescription,
} from "@/components/ui/dialog";
import MedicationForm from "./medication-form";
import type { Medication } from "@/lib/types";
import { ReactNode, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Share2, Trash2 } from "lucide-react";
import ShareDialog from "./share-dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type EditMedicationDialogProps = {
    medication: Medication;
    children: ReactNode;
    onUpdate: (id: string, data: Omit<Medication, "id">) => void;
    onDelete: (id: string) => void;
    allNotificationsEnabled: boolean;
};

export default function EditMedicationDialog({ medication, children, onUpdate, onDelete, allNotificationsEnabled }: EditMedicationDialogProps) {
    const [isOpen, setIsOpen] = useState(false);

    const handleSubmit = (data: Omit<Medication, "id">) => {
        onUpdate(medication.id, data);
        setIsOpen(false);
    };

    const handleDelete = () => {
        onDelete(medication.id);
        setIsOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent
                className="max-h-[85vh] overflow-y-auto"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <div className="flex justify-between items-start">
                        <div className="space-y-1.5">
                            <DialogTitle>Edytuj lek: {medication.name}</DialogTitle>
                            <DialogDescription>
                                Zmień szczegóły swojego leku.
                            </DialogDescription>
                        </div>
                        <div className="flex gap-1 pr-8">
                            <ShareDialog
                                data={medication}
                                title={`Udostępnij lek: ${medication.name}`}
                                description="Skopiuj poniższy kod i udostępnij go, aby ktoś inny mógł łatwo dodać ten lek do swojej aplikacji."
                                trigger={
                                    <Button variant="ghost" size="icon" title="Udostępnij">
                                        <Share2 className="h-5 w-5" />
                                    </Button>
                                }
                            />

                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" title="Usuń lek">
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Czy na pewno chcesz usunąć ten lek?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Tej operacji nie można cofnąć. Lek "{medication.name}" zostanie trwale usunięty z Twojej listy.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleDelete}
                                            className={buttonVariants({ variant: "destructive" })}
                                        >
                                            Usuń
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </div>
                </DialogHeader>
                <div className="pt-4">
                    <MedicationForm
                        onSubmit={handleSubmit}
                        defaultValues={medication}
                        buttonText="Zapisz zmiany"
                        onCancel={() => setIsOpen(false)}
                        isEditMode={true}
                        allNotificationsEnabled={allNotificationsEnabled}
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
}
