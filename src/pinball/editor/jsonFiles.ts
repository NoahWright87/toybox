import type { TableDoc } from "../table/doc";
import { validateTable, type ValidationResult } from "../table/validate";

/** Download a table as a .table.json file (for committing as an official table). */
export function downloadJson(fileName: string, doc: TableDoc): void {
  const blob = new Blob([JSON.stringify(doc, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Ask the user for a .json file and validate it as a table. Null if they cancel. */
export function pickJsonFile(): Promise<ValidationResult | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        resolve(validateTable(JSON.parse(await file.text())));
      } catch {
        resolve({ ok: false, error: "That file isn't valid JSON." });
      }
    };
    input.click();
  });
}
