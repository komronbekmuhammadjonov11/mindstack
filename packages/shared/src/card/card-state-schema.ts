import { z } from "zod";
import { CardState } from "./card-state.js";

export const cardStateSchema = z.enum(CardState);
