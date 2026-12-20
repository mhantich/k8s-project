import prisma from "../config/prisma.js";

const publicSelect = {
  id: true,
  username: true,
  email: true,
  createdAt: true,
  updatedAt: true,
};

export const findByEmail = (email) =>
  prisma.user.findUnique({ where: { email } }); 

export const findByUsername = (username) =>
  prisma.user.findUnique({ where: { username }, select: { id: true } });

export const findById = (id) =>
  prisma.user.findUnique({ where: { id }, select: publicSelect });

export const create = ({ username, email, password }) =>
  prisma.user.create({
    data: { username, email, password },
    select: publicSelect,
  });

export const toPublicUser = (user) => {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
};
