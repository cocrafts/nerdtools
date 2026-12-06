import { readFileSync } from "node:fs";

export const TYPES = ["bug", "design", "perf", "model", "port"] as const;
export type TraceType = (typeof TYPES)[number];

const REQUIRED: Record<TraceType, string[]> = {
  bug: ["behaviour", "reference", "existing", "history", "pins"],
  design: ["behaviour", "reference", "existing", "history"],
  perf: ["behaviour", "reference", "existing", "profile", "decomposition"],
  model: ["candidates", "criteria", "existing", "history"],
  port: ["reference", "existing", "parity"],
};
const IDENTIFIES_REFERENCE = new Set(["reference", "candidates"]);
const SETTLED = new Set(["answered", "refuted", "person", "unreachable"]);
const OWNERS = new Set(["a", "b", "c"]);
const CHEAP_EXITS = /not on disk|no checkout|not (available|present) locally|too (costly|expensive|slow)|takes too long/i;

export interface Row {
  id: string;
  title: string;
  fields: Map<string, string[]>;
}

export interface Ledger {
  type: string;
  repo: string;
  rows: Row[];
  answer: string | null;
}

export function parse(text: string): Ledger {
  const header = text.split(/^## /m)[0];
  const field = (name: string) => header.match(new RegExp(`^${name}:\\s*(.+)$`, "m"))?.[1].trim() ?? "";
  const rows: Row[] = [];
  let answer: string | null = null;
  for (const block of text.split(/^## /m).slice(1)) {
    const [first, ...rest] = block.split("\n");
    if (/^Answer\s*$/.test(first)) {
      answer = rest.join("\n").trim();
      continue;
    }
    const head = first.match(/^(R\d+)\s+(.*)$/);
    if (!head) throw new Error(`trace-ledger: heading "## ${first}" is neither "## R<n> <question>" nor "## Answer"`);
    const fields = new Map<string, string[]>();
    let last = "";
    for (const line of rest) {
      const kv = line.match(/^([a-z][a-z-]*):\s*(.*)$/);
      if (kv) {
        last = kv[1];
        fields.set(last, [...(fields.get(last) ?? []), kv[2].trim()].filter(Boolean));
      } else if (last && /^\s+\S/.test(line)) {
        fields.get(last)!.push(line.trim());
      }
    }
    rows.push({ id: head[1], title: head[2].trim(), fields });
  }
  return { type: field("type"), repo: field("repo"), rows, answer };
}

const one = (row: Row, name: string) => (row.fields.get(name) ?? []).join(" ");

export function evidenceProblem(items: string[]): string | null {
  if (items.length === 0) return "no evidence";
  for (const item of items) {
    if (/^read\s/.test(item)) {
      if (!/\S:\d+/.test(item) || !/@[0-9a-f]{7,}/.test(item)) return `"${item}" is a read without path:line and @commit`;
    } else if (/^run\s/.test(item)) {
      if (!item.includes("->")) return `"${item}" is a run without "-> <output>"`;
    } else if (/^carried\s/.test(item)) {
      if (!/unchanged/.test(item)) return `"${item}" is carried evidence without naming the unchanged inputs`;
    } else {
      return `"${item}" starts with neither read, run nor carried`;
    }
  }
  return null;
}

export function check(ledger: Ledger): { problems: string[]; asks: string[] } {
  const problems: string[] = [];
  const asks: string[] = [];
  if (!(TYPES as readonly string[]).includes(ledger.type)) problems.push(`header: type is "${ledger.type}", not one of ${TYPES.join(", ")}`);
  const required = [...(REQUIRED[ledger.type as TraceType] ?? [])];
  if (ledger.type === "design" && ledger.repo === "recompiler") required.push("ts-meaning");
  const byId = new Map(ledger.rows.map((r) => [r.id, r]));

  for (const row of ledger.rows) {
    const status = one(row, "status");
    const source = one(row, "source");
    const where = `${row.id} (${row.title})`;
    if (status === "open") {
      problems.push(`${where}: open; next: ${one(row, "next") || "unnamed"}`);
      continue;
    }
    if (!SETTLED.has(status)) {
      problems.push(`${where}: status "${status}" is not answered, refuted, open, person or unreachable`);
      continue;
    }
    if (status === "answered" || status === "refuted") {
      const why = evidenceProblem(row.fields.get("evidence") ?? []);
      if (why) problems.push(`${where}: ${why}`);
    }
    if (status === "unreachable") {
      const tried = row.fields.get("tried") ?? [];
      if (tried.length === 0) problems.push(`${where}: unreachable without "tried:" naming each read or run attempted`);
      for (const t of tried) if (CHEAP_EXITS.test(t)) problems.push(`${where}: "${t}" does not make a row unreachable: fetch a missing source, and cost never leaves a row unsettled`);
    }
    if (status === "person") {
      const owner = one(row, "owner");
      if (!OWNERS.has(owner)) problems.push(`${where}: person row without "owner: a|b|c" (product tie, permission, fact only the person holds)`);
      for (const f of ["ask", "recommend", "meanwhile"]) if (!one(row, f)) problems.push(`${where}: person row without "${f}:"`);
      asks.push(`${row.id}: ${one(row, "ask")} Recommended: ${one(row, "recommend")} Meanwhile: ${one(row, "meanwhile")}`);
    }
    if (IDENTIFIES_REFERENCE.has(source) && !one(row, "searched")) {
      problems.push(`${where}: a ${source} row without "searched:" naming where the reference was identified (the person's words, the card, the repo docs)`);
    }
  }

  for (const need of required) {
    const settled = ledger.rows.some((r) => one(r, "source") === need && SETTLED.has(one(r, "status")));
    if (!settled) problems.push(`required source "${need}" for a ${ledger.type} trace has no settled row`);
  }

  const personRows = ledger.rows.filter((r) => one(r, "status") === "person");
  if (!ledger.answer) {
    problems.push(`no "## Answer" section`);
  } else {
    const cited = [...ledger.answer.matchAll(/\[(R\d+)\]/g)].map((m) => m[1]);
    if (cited.length === 0 && personRows.length === 0) problems.push(`the Answer cites no row ([R<n>])`);
    for (const id of cited) {
      const row = byId.get(id);
      if (!row) problems.push(`the Answer cites ${id}, which does not exist`);
      else if (!["answered", "refuted", "person"].includes(one(row, "status"))) problems.push(`the Answer rests on ${id}, which is ${one(row, "status") || "without status"}`);
    }
  }
  return { problems, asks };
}

if (import.meta.main) {
  const [cmd, file] = process.argv.slice(2);
  if (cmd !== "check" || !file) {
    console.error("usage: trace-ledger check <ledger.md>");
    process.exit(2);
  }
  const { problems, asks } = check(parse(readFileSync(file, "utf8")));
  if (problems.length) {
    console.error(`trace-ledger: ${problems.length} refused\n` + problems.map((p) => `  ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("trace-ledger: ok" + (asks.length ? "\n" + asks.map((a) => `  ${a}`).join("\n") : ""));
}
