import e, {Request, Response} from "express";
import getLikedDislikedVideosFromYoutube from "../youtube_service";
import { roaster } from "../ai_service";

const roastRouter = e.Router();

roastRouter.post("/roast", async function (req:Request, res:Response) {
    try {
        console.log("In Roast API");
        // get the liked and disliked videos from youtube
        const likedAndDislikedYoutubeVideos = getLikedDislikedVideosFromYoutube();

        // give these to AI
        const roast = await roaster(likedAndDislikedYoutubeVideos);

        if (!roast) {
            res.status(400).json({
                success: false,
                message: "No Roast obtained"
            })
        }

        res.status(200).json({
            success: true,
            message: "Roasted successfully",
            videos: likedAndDislikedYoutubeVideos,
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
