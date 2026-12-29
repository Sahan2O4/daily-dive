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
  const imageUrl = String(json.question ?? json.image ?? '');
  return {
    externalId: imageUrl.split('/').pop().slice(0, 64),
    imageUrl,
    solution: Number(json.fish ?? json.solution)
  };
}

export async function fetchPuzzle(day, idx) {
  if (config.fishApi.mock || !config.fishApi.url) return mockPuzzle(day, idx);
  for (let attempt = 0; attempt < 5; attempt++) {
    const puzzle = await requestOnce();
    if (puzzle.solution >= 1) return puzzle;      // the API sometimes returns a picture with no fish: ask again
  }
  throw new AppError(502, 'The Fish Game API only returned puzzles with no fish.');
}

// The API is another computer on the internet, so its answer is checked before we store it.
async function requestOnce() {
  const url = new URL(config.fishApi.url);
  url.searchParams.set('out', 'json');
  let json;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error('status ' + res.status);
    json = await res.json();
  } catch (err) {
    console.error('[fish api]', err.message);
    throw new AppError(502, 'The Fish Game API did not respond.');
  }
  const puzzle = toPuzzle(json || {});
  if (!/^https?:\/\/[^\s"'<>]{1,500}$/.test(puzzle.imageUrl) || !Number.isInteger(puzzle.solution) || puzzle.solution < 0 || puzzle.solution > 30) {
    throw new AppError(502, 'The Fish Game API returned an unexpected response.');
  }
  return puzzle;
}
