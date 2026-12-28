import type { z } from 'zod';
import { ambitionsFileSchema } from './ambitions';
import { backgroundsFileSchema, portraitsFileSchema } from './backgrounds';
import { boardingRulesSchema } from './boarding';
import { chartFileSchema } from './chart';
import { climateFileSchema } from './climate';
import { ammoFileSchema, weaponsFileSchema } from './combat';
import { contractsFileSchema } from './contracts';
import { crewFileSchema } from './crew';
import { cosmeticsFileSchema } from './cosmetics';
import { itemsFileSchema, recipesFileSchema, stationsFileSchema } from './crafting';
import { districtsFileSchema, kitFileSchema } from './districts';
import { curioSetsFileSchema, curiosFileSchema, discoveriesFileSchema } from './discoveries';
import { endingsFileSchema } from './endings';
import { eventsFileSchema } from './events';
import { oddityFileSchema } from './oddities';
import { factionsFileSchema } from './factions';
import { feudsFileSchema } from './feuds';
import { fencesFileSchema } from './fences';
import { pokerFileSchema } from './poker';
import { gunsFileSchema } from './guns';
import { cachesFileSchema, cluesFileSchema, legendsFileSchema } from './legends';
import { flowsFileSchema } from './flows';
import { goodsFileSchema } from './goods';
import { harborsFileSchema } from './harbors';
import { iceFileSchema } from './ice';
import { winterFileSchema } from './winter';
import { coldFileSchema } from './cold';
import { locksFileSchema, lootTablesFileSchema } from './heist';
import { islandsFileSchema } from './islands';
import { cavesFileSchema } from './caves';
import { islandTiersFileSchema } from './island_tiers';
import {
  crimesFileSchema,
  fameTiersFileSchema,
  lawActorsFileSchema,
  regionsFileSchema,
  wantedTiersFileSchema,
} from './law';
import { jailFileSchema } from './jail';
import { jobsFileSchema } from './jobs';
import { lighthousesFileSchema } from './lighthouses';
import { lightStationsFileSchema } from './light_stations';
import { marketsFileSchema } from './markets';
import { newspapersFileSchema } from './newspapers';
import { npcTypesFileSchema } from './npc_types';
import { poisFileSchema } from './pois';
import { portsFileSchema } from './ports';
import { rivalTemplatesSchema } from './rivals';
import { routesFileSchema } from './routes';
import { rumorsFileSchema } from './rumors';
import { salvageFileSchema } from './salvage';
import { shipsFileSchema } from './ships';
import { sitesFileSchema } from './sites';
import { smugglersFileSchema } from './smuggler';
import { nightSchoonerSchema } from './night-schooner';
import { storesFileSchema } from './stores';
import { startersFileSchema, structuresFileSchema } from './structures';
import { toolsFileSchema } from './tools';
import { upgradesFileSchema } from './upgrades';
import { wildlifeFileSchema } from './wildlife';
import { wreckingFileSchema } from './wrecking';
import { zonesFileSchema } from './zones';

/** Every data/*.json file and the schema that validates it. */
export const dataFileSchemas: Readonly<Record<string, z.ZodType>> = {
  'ambitions.json': ambitionsFileSchema,
  'ammo.json': ammoFileSchema,
  'backgrounds.json': backgroundsFileSchema,
  'boarding.json': boardingRulesSchema,
  'chart.json': chartFileSchema,
  'chart-coast.json': chartFileSchema,
  'climate.json': climateFileSchema,
  'contracts.json': contractsFileSchema,
  'crew.json': crewFileSchema,
  'crimes.json': crimesFileSchema,
  'districts.json': districtsFileSchema,
  'endings.json': endingsFileSchema,
  'events.json': eventsFileSchema,
  'discoveries.json': discoveriesFileSchema,
  'curios.json': curiosFileSchema,
  'curio_sets.json': curioSetsFileSchema,
  'factions.json': factionsFileSchema,
  'feuds.json': feudsFileSchema,
  'rival_templates.json': rivalTemplatesSchema,
  'fame_tiers.json': fameTiersFileSchema,
  'flows.json': flowsFileSchema,
  'goods.json': goodsFileSchema,
  'harbors.json': harborsFileSchema,
  'ice.json': iceFileSchema,
  'winter.json': winterFileSchema,
  'cold.json': coldFileSchema,
  'islands.json': islandsFileSchema,
  'caves.json': cavesFileSchema,
  'legends.json': legendsFileSchema,
  'oddities.json': oddityFileSchema,
  'clues.json': cluesFileSchema,
  'caches.json': cachesFileSchema,
  'island_tiers.json': islandTiersFileSchema,
  'items.json': itemsFileSchema,
  'jail.json': jailFileSchema,
  'kit.json': kitFileSchema,
  'law_actors.json': lawActorsFileSchema,
  'lighthouses.json': lighthousesFileSchema,
  'light_stations.json': lightStationsFileSchema,
  'locks.json': locksFileSchema,
  'loot_tables.json': lootTablesFileSchema,
  'markets.json': marketsFileSchema,
  'newspapers.json': newspapersFileSchema,
  'npc_types.json': npcTypesFileSchema,
  'pois.json': poisFileSchema,
  'poker.json': pokerFileSchema,
  'jobs.json': jobsFileSchema,
  'portraits.json': portraitsFileSchema,
  'ports.json': portsFileSchema,
  'recipes.json': recipesFileSchema,
  'regions.json': regionsFileSchema,
  'routes.json': routesFileSchema,
  'rumors.json': rumorsFileSchema,
  'salvage.json': salvageFileSchema,
  'ships.json': shipsFileSchema,
  'sites.json': sitesFileSchema,
  'smuggler.json': smugglersFileSchema,
  'night_schooner.json': nightSchoonerSchema,
  'fences.json': fencesFileSchema,
  'guns.json': gunsFileSchema,
  'starters.json': startersFileSchema,
  'stations.json': stationsFileSchema,
  'stores.json': storesFileSchema,
  'structures.json': structuresFileSchema,
  'tools.json': toolsFileSchema,
  'upgrades.json': upgradesFileSchema,
  'cosmetics.json': cosmeticsFileSchema,
  'wanted_tiers.json': wantedTiersFileSchema,
  'weapons.json': weaponsFileSchema,
  'wildlife.json': wildlifeFileSchema,
  'wrecking.json': wreckingFileSchema,
  'zones.json': zonesFileSchema,
};
