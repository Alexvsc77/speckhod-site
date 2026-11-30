"use client";

import { useEffect, useId, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { publicApiPath } from "@/lib/public-api";

type Props = {
  label: string;
  hint?: string;
  value: string;
  binding: UseFormRegisterReturn;
  choose: (address: string) => void;
  suggestionsEnabled: boolean;
};

export function AddressInput({
  label,
  hint,
  value,
  binding,
  choose,
  suggestionsEnabled,
}: Props) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [result, setResult] = useState<{
    query: string;
    suggestions: string[];
  }>({ query: "", suggestions: [] });
  const [activeIndex, setActiveIndex] = useState(-1);
  const query = value.trim();
  const options =
    suggestionsEnabled && result.query === query ? result.suggestions : [];
  const expanded = focused && options.length > 0;
  const active =
    activeIndex >= 0 && activeIndex < options.length ? activeIndex : -1;

  useEffect(() => {
    const endpoint = publicApiPath("/api/maps/suggest");
    if (
      !endpoint ||
      !suggestionsEnabled ||
      !focused ||
      query.length < 3 ||
      query.length > 130
    )
      return;
    const abort = new AbortController();
    const delay = window.setTimeout(async () => {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ q: query }),
          cache: "no-store",
          signal: abort.signal,
        });
        if (!response.ok || abort.signal.aborted) return;
        const body = (await response.json()) as {
          data?: { suggestions?: string[] };
        };
        if (!abort.signal.aborted)
          setResult({ query, suggestions: body.data?.suggestions ?? [] });
      } catch {
        // A provider outage still leaves the address field usable.
      }
    }, 280);
    return () => {
      window.clearTimeout(delay);
      abort.abort();
    };
  }, [query, focused, suggestionsEnabled]);

  function select(address: string) {
    choose(address);
    setFocused(false);
    setActiveIndex(-1);
  }

  return (
    <div className="address-control">
      <label className="field">
        <strong className="address-field-label" id={`${id}-label`}>
          {label}
        </strong>
        <input
          {...binding}
          value={value}
          maxLength={350}
          autoComplete="off"
          role={suggestionsEnabled ? "combobox" : undefined}
          aria-autocomplete={suggestionsEnabled ? "list" : undefined}
          aria-expanded={suggestionsEnabled ? expanded : undefined}
          aria-labelledby={`${id}-label`}
          aria-controls={suggestionsEnabled ? `${id}-options` : undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-activedescendant={
            expanded && active >= 0 ? `${id}-item-${active}` : undefined
          }
          onChange={(event) => {
            setFocused(true);
            setActiveIndex(-1);
            void binding.onChange(event);
          }}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            setFocused(false);
            void binding.onBlur(event);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setFocused(false);
              setActiveIndex(-1);
            } else if (
              (event.key === "ArrowDown" || event.key === "ArrowUp") &&
              options.length
            ) {
              event.preventDefault();
              setFocused(true);
              setActiveIndex(
                event.key === "ArrowDown"
                  ? (active + 1) % options.length
                  : active <= 0
                    ? options.length - 1
                    : active - 1,
              );
            } else if (event.key === "Enter" && expanded && active >= 0) {
              event.preventDefault();
              select(options[active]);
            }
          }}
        />
        {hint && <span id={`${id}-hint`}>{hint}</span>}
      </label>
      <ul
        className="address-suggestions"
        role="listbox"
        id={`${id}-options`}
        hidden={!expanded}
        aria-label="Подсказки адреса"
      >
        {expanded &&
          options.map((address, index) => (
            <li
              key={address}
              id={`${id}-item-${index}`}
              role="option"
              aria-selected={active === index}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => select(address)}
            >
              {address}
            </li>
          ))}
        {expanded && (
          <li role="presentation" className="address-source">
            Подсказки Яндекс Карт
          </li>
        )}
      </ul>
    </div>
  );
}
