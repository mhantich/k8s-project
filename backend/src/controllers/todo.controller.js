import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import {
  parseTodoListQuery,
  validateCreateTodo,
  validateUpdateTodo,
} from "../utils/validate.js";
import * as todoModel from "../models/todo.model.js";



// POST /api/todos
export const createTodo = asyncHandler(async (req, res) => {
  const data = validateCreateTodo(req.body);
  const todo = await todoModel.create(req.user.id, data);
  return sendSuccess(res, 201, "Todo created successfully", todo);
});

// GET /api/todos
export const getTodos = asyncHandler(async (req, res) => {
  const filters = parseTodoListQuery(req.query);
  const { todos, total } = await todoModel.findManyByUser(req.user.id, filters);

  return sendSuccess(res, 200, "Todos fetched successfully", {
    todos,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  });
});

// GET /api/todos/:id
export const getTodoById = asyncHandler(async (req, res) => {
  const todo = await todoModel.findByIdAndUser(req.params.id, req.user.id);
  if (!todo) throw ApiError.notFound("Todo not found");
  return sendSuccess(res, 200, "Todo fetched successfully", todo);
});

// PATCH /api/todos/:id
export const updateTodo = asyncHandler(async (req, res) => {
  const data = validateUpdateTodo(req.body);
  const todo = await todoModel.updateByIdAndUser(req.params.id, req.user.id, data);
  if (!todo) throw ApiError.notFound("Todo not found");
  return sendSuccess(res, 200, "Todo updated successfully", todo);
});

// DELETE /api/todos/:id
export const deleteTodo = asyncHandler(async (req, res) => {
  const deleted = await todoModel.deleteByIdAndUser(req.params.id, req.user.id);
  if (!deleted) throw ApiError.notFound("Todo not found");
  return sendSuccess(res, 200, "Todo deleted successfully");
});
