import { v7 as uuidv7 } from "uuid";

/** A time-ordered ID. Generated on the client, so it works offline too. */
export function newId(): string {
  return uuidv7();
}
