import {prisma as db} from "../lib/db";

const YOUTUBE_URL = 'https://youtube.googleapis.com/youtube/v3/videos';

export async function fetchLikedVideos(access_token: string) {
    const YOUTUBE_API_kEY = process.env.YOUTUBE_API_KEY;
    const url = `${YOUTUBE_URL}?key=${YOUTUBE_API_kEY}&myRating=none`;

    try {
        const response = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${access_token}`
            },
        })

        if (!response.ok) {
            console.log("Error requesting youtube");
            throw new Error(`HTTP error! Status: ${JSON.stringify(response)}`);
        }

        const data = response.json();

        return data;
    } catch (error) {
        console.log("Error requesting youtube");
        throw new Error(`HTTP error! Status: ${error}`);
    }
}