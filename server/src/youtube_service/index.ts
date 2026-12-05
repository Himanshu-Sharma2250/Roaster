import {prisma as db} from "../lib/db";

const YOUTUBE_URL = 'https://youtube.googleapis.com/youtube/v3/videos';

export async function fetchLikedVideos(access_token: string) {
    const YOUTUBE_API_kEY = process.env.YOUTUBE_API_KEY;
    const url = `${YOUTUBE_URL}?key=${YOUTUBE_API_kEY}&myRating=like&part=snippet`;

    try {
        const response = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${access_token}`
            },
        })

        if (!response.ok) {
            const rawBody = await response.text();
            let youtubeMessage = rawBody;
            try {
                const parsed = JSON.parse(rawBody);
                youtubeMessage =
                    parsed?.error?.message || JSON.stringify(parsed, null, 2);
            } catch {
                // Keep raw text if response body is not JSON
            }

            console.error(
                `YouTube API error (${response.status} ${response.statusText}):`,
                youtubeMessage,
            );
            throw new Error(
                `YouTube API error (${response.status} ${response.statusText}): ${youtubeMessage}`,
            );
        }

        const data = await response.json();

        return data;
    } catch (error) {
        console.error("Error requesting YouTube:", error);
        throw error instanceof Error ? error : new Error(String(error));
    }
}