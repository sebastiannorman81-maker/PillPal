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
import { Copy, Check } from "lucide-react";

type ShareDialogProps = {
    data: any;
    title: string;
    description: string;
    trigger: React.ReactNode;
};

export default function ShareDialog({ data, title, description, trigger }: ShareDialogProps) {
    const [copied, setCopied] = useState(false);
    const { toast } = useToast();

    // Remove ID before sharing to avoid conflicts on import
    const preparedData = (() => {
        if (Array.isArray(data)) {
            return data.map(({ id, ...rest }) => rest);
        }
        const { id, ...rest } = data;
        return rest;
    })();

    const jsonString = JSON.stringify(preparedData, null, 2);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(preparedData));
            setCopied(true);
            toast({
                title: "Skopiowano!",
                description: "Kod leku został skopiowany do schowka.",
            });
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy:", err);
            toast({
                title: "Błąd",
                description: "Nie udało się skopiować kodu do schowka.",
                variant: "destructive",
            });
        }
    };

    return (
        <Dialog>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <p className="text-sm text-muted-foreground">{description}</p>
                </DialogHeader>
                <div className="my-4">
                    <Textarea
                        readOnly
                        value={jsonString}
                        className="h-48 text-xs font-mono bg-muted"
                        aria-label="Kod leku do udostępnienia"
                    />
                </div>
                <DialogFooter className="flex sm:justify-between items-center sm:gap-2">
                    <DialogClose asChild>
                        <Button variant="outline">Zamknij</Button>
                    </DialogClose>
                    <Button onClick={handleCopy} className="flex-1 sm:flex-none">
                        {copied ? (
                            <>
                                <Check className="mr-2 h-4 w-4" />
                                Skopiowano
                            </>
                        ) : (
                            <>
                                <Copy className="mr-2 h-4 w-4" />
                                Kopiuj kod
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
