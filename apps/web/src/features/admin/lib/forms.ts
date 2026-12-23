import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';
import { z } from 'zod';

type Schema<T extends FieldValues> = z.ZodType<unknown, T>;

/** zodResolver con mensajes en español y los campos vacíos indicados convertidos en null. */
export function formResolver<T extends FieldValues>(
  schema: Schema<T>,
  blankAsNull: (keyof T)[] = [],
): Resolver<T> {
  const inner = zodResolver(schema as z.ZodType<T, T>, { error: z.locales.es().localeError });
  return (values, context, options) => {
    const clean: T = { ...values };
    for (const key of blankAsNull) if (clean[key] === '') clean[key] = null as T[keyof T];
    return inner(clean, context, options);
  };
}
