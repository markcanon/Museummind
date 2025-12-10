import OpenAI from "openai";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface TranscriptionResult {
  transcript: string;
  duration?: number;
  language?: string;
}

export async function transcribeAudio(audioBuffer: Buffer, fileName: string): Promise<TranscriptionResult> {
  const tempDir = path.join(os.tmpdir(), "museum-mind-transcription");
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const tempFilePath = path.join(tempDir, `${Date.now()}_${fileName}`);
  
  try {
    fs.writeFileSync(tempFilePath, audioBuffer);

    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(tempFilePath),
      model: "whisper-1",
      response_format: "verbose_json",
    });

    return {
      transcript: transcription.text,
      duration: transcription.duration,
      language: transcription.language,
    };
  } finally {
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  }
}

export async function transcribeFromUrl(audioUrl: string): Promise<TranscriptionResult> {
  if (audioUrl.startsWith("data:")) {
    const matches = audioUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      throw new Error("Invalid data URL format");
    }
    const buffer = Buffer.from(matches[2], "base64");
    const extension = matches[1].includes("video") ? "webm" : "mp3";
    return transcribeAudio(buffer, `recording.${extension}`);
  }

  const response = await fetch(audioUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch audio: ${response.status}`);
  }
  
  const buffer = await response.arrayBuffer();
  const fileName = audioUrl.split("/").pop() || "recording.webm";
  return transcribeAudio(Buffer.from(buffer), fileName);
}

export async function extractContentFromTranscript(transcript: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are an expert at extracting meaningful content from museum expert interviews. 
Your task is to analyze the transcript and extract key information that would be valuable for generating Q&A content for museum visitors.

Focus on:
1. Historical facts and dates mentioned
2. Artistic techniques and processes described
3. Cultural context and significance
4. Conservation details and insights
5. Personal anecdotes and stories
6. Expert opinions and interpretations

Format your output as clean, organized text that can be used to generate educational Q&A content.`
      },
      {
        role: "user",
        content: `Please extract the key content from this interview transcript:\n\n${transcript}`
      }
    ],
    max_tokens: 4000,
    temperature: 0.3
  });

  return response.choices[0]?.message?.content || transcript;
}
