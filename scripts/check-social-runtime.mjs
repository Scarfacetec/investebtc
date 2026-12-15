// Exercise the generated Cloudflare entry, not just the source scheduler.
// Uses an empty fake queue: no real database, credentials or social posts.
import assert from "node:assert/strict";
import worker from "../.output/server/index.mjs";

const tasks = [], queries = [];
globalThis.fetch = async () => { throw new Error("Unexpected external request in empty-queue validation"); };
const DB = {prepare(sql) {
  queries.push(sql);
  return {bind() {return this;}, async all() {return {results: []};}};
}};
worker.scheduled({cron: "*/5 * * * *", scheduledTime: Date.now()}, {DB}, {waitUntil(promise) {tasks.push(promise);}});
for (let i = 0; i < tasks.length; i++) await tasks[i];
assert.equal(queries.length, 1);
assert.match(queries[0], /FROM social_publications/);
console.log("Generated Worker scheduled hook reaches the social queue; no quotes or external requests executed.");
