import { createServerFn } from "@tanstack/react-start";
import { moodInputSchema } from "./spotty";
import { generateSpottyPicks } from "./spotty.server";

export const getSpottyPicks = createServerFn({ method: "POST" })
  .inputValidator((data) => moodInputSchema.parse(data))
  .handler(async ({ data }) => generateSpottyPicks(data.mood));
