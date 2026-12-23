import { useState, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';

/** Escribe euros («35,50») y entrega céntimos; NaN si no es un importe. */
export function EurosInput({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: number;
  onChange: (cents: number) => void;
}) {
  const [text, setText] = useState(() =>
    Number.isFinite(value) ? String(value / 100).replace('.', ',') : '',
  );
  return (
    <Input
      {...props}
      inputMode="decimal"
      className="h-11 tabular-nums md:h-9"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const match = /^\s*(\d+)(?:[.,](\d{1,2}))?\s*$/.exec(e.target.value);
        onChange(
          match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : Number.NaN,
        );
      }}
    />
  );
}
