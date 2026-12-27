import { useId, useMemo, useRef, useState } from "react";
import "./suggestInput.css";

const MAX_SHOWN = 8;

function rank(option, query) {
  const text = option.toLowerCase();
  if (text.startsWith(query)) return 0;
  if (text.split(/[\s,/.-]+/).some((word) => word.startsWith(query))) return 1;
  if (text.includes(query)) return 2;
  return -1;
}

// A text box that shows matching suggestions as you type. People can still
// type anything they like; picking a suggestion just fills it in.
function SuggestInput({ suggestions = [], value = "", onChange, name, id, ...inputProps }) {
  const listId = useId();
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const matches = useMemo(() => {
    const query = String(value).trim().toLowerCase();
    if (!query) return [];
    return suggestions
      .map((option) => ({ option, score: rank(option, query) }))
      .filter((item) => item.score >= 0 && item.option.toLowerCase() !== query)
      .sort((a, b) => a.score - b.score || a.option.length - b.option.length)
      .slice(0, MAX_SHOWN)
      .map((item) => item.option);
  }, [suggestions, value]);

  const showList = open && matches.length > 0;

  const choose = (option) => {
    onChange?.({ target: { name, value: option } });
    setOpen(false);
    setActive(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (!showList) {
      if (event.key === "ArrowDown" && matches.length) {
        setOpen(true);
        setActive(0);
        event.preventDefault();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % matches.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index <= 0 ? matches.length - 1 : index - 1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(matches[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if (event.key === "Tab" && active >= 0) {
      choose(matches[active]);
    }
  };

  return (
    <div className="suggest-input">
      <input
        {...inputProps}
        ref={inputRef}
        id={id}
        name={name}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          onChange?.(event);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />

      {showList && (
        <ul className="suggest-list" id={listId} role="listbox">
          {matches.map((option, index) => (
            <li
              key={option}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? "is-active" : undefined}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(option);
              }}
              onMouseEnter={() => setActive(index)}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SuggestInput;
