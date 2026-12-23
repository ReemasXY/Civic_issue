import { spawn } from "child_process";
import path from "path";

// Same launcher as aiService.js ("py" on Windows). Override with PYTHON_CMD in .env.
const PYTHON_CMD = process.env.PYTHON_CMD || "py";
const TIMEOUT_MS = Number(process.env.TEXT_AI_TIMEOUT_MS || 20000);

export const predictText = (title, description) => {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), "ai", "text_predict.py");

    const python = spawn(PYTHON_CMD, [scriptPath]);

    let output = "";
    let errorOutput = "";
    let finished = false;

    const done = (fn, value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      fn(value);
    };

    const timer = setTimeout(() => {
      python.kill();
      done(reject, new Error("Text model timed out."));
    }, TIMEOUT_MS);

    python.stdout.on("data", (d) => (output += d.toString()));
    python.stderr.on("data", (d) => (errorOutput += d.toString()));

    python.on("error", (err) => done(reject, err)); // e.g. python not found

    python.on("close", (code) => {
      if (code !== 0) {
        return done(
          reject,
          new Error(output || errorOutput || "Text prediction failed.")
        );
      }

      try {
        done(resolve, JSON.parse(output));
      } catch {
        done(reject, new Error("Invalid response received from text model."));
      }
    });

    python.stdin.write(JSON.stringify({ title, description }), "utf8");
    python.stdin.end();
  });
};