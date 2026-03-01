"use client";

import { Pill, Settings } from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import SettingsSheetContent from './settings-sheet-content';

const Header = () => {
    return (
        <header className="flex w-full items-center justify-between border-b bg-card p-4">
            <div className="flex items-center gap-2">
                <Pill className="h-8 w-8 text-primary" />
                <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
                    LEKI
                </h1>
            </div>

            <Sheet>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <Settings className="h-6 w-6" />
                        <span className="sr-only">Ustawienia</span>
                    </Button>
                </SheetTrigger>
                <SheetContent className="flex flex-col">
                    <SheetHeader>
                        <SheetTitle>Ustawienia aplikacji</SheetTitle>
                        <SheetDescription>
                            Zarządzaj ustawieniami aplikacji.
                        </SheetDescription>
                    </SheetHeader>
                    <SettingsSheetContent />
                </SheetContent>
            </Sheet>
        </header>
    );
};

export default Header;
