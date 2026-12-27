'use strict';
const assert=require('node:assert/strict');
module.exports=function receiptId(row){assert.equal(typeof row?.receiptId,'string','new native completion must have its own receipt ID');assert.match(row.receiptId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,'new native completion receipt ID is canonical UUIDv4');return row.receiptId;};
