import { Pinecone } from "@pinecone-database/pinecone";
import OpenAI from "openai";

// Reference: javascript_openai blueprint
// This is using OpenAI's API, which points to OpenAI's API servers and requires your own API key.
let openai: OpenAI | null = null;
let pinecone: Pinecone | null = null;

/**
 * Initialize OpenAI client (lazy initialization)
 */
function getOpenAIClient() {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is required");
    }
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

/**
 * Initialize Pinecone client (lazy initialization)
 */
function getPineconeClient() {
  if (!pinecone) {
    if (!process.env.PINECONE_API_KEY) {
      throw new Error("PINECONE_API_KEY environment variable is required");
    }
    pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY
    });
  }
  return pinecone;
}

/**
 * Generate embeddings using OpenAI text-embedding-3-small
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const client = getOpenAIClient();
    const response = await client.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
      encoding_format: "float"
    });

    return response.data[0].embedding;
  } catch (error: any) {
    console.error("Error generating embedding:", error);
    throw new Error(`Failed to generate embedding: ${error.message}`);
  }
}

/**
 * Upsert vectors to Pinecone with museum namespace isolation
 */
export async function upsertVectors(
  museumId: number,
  vectors: Array<{
    id: string;
    values: number[];
    metadata: Record<string, any>;
  }>
) {
  try {
    const pc = getPineconeClient();
    const index = pc.index(process.env.PINECONE_INDEX_NAME || "museummind");
    
    // Use museum ID as namespace for complete data isolation
    const namespace = `museum-${museumId}`;

    await index.namespace(namespace).upsert(vectors);

    return { success: true, count: vectors.length };
  } catch (error: any) {
    console.error("Error upserting vectors:", error);
    throw new Error(`Failed to upsert vectors: ${error.message}`);
  }
}

/**
 * Search vectors in Pinecone with cosine similarity
 */
export async function searchVectors(
  museumId: number,
  queryEmbedding: number[],
  topK: number = 5,
  filter?: Record<string, any>
) {
  try {
    const pc = getPineconeClient();
    const index = pc.index(process.env.PINECONE_INDEX_NAME || "museummind");
    
    // Use museum ID as namespace for complete data isolation
    const namespace = `museum-${museumId}`;

    const results = await index.namespace(namespace).query({
      vector: queryEmbedding,
      topK,
      filter,
      includeMetadata: true,
      includeValues: false
    });

    return results.matches || [];
  } catch (error: any) {
    console.error("Error searching vectors:", error);
    throw new Error(`Failed to search vectors: ${error.message}`);
  }
}

/**
 * Delete vectors from Pinecone
 */
export async function deleteVectors(
  museumId: number,
  ids: string[]
) {
  try {
    const pc = getPineconeClient();
    const index = pc.index(process.env.PINECONE_INDEX_NAME || "museummind");
    
    const namespace = `museum-${museumId}`;

    await index.namespace(namespace).deleteMany(ids);

    return { success: true, count: ids.length };
  } catch (error: any) {
    console.error("Error deleting vectors:", error);
    throw new Error(`Failed to delete vectors: ${error.message}`);
  }
}

/**
 * Delete all vectors for a museum namespace (use with caution!)
 */
export async function deleteNamespace(museumId: number) {
  try {
    const pc = getPineconeClient();
    const index = pc.index(process.env.PINECONE_INDEX_NAME || "museummind");
    
    const namespace = `museum-${museumId}`;

    await index.namespace(namespace).deleteAll();

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting namespace:", error);
    throw new Error(`Failed to delete namespace: ${error.message}`);
  }
}
