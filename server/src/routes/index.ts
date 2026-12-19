import e, {Request, Response} from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { prisma } from "../lib/db";
import { fetchLikedVideos } from "../youtube_service";
import { roaster } from "../ai_service";
import { textToSpeech } from "../ai_service/text_to_speech";
import { authorize, roastRateLimiter } from "../middleware";

const roastRouter = e.Router();

roastRouter.get("/api/me", async function (req: Request, res: Response) {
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

        const googleAccount = await prisma.account.findFirst({
            where: {
                userId: session.user.id,
                providerId: "google",
            },
            select: {
                providerId: true,
                scope: true,
                accessTokenExpiresAt: true,
                accessToken: true,
                refreshToken: true,
            },
        });

        res.status(200).json({
            success: true,
            user: session.user,
            googleConnected: Boolean(googleAccount?.accessToken),
            hasRefreshToken: Boolean(googleAccount?.refreshToken),
            scope: googleAccount?.scope ?? null,
            tokenExpiresAt: googleAccount?.accessTokenExpiresAt ?? null,
        });
    } catch (error) {
        console.error("Error fetching current user:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch current user",
        });
    }
});

roastRouter.post("/roast", authorize, roastRateLimiter, async function (_req: Request, res: Response) {
    try {
        const userId = res.locals.user.id as string;

        const googleAccount = await prisma.account.findFirst({
            where: {
                userId,
                providerId: "google",
            },
            select: {
                providerId: true,
                scope: true,
                accessTokenExpiresAt: true,
                accessToken: true,
                refreshToken: true,
            },
        });

        const access_token = googleAccount?.accessToken;

        console.log("In Roast API");
        // get the liked and disliked videos from youtube
        const likedYoutubeVideos = await fetchLikedVideos(access_token as string);

        // give these to AI
        const roast = await roaster(likedYoutubeVideos);

        if (!roast) {
            res.status(400).json({
                success: false,
                message: "No Roast obtained"
            })
        }

        res.status(200).json({
            success: true,
            message: "Roasted successfully",
            videos: likedYoutubeVideos,
            roast
        });
    } catch (error) {
        console.error("Error roasting user: ", error);
        res.status(500).json({
            success: false,
            message: "Failed to roast user",
            error: error
        });
    }
});

roastRouter.post("/speak", authorize, async function (req: Request, res: Response) {
    try {
        const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

        if (!text) {
            res.status(400).json({
                success: false,
                message: "Text is required to generate speech.",
            });
            return;
        }

        const audioBuffer = await textToSpeech(text);

        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Content-Length", String(audioBuffer.length));
        res.status(200).send(audioBuffer);
    } catch (error) {
        console.error("Error generating speech:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate roast audio.",
        });
    }
});

export default roastRouter;
