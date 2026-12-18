import {
  Difficulty,
  GameMapSize,
  GameMapType,
  GameMode,
  GameType,
} from "@openfront/engine-api/game/GameTypes";
import { createGameRunner } from "@openfront/engine/GameRunner";
import manifest from "../../resources/maps/world/manifest.json";
import map4xBin from "../../resources/maps/world/map4x.bin";
import map16xBin from "../../resources/maps/world/map16x.bin";

// Also expose the standard entry point for hosts supplying their own map,
// start info, client ID and update callback.
export { createGameRunner };

export async function createWorld({ seed = "world001", bots = 64 } = {}) {
  if (typeof seed !== "string" || !seed.length) throw new Error("Missing seed");
  if (!Number.isInteger(bots) || bots < 0 || bots > 400) {
    throw new RangeError("Choose an integer from 0 to 400 for bots");
  }
  const config = {
    gameMap: GameMapType.World,
    gameMapSize: GameMapSize.Compact,
    gameMode: GameMode.FFA,
    // Use the timed spawn phase. Singleplayer waits for a human spawn.
    gameType: GameType.Public,
    difficulty: Difficulty.Medium,
    nations: "default",
    bots,
    donateGold: false,
    donateTroops: false,
    infiniteGold: false,
    infiniteTroops: false,
    instantBuild: false,
    randomSpawn: false,
  };
  let failure;
  const runner = await createGameRunner(
    { gameID: seed, lobbyCreatedAt: 0, config, players: [] },
    undefined,
    {
      map: config.gameMap,
      mapSize: config.gameMapSize,
      // The loader rescales nation coordinates and takes ownership of terrain.
      manifest: structuredClone(manifest),
      map4xBin: map4xBin.slice(),
      map16xBin: map16xBin.slice(),
    },
    (update) => {
      if ("errMsg" in update) failure = new Error(update.errMsg);
    },
  );

  const game = runner.game;
  let turnNumber = 0;
  function step() {
    if (failure) throw failure;
    if (game.getWinner() !== null) return false;
    runner.addTurn({ turnNumber, intents: [] });
    if (!runner.executeNextTick()) {
      failure ??= new Error(`Engine stalled at turn ${turnNumber}`);
      throw failure;
    }
    turnNumber++;
    return true;
  }
  while (game.inSpawnPhase()) {
    if (turnNumber >= 1000 || !step())
      throw new Error("Spawn phase did not end");
  }

  function stats() {
    const players = game.players();
    const winner = game.getWinner();
    return {
      ticks: game.ticks(),
      alive: players.length,
      claimed: players.reduce((sum, p) => sum + p.numTilesOwned(), 0),
      land: game.numLandTiles(),
      winner: typeof winner === "string" ? winner : (winner?.name() ?? null),
    };
  }
  return { game, step, stats };
}
