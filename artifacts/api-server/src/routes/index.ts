import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import songsRouter from "./songs";
import jinglesRouter from "./jingles";
import libraryRouter from "./library";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
router.use(songsRouter);
router.use(jinglesRouter);
router.use(libraryRouter);

export default router;
