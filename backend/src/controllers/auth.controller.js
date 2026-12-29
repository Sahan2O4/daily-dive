import { config } from '../config/env.js';
import * as auth from '../services/auth.service.js';

export const register = async (req, res) => res.status(201).json(await auth.register(req.body.username.trim(), req.body.password));
export const login = async (req, res) => res.json(await auth.login(req.body.username.trim(), req.body.password));

export const googleConfig = (req, res) => res.json({ clientId: config.googleClientId || null });
export const google = async (req, res) => res.json(await auth.googleLogin(req.body.credential));
export const googleRegister = async (req, res) => res.status(201).json(await auth.googleRegister(req.body.credential, req.body.username.trim()));
