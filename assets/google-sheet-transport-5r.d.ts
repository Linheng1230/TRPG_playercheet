export type Identity={accountKey:string;characterId:string};
export type GoogleApi={
 getFile(fileId:string):Promise<any>;
 getGrid(fileId:string,ranges:string[]):Promise<any>;
 write(fileId:string,requests:unknown[]):Promise<any>;
};
export type Result={fileId:string;revision:number;verified:boolean;unchanged:boolean;previewOnly:boolean;readyForLive:boolean;recoveredResponse?:boolean;currentRevision?:number;syncPending?:boolean};
export type Lease={identity:Identity;fileId:string;revision:number;snapshot:unknown;assertCurrent:()=>Promise<void>};
export function createApi(args:{accessToken:string;fetchImpl?:typeof fetch}):GoogleApi;
export function inspectExisting(args:{api:GoogleApi;fileId:string;templateId:string;identity:Identity}):Promise<{revision:number}>;
export function verifyResult(grid:unknown,fileId:string,plan:unknown):boolean;
export function updateExistingPreview(args:{api:GoogleApi;identity:Identity;fileId:string;templateId:string;withExclusiveWrite:(key:{identity:Identity;fileId:string},fn:(lease:Lease)=>Promise<Result>)=>Promise<Result>}):Promise<Result>;
declare const transport:{createApi:typeof createApi;inspectExisting:typeof inspectExisting;verifyResult:typeof verifyResult;updateExistingPreview:typeof updateExistingPreview};
export default transport;
