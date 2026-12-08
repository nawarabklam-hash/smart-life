import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Language-aware Link, redirect and router: they keep the current /ar or /en prefix. */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
