import * as auth from '../services/auth.service.js';

export const register = async (req, res) => res.status(201).json(await auth.register(req.body.username.trim(), req.body.password));
export const login = async (req, res) => res.json(await auth.login(req.body.username.trim(), req.body.password));
