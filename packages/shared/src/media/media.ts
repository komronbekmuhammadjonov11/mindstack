/**
 * An image used in notes. The ID is the SHA-256 of the file, so the same file is stored once
 * however many notes use it, and every device agrees on its name.
 */
export interface MediaRecord {
  id: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}
