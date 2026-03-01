"use client";

import { useMedicationsStore } from "@/hooks/use-medications-store";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeToggle } from "./theme-toggle";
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
import { RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";


export default function SettingsSheetContent() {
    const { settings, setSettings, resetSettings, requestNotificationPermission, notificationPermission } = useMedicationsStore();

    if (!settings) {
        return null;
    }

    const limits = [10, 25, 50];
    const hours = Array.from({ length: 24 }, (_, i) => i);

    const isHistoryLimited = isFinite(settings.historyLimit);
    const isConsumptionHistoryLimited = isFinite(settings.consumptionHistoryLimit);

    const handleHistoryLimitToggle = (checked: boolean) => {
        setSettings({ historyLimit: checked ? 50 : Infinity });
    };

    const handleConsumptionHistoryLimitToggle = (checked: boolean) => {
        setSettings({ consumptionHistoryLimit: checked ? 50 : Infinity });
    };

    const handleAllNotificationsToggle = (checked: boolean) => {
        setSettings({ allNotificationsEnabled: checked });
        if (checked && notificationPermission !== 'granted') {
            requestNotificationPermission();
        }
    }


    return (
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-6">
            <div>
                <h3 className="mb-2 text-sm font-medium">Motyw</h3>
                <ThemeToggle />
            </div>
            <Separator />
            <div>
                <h3 className="mb-2 text-sm font-medium">Powiadomienia</h3>
                <div className="flex items-center space-x-2">
                    <Switch
                        id="all-notifications-toggle"
                        checked={settings.allNotificationsEnabled}
                        onCheckedChange={handleAllNotificationsToggle}
                    />
                    <Label htmlFor="all-notifications-toggle">Włącz powiadomienia</Label>
                </div>
                {notificationPermission === 'denied' && (
                    <p className="text-xs text-destructive mt-2">
                        Powiadomienia są zablokowane w ustawieniach przeglądarki.
                    </p>
                )}
            </div>
            <Separator />
            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="history-limits">
                    <AccordionTrigger>Limity historii</AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                        <div>
                            <h3 className="mb-2 text-sm font-medium">Historia operacji</h3>
                            <div className="flex items-center space-x-2 mb-2">
                                <Switch
                                    id="history-limit-toggle"
                                    checked={isHistoryLimited}
                                    onCheckedChange={handleHistoryLimitToggle}
                                />
                                <Label htmlFor="history-limit-toggle">Zapisuj historię operacji</Label>
                            </div>
                            {isHistoryLimited && (
                                <div className="flex items-center gap-2 flex-wrap">
                                    {limits.map((num) => (
                                        <Button
                                            key={num}
                                            variant={settings.historyLimit === num ? 'secondary' : 'outline'}
                                            size="sm"
                                            onClick={() => setSettings({ historyLimit: num })}
                                            className="w-12"
                                        >
                                            {num}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div>
                            <h3 className="mb-2 text-sm font-medium">Historia zużycia</h3>
                            <div className="flex items-center space-x-2 mb-2">
                                <Switch
                                    id="consumption-history-limit-toggle"
                                    checked={isConsumptionHistoryLimited}
                                    onCheckedChange={handleConsumptionHistoryLimitToggle}
                                />
                                <Label htmlFor="consumption-history-limit-toggle">Zapisuj historię zużycia</Label>
                            </div>
                            {isConsumptionHistoryLimited && (
                                <div className="flex items-center gap-2 flex-wrap">
                                    {limits.map((num) => (
                                        <Button
                                            key={num}
                                            variant={settings.consumptionHistoryLimit === num ? 'secondary' : 'outline'}
                                            size="sm"
                                            onClick={() => setSettings({ consumptionHistoryLimit: num })}
                                            className="w-12"
                                        >
                                            {num}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            <Separator />
            <div>
                <h3 className="mb-2 text-sm font-medium">Godzina odliczania zapasów</h3>
                <Select
                    value={String(settings.deductionHour)}
                    onValueChange={(value) => setSettings({ deductionHour: Number(value) })}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Wybierz godzinę" />
                    </SelectTrigger>
                    <SelectContent>
                        {hours.map(hour => (
                            <SelectItem key={hour} value={String(hour)}>
                                {`${String(hour).padStart(2, '0')}:00`}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <Separator />
            <div>
                <h3 className="mb-2 text-sm font-medium">Powiadomienie o niskim stanie zapasów</h3>
                <p className="text-xs text-muted-foreground mb-2">Pokaż ostrzeżenie, gdy lek wystarczy na wybraną liczbę dni lub mniej.</p>
                <Input
                    type="number"
                    value={settings.lowStockThreshold || ''}
                    onChange={(e) => setSettings({ lowStockThreshold: Number(e.target.value) })}
                    min="1"
                    placeholder="Liczba dni"
                    className="w-32"
                />
            </div>
            <Separator />
            <div>
                <h3 className="mb-2 text-sm font-medium">Tryb administratora</h3>
                <div className="flex items-center space-x-2">
                    <Switch
                        id="admin-mode"
                        checked={settings.isAdmin}
                        onCheckedChange={(checked) => setSettings({ isAdmin: checked })}
                    />
                    <Label htmlFor="admin-mode">Włączony</Label>
                </div>
            </div>
            <Separator />
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Przywróć ustawienia domyślne
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Czy na pewno?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Spowoduje to przywrócenie wszystkich ustawień do ich wartości domyślnych. Tej operacji nie można cofnąć.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction onClick={resetSettings}>Przywróć</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
