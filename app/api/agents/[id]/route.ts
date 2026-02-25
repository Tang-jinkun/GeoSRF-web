import { NextResponse } from "next/server"
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3"
import type { Agent } from "@/components/agent/types"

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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const get = await s3.send(
      new GetObjectCommand({ Bucket: BUCKET, Key: `agents/${id}.json` })
    )
    const body = await get.Body?.transformToString("utf-8")
    if (!body) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json(JSON.parse(body) as Agent)
  } catch (err: any) {
    if (err?.name === "NoSuchKey") {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    console.error(`[agents GET ${id}]`, err)
    return NextResponse.json({ error: "Failed to fetch agent" }, { status: 500 })
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const agent = (await req.json()) as Agent
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: `agents/${id}.json`,
        Body: JSON.stringify(agent),
        ContentType: "application/json",
      })
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(`[agents PUT ${id}]`, err)
    return NextResponse.json({ error: "Failed to save agent" }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: BUCKET, Key: `agents/${id}.json` })
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(`[agents DELETE ${id}]`, err)
    return NextResponse.json({ error: "Failed to delete agent" }, { status: 500 })
  }
}
