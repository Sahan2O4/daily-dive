import * as gear from '../repositories/gear.repo.js';
import * as badges from '../repositories/badge.repo.js';
import { RODS, ENVIRONMENTS } from '../../../shared/gameData.js';
import { AppError } from '../utils/AppError.js';

export async function getGear(userId) {
  const owned = new Set(await badges.listIds(userId));
  const g = await gear.get(userId);
  if (!g) throw new AppError(401, 'Please log in again.');
  return {
    rodId: g.rod_id,
    envId: g.env_id,
    rods: RODS.map((r) => ({ id: r.id, unlocked: !r.badge || owned.has(r.badge) }))
  };
}

export async function setGear(userId, { rodId, envId }) {
  if (envId && !ENVIRONMENTS.includes(envId)) throw new AppError(400, 'Unknown fishing spot.');
  if (rodId) {
    const rod = RODS.find((r) => r.id === rodId);
    if (!rod) throw new AppError(400, 'Unknown rod.');
    const owned = await badges.listIds(userId);
    if (rod.badge && !owned.includes(rod.badge)) throw new AppError(403, 'Earn the matching badge to use this rod.');
  }
  await gear.update(userId, { rodId, envId });
  return getGear(userId);
}
