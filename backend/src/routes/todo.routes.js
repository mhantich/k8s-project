import { Router } from "express";
import {
  createTodo,
  deleteTodo,
  getTodoById,
  getTodos,
  updateTodo,
} from "../controllers/todo.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.route("/").post(createTodo).get(getTodos);
router.route("/:id").get(getTodoById).patch(updateTodo).delete(deleteTodo);

export default router;
