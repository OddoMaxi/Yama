import { Request, Response, NextFunction } from 'express';
import * as locationService from './location.service';
import { sendSuccess, sendNoContent } from '../../shared/utils/response';

export async function updateLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await locationService.upsertLocation(req.user!.id, req.body);
    sendNoContent(res);
  } catch (err) { next(err); }
}

export async function getLastLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const location = await locationService.getLastLocation(req.params.userId, req.user!.id);
    sendSuccess(res, location);
  } catch (err) { next(err); }
}

export async function getLocationHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const history = await locationService.getLocationHistory(req.query as never, req.user!.id);
    sendSuccess(res, history);
  } catch (err) { next(err); }
}

export async function getFriendsLocations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const locations = await locationService.getFriendsLastLocations(req.user!.id);
    sendSuccess(res, locations);
  } catch (err) { next(err); }
}
