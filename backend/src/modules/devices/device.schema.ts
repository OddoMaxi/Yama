import { z } from 'zod';

export const registerDeviceSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['mobile', 'gps_tracker', 'browser', 'other']),
  model: z.string().max(100).optional(),
  pushToken: z.string().max(500).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const updateDeviceSchema = registerDeviceSchema.partial();

export type RegisterDeviceDto = z.infer<typeof registerDeviceSchema>;
export type UpdateDeviceDto = z.infer<typeof updateDeviceSchema>;
