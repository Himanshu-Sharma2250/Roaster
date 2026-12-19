import dotenv from "dotenv";
dotenv.config();

import OpenAI from "openai";

const openai = new OpenAI();

const ROAST_TTS_INSTRUCTIONS =
  "Tone: Sarcastic, disinterested, and melancholic, with a hint of passive-aggressiveness.\n\nEmotion: Apathy mixed with reluctant engagement.\n\nDelivery: Monotone with occasional sighs, drawn-out words, and subtle disdain, evoking a classic emo teenager attitude.";

const MAX_TTS_INPUT_LENGTH = 4096;

export async function textToSpeech(input: string): Promise<Buffer> {
  const sanitizedInput = input.trim().slice(0, MAX_TTS_INPUT_LENGTH);

  const response = await openai.audio.speech.create({
    model: "gpt-4o-mini-tts",
    voice: "marin",
    input: sanitizedInput,
    instructions: ROAST_TTS_INSTRUCTIONS,
    response_format: "mp3",
  });

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
