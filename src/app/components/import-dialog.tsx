"use client";

import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Upload } from "lucide-react";
import type { Medication } from "@/lib/types";

type ImportDialogProps = {
    onImport: (data: Omit<Medication, 'id'> | Omit<Medication, 'id'>[]) => void;
    trigger: React.ReactNode;
};

const isMedicationObject = (obj: any): obj is Omit<Medication, 'id'> => {
    return obj && typeof obj.name === 'string' && Array.isArray(obj.strengths);
}

export default function ImportDialog({ onImport, trigger }: ImportDialogProps) {
    const [code, setCode] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const { toast } = useToast();

    const handleImport = () => {
        if (!code.trim()) {
            toast({ title: "Błąd", description: "Pole z kodem jest puste.", variant: "destructive" });
            return;
        }
        try {
            const parsedData = JSON.parse(code);

            if (Array.isArray(parsedData) && parsedData.every(isMedicationObject)) {
                onImport(parsedData);
                toast({ title: "Sukces!", description: `Zaimportowano ${parsedData.length} leki.` });
            } else if (isMedicationObject(parsedData)) {
                onImport(parsedData);
                toast({ title: "Sukces!", description: `Zaimportowano lek "${parsedData.name}".` });
            } else {
                throw new Error("Nieprawidłowy format danych.");
            }

            setCode("");
            setIsOpen(false);
        } catch (error) {
            console.error("Import error:", error);
            toast({ title: "Błąd importu", description: "Kod jest nieprawidłowy lub uszkodzony. Sprawdź, czy został skopiowany w całości.", variant: "destructive" });
        }
    };

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);
        if (!open) {
            setCode("");
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Importuj lek z kodu</DialogTitle>
                    <p className="text-sm text-muted-foreground">Wklej kod wygenerowany przez aplikację, aby dodać nowy lek lub leki do swojej listy.</p>
                </DialogHeader>
                <div className="my-4">
                    <Textarea
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="Wklej tutaj kod leku..."
                        className="h-48 text-xs font-mono"
                        aria-label="Kod do wklejenia"
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Anuluj</Button>
                    </DialogClose>
                    <Button onClick={handleImport} disabled={!code.trim()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Importuj
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
