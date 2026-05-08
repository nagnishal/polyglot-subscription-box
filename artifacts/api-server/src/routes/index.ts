import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import customersRouter from "./customers";
import subscriptionsRouter from "./subscriptions";
import preferencesRouter from "./preferences";
import productsRouter from "./products";
import productAttributesRouter from "./product-attributes";
import boxesRouter from "./boxes";
import reviewsRouter from "./reviews";
import giftsRouter from "./gifts";
import billingRouter from "./billing";
import vendorsRouter from "./vendors";
import recommendationsRouter from "./recommendations";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(customersRouter);
router.use(subscriptionsRouter);
router.use(preferencesRouter);
router.use(productsRouter);
router.use(productAttributesRouter);
router.use(boxesRouter);
router.use(reviewsRouter);
router.use(giftsRouter);
router.use(billingRouter);
router.use(vendorsRouter);
router.use(recommendationsRouter);
router.use(analyticsRouter);

export default router;
