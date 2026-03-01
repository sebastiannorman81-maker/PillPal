"use client";

import { useForm, useFieldArray, useFormContext } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PlusCircle, Trash2, Sunrise, Sun, Sunset, Pill, Calendar, ClipboardList, Bell } from "lucide-react";
import type { Medication, PrescriptionPackage } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const structuredDosageSchema = z.object({
    morning: z.coerce.number().min(0).default(0),
    noon: z.coerce.number().min(0).default(0),
    evening: z.coerce.number().min(0).default(0),
});

const customDosageSchema = z.object({
    time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Nieprawidłowy format czasu (HH:MM)." }),
    amount: z.coerce.number().min(0, { message: "Ilość nie może być ujemna." }),
});

const prescriptionPackageSchema = z.object({
    strength: z.coerce.number(),
    packageSize: z.coerce.number(),
    quantity: z.coerce.number().min(1, "Ilość musi być dodatnia."),
});

const prescriptionSchema = z.object({
    id: z.string(),
    number: z.string().min(1, { message: "Numer recepty jest wymagany." }),
    packages: z.array(prescriptionPackageSchema),
});

const formSchema = z.object({
    name: z.string().min(2, {
        message: "Nazwa musi mieć co najmniej 2 znaki.",
    }),
    dosageUnit: z.enum(['szt.', 'mg']).default('szt.'),
    strengths: z.array(z.object({
        strength: z.coerce.number().min(0),
        quantity: z.coerce.number().min(0, { message: "Ilość nie może być ujemna" }),
        packageSizes: z.array(z.coerce.number().min(1)).optional(),
    })).min(1, { message: "Musisz zdefiniować przynajmniej jeden zapas." }),
    dosageType: z.enum(['structured', 'custom']),
    structuredDosage: structuredDosageSchema,
    customDosages: z.array(customDosageSchema),
    prescriptions: z.array(prescriptionSchema).optional(),
    lowStockNotificationEnabled: z.boolean().default(true),
    doseDeductionNotificationEnabled: z.boolean().default(true),
}).superRefine((data, ctx) => {
    if (data.dosageType === 'custom' && data.customDosages.length === 0) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['customDosages'],
            message: 'Musisz dodać przynajmniej jedną dawkę.',
        });
    }
});


type MedicationFormValues = z.infer<typeof formSchema>;

type MedicationFormProps = {
    onSubmit: (medication: Omit<Medication, "id">) => void;
    defaultValues?: Partial<Medication>;
    buttonText?: string;
    onCancel?: () => void;
    isEditMode?: boolean;
    allNotificationsEnabled?: boolean;
};

const getDefaultValues = (values?: Partial<Medication>): MedicationFormValues => {
    const schedule = values?.dosageSchedule;

    let defaultStructured = { morning: 0, noon: 0, evening: 0 };
    if (schedule && schedule.type === 'structured') {
        defaultStructured = schedule;
    } else if (!schedule && values?.dosage) {
        defaultStructured = { morning: values.dosage, noon: 0, evening: 0 };
    }

    const defaultCustom = (schedule && schedule.type === 'custom') ? schedule.times : [{ time: '08:00', amount: 0 }];

    return {
        name: values?.name || "",
        dosageUnit: values?.dosageUnit || 'szt.',
        strengths: values?.strengths && values.strengths.length > 0
            ? values.strengths.map(s => ({ ...s, quantity: s.quantity ?? 0, packageSizes: s.packageSizes || [] }))
            : [{ strength: 0, quantity: 0, packageSizes: [] }],
        dosageType: schedule?.type || 'structured',
        structuredDosage: defaultStructured,
        customDosages: defaultCustom.map(d => ({ ...d, amount: d.amount ?? 0 })),
        prescriptions: values?.prescriptions?.map(p => ({
            ...p,
            packages: p.packages.map(pkg => ({ ...pkg }))
        })) || [],
        lowStockNotificationEnabled: values?.lowStockNotificationEnabled ?? true,
        doseDeductionNotificationEnabled: values?.doseDeductionNotificationEnabled ?? true,
    }
}

export default function MedicationForm({
    onSubmit,
    defaultValues,
    buttonText = "Dodaj",
    onCancel,
    isEditMode = false,
    allNotificationsEnabled = true
}: MedicationFormProps) {

    const form = useForm<MedicationFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: getDefaultValues(defaultValues),
    });

    const { fields: strengthFields, append: appendStrength, remove: removeStrength } = useFieldArray({
        control: form.control,
        name: "strengths"
    });

    const { fields: customDosageFields, append: appendCustomDosage, remove: removeCustomDosage } = useFieldArray({
        control: form.control,
        name: "customDosages"
    });

    const { fields: prescriptionFields, append: appendPrescription, remove: removePrescription } = useFieldArray({
        control: form.control,
        name: "prescriptions"
    });

    const [activeTab, setActiveTab] = useState(defaultValues?.dosageUnit || 'szt.');
    const dosageType = form.watch('dosageType');
    const watchedStrengths = form.watch('strengths');

    const availablePackages = useMemo(() => {
        return watchedStrengths.flatMap(s =>
            (s.packageSizes || []).map(pkgSize => ({
                strength: Number(s.strength) || 0,
                packageSize: Number(pkgSize),
                label: (form.getValues('dosageUnit') === 'mg' && Number(s.strength) > 0)
                    ? `${pkgSize} szt. (${s.strength} mg)`
                    : `${pkgSize} szt.`
            }))
        ).filter(p => p.packageSize > 0);
    }, [watchedStrengths, form]);


    useEffect(() => {
        form.reset(getDefaultValues(defaultValues));
        setActiveTab(defaultValues?.dosageUnit || 'szt.');
    }, [defaultValues, form]);


    const handleTabChange = (value: string) => {
        const unit = value as 'szt.' | 'mg';
        setActiveTab(unit);
        form.setValue('dosageUnit', unit);

        const currentStrengths = form.getValues('strengths');

        if (value === 'szt.') {
            const currentQuantity = currentStrengths.reduce((acc, str) => acc + (Number(str.quantity) || 0), 0)
            const firstStrength = currentStrengths[0];
            const packageSizes = firstStrength?.packageSizes?.length ? firstStrength.packageSizes : [];
            form.setValue('strengths', [{
                strength: 0,
                quantity: currentQuantity > 0 ? currentQuantity : 0,
                packageSizes: packageSizes
            }]);
        } else { // 'mg'
            if (currentStrengths.length === 1 && currentStrengths[0].strength === 0) {
                const currentStrength = currentStrengths[0];
                form.setValue('strengths', [{
                    strength: 0,
                    quantity: currentStrength.quantity,
                    packageSizes: currentStrength.packageSizes || [],
                }]);
            }
        }
    }

    function handleFormSubmit(values: MedicationFormValues) {
        const { dosageType, structuredDosage, customDosages, prescriptions, ...rest } = values;

        let dosageSchedule;
        let totalDosage = 0;

        if (dosageType === 'structured') {
            const morning = Number(structuredDosage.morning) || 0;
            const noon = Number(structuredDosage.noon) || 0;
            const evening = Number(structuredDosage.evening) || 0;
            dosageSchedule = { type: 'structured', morning, noon, evening };
            totalDosage = morning + noon + evening;
        } else { // custom
            const finalCustomDosages = customDosages.map(d => ({ ...d, amount: Number(d.amount) || 0 }));
            dosageSchedule = { type: 'custom', times: finalCustomDosages };
            totalDosage = finalCustomDosages.reduce((sum, dose) => sum + dose.amount, 0);
        }

        const processedStrengths = values.strengths.map(s => ({
            strength: Number(s.strength) || 0,
            quantity: Number(s.quantity) || 0,
            packageSizes: s.packageSizes?.map(Number).filter(p => p > 0) || [],
        }));

        if (values.dosageUnit === 'szt.') {
            const strength = processedStrengths[0];
            processedStrengths[0] = { ...strength, strength: 0 }
        }

        onSubmit({
            name: values.name,
            dosageUnit: values.dosageUnit,
            strengths: processedStrengths,
            dosage: totalDosage,
            dosageSchedule,
            prescriptions: prescriptions?.map(p => ({
                id: p.id,
                number: p.number,
                packages: p.packages.map(pkg => ({
                    strength: Number(pkg.strength) || 0,
                    packageSize: Number(pkg.packageSize) || 0,
                    quantity: Number(pkg.quantity) || 0,
                })),
            })),
            lowStockNotificationEnabled: values.lowStockNotificationEnabled,
            doseDeductionNotificationEnabled: values.doseDeductionNotificationEnabled,
        });

        if (!defaultValues) {
            form.reset(getDefaultValues());
            setActiveTab('szt.');
        }
    }

    return (
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            {!isEditMode && (
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="szt.">Prosty (szt.)</TabsTrigger>
                    <TabsTrigger value="mg">Zaawansowany (mg)</TabsTrigger>
                </TabsList>
            )}
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nazwa leku</FormLabel>
                                <FormControl>
                                    <Input placeholder="np. Encorton" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <TabsContent value="szt." className="m-0 border-0 p-0">
                        <div className="space-y-4">
                            <FormField
                                control={form.control}
                                name={`strengths.0.quantity`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Ilość tabletek</FormLabel>
                                        <FormControl>
                                            <Input type="number" placeholder="np. 30" {...field} value={field.value ?? ''} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <PackageSizeEditor strengthIndex={0} control={form.control} />
                        </div>
                    </TabsContent>

                    <TabsContent value="mg" className="m-0 border-0 p-0">
                        <Accordion type="single" collapsible className="w-full" defaultValue={isEditMode ? undefined : "stock-accordion"}>
                            <AccordionItem value="stock-accordion">
                                <AccordionTrigger><span className="flex items-center"><Pill className="mr-2 h-4 w-4" />Zapas tabletek</span></AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-2 pt-4">
                                        {strengthFields.map((field, index) => (
                                            <div key={field.id} className="space-y-3 rounded-md border p-3">
                                                <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                                                    <FormField
                                                        control={form.control}
                                                        name={`strengths.${index}.strength`}
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel className="text-xs">Moc (mg)</FormLabel>
                                                                <FormControl>
                                                                    <Input type="number" placeholder="np. 10" {...field} value={field.value ?? ''} />
                                                                </FormControl>
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <FormField
                                                        control={form.control}
                                                        name={`strengths.${index}.quantity`}
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel className="text-xs">Ilość (szt.)</FormLabel>
                                                                <FormControl>
                                                                    <Input type="number" placeholder="np. 30" {...field} value={field.value ?? ''} />
                                                                </FormControl>
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeStrength(index)} disabled={strengthFields.length <= 1}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                                <PackageSizeEditor strengthIndex={index} control={form.control} />
                                            </div>
                                        ))}
                                        <FormMessage>{form.formState.errors.strengths?.message}</FormMessage>
                                    </div>
                                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => appendStrength({ strength: 0, quantity: 0, packageSizes: [] })}>
                                        Dodaj kolejną moc
                                    </Button>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </TabsContent>

                    <Accordion type="single" collapsible className="w-full" defaultValue={isEditMode ? undefined : "dosage-accordion"}>
                        <AccordionItem value="dosage-accordion">
                            <AccordionTrigger><span className="flex items-center"><Calendar className="mr-2 h-4 w-4" />Dawka dzienna ({form.getValues('dosageUnit')})</span></AccordionTrigger>
                            <AccordionContent>
                                <div className="space-y-4 pt-4">
                                    <FormField
                                        control={form.control}
                                        name="dosageType"
                                        render={({ field }) => (
                                            <FormItem className="space-y-3">
                                                <FormControl>
                                                    <RadioGroup
                                                        onValueChange={field.onChange}
                                                        defaultValue={field.value}
                                                        className="flex items-center space-x-4"
                                                    >
                                                        <FormItem className="flex items-center space-x-2 space-y-0">
                                                            <FormControl>
                                                                <RadioGroupItem value="structured" />
                                                            </FormControl>
                                                            <FormLabel className="font-normal">Zwykły</FormLabel>
                                                        </FormItem>
                                                        <FormItem className="flex items-center space-x-2 space-y-0">
                                                            <FormControl>
                                                                <RadioGroupItem value="custom" />
                                                            </FormControl>
                                                            <FormLabel className="font-normal">Własny</FormLabel>
                                                        </FormItem>
                                                    </RadioGroup>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    {dosageType === 'structured' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-md border p-4">
                                            <FormField
                                                control={form.control}
                                                name="structuredDosage.morning"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="flex items-center gap-2"><Sunrise className="h-4 w-4" />Rano</FormLabel>
                                                        <FormControl>
                                                            <Input type="number" step="0.5" placeholder="Ilość" {...field} value={field.value ?? ''} />
                                                        </FormControl>
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name="structuredDosage.noon"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="flex items-center gap-2"><Sun className="h-4 w-4" />W południe</FormLabel>
                                                        <FormControl>
                                                            <Input type="number" step="0.5" placeholder="Ilość" {...field} value={field.value ?? ''} />
                                                        </FormControl>
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name="structuredDosage.evening"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="flex items-center gap-2"><Sunset className="h-4 w-4" />Wieczorem</FormLabel>
                                                        <FormControl>
                                                            <Input type="number" step="0.5" placeholder="Ilość" {...field} value={field.value ?? ''} />
                                                        </FormControl>
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    )}

                                    {dosageType === 'custom' && (
                                        <div className="space-y-3">
                                            {customDosageFields.map((field, index) => (
                                                <div key={field.id} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 p-3 rounded-md border">
                                                    <FormField
                                                        control={form.control}
                                                        name={`customDosages.${index}.time`}
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>Godzina</FormLabel>
                                                                <FormControl>
                                                                    <Input type="time" {...field} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <FormField
                                                        control={form.control}
                                                        name={`customDosages.${index}.amount`}
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>Ilość</FormLabel>
                                                                <FormControl>
                                                                    <Input type="number" step="0.5" placeholder="Ilość" {...field} value={field.value ?? ''} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeCustomDosage(index)} disabled={customDosageFields.length <= 1}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                            <FormMessage>{form.formState.errors.customDosages?.message}</FormMessage>
                                            <Button type="button" variant="outline" size="sm" onClick={() => appendCustomDosage({ time: '12:00', amount: 0 })}>
                                                <PlusCircle className="mr-2 h-4 w-4" />
                                                Dodaj dawkę
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>

                    {isEditMode && (
                        <Accordion type="single" collapsible className="w-full">
                            <AccordionItem value="prescriptions-accordion">
                                <AccordionTrigger><span className="flex items-center"><ClipboardList className="mr-2 h-4 w-4" />Recepty</span></AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-4 pt-4">
                                        {prescriptionFields.map((field, index) => (
                                            <div key={field.id} className="rounded-md border p-4 space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <h4 className="font-medium">Recepta #{index + 1}</h4>
                                                    <Button type="button" variant="ghost" size="icon" onClick={() => removePrescription(index)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                                <FormField
                                                    control={form.control}
                                                    name={`prescriptions.${index}.number`}
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Numer recepty</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="np. 0123..." {...field} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <PrescriptionPackages control={form.control} prescriptionIndex={index} availablePackages={availablePackages} />
                                            </div>
                                        ))}

                                        {availablePackages.length === 0 ? (
                                            <p className="text-sm text-muted-foreground p-4 text-center">
                                                Najpierw zdefiniuj rozmiary opakowań w sekcji "Zapas tabletek", aby móc dodać receptę.
                                            </p>
                                        ) : (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => appendPrescription({ id: crypto.randomUUID(), number: '', packages: [] })}
                                            >
                                                <PlusCircle className="mr-2 h-4 w-4" />
                                                Dodaj receptę
                                            </Button>
                                        )}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    )}

                    {isEditMode && (
                        <Accordion type="single" collapsible className="w-full">
                            <AccordionItem value="notifications-accordion" disabled={!allNotificationsEnabled}>
                                <AccordionTrigger><span className="flex items-center"><Bell className="mr-2 h-4 w-4" />Powiadomienia</span></AccordionTrigger>
                                <AccordionContent className="space-y-4 pt-4">
                                    <FormField
                                        control={form.control}
                                        name="lowStockNotificationEnabled"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                                <div className="space-y-0.5">
                                                    <FormLabel>Niski stan zapasów</FormLabel>
                                                    <FormDescription>
                                                        Otrzymuj powiadomienie, gdy zapas będzie niski.
                                                    </FormDescription>
                                                </div>
                                                <FormControl>
                                                    <Switch
                                                        checked={field.value}
                                                        onCheckedChange={field.onChange}
                                                    />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="doseDeductionNotificationEnabled"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                                <div className="space-y-0.5">
                                                    <FormLabel>Pobranie dawki</FormLabel>
                                                    <FormDescription>
                                                        Otrzymuj powiadomienie po odjęciu dawki dziennej.
                                                    </FormDescription>
                                                </div>
                                                <FormControl>
                                                    <Switch
                                                        checked={field.value}
                                                        onCheckedChange={field.onChange}
                                                    />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    )}

                    <div className="flex flex-col-reverse sm:flex-row sm:space-x-2 gap-2 pt-2">
                        {onCancel && <Button type="button" variant="outline" onClick={onCancel} className="w-full">Anuluj</Button>}
                        <Button type="submit" className="w-full">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            {buttonText}
                        </Button>
                    </div>
                </form>
            </Form>
        </Tabs>
    );
}


function PackageSizeEditor({ strengthIndex, control }: { strengthIndex: number, control: any }) {
    const { fields, append, remove } = useFieldArray({
        control: control,
        name: `strengths.${strengthIndex}.packageSizes`
    });

    return (
        <div>
            <FormLabel className="text-sm">Rozmiary opakowań (opcjonalnie)</FormLabel>
            <div className="space-y-2 pt-1">
                {fields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2">
                        <FormField
                            control={control}
                            name={`strengths.${strengthIndex}.packageSizes.${index}`}
                            render={({ field: f }) => (
                                <FormItem className="flex-1">
                                    <FormControl>
                                        <Input
                                            type="number"
                                            placeholder="Ilość szt. w opakowaniu"
                                            {...f}
                                            value={f.value ?? ''}
                                        />
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9" onClick={() => remove(index)}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
            </div>
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => append(undefined)}
            >
                <PlusCircle className="mr-2 h-4 w-4" />
                Dodaj opakowanie
            </Button>
        </div>
    )
}

function PrescriptionPackages({ control, prescriptionIndex, availablePackages }: { control: any, prescriptionIndex: number, availablePackages: { strength: number, packageSize: number, label: string }[] }) {
    const { fields, append, remove } = useFieldArray({
        control,
        name: `prescriptions.${prescriptionIndex}.packages`
    });
    const { formState } = useFormContext();

    const handleAddPackage = (value: string) => {
        if (!value) return;
        const [strength, packageSize] = value.split('|').map(Number);

        const existingPackage = fields.find(f => (f as any).strength === strength && (f as any).packageSize === packageSize);
        if (existingPackage) {
            // Maybe just increment quantity in the future? For now, do nothing.
            return;
        }

        append({ strength, packageSize, quantity: 1 });
    };

    return (
        <div className="space-y-2">
            <FormLabel>Opakowania na recepcie</FormLabel>
            <div className="space-y-2">
                {fields.map((field, index) => {
                    const typedField = field as unknown as PrescriptionPackage & { id: string };
                    const pkgInfo = availablePackages.find(p => p.strength === typedField.strength && p.packageSize === typedField.packageSize);
                    return (
                        <div key={field.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 p-2 rounded-md bg-muted/50">
                            <p className="text-sm font-medium">{pkgInfo?.label || `Opakowanie ${typedField.packageSize} szt.`}</p>
                            <FormField
                                control={control}
                                name={`prescriptions.${prescriptionIndex}.packages.${index}.quantity`}
                                render={({ field: f }) => (
                                    <FormItem>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                className="w-20 h-8"
                                                placeholder="Ilość"
                                                {...f}
                                                value={f.value ?? ''}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(index)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    )
                })}
                <FormMessage>{(formState.errors.prescriptions?.[prescriptionIndex] as any)?.packages?.message}</FormMessage>
            </div>

            <div className="flex items-center gap-2 pt-2">
                <Select onValueChange={handleAddPackage} value="">
                    <SelectTrigger>
                        <SelectValue placeholder="Wybierz opakowanie do dodania" />
                    </SelectTrigger>
                    <SelectContent>
                        {availablePackages.map(pkg => (
                            <SelectItem key={`${pkg.strength}-${pkg.packageSize}`} value={`${pkg.strength}|${pkg.packageSize}`}>
                                {pkg.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}
