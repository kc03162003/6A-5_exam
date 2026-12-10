import assert from 'node:assert/strict';
import {
  COLLECTION_URL,
  GAME_ID,
  GAME_PUBLIC_URL,
  buildFigure,
  buildSyncPayload,
  clearPendingSync,
  consumeSentSync,
  markSyncSent,
  parseLaunchHash,
  readPendingSync,
  savePendingSync,
  syncUrl,
  validateLaunch,
  validateSync,
} from '../app/cityBridge.ts';

class MemoryStorage {
  private values = new Map<string,string>();
  getItem(key:string){ return this.values.get(key) ?? null; }
  setItem(key:string,value:string){ this.values.set(key,String(value)); }
  removeItem(key:string){ this.values.delete(key); }
  clear(){ this.values.clear(); }
}
Object.defineProperty(globalThis,'sessionStorage',{value:new MemoryStorage(),configurable:true});

const launch = {
  schemaVersion: 1 as const,
  playerId: 'student-001',
  playerName: '小光',
  gameId: GAME_ID,
  cityReturnUrl: 'https://kc03162003.github.io/hspsLG_6a/',
};
const encoded = `#launch=${encodeURIComponent(JSON.stringify(launch))}`;
assert.deepEqual(parseLaunchHash(encoded),launch,'合法 launch 應可解析');
assert.equal(parseLaunchHash('#launch=bad-json'),null,'錯誤 JSON 應拒絕');
assert.equal(validateLaunch({...launch,gameId:'other'}),null,'非 ratio gameId 應拒絕');
assert.equal(validateLaunch({...launch,cityReturnUrl:'https://evil.example/'}),null,'非拾光學城網址應拒絕');

const obtainedAt = '2026-12-10T08:00:00.000Z';
const npc = {id:6,name:'星星郵差',role:'城市郵差',personality:'熱心又準時',talent:'傳遞好消息'};
const figure = buildFigure(npc,obtainedAt);
assert.equal(figure.figureId,'ratio-npc-06','同一公仔應使用永久 ID');
assert.equal(figure.imageUrl,`${GAME_PUBLIC_URL}game-assets/figures/ratio-npc-06.png`);
assert.ok(figure.imageUrl.startsWith('https://'),'公仔圖片必須是完整 HTTPS 網址');
assert.ok(!figure.name.includes('小M'),'小M 不得作為扭蛋公仔');

const eventId = '11111111-2222-4333-8444-555555555555';
const sync = buildSyncPayload(launch,87.6,figure,obtainedAt,eventId);
assert.equal(sync.score,88,'分數應四捨五入');
assert.equal(sync.completed,true);
assert.equal(validateSync(sync)?.eventId,eventId);
assert.equal(buildSyncPayload(launch,90,undefined,obtainedAt,eventId).figure,undefined,'未抽公仔時不可加入假資料');

savePendingSync(sync);
assert.equal(readPendingSync()?.eventId,eventId,'重新整理期間應保留同一 eventId');
markSyncSent(eventId);
assert.equal(consumeSentSync(readPendingSync()),true,'回城後的新 launch 應消耗已送出的紀錄');
assert.equal(readPendingSync(),null,'已送出的紀錄不得再次建立');

const destination = syncUrl(launch.cityReturnUrl,sync);
assert.ok(destination.startsWith(`${launch.cityReturnUrl}#sync=`));
assert.ok(!destination.includes('?sync='),'同步資料只能放在 hash');
assert.equal(COLLECTION_URL,'https://kc03162003.github.io/hspsLG_6a/?view=collection');

for(let id=1;id<=20;id++){
  const item=buildFigure({...npc,id,name:`居民${id}`},obtainedAt);
  assert.equal(item.figureId,`ratio-npc-${String(id).padStart(2,'0')}`);
}
clearPendingSync();
console.log('cityBridge: 18 assertions passed');
