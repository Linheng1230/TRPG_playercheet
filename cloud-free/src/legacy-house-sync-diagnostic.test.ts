import {it,expect,vi} from 'vitest';
vi.mock('@convex-dev/auth/server',()=>({getAuthUserId:vi.fn(async()=>"ownerA")}));
import {isNativeCloudSyncEligible} from './creator-cloud-sync';
import {assertCloudSaveModeUpdateAllowed} from '../convex/lib/characterPayload';
import {isManualCloudUploadEligible,assertManualCloudUpdateCompatible} from './manual-cloud-upload';
import {upload,getMineForDownload} from '../convex/characters';
import {importCloudSaveToLocal,readLocalRaw} from './local-roster';

const before=JSON.stringify({v:10,ruleset:'2024',id:'qa-legacy-house',asi:{'4':{t:'feat',feat:'演員',houseFeatMode:'house-2024-life-no-ability-increase'}}});
const after=JSON.stringify({...JSON.parse(before),v:11});
it('does not silently auto-sync a legacy House marker as standard 2024',()=>{
 expect(isNativeCloudSyncEligible(before)).toBe(false);
});
it('permits a safe same-mode legacy normalization without losing the character',()=>{
 expect(()=>assertCloudSaveModeUpdateAllowed(before,after)).not.toThrow();
 expect(isManualCloudUploadEligible(before)).toBe(true);
 expect(isManualCloudUploadEligible(after)).toBe(true);
 expect(()=>assertManualCloudUpdateCompatible(before,after)).not.toThrow();
 const damaged=JSON.stringify({...JSON.parse(after),gear:{items:'changed'}});
 expect(()=>assertCloudSaveModeUpdateAllowed(before,damaged)).toThrow('CLOUD_MODE_CHANGE_REQUIRES_COPY');
 const stripped=JSON.stringify({...JSON.parse(after),asi:{}});
 expect(()=>assertCloudSaveModeUpdateAllowed(before,stripped)).toThrow('CLOUD_MODE_CHANGE_REQUIRES_COPY');
 const otherHouse={...JSON.parse(before),method:'double-ordered'};
 expect(()=>assertCloudSaveModeUpdateAllowed(JSON.stringify(otherHouse),JSON.stringify({...otherHouse,v:11}))).toThrow('CLOUD_MODE_CHANGE_REQUIRES_COPY');
});
it('preserves exact download and requires a current CAS revision before normalization',async()=>{
 const row:any={_id:'cloudRow',ownerId:'ownerA',characterId:'qa-legacy-house',originalJson:before,revision:3,ruleset:'2024',saveVersion:10};
 const writes:any[]=[];
 const ctx:any={db:{get:async(id:string)=>id==='ownerA'?{role:'user'}:id==='cloudRow'?row:null,
  query:()=>({withIndex:(_name:string,fn:any)=>{const q:any={eq:()=>q};fn(q);return {unique:async()=>row}}}),
  patch:async(id:string,value:any)=>{writes.push({id,value});Object.assign(row,value)}}};
 const downloaded=(await (getMineForDownload as any)._handler(ctx,{id:'cloudRow'})).originalJson;
 expect(downloaded).toBe(before);
 const memory=new Map<string,string>(),storage={getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>{memory.set(k,v)},removeItem:(k:string)=>{memory.delete(k)}};
 importCloudSaveToLocal(storage,downloaded);
 expect(readLocalRaw(storage,'qa-legacy-house')).toBe(before);
 await expect((upload as any)._handler(ctx,{originalJson:after,expectedRevision:2,expectedOwnerId:'ownerA'})).rejects.toThrow('REVISION_CONFLICT');
 expect(writes).toEqual([]);expect(row.originalJson).toBe(before);
 expect(await (upload as any)._handler(ctx,{originalJson:after,expectedRevision:3,expectedOwnerId:'ownerA'})).toEqual({id:'cloudRow',revision:4});
 expect(row.originalJson).toBe(after);expect(row.saveVersion).toBe(11);
});
