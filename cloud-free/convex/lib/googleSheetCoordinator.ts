import type { ActionCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { anyApi } from "convex/server";
import transport from "../../../assets/google-sheet-transport-5r.js";

// Trusted server-side helper; no public endpoint is registered by this file.
// Caller obtains a memory-only Google token and authenticates the website user.
// The browser projection must be generated from the exact saved originalJson.
const locks = anyApi.googleSheetLocks;
type Identity = { accountKey: string; characterId: string };
type Input = {
  characterDocId: Id<"characters">;
  expectedRevision: number;
  originalJson: string;
  snapshot: unknown;
  spreadsheetId: string;
  templateId: string;
};
type GoogleApi = ReturnType<typeof transport.createApi>;
type Result = {
  fileId: string;
  revision: number;
  verified: boolean;
  unchanged: boolean;
  previewOnly: boolean;
  readyForLive: boolean;
};
export async function syncExistingGoogleSheet(ctx: ActionCtx, input: Input, googleApi: GoogleApi) {
  const source = await ctx.runQuery(locks.getSource,{characterDocId:input.characterDocId,expectedRevision:input.expectedRevision,originalJson:input.originalJson}) as {identity:Identity;revision:number};
  // Verify Google identity/hidden contract BEFORE inserting an app binding.
  const inspected = await transport.inspectExisting({api:googleApi,fileId:input.spreadsheetId,templateId:input.templateId,identity:source.identity});
  if (inspected.revision>source.revision) throw Error("STALE_REVISION");
  const op = {characterDocId:input.characterDocId,spreadsheetId:input.spreadsheetId,operationId:crypto.randomUUID(),expectedRevision:source.revision};
  let dispatchAttempted=false;
  const guardedApi = {
    getFile: googleApi.getFile,
    getGrid: googleApi.getGrid,
    write: async (fileId: string, requests: unknown[]) => {
      // No dispatch before this durable transactional transition. A lost
      // transition response is treated as uncertain, not auto-retried.
      dispatchAttempted=true;
      await ctx.runMutation(locks.markDispatched,op);
      return googleApi.write(fileId,requests);
    },
  };
  const result = await transport.updateExistingPreview({
    api:guardedApi,identity:source.identity,fileId:input.spreadsheetId,templateId:input.templateId,
    withExclusiveWrite: async (key:{identity:Identity;fileId:string},fn:(lease:{identity:Identity;fileId:string;revision:number;snapshot:unknown;assertCurrent:()=>Promise<void>})=>Promise<Result>) => {
      if(key.identity.accountKey!==source.identity.accountKey||key.identity.characterId!==source.identity.characterId||key.fileId!==input.spreadsheetId)throw Error("SHEET_BINDING_CONFLICT");
      const reservation=await ctx.runMutation(locks.begin,{...op,templateId:input.templateId,originalJson:input.originalJson});
      let response:Result;
      try {
        response=await fn({...reservation,snapshot:input.snapshot,assertCurrent:async()=>{await ctx.runQuery(locks.assertHeld,op)}});
        if(response.verified!==true||response.fileId!==input.spreadsheetId||response.revision!==source.revision)throw Error("READBACK_MISMATCH");
      }catch(e){
        // No browser-issued completion, timeout-based unlock, or retry.
        // If markDispatched might have committed, quarantine the operation.
        try { await ctx.runMutation(locks.finish,{...op,outcome:dispatchAttempted?"uncertain":"not_sent"}); } catch { /* persistent lock remains */ }
        throw e;
      }
      // If finish response is lost, caller must read status; never send again.
      const completion=await ctx.runMutation(locks.finish,{...op,outcome:"verified"});
      return {...response,currentRevision:completion.currentRevision,syncPending:completion.currentRevision>response.revision};
    }
  });
  return result;
}
