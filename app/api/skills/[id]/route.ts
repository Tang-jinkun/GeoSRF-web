import { NextResponse } from "next/server"
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3"
import type { SkillPackage } from "@/components/skill/types"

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
    const pkg = (await req.json()) as SkillPackage
    const key = `skills/${id}.json`
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: JSON.stringify(pkg),
        ContentType: "application/json",
      })
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(`[skills PUT ${id}]`, err)
    return NextResponse.json({ error: "Failed to save skill" }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: BUCKET, Key: `skills/${id}.json` })
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(`[skills DELETE ${id}]`, err)
    return NextResponse.json({ error: "Failed to delete skill" }, { status: 500 })
  }
}
