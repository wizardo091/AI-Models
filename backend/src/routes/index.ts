import express from "express";
import authRoutes from "./auth";
import huggingfaceRoutes from "./huggingface";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/huggingface", huggingfaceRoutes);

export default router;
