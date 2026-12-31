// Everyone who turns up at the loch, in the order the bonspiel meets them.
// taste.guards: how much a skip trusts a guard; hits / draws: a lean towards either; shake: how unsteady the hand is;
// lead: how often they open an end with a guard.

import { LAMPLIGHTERS } from './lamplighters.js';
import { KETTLE_ROW } from './kettle-row.js';
import { PEATCUTTERS } from './peatcutters.js';
import { HERONRY } from './heronry.js';
import { SMITHY_LANE } from './smithy-lane.js';
import { LAST_FERRY } from './last-ferry.js';

export const HOME = LAMPLIGHTERS;
export const RIVALS = [KETTLE_ROW, PEATCUTTERS, HERONRY, SMITHY_LANE, LAST_FERRY];

export const rivalById = (id) => RIVALS.find((r) => r.id === id) ?? RIVALS[0];
