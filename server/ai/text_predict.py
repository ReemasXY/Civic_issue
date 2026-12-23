import os
import sys
import json
import joblib

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.environ.get(
    "TEXT_MODEL_PATH",
    os.path.join(BASE_DIR, "civic_text_model.pkl"),
)


def fail(message):
    print(json.dumps({"success": False, "error": message}))
    sys.exit(1)


def summarize(classes, probabilities):
    scores = {
        str(label): round(float(p), 4)
        for label, p in zip(classes, probabilities)
    }
    best = max(scores, key=scores.get)
    return {
        "predictedClass": best,
        "confidence": scores[best],
        "scores": scores,
    }


try:
    # Text arrives as UTF-8 JSON on stdin (command-line arguments break
    # Devanagari characters on Windows).
    payload = json.loads(sys.stdin.buffer.read().decode("utf-8"))

    title = str(payload.get("title", "")).strip()
    description = str(payload.get("description", "")).strip()

    if not title and not description:
        fail("No text provided.")

    model = joblib.load(MODEL_PATH)

    # Combined text must match train.py: title + " " + description.
    # Title and description are also classified on their own, so a correct
    # title cannot hide a wrong description (or the other way round).
    combined_text = title + " " + description

    texts = [combined_text]
    if title:
        texts.append(title)
    if description:
        texts.append(description)

    probabilities = model.predict_proba(texts)

    combined = summarize(model.classes_, probabilities[0])

    index = 1
    title_result = None
    description_result = None

    if title:
        title_result = summarize(model.classes_, probabilities[index])
        index += 1
    if description:
        description_result = summarize(model.classes_, probabilities[index])

    print(json.dumps({
        "success": True,
        **combined,
        "title": title_result,
        "description": description_result,
    }))

except Exception as error:
    fail(str(error))