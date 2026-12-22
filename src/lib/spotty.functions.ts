import { createServerFn } from "@tanstack/react-start";
import { spottyInputSchema } from "./spotty";
import { generateSpottyPicks } from "./spotty.server";

export const getSpottyPicks = createServerFn({ method: "POST" })
  .inputValidator((data) => spottyInputSchema.parse(data))
  .handler(async ({ data }) => generateSpottyPicks(data));
