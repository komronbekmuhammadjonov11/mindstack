import { z } from "zod";
import { Rating } from "./rating.js";

export const ratingSchema = z.enum(Rating);
