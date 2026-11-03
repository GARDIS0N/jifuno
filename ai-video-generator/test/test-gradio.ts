import { Client } from "@gradio/client";

async function main() {
  console.log("Connecting to hysts/zeroscope-v2 on Hugging Face...");
  try {
    const client = await Client.connect("hysts/zeroscope-v2");
    console.log("Successfully connected to space!");

    const apiInfo = await client.view_api();
    console.log("API Endpoints:", Object.keys((apiInfo as any).named_endpoints || {}));

    console.log("Submitting test generation: 'A gold coin spinning on dark velvet' (12 steps, 24 frames)...");
    const result = await client.predict("/run", [
      "A gold coin spinning on dark velvet", // prompt
      42,                                   // seed
      24,                                   // num_frames
      12,                                   // num_inference_steps
    ]);

    console.log("Generation completed successfully!");
    console.log("Result object:", JSON.stringify(result, null, 2));
  } catch (err: any) {
    console.error("Test failed with error:", err.message || err);
    if (err.stack) console.error(err.stack);
  }
}

main();
