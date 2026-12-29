import type { ReactNode } from "react";
import { home } from "./home";
import { kitchen } from "./kitchen";
import type { Paint } from "./palette";
import { paper } from "./paper";
import { things } from "./things";

export type Shapes = Record<string, (p: Paint) => ReactNode>;

export const shapes: Shapes = { ...kitchen, ...home, ...paper, ...things };
