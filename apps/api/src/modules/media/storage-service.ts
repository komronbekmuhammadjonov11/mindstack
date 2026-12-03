import {
  CopyObjectCommand,
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { MediaErrorCode } from "@flashcard/shared";
import {
  Inject,
  Injectable,
  Logger,
  type OnModuleInit,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENV } from "../../config/config-module.js";
import type { Env } from "../../config/env.js";

const UPLOAD_URL_TTL_SECONDS = 10 * 60;
const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;

/**
 * S3-compatible object storage (MinIO locally, Cloudflare R2 in production). The browser uploads and
 * downloads files directly with short-lived signed URLs, so image bytes never pass through the API.
 * Production buckets need a CORS rule allowing PUT and GET from the app's origin.
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket: string | null;

  constructor(@Inject(ENV) private readonly env: Env) {
    this.bucket = env.S3_BUCKET ?? null;
    this.client = this.bucket
      ? new S3Client({
          region: env.S3_REGION,
          ...(env.S3_ENDPOINT && { endpoint: env.S3_ENDPOINT, forcePathStyle: true }),
          // By default the SDK puts a CRC32 of the (empty) request body into signed upload URLs, so
          // the browser's real upload fails the check. Checksums only where S3 requires them.
          requestChecksumCalculation: "WHEN_REQUIRED",
          responseChecksumValidation: "WHEN_REQUIRED",
          ...(env.S3_ACCESS_KEY &&
            env.S3_SECRET_KEY && {
              credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
            }),
        })
      : null;
  }

  /** In development, create the MinIO bucket on first start so there is nothing to set up by hand. */
  async onModuleInit() {
    if (!this.client || !this.bucket || this.env.NODE_ENV !== "development") return;
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`Created bucket ${this.bucket}`);
      } catch (error) {
        this.logger.warn(`Image storage is unavailable: ${String(error)}`);
      }
    }
  }

  /** Files are kept per user, so nobody can overwrite or read another user's images by hash. */
  key(userId: string, mediaId: string): string {
    return `users/${userId}/media/${mediaId}`;
  }

  async exists(key: string): Promise<boolean> {
    const { client, bucket } = this.configured();
    try {
      await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return true;
    } catch (error) {
      if ((error as { name?: string }).name === "NotFound") return false;
      throw error;
    }
  }

  uploadUrl(key: string, mime: string, size: number): Promise<string> {
    const { client, bucket } = this.configured();
    return getSignedUrl(
      client,
      new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: mime, ContentLength: size }),
      { expiresIn: UPLOAD_URL_TTL_SECONDS },
    );
  }

  downloadUrl(key: string): Promise<string> {
    const { client, bucket } = this.configured();
    return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
      expiresIn: DOWNLOAD_URL_TTL_SECONDS,
    });
  }

  /** Deletes the given files; S3 accepts up to 1000 keys per request. Does nothing without storage. */
  async deleteFiles(keys: readonly string[]): Promise<void> {
    if (!this.client || !this.bucket) return;
    for (let index = 0; index < keys.length; index += 1000) {
      const objects = keys.slice(index, index + 1000).map((key) => ({ Key: key }));
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: { Objects: objects, Quiet: true },
        }),
      );
    }
  }

  /** Whether files can be stored at all. */
  get enabled(): boolean {
    return this.client !== null && this.bucket !== null;
  }

  /** Copies a stored file. False when the source does not exist. */
  async copy(from: string, to: string): Promise<boolean> {
    const { client, bucket } = this.configured();
    try {
      await client.send(
        new CopyObjectCommand({ Bucket: bucket, CopySource: `${bucket}/${from}`, Key: to }),
      );
      return true;
    } catch (error) {
      if ((error as { name?: string }).name === "NoSuchKey") return false;
      throw error;
    }
  }

  /** Deletes all of a user's files, for account deletion. Does nothing without storage. */
  deleteUserFiles(userId: string): Promise<void> {
    return this.deletePrefix(`users/${userId}/`);
  }

  /** Deletes every file whose key starts with the prefix. Does nothing without storage. */
  async deletePrefix(prefix: string): Promise<void> {
    if (!this.client || !this.bucket) return;
    let token: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix, ContinuationToken: token }),
      );
      const objects = (page.Contents ?? []).flatMap((object) =>
        object.Key ? [{ Key: object.Key }] : [],
      );
      if (objects.length > 0) {
        await this.client.send(
          new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: objects } }),
        );
      }
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
  }

  private configured(): { client: S3Client; bucket: string } {
    if (!this.client || !this.bucket) {
      throw new ServiceUnavailableException({ code: MediaErrorCode.NotConfigured });
    }
    return { client: this.client, bucket: this.bucket };
  }
}
