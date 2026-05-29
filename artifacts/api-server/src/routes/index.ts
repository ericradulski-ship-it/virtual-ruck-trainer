import { Router, type IRouter } from "express";
import healthRouter from "./health";
import workoutsRouter from "./workouts";
import sessionsRouter from "./sessions";
import programsRouter from "./programs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(workoutsRouter);
router.use(sessionsRouter);
router.use(programsRouter);

export default router;
