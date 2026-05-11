import { z } from "zod";

export const companionChatBodySchema = z.object({
  text: z.string().trim().min(1)
});

export const companionListQuerySchema = z.object({
  since: z.string().optional()
});
