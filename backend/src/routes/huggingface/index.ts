import express from 'express';
import hfController from "../../controllers/huggingface/model.controller"

const router = express.Router();

router.get("/model_data", hfController.fetchModelData);

export default router;