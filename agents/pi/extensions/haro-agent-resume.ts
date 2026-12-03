// Records this Pi session on its Haro pane, so a Haro server that reopens or restarts the pane
// (after a reboot, a server restart or a killed shell) types `pi <flags> --session <id>` into it.
// The server reads the flags from the pane's command line and skips one-shot runs itself.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  const server = process.env.HARO_SERVER_BIN;
  if (!server || !process.env.HARO_PANE_ID) return;
  let recorded: string | undefined;
  // Pi writes the session file after the first message; `--session <id>` finds nothing before.
  const record = (ctx: ExtensionContext) => {
    const session = ctx.sessionManager.getSessionId();
    const file = ctx.sessionManager.getSessionFile();
    if (!session || session === recorded || !file || !existsSync(file)) return;
    recorded = session;
    execFile(server, ["agent", "pi", session], { timeout: 5000 }, () => {});
  };
  pi.on("session_start", (_event, ctx) => record(ctx));
  pi.on("agent_end", (_event, ctx) => record(ctx));
}
