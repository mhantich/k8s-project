import prisma from "../config/prisma.js";


export const create = (userId, data) =>
  prisma.todo.create({ data: { ...data, userId } });

export const findManyByUser = async (userId, { page, limit, status, priority, search }) => {
  const where = {
    userId,
    ...(status && { status }),
    ...(priority && { priority }),
    ...(search && { title: { contains: search, mode: "insensitive" } }),
  };

  const [todos, total] = await prisma.$transaction([
    prisma.todo.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.todo.count({ where }),
  ]);

  return { todos, total };
};

export const findByIdAndUser = (id, userId) =>
  prisma.todo.findFirst({ where: { id, userId } });

export const updateByIdAndUser = async (id, userId, data) => {
  const { count } = await prisma.todo.updateMany({
    where: { id, userId },
    data,
  });
  if (count === 0) return null;
  return prisma.todo.findFirst({ where: { id, userId } });
};

export const deleteByIdAndUser = async (id, userId) => {
  const { count } = await prisma.todo.deleteMany({ where: { id, userId } });
  return count > 0;
};
