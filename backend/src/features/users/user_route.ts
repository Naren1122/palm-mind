import { Router } from "express";
import { USER_ROLES } from "../../shared/constants/app_constants";
import { authMiddleware } from "../../shared/middlewares/auth_middleware";
import { authorizeRoles } from "../../shared/middlewares/authorize_middleware";
import { validateRequest } from "../../shared/middlewares/validate_middleware";
import { asyncHandler } from "../../shared/utils/async_handler";
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamsSchema,
} from "../../shared/validators/user_validator";
import { userController } from "./user_controller";

export const userRouter = Router();

// All user routes require authentication
userRouter.use(authMiddleware);

// Available to all authenticated users for starting 1-to-1 direct messages
userRouter.get("/directory", asyncHandler(userController.listDirectory));

userRouter.get(
  "/",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(listUsersQuerySchema, "query"),
  asyncHandler(userController.listUsers)
);

userRouter.post(
  "/",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(createUserSchema, "body"),
  asyncHandler(userController.createUser)
);

userRouter.get(
  "/:id",
  validateRequest(userIdParamsSchema, "params"),
  asyncHandler(userController.getUser)
);

userRouter.patch(
  "/:id",
  validateRequest(userIdParamsSchema, "params"),
  validateRequest(updateUserSchema, "body"),
  asyncHandler(userController.updateUser)
);

userRouter.delete(
  "/:id",
  validateRequest(userIdParamsSchema, "params"),
  asyncHandler(userController.deleteUser)
);
