import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { storage } from "../storage";

interface RenderSegment {
  imageUrl: string;
  audioUrl: string | null;
  duration: number;
}

interface RenderProgress {
  stage: "preparing" | "downloading" | "rendering" | "finalizing" | "complete" | "error";
  progress: number;
  message: string;
}

type ProgressCallback = (progress: RenderProgress) => void;

export class VideoRenderer {
  private tempDir: string;
  private ffmpegPath: string = "ffmpeg";

  constructor() {
    this.tempDir = path.join(os.tmpdir(), "museum-mind-video-render");
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  private async downloadFile(url: string, destPath: string): Promise<void> {
    if (url.startsWith("data:")) {
      const base64Data = url.split(",")[1];
      if (base64Data) {
        const buffer = Buffer.from(base64Data, "base64");
        fs.writeFileSync(destPath, buffer);
        return;
      }
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download: ${url}`);
    }
    const buffer = await response.arrayBuffer();
    fs.writeFileSync(destPath, Buffer.from(buffer));
  }

  private async createSilentAudio(duration: number, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const durationSeconds = duration / 1000;
      const args = [
        "-f", "lavfi",
        "-i", `anullsrc=r=44100:cl=stereo`,
        "-t", durationSeconds.toString(),
        "-c:a", "aac",
        "-b:a", "128k",
        "-y",
        outputPath
      ];

      const ffmpeg = spawn(this.ffmpegPath, args);
      let stderr = "";
      
      ffmpeg.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg silent audio failed: ${stderr}`));
        }
      });

      ffmpeg.on("error", reject);
    });
  }

  private async createSegmentVideo(
    imagePath: string,
    audioPath: string,
    duration: number,
    outputPath: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const durationSeconds = duration / 1000;
      
      const args = [
        "-loop", "1",
        "-i", imagePath,
        "-i", audioPath,
        "-c:v", "libx264",
        "-tune", "stillimage",
        "-c:a", "aac",
        "-b:a", "192k",
        "-pix_fmt", "yuv420p",
        "-shortest",
        "-t", durationSeconds.toString(),
        "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black",
        "-y",
        outputPath
      ];

      const ffmpeg = spawn(this.ffmpegPath, args);
      let stderr = "";
      
      ffmpeg.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg segment failed: ${stderr}`));
        }
      });

      ffmpeg.on("error", reject);
    });
  }

  private async concatenateVideos(segmentPaths: string[], outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const listPath = path.join(this.tempDir, `concat_${Date.now()}.txt`);
      const fileList = segmentPaths.map(p => `file '${p}'`).join("\n");
      fs.writeFileSync(listPath, fileList);

      const args = [
        "-f", "concat",
        "-safe", "0",
        "-i", listPath,
        "-c", "copy",
        "-y",
        outputPath
      ];

      const ffmpeg = spawn(this.ffmpegPath, args);
      let stderr = "";
      
      ffmpeg.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      ffmpeg.on("close", (code) => {
        fs.unlinkSync(listPath);
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg concat failed: ${stderr}`));
        }
      });

      ffmpeg.on("error", reject);
    });
  }

  async renderVideo(
    mp4ProjectId: number,
    museumId: number,
    segments: RenderSegment[],
    onProgress?: ProgressCallback
  ): Promise<{ videoBuffer: Buffer; duration: number; fileSize: number }> {
    const projectDir = path.join(this.tempDir, `project_${mp4ProjectId}_${Date.now()}`);
    fs.mkdirSync(projectDir, { recursive: true });

    try {
      onProgress?.({ stage: "preparing", progress: 0, message: "Preparing render environment..." });

      const segmentVideoPaths: string[] = [];
      let totalDuration = 0;

      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        const segmentProgress = Math.round((i / segments.length) * 50);
        
        onProgress?.({ 
          stage: "downloading", 
          progress: segmentProgress, 
          message: `Processing segment ${i + 1} of ${segments.length}...` 
        });

        const imagePath = path.join(projectDir, `image_${i}.jpg`);
        const audioPath = path.join(projectDir, `audio_${i}.aac`);
        const segmentPath = path.join(projectDir, `segment_${i}.mp4`);

        await this.downloadFile(segment.imageUrl, imagePath);

        if (segment.audioUrl) {
          await this.downloadFile(segment.audioUrl, audioPath);
        } else {
          await this.createSilentAudio(segment.duration, audioPath);
        }

        onProgress?.({ 
          stage: "rendering", 
          progress: 50 + Math.round((i / segments.length) * 40), 
          message: `Rendering segment ${i + 1} of ${segments.length}...` 
        });

        await this.createSegmentVideo(imagePath, audioPath, segment.duration, segmentPath);
        segmentVideoPaths.push(segmentPath);
        totalDuration += segment.duration;
      }

      onProgress?.({ stage: "finalizing", progress: 90, message: "Combining video segments..." });

      const outputPath = path.join(projectDir, "final_output.mp4");
      
      if (segmentVideoPaths.length === 1) {
        fs.copyFileSync(segmentVideoPaths[0], outputPath);
      } else {
        await this.concatenateVideos(segmentVideoPaths, outputPath);
      }

      onProgress?.({ stage: "finalizing", progress: 95, message: "Reading final video..." });

      const videoBuffer = fs.readFileSync(outputPath);
      const fileSize = videoBuffer.length;

      onProgress?.({ stage: "complete", progress: 100, message: "Video rendering complete!" });

      return {
        videoBuffer,
        duration: totalDuration,
        fileSize
      };
    } finally {
      fs.rmSync(projectDir, { recursive: true, force: true });
    }
  }

  async getAudioDuration(audioPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      const args = [
        "-i", audioPath,
        "-show_entries", "format=duration",
        "-v", "quiet",
        "-of", "csv=p=0"
      ];

      const ffprobe = spawn("ffprobe", args);
      let stdout = "";
      let stderr = "";
      
      ffprobe.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      ffprobe.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      ffprobe.on("close", (code) => {
        if (code === 0) {
          const duration = parseFloat(stdout.trim()) * 1000;
          resolve(isNaN(duration) ? 5000 : duration);
        } else {
          resolve(5000);
        }
      });

      ffprobe.on("error", () => {
        resolve(5000);
      });
    });
  }
}

export const videoRenderer = new VideoRenderer();
