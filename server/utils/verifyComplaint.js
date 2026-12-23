import { verifyImage } from "./verifyImage.js";
import { verifyText } from "./verifyText.js";

/**
 * Short, category-specific message for a failed image check.
 */
function imageMessage(image, category) {
  // Model recognised the selected category but was not sure enough
  if (image.predictedCategory === category) {
    return "The image isn't clear enough. Please upload a clearer one.";
  }

  if (image.status === "NOT_CIVIC_ISSUE" || !image.predictedCategory) {
    return `The image doesn't show a ${category} issue.`;
  }

  return `The image looks like ${image.predictedCategory}, not ${category}.`;
}

/**
 * Per-field result used by the modal to mark which field has the error.
 * Each field: { valid, detected, skipped? }
 */
function buildFields(text, image, imageOk, category) {
  const textFields = text.fields || {};
  const skipped = { valid: true, detected: null, skipped: true };

  return {
    title: textFields.title || skipped,
    description: textFields.description || skipped,
    image: {
      valid: imageOk,
      detected: image.predictedCategory ?? null,
      // recognised as the selected category, but not confidently enough
      unclear: !imageOk && image.predictedCategory === category,
    },
  };
}

/**
 * Merges the text result and the image result into one verification object.
 * The report is valid only when BOTH models agree with the selected category.
 */
export function combineVerification(text, image, category) {
  // Text and image must both agree with the selected category.
  // (text.skipped means the text model was unavailable.)
  const textOk =
    text.valid === true &&
    (text.skipped === true || text.predictedCategory === category);

  const imageOk =
    image.status === "VALID" &&
    image.predictedCategory === category;

  const fields = buildFields(text, image, imageOk, category);

  // Both models gave the same category as the selected one ->
  // frontend continues to duplicate check + severity questions
  if (textOk && imageOk) {
    return { ...image, text, fields };
  }

  // Only the text failed
  if (!textOk && imageOk) {
    return { ...text, image, fields };
  }

  // Only the image failed
  if (textOk && !imageOk) {
    return { ...image, message: imageMessage(image, category), text, fields };
  }

  // Both failed -> one short message covering both
  return {
    ...image,
    status: "TEXT_AND_IMAGE_INVALID",
    valid: false,
    message: `${text.message} ${imageMessage(image, category)}`,
    text,
    image,
    fields,
  };
}

/**
 * Runs the text check and the image check at the same time.
 * verifyText never throws (it fails open); verifyImage errors propagate
 * to the route's catch block, as before.
 */
export async function verifyComplaint({
  title,
  description,
  category,
  imageBuffer,
  mimeType,
}) {
  const [text, image] = await Promise.all([
    verifyText(title, description, category),
    verifyImage(imageBuffer, mimeType, category),
  ]);

  return combineVerification(text, image, category);
}