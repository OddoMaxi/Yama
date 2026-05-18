import { z } from 'zod';

export const sendRequestSchema = z.object({
  targetUserId: z.string().uuid(),
});

export const respondRequestSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

export type SendRequestDto = z.infer<typeof sendRequestSchema>;
export type RespondRequestDto = z.infer<typeof respondRequestSchema>;
