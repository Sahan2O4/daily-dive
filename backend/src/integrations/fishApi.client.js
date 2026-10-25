// The ONLY file that talks to the external Marc Conrad Fish Game API.
// Everything else asks this module for a puzzle, so swapping the API
// (or its JSON format) touches one file. This is the interoperability layer.
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function mockPuzzle(day, idx) {
  let h = 2166136261;
  for (const c of `${day}#${idx}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return { externalId: `mock-${day}-${idx}`, imageUrl: null, solution: 4 + ((h >>> 0) % 6) };
}

// Map the external API's response shape to our own puzzle shape.
// Real response looks like: { "question": "<image url>", "fish": 5, "chest": 7 }
// - question: the puzzle image to show the player
// - fish:     how many fish are hidden in the image -- this is OUR solution
//             (the player's job is to find/catch this many fish)
// - chest:    a count for a different game variant the same API also serves;
//             Daily Dive doesn't use it
function toPuzzle(json) {
  const imageUrl = json.question ?? json.image ?? null;
  return {
    externalId: imageUrl ? imageUrl.split('/').pop() : '',
    imageUrl,
    solution: Number(json.fish ?? json.solution)
  };
}

export async function fetchPuzzle(day, idx) {
  if (config.fishApi.mock || !config.fishApi.url) return mockPuzzle(day, idx);
  const url = new URL(config.fishApi.url);
  url.searchParams.set('out', 'json');
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new AppError(502, 'The Fish Game API did not respond.');
  const puzzle = toPuzzle(await res.json());
  if (!puzzle.imageUrl || Number.isNaN(puzzle.solution)) {
    throw new AppError(502, 'The Fish Game API returned an unexpected response.');
  }
  return puzzle;
}
