import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchAllStories, fetchStoryById } from "./stories.server";

export const listStoriesFn = createServerFn({ method: "GET" }).handler(async () => {
  return fetchAllStories();
});

export const getStoryFn = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ id: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data }) => {
    return fetchStoryById(data.id);
  });
