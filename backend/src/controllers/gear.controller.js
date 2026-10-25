import * as gear from '../services/gear.service.js';

export const get = async (req, res) => res.json(await gear.getGear(req.user.id));
export const update = async (req, res) => res.json(await gear.setGear(req.user.id, req.body));
