import prisma from "../config/prisma.js";

export const create = ({ tokenHash, userId, expiresAt }) =>
  prisma.refreshToken.create({ data: { tokenHash, userId, expiresAt } });

export const findByHash = (tokenHash) =>
  prisma.refreshToken.findUnique({ where: { tokenHash } });


export const revokeIfActive = async (tokenHash) => {
  const { count } = await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return count;
};

export const revokeAllForUser = (userId) =>
  prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

// Housekeeping helper: remove tokens that are expired or revoked.
export const deleteExpiredOrRevoked = () =>
  prisma.refreshToken.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: new Date() } }, { revokedAt: { not: null } }],
    },
  });
