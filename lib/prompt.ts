// Preservation-first prompt for real AI providers (Spec §2.3, §4).
import type { ColourPalette } from "./types";

export function buildPreservationPrompt(opts: {
  styleCategory: string;
  palette: ColourPalette;
  coating: string;
  finish: string;
  customInstructions?: string;
}): string {
  const { styleCategory, palette, coating, finish, customInstructions } = opts;
  return [
    "Redesign ONLY the paint and coating finishes of this building photograph.",
    "Preserve exactly: building shape, number of floors, windows, doors, roof structure, balconies, columns, major architectural features and surrounding site context. Do not invent a different property.",
    `Design direction: ${styleCategory}.`,
    `Colour palette — main walls ${palette.main}, secondary ${palette.secondary}, architectural accents ${palette.accent}, trim ${palette.trim}, plinth ${palette.plinth}.`,
    `Coating: ${coating}. Finish: ${finish}.`,
    customInstructions ? `Client instruction: ${customInstructions}` : "",
    "Photorealistic architectural visualisation, daylight, same camera angle and framing as the source.",
  ]
    .filter(Boolean)
    .join(" ");
}
