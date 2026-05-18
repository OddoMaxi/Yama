import { z } from 'zod';

export const updateLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().min(0).optional(),
  altitude: z.number().optional(),
  speed: z.number().min(0).optional(),
  heading: z.number().min(0).max(360).optional(),
  deviceId: z.string().uuid(),
  timestamp: z.number().int().positive(),
});

export const locationHistorySchema = z.object({
  userId: z.string().uuid(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.coerce.number().min(1).max(500).default(100),
});

export type UpdateLocationDto = z.infer<typeof updateLocationSchema>;
export type LocationHistoryDto = z.infer<typeof locationHistorySchema>;
