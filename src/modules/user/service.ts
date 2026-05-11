import { getUserProfile } from "./controller";

export function fetchUserProfile(userId: string) {
  return getUserProfile(userId);
}
