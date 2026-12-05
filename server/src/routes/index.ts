import e, {Request, Response} from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth";
import { prisma } from "../lib/db";
import { fetchLikedVideos } from "../youtube_service";
import { roaster } from "../ai_service";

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

roastRouter.post("/roast", async function (req:Request, res:Response) {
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

export default roastRouter;
