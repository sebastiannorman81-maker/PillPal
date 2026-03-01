"use client"

import * as React from "react"
import { Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "./theme-provider"
import { Button } from "@/components/ui/button"

export function ThemeToggle() {
    const { theme, setTheme } = useTheme()

    return (
        <div className="flex items-center gap-1 rounded-lg border p-1 bg-muted/50">
            <Button
                variant={theme === "light" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 w-8 px-0"
                onClick={() => setTheme("light")}
                title="Jasny"
            >
                <Sun className="h-4 w-4" />
                <span className="sr-only">Jasny</span>
            </Button>
            <Button
                variant={theme === "dark" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 w-8 px-0"
                onClick={() => setTheme("dark")}
                title="Ciemny"
            >
                <Moon className="h-4 w-4" />
                <span className="sr-only">Ciemny</span>
            </Button>
            <Button
                variant={theme === "system" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 w-8 px-0"
                onClick={() => setTheme("system")}
                title="Systemowy"
            >
                <Monitor className="h-4 w-4" />
                <span className="sr-only">Systemowy</span>
            </Button>
        </div>
    )
}
