import { sendSuccess } from '../utils/ApiResponse.js';
import { completeHandover, createHandover, getHandoverForUser } from '../services/handoverService.js';
import { serializeHandover } from '../utils/serialize.js';

export async function create(req, res) {
  const handover = await createHandover({ claimId: req.validatedBody.claim, method: req.validatedBody.method, user: req.user });
  return sendSuccess(res, 201, 'Handover created successfully', { handover: serializeHandover(handover) });
}

export async function getOne(req, res) {
  const handover = await getHandoverForUser(req.validatedParams.id, req.user);
  return sendSuccess(res, 200, 'Handover fetched successfully', { handover: serializeHandover(handover) });
}

export async function complete(req, res) {
  const handover = await completeHandover(req.validatedParams.id, req.user);
  return sendSuccess(res, 200, 'Handover completed successfully', { handover: serializeHandover(handover) });
}
