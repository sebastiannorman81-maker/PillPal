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
import { History, PlusCircle, Trash2, Edit, PlusSquare, MinusSquare, Info, ArrowRight } from "lucide-react";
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

type MedicationHistoryProps = {
    history: HistoryLog[];
    limit: number;
    isAdmin: boolean;
    onClearHistory: () => void;
    onDeleteLog: (id: string) => void;
};

const ActionIcon = ({ action }: { action: HistoryLog['action'] }) => {
    switch (action) {
        case 'dodano':
            return <PlusCircle className="h-4 w-4 text-green-500" />;
        case 'usunięto':
            return <Trash2 className="h-4 w-4 text-red-500" />;
        case 'zmieniono':
            return <Edit className="h-4 w-4 text-blue-500" />;
        case 'dodano zapas':
            return <PlusSquare className="h-4 w-4 text-purple-500" />;
        case 'korekta zapasu':
            return <MinusSquare className="h-4 w-4 text-orange-500" />;
        default:
            return null;
    }
};

const getActionText = (log: HistoryLog) => {
    switch (log.action) {
        case 'dodano':
            return 'został dodany';
        case 'usunięto':
            return 'został usunięty';
        case 'zmieniono':
            return 'został zaktualizowany';
        case 'dodano zapas':
            return 'zaktualizowano zapas';
        case 'korekta zapasu':
            return 'został automatycznie skorygowany';
        default:
            return '';
    }
}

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


export default function MedicationHistory({ history, limit, isAdmin, onClearHistory, onDeleteLog }: MedicationHistoryProps) {
    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div>
                        <CardTitle>Historia operacji</CardTitle>
                        <CardDescription>
                            Ostatnie zmiany w Twojej apteczce.
                        </CardDescription>
                    </div>
                    {isAdmin && (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4" />Wyczyść historię</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Czy na pewno?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Tej operacji nie można cofnąć. Spowoduje to trwałe usunięcie wszystkich wpisów z historii operacji.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                                    <AlertDialogAction onClick={onClearHistory}>Usuń</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )}
                </div>
                {!isFinite(limit) && (
                    <div className="mt-4 text-sm text-orange-600 dark:text-orange-400 p-3 bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-md flex items-center gap-2">
                        <Info className="h-4 w-4" />
                        <p>Zapisywanie historii jest wyłączone. Nowe wpisy nie będą dodawane.</p>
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
                                            <ActionIcon action={log.action} />
                                            <div>
                                                <p className="font-medium">
                                                    Lek <span className="text-primary">{log.medicationName}</span> {getActionText(log)}.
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
                                                            Tej operacji nie można cofnąć. Spowoduje to trwałe usunięcie tego wpisu z historii.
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
                                    <AccordionContent className="pb-3 px-3 pl-10 bg-muted/50 rounded-b-lg">
                                        <LogDetails details={log.details} />
                                    </AccordionContent>
                                )}
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="flex h-[200px] flex-col items-center justify-center rounded-md border-2 border-dashed text-center">
                        <History className="mb-4 h-10 w-10 text-muted-foreground" />
                        {!isFinite(limit) ? (
                            <>
                                <p className="text-muted-foreground">Zapisywanie historii jest wyłączone.</p>
                                <p className="text-sm text-muted-foreground">Włącz zapisywanie w ustawieniach, aby zbierać wpisy.</p>
                            </>
                        ) : (
                            <>
                                <p className="text-muted-foreground">Brak historii operacji.</p>
                                <p className="text-sm text-muted-foreground">Dodaj lub usuń lek, aby zobaczyć zmiany.</p>
                            </>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
