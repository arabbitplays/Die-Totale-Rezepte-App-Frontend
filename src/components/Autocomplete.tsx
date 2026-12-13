import { useEffect, useId, useMemo, useRef, useState } from 'react';

type AutocompleteProps = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
};

export function Autocomplete({
  value,
  options,
  onChange,
  placeholder,
  ariaLabel,
}: AutocompleteProps) {
  const listId = useId();
  const [input, setInput] = useState(value);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInput(value);
  }, [value]);

  const filtered = useMemo(() => {
    const query = input.trim().toLowerCase();
    if (!query) {
      return options;
    }
    return options.filter((option) => option.toLowerCase().includes(query));
  }, [input, options]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filtered.length, open]);

  function choose(option: string) {
    setInput(option);
    onChange(option);
    setOpen(false);
  }

  function handleChange(next: string) {
    setInput(next);
    setOpen(true);

    if (next.trim() === '') {
      onChange('');
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === 'Enter' && open && filtered[activeIndex]) {
      event.preventDefault();
      choose(filtered[activeIndex]);
      return;
    }

    if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div
      className="autocomplete"
      ref={containerRef}
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
    >
      <input
        className="input"
        value={input}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open}
        autoComplete="off"
        onChange={(event) => handleChange(event.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
      />

      {open && filtered.length > 0 && (
        <div className="autocomplete-list" id={listId} role="listbox">
          {filtered.map((option, index) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={`autocomplete-option${
                index === activeIndex ? ' is-active' : ''
              }`}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
