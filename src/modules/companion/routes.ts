import { Router } from "express";
import { companionController } from "./controller.js";
import { asyncHandler, validateBody, validateQuery } from "../../common/validation.js";
import { companionChatBodySchema, companionListQuerySchema } from "./schemas.js";

const companionRouter = Router();

companionRouter.get("/chat", asyncHandler(companionController.history));
companionRouter.post("/chat", validateBody(companionChatBodySchema), asyncHandler(companionController.chat));
companionRouter.get("/notifications", validateQuery(companionListQuerySchema), asyncHandler(companionController.listNotifications));
companionRouter.patch("/notifications/:notificationId/delivered", asyncHandler(companionController.markNotificationDelivered));

export default companionRouter;
