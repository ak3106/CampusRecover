import { sendSuccess } from '../utils/ApiResponse.js';
import { createClaim, disputeClaim, getClaimForUser, listClaimsForUser, reviewClaim } from '../services/claimService.js';
import { serializeClaim } from '../utils/serialize.js';

export async function submitClaim(req, res) {
  const claim = await createClaim({ itemId: req.validatedBody.item, claimantId: req.user._id, answers: req.validatedBody.answers });
  return sendSuccess(res, 201, 'Ownership claim submitted successfully', { claim: serializeClaim(claim) });
}

export async function getMyClaims(req, res) {
  const claims = await listClaimsForUser(req.user._id, req.user.role);
  return sendSuccess(res, 200, 'Claims fetched successfully', { claims: claims.map((claim) => serializeClaim(claim)) });
}

export async function getClaim(req, res) {
  return sendSuccess(res, 200, 'Claim fetched successfully', { claim: await getClaimForUser(req.validatedParams.id, req.user) });
}

export async function review(req, res) {
  const claim = await reviewClaim(req.validatedParams.id, req.user, req.validatedBody.status, req.validatedBody.reviewNotes);
  return sendSuccess(res, 200, 'Claim review updated successfully', { claim: serializeClaim(claim, { includePrivate: true }) });
}

export async function dispute(req, res) {
  const claim = await disputeClaim(req.validatedParams.id, req.user._id, req.validatedBody.disputeNotes);
  return sendSuccess(res, 200, 'Claim dispute escalated to administrators', { claim: serializeClaim(claim) });
}
