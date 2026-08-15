"use client";

import { createTRPCReact } from "@trpc/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/server/routers/_app";

export const trpc = createTRPCReact<AppRouter>();

/** Inferred output types for every procedure, e.g. RouterOutputs["members"]["search"]. */
export type RouterOutputs = inferRouterOutputs<AppRouter>;
