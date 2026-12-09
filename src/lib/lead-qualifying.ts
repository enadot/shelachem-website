import { z } from "zod";

/**
 * שתי שאלות סינון על כל טופס ליד. הערכים נשמרים כשדות בשם קבוע, וגם
 * כשורות עברית בשדה ההערות — כדי שיופיעו ב-CRM בלי שדה מותאם חדש.
 */

export const BITUACH_LEUMI_STAGES = [
  "עוד לא הגשתי",
  "הגשתי ומחכה לוועדה",
  "נדחיתי ורוצה לערער",
  "מקבל קצבה ורוצה החמרה",
] as const;

export const CLAIM_TYPES = [
  "נכות כללית",
  "תאונת עבודה",
  "ניידות",
  "סיעוד",
  "ילד עם מוגבלות",
  "אחר",
] as const;

export type BituachLeumiStage = (typeof BITUACH_LEUMI_STAGES)[number];
export type ClaimType = (typeof CLAIM_TYPES)[number];

/** שמות השדות ב-JSON, ב-POST של הטופס, ב-BARAM ובעותק ל-Make. */
export const BITUACH_LEUMI_STAGE_FIELD = "bituach_leumi_stage";
export const CLAIM_TYPE_FIELD = "claim_type";

/** בלי סימן שאלה — שורת ההערות נקראת "תווית: תשובה". */
export const BITUACH_LEUMI_STAGE_LABEL = "איפה אתם עומדים מול ביטוח לאומי";
export const CLAIM_TYPE_LABEL = "סוג התביעה";

export const BITUACH_LEUMI_STAGE_QUESTION = "איפה אתם עומדים מול ביטוח לאומי?";

const STAGE_ERROR = "נא לבחור איפה אתם עומדים מול ביטוח לאומי";
const CLAIM_ERROR = "נא לבחור סוג תביעה";

function choiceField<const T extends readonly [string, ...string[]]>(options: T, message: string) {
  // בלי צמצום הטיפוס — שדה הטופס מתחיל ריק, והשרת מצמצם לערך מהרשימה.
  return z
    .string({ error: message })
    .trim()
    .refine((value) => (options as readonly string[]).includes(value), { error: message });
}

/** לטופס: מחרוזת, כולל ערך ריק לפני הבחירה. */
export const bituachLeumiStageField = choiceField(BITUACH_LEUMI_STAGES, STAGE_ERROR);
export const claimTypeField = choiceField(CLAIM_TYPES, CLAIM_ERROR);

/** לשרת: רק ערך מהרשימה. */
export const bituachLeumiStageSchema = z.enum(BITUACH_LEUMI_STAGES, { error: STAGE_ERROR });
export const claimTypeSchema = z.enum(CLAIM_TYPES, { error: CLAIM_ERROR });

export interface QualifyingAnswers {
  bituach_leumi_stage?: string;
  claim_type?: string;
}

/** שדות בשם מפורש. ערך חסר לא נשלח — ליד ישן בלי התשובות נשאר תקין. */
export function qualifyingFields(lead: QualifyingAnswers): QualifyingAnswers {
  return {
    ...(lead.bituach_leumi_stage ? { bituach_leumi_stage: lead.bituach_leumi_stage } : {}),
    ...(lead.claim_type ? { claim_type: lead.claim_type } : {}),
  };
}

/**
 * הערות הליד: נושא וטופס כמו קודם, ואחריהם שתי התשובות בעברית.
 * סדר קבוע — המסכים שמפענחים "נושא:" ו"טופס:" נשארים תקינים.
 */
export function leadNotes(lead: QualifyingAnswers & { topic?: string; source_page?: string }): string | undefined {
  const form = lead.source_page?.split("|")[0];
  const lines = [
    lead.topic ? `נושא: ${lead.topic}` : "",
    form ? `טופס: ${form}` : "",
    lead.bituach_leumi_stage ? `${BITUACH_LEUMI_STAGE_LABEL}: ${lead.bituach_leumi_stage}` : "",
    lead.claim_type ? `${CLAIM_TYPE_LABEL}: ${lead.claim_type}` : "",
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : undefined;
}
