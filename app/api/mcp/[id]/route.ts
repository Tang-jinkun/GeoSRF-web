import { NextResponse } from "next/server"
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3"
import type { McpTool } from "@/components/mcp/types"

const s3 = new S3Client({
  endpoint: process.env.MINIO_ENDPOINT ?? "http://localhost:9000",
  region: process.env.MINIO_REGION ?? "us-east-1",
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY ?? "minioadmin",
    secretAccessKey: process.env.MINIO_SECRET_KEY ?? "minioadmin",
  },
  forcePathStyle: true,
})

const BUCKET = process.env.MINIO_BUCKET ?? "geosrf-assets"

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const tool = (await req.json()) as McpTool
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: `mcp/${id}.json`,
        Body: JSON.stringify(tool),
        ContentType: "application/json",
      })
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(`[mcp PUT ${id}]`, err)
    return NextResponse.json({ error: "Failed to save MCP tool" }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: BUCKET, Key: `mcp/${id}.json` })
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(`[mcp DELETE ${id}]`, err)
    return NextResponse.json({ error: "Failed to delete MCP tool" }, { status: 500 })
  }
}
