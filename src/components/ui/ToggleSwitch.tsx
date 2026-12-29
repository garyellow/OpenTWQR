interface ToggleSwitchProps {
  checked: boolean;
  disabled?: boolean;
}

/**
 * Pure visual toggle switch thumb/track indicator.
 * Wrap inside a `<button role="switch" aria-checked={checked}>` for full
 * keyboard and screen-reader semantics.
 */
export const ToggleSwitch = ({ checked, disabled = false }: ToggleSwitchProps) => (
  <div
    aria-hidden="true"
    className={`relative shrink-0 w-11 h-6.5 rounded-full transition-colors duration-200 ${
      checked && !disabled ? '' : 'bg-zinc-300 dark:bg-zinc-600'
    }`}
    style={checked && !disabled ? { backgroundColor: 'var(--ca)' } : undefined}
  >
    <div
      className={`absolute top-0.75 w-5 h-5 bg-white rounded-full shadow-xs transition-transform duration-200 ${
        checked && !disabled ? 'translate-x-5.25' : 'translate-x-0.75'
      }`}
    />
  </div>
);
