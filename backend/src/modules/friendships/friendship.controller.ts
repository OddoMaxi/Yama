import { Request, Response, NextFunction } from 'express';
import * as friendshipService from './friendship.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

export async function sendRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await friendshipService.sendRequest(req.user!.id, req.body);
    sendCreated(res, result);
  } catch (err) { next(err); }
}

export async function respondToRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await friendshipService.respondToRequest(req.user!.id, req.params.id, req.body);
    sendNoContent(res);
  } catch (err) { next(err); }
}

export async function getFriends(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const friends = await friendshipService.getFriends(req.user!.id);
    sendSuccess(res, friends);
  } catch (err) { next(err); }
}

export async function getPendingRequests(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const requests = await friendshipService.getPendingRequests(req.user!.id);
    sendSuccess(res, requests);
  } catch (err) { next(err); }
}

export async function removeFriend(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await friendshipService.removeFriend(req.user!.id, req.params.id);
    sendNoContent(res);
  } catch (err) { next(err); }
}
