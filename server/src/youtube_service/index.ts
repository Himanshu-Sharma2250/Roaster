import {prisma as db} from "../lib/db";

const YOUTUBE_URL = 'https://youtube.googleapis.com/youtube/v3/videos';
const MAX_RESULTS_PER_PAGE = 50;

export async function fetchLikedVideos(access_token: string) {
    const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
    const allItems: any[] = [];
    let nextPageToken: string | undefined;
    let firstPageData: Record<string, any> | null = null;

    try {
        do {
            const params = new URLSearchParams({
                part: 'snippet',
                myRating: 'like',
                maxResults: String(MAX_RESULTS_PER_PAGE),
            });

            if (YOUTUBE_API_KEY) {
                params.set('key', YOUTUBE_API_KEY);
            }
            if (nextPageToken) {
                params.set('pageToken', nextPageToken);
            }

            const url = `${YOUTUBE_URL}?${params.toString()}`;
            const response = await fetch(url, {
                headers: {
                    "Authorization": `Bearer ${access_token}`
                },
            });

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
            if (!firstPageData) {
                firstPageData = data;
            }

            if (Array.isArray(data.items)) {
                allItems.push(...data.items);
            }

            const token =
                typeof data.nextPageToken === 'string' && data.nextPageToken.length > 0
                    ? data.nextPageToken
                    : undefined;

            // Guard against repeated pageToken from API
            if (token && token === nextPageToken) {
                break;
            }
            nextPageToken = token;
        } while (nextPageToken);

        return {
            ...(firstPageData ?? {}),
            items: allItems,
        };
    } catch (error) {
        console.error("Error requesting YouTube:", error);
        throw error instanceof Error ? error : new Error(String(error));
    }
}