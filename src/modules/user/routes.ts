import { Router } from "express";
import { fetchUserProfile } from "./service";

const router = Router();

router.get("/user/:id", (req, res) => {
  const profile = fetchUserProfile(req.params.id);
  res.json(profile);
});

export default router;
