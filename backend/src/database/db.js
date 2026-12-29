import mysql from 'mysql2/promise';
import { config } from '../config/env.js';

// One shared connection pool. Only the repositories import this.
// stringifyObjects: an object sent where text is expected can never turn into SQL.
export const pool = mysql.createPool({ ...config.db, connectionLimit: 10, dateStrings: true, stringifyObjects: true });

/** True when an INSERT broke a UNIQUE rule (two identical requests at the same moment). */
export const isDuplicate = (err) => err.code === 'ER_DUP_ENTRY';
