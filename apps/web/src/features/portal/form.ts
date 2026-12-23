/** Mensajes en español para las reglas de los esquemas que no traen uno propio. */
export const spanishErrors = {
  error: (issue: { code?: string }) =>
    issue.code === 'too_small'
      ? 'Campo obligatorio'
      : issue.code === 'too_big'
        ? 'Demasiado largo'
        : 'Valor no válido',
};
