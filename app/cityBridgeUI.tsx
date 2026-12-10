'use client';

import {useEffect,useState} from 'react';
import {
  COLLECTION_URL,
  CITY_URL,
  CityLaunch,
  CitySyncPayload,
  buildFigure,
  buildSyncPayload,
  clearSentSync,
  consumeSentSync,
  clearPendingSync,
  parseLaunchHash,
  markSyncSent,
  readLaunch,
  readPendingSync,
  saveLaunch,
  savePendingSync,
  syncUrl,
} from './cityBridge';

type FigureSource = {id:number;name:string;role:string;personality:string;talent:string};

export type CityBridgeState = {
  launch: CityLaunch | null;
  sync: CitySyncPayload | null;
  restoredSync: boolean;
  completeWithFigure: (npc: FigureSource) => CitySyncPayload | null;
  goCity: () => void;
  goCollection: () => void;
  resetSync: () => void;
};

export function useCityBridge(setPlayerName:(name:string)=>void,mistakes:number):CityBridgeState {
  const[launch,setLaunch]=useState<CityLaunch|null>(null);
  const[sync,setSync]=useState<CitySyncPayload|null>(null);
  const[restoredSync,setRestoredSync]=useState(false);

  useEffect(()=>{
    const incoming=parseLaunchHash(window.location.hash);
    const stored=readLaunch();
    const next=incoming||stored;
    if(incoming){
      const pending=readPendingSync();
      if(consumeSentSync(pending)){setSync(null);setRestoredSync(false)}
      else if(stored&&stored.playerId!==incoming.playerId){clearPendingSync();clearSentSync()}
      saveLaunch(incoming);
    }
    if(!next)return;
    setLaunch(next);
    setPlayerName(next.playerName);
    const pending=readPendingSync();
    if(pending&&pending.playerId===next.playerId){setSync(pending);setRestoredSync(true)}
  },[setPlayerName]);

  const completeWithFigure=(npc:FigureSource)=>{
    if(!launch)return null;
    const old=readPendingSync();
    if(old&&old.playerId===launch.playerId){setSync(old);return old}
    const completedAt=new Date().toISOString();
    const payload=buildSyncPayload(launch,Math.max(0,100-mistakes*5),buildFigure(npc,completedAt),completedAt);
    savePendingSync(payload);
    setSync(payload);
    return payload;
  };

  const navigate=(collection:boolean)=>{
    if(sync&&launch){
      const destination=syncUrl(launch.cityReturnUrl,sync);
      markSyncSent(sync.eventId);
      window.location.assign(destination);
      return;
    }
    if(!launch&&!window.confirm('目前沒有連結到拾光學城玩家，返回後不會同步本次學習紀錄。仍要繼續嗎？'))return;
    window.location.assign(collection?COLLECTION_URL:(launch?.cityReturnUrl||CITY_URL));
  };

  return {
    launch,
    sync,
    restoredSync,
    completeWithFigure,
    goCity:()=>navigate(false),
    goCollection:()=>navigate(true),
    resetSync:()=>{clearPendingSync();clearSentSync();setSync(null);setRestoredSync(false)},
  };
}

export function CityBridgeNav({bridge,settlement=false}:{bridge:CityBridgeState;settlement?:boolean}){
  return <nav className="cityBridgeNav" aria-label="拾光學城導覽">
    <span className={bridge.launch?'linkedPlayer':'localPlayer'}>{bridge.launch?`玩家：${bridge.launch.playerName}`:'單機模式・尚未連結拾光學城'}</span>
    <div>
      <button className="cityReturnButton" onClick={bridge.goCity}>{settlement&&bridge.sync?'帶著公仔回到拾光學城':'回到拾光學城'}</button>
      <button className="cityCollectionButton" onClick={bridge.goCollection}>公仔收藏館</button>
    </div>
  </nav>;
}
