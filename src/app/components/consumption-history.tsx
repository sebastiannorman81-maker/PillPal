"use client";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";
import type { HistoryLog } from "@/lib/types";
import { BarChartHorizontal, Trash2, Info, ArrowRight, PlayCircle } from "lucide-react";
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
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";

type ConsumptionHistoryProps = {
    history: HistoryLog[];
    limit: number;
    isAdmin: boolean;
    onClearHistory: () => void;
    onManualDeduct: () => void;
    onDeleteLog: (id: string) => void;
};

const LogDetails = ({ details }: { details: string }) => {
    if (!details) {
        return <p className="text-sm text-muted-foreground">Brak dodatkowych szczegółów.</p>;
    }
    const lines = details.split('\n');

    return (
        <div className="space-y-1.5">
            {lines.map((line, index) => {
                if (line.startsWith('- ')) {
                    return (
                        <div key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <ArrowRight className="h-3 w-3 flex-shrink-0" />
                            <span>{line.substring(2)}</span>
                        </div>
                    );
                }
                return <p key={index} className="text-sm text-muted-foreground">{line}</p>;
            })}
        </div>
    );
};

export default function ConsumptionHistory({
    history,
    limit,
    isAdmin,
    onClearHistory,
    onManualDeduct,
    onDeleteLog
}: ConsumptionHistoryProps) {
    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div>
                        <CardTitle>Historia zużycia</CardTitle>
                        <CardDescription>
                            Zapisy automatycznego i ręcznego pobierania dawek.
                        </CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {isAdmin && (
                            <>
                                <Button variant="outline" size="sm" onClick={onManualDeduct}>
                                    <PlayCircle className="mr-2 h-4 w-4" />
                                    Pobierz teraz
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="sm">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Wyczyść historię
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Czy na pewno?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Tej operacji nie można cofnąć. Spowoduje to trwałe usunięcie wszystkich wpisów z historii zużycia.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Anuluj</AlertDialogCancel>
                                            <AlertDialogAction onClick={onClearHistory}>Usuń</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </>
                        )}
                    </div>
                </div>
                {!isFinite(limit) && (
                    <div className="mt-4 text-sm text-orange-600 dark:text-orange-400 p-3 bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-md flex items-center gap-2">
                        <Info className="h-4 w-4" />
                        <p>Zapisywanie historii zużycia jest wyłączone. Nowe wpisy nie będą dodawane.</p>
                    </div>
                )}
            </CardHeader>
            <CardContent>
                {history.length > 0 ? (
                    <Accordion type="multiple" className="w-full space-y-1">
                        {history.slice(0, limit).map((log) => (
                            <AccordionItem value={log.id} key={log.id} className="border-b-0">
                                <div className="flex w-full items-center rounded-t-lg bg-muted/50 transition-colors duration-200 hover:bg-muted">
                                    <AccordionTrigger
                                        className={cn(
                                            "flex-grow gap-3 p-3 text-left hover:no-underline",
                                            !log.details && "cursor-default [&>svg]:invisible"
                                        )}
                                        disabled={!log.details}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="mt-1">
                                                <BarChartHorizontal className="h-4 w-4 text-blue-500" />
                                            </div>
                                            <div>
                                                <p className="font-medium">
                                                    Pobrano dawkę leku <span className="text-primary font-semibold">{log.medicationName}</span>.
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatDate(new Date(log.timestamp))} o {new Date(log.timestamp).toLocaleTimeString('pl-PL')}
                                                </p>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    {isAdmin && (
                                        <div className="flex-shrink-0 pr-3">
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                        <span className="sr-only">Usuń wpis</span>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Czy na pewno?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Tej operacji nie można cofnąć.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDeleteLog(log.id)}>Usuń</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    )}
                                </div>
                                {log.details && (
                                    <AccordionContent className="pb-3 px-3 pl-10 bg-muted/50 rounded-b-lg border-t-0">
                                        <LogDetails details={log.details} />
                                    </AccordionContent>
                                )}
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="flex h-[200px] flex-col items-center justify-center rounded-md border-2 border-dashed text-center">
                        <BarChartHorizontal className="mb-4 h-10 w-10 text-muted-foreground" />
                        {!isFinite(limit) ? (
                            <>
                                <p className="text-muted-foreground font-medium">Zapisywanie historii zużycia jest wyłączone.</p>
                                <p className="text-sm text-muted-foreground">Włącz limit historii w ustawieniach.</p>
                            </>
                        ) : (
                            <>
                                <p className="text-muted-foreground font-medium">Brak historii zużycia.</p>
                                <p className="text-sm text-muted-foreground">Automatyczne pobieranie dawek odbywa się codziennie o wyznaczonej godzinie.</p>
                            </>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
