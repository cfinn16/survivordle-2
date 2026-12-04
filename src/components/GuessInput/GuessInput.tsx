"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { searchCastaways } from "@/lib/game/searchCastaways";
import type { Castaway } from "@/lib/game/types";
import styles from "./GuessInput.module.css";

type Props = {
  castaways: readonly Castaway[];
  /** Castaways already guessed; they're left out of the suggestions. */
  excludeIds: ReadonlySet<string>;
  disabled: boolean;
  onSelect: (castaway: Castaway) => void;
};

const MAX_SUGGESTIONS = 8;

/**
 * A text input with an autocomplete list, following the WAI-ARIA combobox
 * pattern. Only a castaway picked from the list can be submitted, never free
 * text. Picking one submits it straight away and clears the input.
 */
export function GuessInput({
  castaways,
  excludeIds,
  disabled,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const inputId = useId();
  const listboxId = useId();
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const suggestions = searchCastaways(query, castaways, {
    excludeIds,
    limit: MAX_SUGGESTIONS,
  });
  const showList = isOpen && suggestions.length > 0;
  const showNoMatches = isOpen && query.trim() !== "" && !showList;

  function select(castaway: Castaway) {
    onSelect(castaway);
    setQuery("");
    setIsOpen(false);
    setActiveIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        if (!showList) {
          setIsOpen(true);
          return;
        }
        const step = event.key === "ArrowDown" ? 1 : -1;
        // Wrap around at either end.
        setActiveIndex(
          (activeIndex + step + suggestions.length) % suggestions.length,
        );
        return;
      }
      case "Enter": {
        event.preventDefault();
        const active = suggestions[activeIndex];
        if (showList && active) select(active);
        return;
      }
      case "Escape": {
        // First Escape closes the list; a second one clears the input.
        if (showList) setIsOpen(false);
        else setQuery("");
        return;
      }
    }
  }

  return (
    <div className={styles.combobox}>
      <label htmlFor={inputId} className="visually-hidden">
        Guess a castaway
      </label>
      <input
        id={inputId}
        className={styles.input}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? optionId(activeIndex) : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Guess a castaway…"
        disabled={disabled}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setIsOpen(false)}
      />
      <ul
        id={listboxId}
        role="listbox"
        aria-label="Matching castaways"
        className={styles.listbox}
        hidden={!showList}
      >
        {suggestions.map((castaway, index) => (
          <li
            key={castaway.id}
            id={optionId(index)}
            role="option"
            aria-selected={index === activeIndex}
            className={styles.option}
            // mousedown (not click) fires before the input's blur closes the
            // list; preventDefault keeps focus in the input.
            onMouseDown={(event) => {
              event.preventDefault();
              select(castaway);
            }}
            onMouseMove={() => setActiveIndex(index)}
          >
            {castaway.name}
            {castaway.aliases.length > 0 && (
              <span className={styles.aliases}>
                {" "}
                ({castaway.aliases.join(", ")})
              </span>
            )}
          </li>
        ))}
      </ul>
      {showNoMatches && (
        <p className={styles.noMatches} role="status">
          No castaways match “{query.trim()}”
        </p>
      )}
    </div>
  );
}
