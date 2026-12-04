import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import { CITIES, getCityName } from '../data/cities';
import { useLanguage } from '../context/LanguageContext';

interface CitySelectorProps {
  value: string;
  onChange: (city: string) => void;
}

export function CitySelector({ value, onChange }: CitySelectorProps) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();
  const selected = CITIES.find((city) => city.code === value) ?? CITIES[0];
  const label = lang === 'vi' ? 'Chọn thành phố' : 'Choose a city';

  useEffect(() => {
    if (!open) return;
    options.current[CITIES.indexOf(selected)]?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open, selected]);

  function handleKeyDown(event: React.KeyboardEvent, index: number) {
    let next = index;
    if (event.key === 'ArrowDown') next = (index + 1) % CITIES.length;
    else if (event.key === 'ArrowUp') next = (index - 1 + CITIES.length) % CITIES.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = CITIES.length - 1;
    else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    } else return;
    event.preventDefault();
    options.current[next]?.focus();
  }

  return (
    <div
      ref={root}
      className="relative z-20 w-fit max-w-full self-start sm:self-auto"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`${label}: ${getCityName(selected, lang)}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={`flex min-w-36 w-full items-center justify-between gap-2.5 rounded-full border bg-[var(--surface-card)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] shadow-sm transition-colors hover:border-orange-300 hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:hover:bg-orange-950/25 ${open ? 'border-orange-300 dark:border-orange-700' : 'border-[var(--border-default)]'}`}
      >
        <MapPin className="h-4 w-4 shrink-0 text-orange-500" />
        <span className="whitespace-nowrap text-left">{getCityName(selected, lang)}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute left-0 top-full mt-2 w-full rounded-2xl sm:left-auto sm:right-0 border border-[var(--border-default)] bg-[var(--surface-card)] p-1.5 shadow-[var(--shadow-overlay)]"
        >
          {CITIES.map((city, index) => {
            const active = city.code === selected.code;
            return (
              <button
                key={city.code}
                ref={(element) => { options.current[index] = element; }}
                type="button"
                role="option"
                aria-selected={active}
                tabIndex={-1}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onClick={() => {
                  onChange(city.code);
                  setOpen(false);
                  trigger.current?.focus();
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-orange-50 focus-visible:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 dark:hover:bg-orange-950/40 dark:focus-visible:bg-orange-950/40 ${active ? 'bg-orange-50 font-bold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300' : 'font-medium text-[var(--text-primary)]'}`}
              >
                {getCityName(city, lang)}
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
