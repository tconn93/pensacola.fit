"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Pipette } from "lucide-react";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  className?: string;
}

const PRESET_COLORS = [
  "#1a73e8", "#4285f4", "#34a853", "#0f9d58",
  "#ea4335", "#e53935", "#fbbc04", "#ff9800",
  "#9c27b0", "#673ab7", "#3f51b5", "#00bcd4",
  "#009688", "#4caf50", "#8bc34a", "#cddc39",
  "#ff5722", "#795548", "#607d8b", "#111111",
  "#666666", "#aaaaaa", "#dddddd", "#ffffff",
];

function ColorPicker({ value, onChange, label, className }: ColorPickerProps) {
  const [inputValue, setInputValue] = React.useState(value);
  const [isOpen, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setInputValue(value);
  }, [value]);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleHexInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
      onChange(val);
    }
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      {label && (
        <label className="text-sm font-medium mb-1.5 block">{label}</label>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="h-10 w-10 rounded-md border border-input flex items-center justify-center hover:ring-2 hover:ring-ring"
          style={{ backgroundColor: value }}
        >
          <Pipette className="h-4 w-4 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.5)]" />
        </button>
        <input
          type="text"
          value={inputValue}
          onChange={handleHexInput}
          onBlur={() => setInputValue(value)}
          placeholder="#000000"
          className="flex h-10 w-28 rounded-md border border-input bg-background px-3 py-2 text-sm font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {isOpen && (
        <div className="absolute z-50 mt-2 p-3 rounded-lg border bg-popover shadow-lg w-64">
          <div className="grid grid-cols-6 gap-2">
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  onChange(color);
                  setOpen(false);
                }}
                className={cn(
                  "h-8 w-8 rounded-md border-2 transition-all hover:scale-110",
                  value === color
                    ? "border-foreground ring-2 ring-ring"
                    : "border-transparent"
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <div className="mt-3 pt-3 border-t">
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full h-10 rounded-md cursor-pointer"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export { ColorPicker, PRESET_COLORS };
