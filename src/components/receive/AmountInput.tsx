import { useEffect, useCallback, useState } from 'react';
import { Delete, X } from 'lucide-react';
import { haptic } from '../../utils/haptics';
import { useLocaleStore } from '../../stores/useLocaleStore';

const AMOUNT_FORMATTER = new Intl.NumberFormat('zh-TW');

interface AmountInputProps {
  value: string;
  onChange: (value: string) => void;
  maxAmount?: number;
  /** Disable global physical keyboard shortcuts (e.g. while a modal is open on top). */
  keyboardDisabled?: boolean;
}

export const AmountInput = ({ value, onChange, maxAmount = 2_000_000, keyboardDisabled = false }: AmountInputProps) => {
  const t = useLocaleStore((s) => s.t);
  const [isShaking, setIsShaking] = useState(false);

  const rejectInput = useCallback(() => {
    haptic();
    setIsShaking(true);
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      const newValue = value + digit;
      const numericValue = parseInt(newValue, 10);

      if (Number.isNaN(numericValue) || numericValue <= 0) return;

      const normalized = numericValue.toString();
      if (normalized.length > 9 || numericValue > maxAmount) {
        rejectInput();
        return;
      }

      onChange(normalized);
    },
    [value, onChange, maxAmount, rejectInput],
  );

  const handleBackspace = useCallback(() => {
    onChange(value.length <= 1 ? '' : value.slice(0, -1));
  }, [value, onChange]);

  const handleClear = useCallback(() => {
    onChange('');
  }, [onChange]);

  /* Physical keyboard support */
  useEffect(() => {
    if (keyboardDisabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore when focus is on an input/textarea (e.g. note field)
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete' || e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardDisabled, handleDigit, handleBackspace, handleClear]);

  const numericValue = value ? parseInt(value, 10) : 0;
  const formattedAmount = value ? AMOUNT_FORMATTER.format(numericValue) : '';
  const formattedMax = AMOUNT_FORMATTER.format(maxAmount);
  const exceedsNonDesignatedLimit = numericValue > 50_000;

  const digitBtnClass =
    'h-[clamp(2.625rem,6.4svh,3.375rem)] [@media(max-height:720px)]:h-10.5 rounded-xl text-[clamp(1.25rem,6vw,1.5rem)] [@media(max-height:720px)]:text-xl font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:bg-zinc-200 dark:active:bg-zinc-700 action-transition flex items-center justify-center';

  return (
    <div className="w-full max-w-sm mx-auto flex-1 flex flex-col justify-between gap-2">
      {/* Amount display — floats optically centered between the account card and keypad */}
      <div className="flex-1 flex flex-col items-center justify-center relative px-6 py-2 [@media(max-height:720px)]:py-1">
        <span className="text-zinc-500 dark:text-zinc-400 text-sm font-medium mb-1.5">{t.amount.label}</span>
        <div
          className={`flex items-center justify-center w-full relative px-11 ${isShaking ? 'animate-shake' : ''}`}
          aria-live="polite"
          aria-atomic="true"
          onAnimationEnd={() => setIsShaking(false)}
        >
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="text-[clamp(1.25rem,5.5vw,2rem)] [@media(max-height:720px)]:text-[clamp(1.125rem,5vw,1.5rem)] font-semibold shrink-0" style={{ color: 'var(--ca)' }}>
              NT$
            </span>
            <span
              className={`text-[clamp(2rem,10.5vw,3rem)] [@media(max-height:720px)]:text-[clamp(1.75rem,9vw,2.25rem)] font-semibold tracking-tight truncate ${
                value ? 'text-zinc-900 dark:text-white' : 'text-zinc-300 dark:text-zinc-700'
              }`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formattedAmount || '0'}
            </span>
          </div>
          {/* Clear button - aligned to page horizontal padding to avoid layout shift */}
          <div className="absolute right-0 flex items-center justify-center w-11 h-11">
            <button
              type="button"
              onClick={handleClear}
              aria-label={t.amount.clearAmount}
              className={`p-2 rounded-full text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-[opacity,transform,background-color,color] duration-200 ${
                value ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none'
              }`}
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
        </div>
        {/* Amount hint — zero-amount guidance, non-designated limit reminder, or max-amount warning */}
        <div
          className={`mt-1 text-xs text-center transition-opacity duration-200 min-h-5 flex items-center justify-center ${
            isShaking
              ? 'text-red-500 dark:text-red-400 opacity-100'
              : exceedsNonDesignatedLimit
                ? 'text-amber-600 dark:text-amber-400 opacity-100'
                : !value
                  ? 'text-zinc-400 dark:text-zinc-500 opacity-100'
                  : 'text-transparent opacity-0'
          }`}
          aria-live="polite"
        >
          {isShaking
            ? t.amount.maxHint(formattedMax)
            : exceedsNonDesignatedLimit
              ? t.amount.nonDesignatedHint
              : t.amount.zeroHint}
        </div>
      </div>

      {/* Keypad */}
      <div role="group" aria-label={t.amount.keypad} className="grid grid-cols-3 gap-x-3 gap-y-1.5 [@media(max-height:720px)]:gap-y-1 select-none px-4 shrink-0">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleDigit(num.toString())}
            className={digitBtnClass}
          >
            {num}
          </button>
        ))}
        <button type="button" onClick={() => handleDigit('00')} className={digitBtnClass}>
          00
        </button>
        <button type="button" onClick={() => handleDigit('0')} className={digitBtnClass}>
          0
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label={t.amount.backspace}
          className="h-[clamp(2.625rem,6.4svh,3.375rem)] [@media(max-height:720px)]:h-10.5 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:bg-zinc-200 dark:active:bg-zinc-700 action-transition flex items-center justify-center"
        >
          <Delete size={26} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
