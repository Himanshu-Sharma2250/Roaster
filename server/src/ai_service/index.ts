import dotenv from "dotenv";
dotenv.config();

import OpenAI from "openai";
import { SYSTEM_PROMPT } from "./prompt";

const client = new OpenAI();

function formatVideosForPrompt(user_videos: any): string {
    const items = Array.isArray(user_videos)
        ? user_videos
        : Array.isArray(user_videos?.items)
          ? user_videos.items
          : null;

    if (!items) {
        return typeof user_videos === "string"
            ? user_videos
            : JSON.stringify(user_videos, null, 2);
    }

    if (items.length === 0) {
        return "No liked videos found.";
    }

    const formatted = items.map((video: any, index: number) => {
        const snippet = video?.snippet ?? video;
        const title = snippet?.title ?? "Untitled";
        const channel = snippet?.channelTitle ?? "Unknown channel";
        const tags = Array.isArray(snippet?.tags) && snippet.tags.length > 0
            ? ` | Tags: ${snippet.tags.slice(0, 5).join(", ")}`
            : "";

        return `${index + 1}. "${title}" by ${channel}${tags}`;
    });

    return formatted.join("\n");
}

export async function roaster(user_videos: any) {
    const formattedVideos = formatVideosForPrompt(user_videos);
    const USER_PROMPT = `Here are my liked YouTube videos:\n${formattedVideos}`;

    const response = await client.responses.create({
        model: "gpt-4.1-mini",
        input: [
            {role: "system", content: SYSTEM_PROMPT},
            {role: "user", content: USER_PROMPT}
        ],
        instructions: "Be Brutally Honest."
    });

    console.log("Response: ", response.output[0]);
    return response.output[0];
}
