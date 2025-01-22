import express from 'express';
import huggingface from './huggingface'

const router = express.Router();

router.use("/huggingface", huggingface);


export default router;