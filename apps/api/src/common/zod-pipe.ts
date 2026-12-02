import { AuthErrorCode } from "@flashcard/shared";
import { BadRequestException, type PipeTransform } from "@nestjs/common";
import { z } from "zod";

/** Validates and parses a request part with a shared zod schema: `@Body(new ZodPipe(schema))`. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        code: AuthErrorCode.InvalidInput,
        issues: z.flattenError(result.error).fieldErrors,
      });
    }
    return result.data;
  }
}
