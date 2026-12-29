import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AmountInput } from '../components/receive/AmountInput';
import { AnimatedModal } from '../components/ui/AnimatedModal';

const NestedModalHarness = () => {
  const [outerOpen, setOuterOpen] = useState(true);
  const [innerOpen, setInnerOpen] = useState(true);

  return (
    <div>
      {outerOpen && (
        <AnimatedModal
          onClose={() => setOuterOpen(false)}
          historyBack={false}
          disableFocusTrap={innerOpen}
        >
          {() => <div>outer modal content</div>}
        </AnimatedModal>
      )}
      {innerOpen && (
        <AnimatedModal
          onClose={() => setInnerOpen(false)}
          historyBack={false}
        >
          {() => <div>inner modal content</div>}
        </AnimatedModal>
      )}
    </div>
  );
};

describe('UI interaction safeguards', () => {
  beforeEach(() => {
    window.history.replaceState({ root: true }, '', '/');
  });

  it('ignores global keyboard shortcuts in AmountInput when keyboardDisabled is true', () => {
    const onChange = vi.fn();

    const { rerender } = render(
      <AmountInput value="500" onChange={onChange} keyboardDisabled />,
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: '1' });
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();

    rerender(<AmountInput value="500" onChange={onChange} keyboardDisabled={false} />);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('closes only the topmost nested AnimatedModal on Escape', async () => {
    render(<NestedModalHarness />);

    expect(screen.getByText('outer modal content')).toBeInTheDocument();
    expect(screen.getByText('inner modal content')).toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });

    const dialogs = screen.getAllByRole('dialog');
    act(() => {
      dialogs[1].dispatchEvent(new Event('animationend', { bubbles: true }));
    });

    await waitFor(() => {
      expect(screen.queryByText('inner modal content')).not.toBeInTheDocument();
    });
    expect(screen.getByText('outer modal content')).toBeInTheDocument();
  });
});
