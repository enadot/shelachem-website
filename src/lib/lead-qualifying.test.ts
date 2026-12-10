import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  BITUACH_LEUMI_STAGES,
  CLAIM_TYPES,
  bituachLeumiStageField,
  bituachLeumiStageSchema,
  claimTypeField,
  claimTypeSchema,
  leadNotes,
  qualifyingFields,
} from "./lead-qualifying";

describe("qualifying answers", () => {
  it("keeps the approved option lists", () => {
    assert.deepEqual([...BITUACH_LEUMI_STAGES], [
      "עוד לא הגשתי",
      "הגשתי ומחכה לוועדה",
      "נדחיתי ורוצה לערער",
      "מקבל קצבה ורוצה החמרה",
    ]);
    assert.deepEqual([...CLAIM_TYPES], [
      "נכות כללית",
      "תאונת עבודה",
      "ניידות",
      "סיעוד",
      "ילד עם מוגבלות",
      "אחר",
    ]);
  });

  it("names the fields and appends readable Hebrew notes after the existing lines", () => {
    const lead = {
      topic: "ביטוח לאומי",
      source_page: "home-quiz|utm_source=google",
      bituach_leumi_stage: "מקבל קצבה ורוצה החמרה",
      claim_type: "סיעוד",
    };
    assert.deepEqual(qualifyingFields(lead), {
      bituach_leumi_stage: "מקבל קצבה ורוצה החמרה",
      claim_type: "סיעוד",
    });
    assert.equal(
      leadNotes(lead),
      "נושא: ביטוח לאומי\nטופס: home-quiz\nאיפה אתם עומדים מול ביטוח לאומי: מקבל קצבה ורוצה החמרה\nסוג התביעה: סיעוד",
    );
    assert.equal(leadNotes({ source_page: "header" }), "טופס: header");
    assert.equal(qualifyingFields({}).bituach_leumi_stage, undefined);
  });

  it("rejects an empty or unknown answer in Hebrew", () => {
    for (const schema of [bituachLeumiStageField, bituachLeumiStageSchema]) {
      const empty = schema.safeParse("");
      assert.equal(empty.success, false);
      if (empty.success) return;
      assert.match(empty.error.issues[0]?.message ?? "", /ביטוח לאומי/);
    }
    for (const schema of [claimTypeField, claimTypeSchema]) {
      const unknown = schema.safeParse("משהו אחר");
      assert.equal(unknown.success, false);
      if (unknown.success) return;
      assert.match(unknown.error.issues[0]?.message ?? "", /סוג תביעה/);
    }
    assert.equal(bituachLeumiStageSchema.safeParse("עוד לא הגשתי").success, true);
    assert.equal(claimTypeSchema.safeParse("אחר").success, true);
  });

  it("puts the same fields on the Baram payload and the Make backup", () => {
    const forwarding = readFileSync(new URL("./lead-forwarding.ts", import.meta.url), "utf8");
    const backup = readFileSync(new URL("./forms-backup.ts", import.meta.url), "utf8");
    for (const src of [forwarding, backup]) {
      assert.match(src, /leadNotes\(lead\)/);
      assert.match(src, /qualifyingFields\(lead\)/);
    }
    assert.match(forwarding, /gclid: params\.gclid/);
    assert.match(backup, /gclid: params\.gclid/);
  });
});
