import express from "express";
import authRoutes from "./auth";
import assetsRoutes from "./assets";
import huggingfaceRoutes from "./huggingface";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/assets", assetsRoutes);
router.use("/huggingface", huggingfaceRoutes);

export default router;
