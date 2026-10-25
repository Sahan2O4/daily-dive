import mysql from 'mysql2/promise';
import { config } from '../config/env.js';

// One shared connection pool. Only the repositories import this.
export const pool = mysql.createPool({ ...config.db, connectionLimit: 10, dateStrings: true });
