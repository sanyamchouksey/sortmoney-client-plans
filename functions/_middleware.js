// Every request to the site passes through the password gate first (the logic is in server/access.js).
import { gate } from '../server/access.js';

export const onRequest = gate;
