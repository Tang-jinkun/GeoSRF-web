import { NextResponse } from "next/server"
import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
} from "@aws-sdk/client-s3"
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
const PREFIX = "skills/"

export async function GET() {
  try {
    const list = await s3.send(
      new ListObjectsV2Command({ Bucket: BUCKET, Prefix: PREFIX })
    )

    const objects = (list.Contents ?? []).filter((o) =>
      o.Key?.endsWith(".json")
    )

    const packages: SkillPackage[] = []
    for (const obj of objects) {
      if (!obj.Key) continue
      try {
        const get = await s3.send(
          new GetObjectCommand({ Bucket: BUCKET, Key: obj.Key })
        )
        const body = await get.Body?.transformToString("utf-8")
        if (body) {
          packages.push(JSON.parse(body) as SkillPackage)
        }
      } catch {
        // skip malformed objects
      }
    }

    packages.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )

    return NextResponse.json(packages)
  } catch (err) {
    console.error("[skills GET]", err)
    return NextResponse.json(
      { error: "Failed to list skills" },
      { status: 500 }
    )
  }
}
