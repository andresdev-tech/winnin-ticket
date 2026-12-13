import { z } from 'zod';

export const TICKET_STATUS_VALUES = [
  'DISPONIBLE',
  'REGISTRADO',
  'PAGADO',
] as const;

export const createBoardSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre de la tabla debe tener al menos 2 caracteres')
    .max(100, 'El nombre de la tabla no puede superar los 100 caracteres'),
  description: z
    .string()
    .trim()
    .max(250, 'La descripción no puede superar los 250 caracteres')
    .optional()
    .or(z.literal('')),
  ticketPrice: z.coerce
    .number()
    .positive('El precio debe ser mayor a 0')
    .max(100000000, 'Precio fuera de rango')
    .optional()
    .nullable(),
});

export type CreateBoardDto = z.infer<typeof createBoardSchema>;

export const ticketNumberSchema = z.coerce
  .number({ invalid_type_error: 'El número debe ser un entero válido' })
  .int('El número debe ser un entero')
  .min(0, 'El número mínimo permitido es 0')
  .max(100, 'El número máximo permitido es 100');

export const updateTicketSchema = z
  .object({
    status: z.enum(TICKET_STATUS_VALUES, {
      errorMap: () => ({
        message: 'El estado debe ser DISPONIBLE, REGISTRADO o PAGADO',
      }),
    }).optional(),
    buyerName: z
      .string()
      .trim()
      .max(120, 'El nombre no puede superar los 120 caracteres')
      .optional()
      .nullable(),
    buyerPhone: z
      .string()
      .trim()
      .max(30, 'El teléfono no puede superar los 30 caracteres')
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    const cleanName = data.buyerName?.trim() ?? '';
    const effectiveStatus =
      data.status ?? (cleanName.length > 0 ? 'REGISTRADO' : 'DISPONIBLE');

    if (
      (effectiveStatus === 'REGISTRADO' || effectiveStatus === 'PAGADO') &&
      cleanName.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['buyerName'],
        message:
          'El nombre del comprador es obligatorio para estado REGISTRADO o PAGADO',
      });
    }
  });

export type UpdateTicketDto = z.infer<typeof updateTicketSchema>;
