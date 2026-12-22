import fs from "node:fs";

const SECRET_PATTERNS = [
  /SUPABASE_SERVICE_ROLE_KEY/i,
  /NEXT_PUBLIC_[A-Z0-9_]*SERVICE_ROLE/i,
  /\bservice_role\b/i,
];

const CLIENT_PATH_PATTERN = /(^|\/)(src\/components|src\/app|public)\//;
const MIGRATION_PATH_PATTERN = /(^|\/)supabase\/migrations\//;
const PACKAGE_JSON_PATTERN = /(^|\/)package\.json$/;

const GATED_COMMAND_PATTERNS = [
  {
    regex: /\bgit\s+push\b/,
    reason: "Release gate: git push requires explicit user approval.",
  },
  {
    regex: /\bgit\s+tag\b/,
    reason: "Release gate: git tag requires explicit user approval.",
  },
  {
    regex: /\bgit\s+reset\s+--hard\b/,
    reason: "Safety gate: destructive git reset requires user approval.",
  },
  {
    regex: /\bsupabase\s+db\s+push\b/,
    reason:
      "Architecture gate: remote database migration push requires approval.",
  },
  {
    regex: /\bvercel\s+(deploy|--prod)\b/,
    reason: "Release gate: production deploy requires explicit user approval.",
  },
];

function respond(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

function collectWrittenText(args) {
  if (!args || typeof args !== "object") return "";
  const parts = [];
  if (typeof args.Content === "string") parts.push(args.Content);
  if (typeof args.Replacement === "string") parts.push(args.Replacement);
  if (Array.isArray(args.Edits)) {
    for (const edit of args.Edits) {
      if (edit && typeof edit.Replacement === "string") {
        parts.push(edit.Replacement);
      }
    }
  }
  return parts.join("\n");
}

function evaluate() {
  const raw = fs.readFileSync(0, "utf8").trim();
  if (!raw) {
    respond({ decision: "allow" });
    return;
  }

  const input = JSON.parse(raw);
  const toolName = input?.toolCall?.name || "";
  const args = input?.toolCall?.args || {};

  if (toolName === "edit_file" || toolName === "write_file") {
    const targetPath =
      typeof args.Path === "string" ? args.Path.replace(/\\/g, "/") : "";
    const writtenText = collectWrittenText(args);

    if (
      writtenText &&
      (CLIENT_PATH_PATTERN.test(targetPath) ||
        /NEXT_PUBLIC_[A-Z0-9_]*SERVICE_ROLE/i.test(writtenText)) &&
      SECRET_PATTERNS.some((pattern) => pattern.test(writtenText))
    ) {
      respond({
        decision: "deny",
        reason:
          "Blocked: potential service_role key exposure in client-accessible path.",
      });
      return;
    }

    if (MIGRATION_PATH_PATTERN.test(targetPath)) {
      respond({
        decision: "force_ask",
        reason:
          "Architecture gate: modifying Supabase migrations/RLS requires user approval.",
      });
      return;
    }

    if (PACKAGE_JSON_PATTERN.test(targetPath)) {
      respond({
        decision: "force_ask",
        reason:
          "Architecture gate: modifying package.json dependencies or scripts requires user approval.",
      });
      return;
    }
  }

  if (toolName === "run_command") {
    const command =
      typeof args.CommandLine === "string" ? args.CommandLine : "";
    for (const gate of GATED_COMMAND_PATTERNS) {
      if (gate.regex.test(command)) {
        respond({ decision: "force_ask", reason: gate.reason });
        return;
      }
    }
  }

  respond({ decision: "allow" });
}

try {
  evaluate();
} catch {
  respond({});
}
