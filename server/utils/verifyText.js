import { predictText } from "./textService.js";

const OTHER = "Other / Unrelated";

/**
 * Strict text check, reported PER FIELD.
 *
 *  - description alone   -> must predict the selected category
 *  - title alone         -> must not predict a DIFFERENT civic category
 *                           (a vague title such as "Complaint" is allowed)
 *  - title + description -> must predict the selected category
 *                           (if only this fails, both fields are flagged)
 *
 * Returns { valid, fields: { title, description }, ... } where each field is
 * { valid, detected }. When invalid it also has status and a message that
 * names the failing field(s).
 *
 * If the text model is unavailable it returns { valid: true, skipped: true },
 * so a model failure never blocks a citizen from reporting.
 */
export async function verifyText(title, description, selectedCategory) {
  let result;

  try {
    result = await predictText(title, description);
  } catch (error) {
    console.error("Text verification skipped:", error.message);
    return { valid: true, skipped: true };
  }

  const combinedCategory = result.predictedClass;
  const titleCategory = result.title?.predictedClass ?? null;
  const descriptionCategory = result.description?.predictedClass ?? null;
  const confidence = Number(result.confidence);

  // Visible in the server console so you can see what the model decided
  console.log("TEXT CHECK:", {
    selectedCategory,
    title,
    titleCategory,
    description,
    descriptionCategory,
    combinedCategory,
    confidence,
  });

  const fields = {
    title: titleCategory
      ? {
          valid: titleCategory === selectedCategory || titleCategory === OTHER,
          detected: titleCategory,
        }
      : null,
    description: descriptionCategory
      ? {
          valid: descriptionCategory === selectedCategory,
          detected: descriptionCategory,
        }
      : null,
  };

  // Each field looks fine alone, but together they point elsewhere
  const bothFieldsOk =
    fields.title?.valid !== false && fields.description?.valid !== false;

  let combinedProblem = false;

  if (bothFieldsOk && combinedCategory !== selectedCategory) {
    combinedProblem = true;
    if (fields.title) fields.title = { valid: false, detected: combinedCategory };
    if (fields.description) {
      fields.description = { valid: false, detected: combinedCategory };
    }
  }

  const failed = ["title", "description"].filter(
    (key) => fields[key] && fields[key].valid === false
  );

  const details = {
    selectedCategory,
    predictedCategory: combinedCategory,
    confidence: Number((confidence * 100).toFixed(2)),
    fields,
  };

  if (failed.length === 0) {
    return { ...details, valid: true, status: "VALID" };
  }

  // One sentence per failing field (or one for the combined problem)
  const sentences = combinedProblem
    ? [sentence("title and description together", combinedCategory, selectedCategory)]
    : failed.map((key) => sentence(key, fields[key].detected, selectedCategory));

  const detectedCategories = failed.map((key) => fields[key].detected);
  const pointsElsewhere = detectedCategories.some((c) => c !== OTHER);

  return {
    ...details,
    predictedCategory: pointsElsewhere
      ? detectedCategories.find((c) => c !== OTHER)
      : null,
    valid: false,
    status: pointsElsewhere ? "TEXT_MISMATCH" : "TEXT_NOT_CIVIC",
    isCivicIssue: pointsElsewhere,
    message: sentences.join(" "),
  };
}

/**
 * One short, category-specific sentence for a failing part of the text.
 */
function sentence(part, detected, selectedCategory) {
  const plural = part.includes("together");

  if (detected === OTHER) {
    return `Your ${part} ${plural ? "don't" : "doesn't"} match ${selectedCategory}.`;
  }

  return `Your ${part} ${plural ? "look" : "looks"} like ${detected}, not ${selectedCategory}.`;
}