import { z } from 'zod';
import { createBoardSchema } from '../boards/boards.schemas';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s()-]{7,20}$/;

// Solicitud pública de una tabla: nombre obligatorio y un medio de contacto (correo o teléfono)
export const createBoardRequestSchema = z
  .object({
    requesterName: z
      .string()
      .trim()
      .min(2, 'Tu nombre debe tener al menos 2 caracteres')
      .max(120, 'El nombre no puede superar los 120 caracteres'),
    contactMethod: z.enum(['EMAIL', 'PHONE'], {
      errorMap: () => ({ message: 'Elige correo electrónico o teléfono' }),
    }),
    contactValue: z.string().trim().min(1, 'El dato de contacto es obligatorio').max(120),
    boardName: createBoardSchema.shape.name,
    description: createBoardSchema.shape.description,
    size: createBoardSchema.shape.size,
    ticketPrice: createBoardSchema.shape.ticketPrice,
    message: z
      .string()
      .trim()
      .max(500, 'El mensaje no puede superar los 500 caracteres')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.contactMethod === 'EMAIL' && !EMAIL_RE.test(data.contactValue)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contactValue'],
        message: 'Ingresa un correo electrónico válido',
      });
    }
    if (data.contactMethod === 'PHONE' && !PHONE_RE.test(data.contactValue)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contactValue'],
        message: 'Ingresa un número de teléfono válido',
      });
    }
  });

export type CreateBoardRequestDto = z.infer<typeof createBoardRequestSchema>;

export const reviewRequestSchema = z.object({
  adminNote: z.string().trim().max(500).optional().or(z.literal('')),
});

export type ReviewRequestDto = z.infer<typeof reviewRequestSchema>;
