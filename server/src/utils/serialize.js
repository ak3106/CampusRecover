const idOf = (value) => (value?._id || value)?.toString?.() || value;

export function serializeUser(user) {
  if (!user) return null;
  return {
    id: idOf(user),
    name: user.name,
    enrollmentNumber: user.enrollmentNumber,
    email: user.email,
    role: user.role,
    department: user.department,
    course: user.course,
    semester: user.semester,
    isVerified: user.isVerified,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function serializeLocation(location) {
  if (!location) return null;
  return {
    id: idOf(location),
    name: location.name,
    description: location.description,
    buildingOrZone: location.buildingOrZone,
    nearbyLocations: (location.nearbyLocations || []).map(idOf),
    isActive: location.isActive,
  };
}

export function serializeItem(item, { includePrivate = false } = {}) {
  if (!item) return null;
  const result = {
    id: idOf(item),
    title: item.title,
    description: item.description,
    type: item.type,
    category: item.category,
    images: item.images || [],
    location: item.location?.name ? serializeLocation(item.location) : idOf(item.location),
    additionalLocationDetails: item.additionalLocationDetails,
    eventDate: item.eventDate,
    reportedBy: item.reportedBy?.name ? serializeUser(item.reportedBy) : idOf(item.reportedBy),
    custodyStatus: item.custodyStatus,
    itemStatus: item.itemStatus,
    isSensitive: item.isSensitive,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
  if (includePrivate) {
    result.privateDetails = item.privateDetails;
    result.estimatedValue = item.estimatedValue;
  }
  return result;
}

export function serializeClaim(claim, { includePrivate = false } = {}) {
  if (!claim) return null;
  const result = {
    id: idOf(claim),
    item: claim.item?.title ? serializeItem(claim.item) : idOf(claim.item),
    claimant: claim.claimant?.name ? serializeUser(claim.claimant) : idOf(claim.claimant),
    status: claim.status,
    requiresAdminReview: claim.requiresAdminReview,
    isDisputed: claim.isDisputed,
    disputedAt: claim.disputedAt,
    reviewedBy: claim.reviewedBy?.name ? serializeUser(claim.reviewedBy) : idOf(claim.reviewedBy),
    reviewedAt: claim.reviewedAt,
    createdAt: claim.createdAt,
    updatedAt: claim.updatedAt,
  };
  if (includePrivate) {
    result.answers = claim.answers;
    result.reviewNotes = claim.reviewNotes;
  }
  return result;
}

export function serializeHandover(handover) {
  if (!handover) return null;
  return {
    id: idOf(handover),
    item: idOf(handover.item),
    claim: idOf(handover.claim),
    method: handover.method,
    releasedBy: idOf(handover.releasedBy),
    receivedBy: idOf(handover.receivedBy),
    verifiedBy: idOf(handover.verifiedBy),
    handoverReference: handover.handoverReference,
    status: handover.status,
    completedAt: handover.completedAt,
    createdAt: handover.createdAt,
  };
}
