import dotenv from "dotenv";
dotenv.config();

import OpenAI from "openai";
import { SYSTEM_PROMPT } from "./prompt";

const client = new OpenAI();

export async function roaster(user_videos: any) {
    const USER_PROMPT = `This is my all liked videos: ${user_videos}`;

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
