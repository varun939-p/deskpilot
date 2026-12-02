"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CHAT_LIMITS } from "@/lib/config";

interface ComposerProps {
  placeholder: string;
  busy: boolean;
  onSubmit: (text: string) => void;
  onStop: () => void;
}

export function Composer({ placeholder, busy, onSubmit, onStop }: ComposerProps) {
  const [value, setValue] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const max = CHAT_LIMITS.messageMaxChars;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const text = value.trim();
    if (!text || busy) return;
    onSubmit(text);
    setValue("");
    if (textarea.current) textarea.current.style.height = "auto";
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-3xl items-end gap-2 px-4 py-3">
      <label htmlFor="question" className="sr-only">
        Your question
      </label>
      <div className="relative flex-1">
        <textarea
          id="question"
          ref={textarea}
          rows={1}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => {
            setValue(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
          }}
          onKeyDown={onKeyDown}
          className="block w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 pr-16 text-base placeholder:text-muted focus:border-verified focus:outline-none"
        />
        {value.length > max * 0.8 && (
          <span className="absolute right-3 bottom-3 text-xs text-muted tabular-nums">
            {value.length}/{max}
          </span>
        )}
      </div>
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          className="h-12 rounded-xl border border-line bg-surface px-4 font-medium hover:bg-canvas"
        >
          Stop
        </button>
      ) : (
        <button
          type="submit"
          disabled={!value.trim()}
          className="h-12 rounded-xl bg-ink px-5 font-medium text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Ask
        </button>
      )}
    </form>
  );
}
