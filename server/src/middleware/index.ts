import { Request, Response, NextFunction } from "express";
import { auth } from "../lib/auth";
import { fromNodeHeaders } from "better-auth/node";
import { redis } from "../lib/redis";

const ROAST_BUCKET_CAPACITY = 3;
const SECONDS_PER_DAY = 86400;
const ROAST_LEAK_RATE = ROAST_BUCKET_CAPACITY / SECONDS_PER_DAY;

export async function authorize(req: Request, res: Response, next: NextFunction) {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers),
        });

        if (!session) {
            res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
            return;
        }

        res.locals.user = session.user;
        next();
    } catch (error) {
        console.error("Error authorizing User", error);
        res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }
}

export async function roastRateLimiter(_req: Request, res: Response, next: NextFunction) {
    const userId = res.locals.user?.id as string | undefined;

    if (!userId) {
        res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
        return;
    }

    try {
        const key = `rate_limit:roast:${userId}`;
        const [allowed, remaining, retryAfter, resetSeconds] = await redis.leakyBucket(
            key,
            ROAST_BUCKET_CAPACITY,
            ROAST_LEAK_RATE,
            SECONDS_PER_DAY,
        );

        res.setHeader("X-RateLimit-Limit", String(ROAST_BUCKET_CAPACITY));
        res.setHeader("X-RateLimit-Remaining", String(remaining));
        res.setHeader("X-RateLimit-Reset", String(resetSeconds));

        if (allowed === 0) {
            res.setHeader("Retry-After", String(retryAfter));
            res.status(429).json({
                success: false,
                message: "Daily roast limit reached (3 requests per day). Please try again later.",
            });
            return;
        }

        next();
    } catch (error) {
        console.error("Rate limiter error (failing open):", error);
        next();
    }
}