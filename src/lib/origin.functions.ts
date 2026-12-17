import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { safeReturnOrigin } from "./security-guards";

/** Absolute, app-owned origin for social preview images; forwarded hosts are never trusted blindly. */
export const getRequestOrigin = createServerFn({ method: "GET" }).handler(() => {
  const req = getRequest();
  const url = new URL(req.url);
  const sandboxHost = url.hostname === "localhost" ? req.headers.get("x-forwarded-host") : null;
  return safeReturnOrigin(sandboxHost ? `https://${sandboxHost}` : url.origin);
});
