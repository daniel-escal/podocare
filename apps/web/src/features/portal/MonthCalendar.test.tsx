import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { useState } from 'react';
import { MonthCalendar } from './MonthCalendar';

function Harness({ onSelect }: { onSelect: (d: string) => void }) {
  const [month, setMonth] = useState('2026-03');
  return (
    <MonthCalendar
      month={month}
      onMonthChange={setMonth}
      min="2026-03-02"
      max="2026-04-30"
      available={new Set(['2026-03-10', '2026-03-11', '2026-04-01'])}
      selected={null}
      onSelect={onSelect}
    />
  );
}
const day = (name: RegExp) => screen.getByRole('button', { name });

test('se maneja con el teclado, cambia de mes y solo elige días con huecos', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  render(<Harness onSelect={onSelect} />);

  await user.tab(); // botón de mes siguiente (el anterior está desactivado)
  await user.tab();
  expect(day(/10 de marzo, con huecos/)).toHaveFocus();
  await user.keyboard('{ArrowRight}');
  expect(day(/11 de marzo/)).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(day(/18 de marzo, sin huecos/)).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onSelect).not.toHaveBeenCalled();
  await user.keyboard('{Home}');
  expect(day(/16 de marzo/)).toHaveFocus();
  await user.keyboard('{End}');
  expect(day(/22 de marzo/)).toHaveFocus();
  await user.keyboard('{PageDown}');
  expect(screen.getByRole('grid', { name: 'Abril de 2026' })).toBeInTheDocument();
  expect(day(/22 de abril/)).toHaveFocus();
  await user.keyboard('{PageUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
  expect(day(/, 2 de marzo/)).toHaveFocus(); // no pasa del primer día reservable
  await user.keyboard('{ArrowDown}{ArrowRight}{Enter}');
  expect(onSelect).toHaveBeenCalledWith('2026-03-10');
});
