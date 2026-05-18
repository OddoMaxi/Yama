import { Request, Response, NextFunction } from 'express';
import * as deviceService from './device.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

export async function registerDevice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const device = await deviceService.registerDevice(req.user!.id, req.body);
    sendCreated(res, device);
  } catch (err) { next(err); }
}

export async function getUserDevices(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const devices = await deviceService.getUserDevices(req.user!.id);
    sendSuccess(res, devices);
  } catch (err) { next(err); }
}

export async function updateDevice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const device = await deviceService.updateDevice(req.user!.id, req.params.id, req.body);
    sendSuccess(res, device);
  } catch (err) { next(err); }
}

export async function deactivateDevice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await deviceService.deactivateDevice(req.user!.id, req.params.id);
    sendNoContent(res);
  } catch (err) { next(err); }
}
