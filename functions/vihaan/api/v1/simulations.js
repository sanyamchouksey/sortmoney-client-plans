// /vihaan/api/v1/simulations: the Vihaan plan's portfolio simulations (the logic is in server/vihaan/).
import { simulationsApi } from '../../../../server/vihaan/api.js';

export const onRequest = ({ request, env }) => simulationsApi.fetch(request, env);
