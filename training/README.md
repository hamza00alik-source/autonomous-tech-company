# AIIT CPU fine-tuning

This is an optional, local-only fine-tuning workflow. It is **not run by CI**, does not upload data, and does not run automatically. Training is separate from inference and can be very slow on CPU.

## Important limits

- Use the original Hugging Face Transformers checkpoint for fine-tuning; GGUF files are inference artifacts, not the preferred training source.
- CPU LoRA fine-tuning of a 0.5B model may need substantial RAM and can take many hours or days. It is not guaranteed to work on a phone or low-memory laptop.
- Start with Qwen2.5-Coder-0.5B-Instruct only after collecting a small, legally usable, high-quality coding dataset.
- Do not train on confidential customer data, secrets, credentials, copyrighted material without rights, or personal data without a valid lawful basis.
- A successful training run does not prove the adapter is better. Evaluate it against the base model on held-out tasks before use.
- Do not merge or deploy an adapter automatically.

## Dataset format

Create a JSONL file outside Git with one object per line:

```json
{"instruction":"Write a Python function that adds two integers.","response":"def add(a: int, b: int) -> int:\n    return a + b"}
```

Keep training, validation and test data separate. Never put customer records or private data in this repository.

## CPU training environment

On a machine with Python 3.10+ and adequate RAM, create an isolated environment and install compatible CPU builds of PyTorch, Transformers, PEFT and Datasets. Check official installation instructions for the host OS and CPU architecture. Do not install CUDA packages for this CPU-only workflow.

The training script is intentionally not bundled as an automatic job yet: compatible package versions, RAM, CPU performance, and dataset quality must first be established on the actual training machine. The first safe milestone is a small dry-run and held-out evaluation, not a production model.
