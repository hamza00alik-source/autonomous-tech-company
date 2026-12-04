#!/usr/bin/env python3
"""Optional CPU-only LoRA fine-tuning for Qwen2.5-Coder-0.5B-Instruct.

This script never uploads data and explicitly trains on CPU. Expect slow runs
and significant RAM use. Start with a tiny, rights-cleared dataset.
"""
import argparse
import json
from pathlib import Path

import torch
from peft import LoraConfig, get_peft_model
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    DataCollatorForLanguageModeling,
    Trainer,
    TrainingArguments,
)
from torch.utils.data import Dataset


class JsonlInstructionDataset(Dataset):
    def __init__(self, path: Path, tokenizer, max_length: int):
        self.rows = []
        with path.open("r", encoding="utf-8") as handle:
            for line_number, line in enumerate(handle, start=1):
                if not line.strip():
                    continue
                row = json.loads(line)
                instruction = str(row.get("instruction", "")).strip()
                response = str(row.get("response", "")).strip()
                if not instruction or not response:
                    raise ValueError(f"Line {line_number}: instruction and response are required")
                text = f"### Instruction:\n{instruction}\n\n### Response:\n{response}{tokenizer.eos_token}"
                encoded = tokenizer(text, truncation=True, max_length=max_length)
                self.rows.append({key: value for key, value in encoded.items()})
        if not self.rows:
            raise ValueError("Dataset contains no usable examples")

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        return self.rows[index]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True, type=Path)
    parser.add_argument("--output", default=Path("./aiit-coder-lora"), type=Path)
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-Coder-0.5B-Instruct")
    parser.add_argument("--epochs", type=float, default=1.0)
    parser.add_argument("--max-length", type=int, default=512)
    parser.add_argument("--limit", type=int, default=0, help="Optional tiny smoke-run limit")
    args = parser.parse_args()

    if not args.dataset.is_file():
        raise FileNotFoundError(args.dataset)
    if args.epochs <= 0 or not 32 <= args.max_length <= 2048:
        raise ValueError("epochs must be positive and max-length must be between 32 and 2048")

    torch.set_num_threads(max(1, min(8, torch.get_num_threads())))
    tokenizer = AutoTokenizer.from_pretrained(args.base_model, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        torch_dtype=torch.float32,
        low_cpu_mem_usage=True,
    )
    model.config.use_cache = False
    lora = LoraConfig(
        r=8,
        lora_alpha=16,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    )
    model = get_peft_model(model, lora)
    model.print_trainable_parameters()

    dataset = JsonlInstructionDataset(args.dataset, tokenizer, args.max_length)
    if args.limit:
        dataset.rows = dataset.rows[:args.limit]
    if not dataset.rows:
        raise ValueError("No examples remain after applying --limit")

    training_args = TrainingArguments(
        output_dir=str(args.output),
        use_cpu=True,
        per_device_train_batch_size=1,
        gradient_accumulation_steps=4,
        num_train_epochs=args.epochs,
        learning_rate=2e-4,
        logging_steps=1,
        save_strategy="epoch",
        save_total_limit=2,
        report_to="none",
        dataloader_num_workers=0,
        fp16=False,
        bf16=False,
        optim="adamw_torch",
        remove_unused_columns=False,
    )
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=dataset,
        data_collator=DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False),
    )
    trainer.train()
    trainer.save_model(str(args.output / "adapter"))
    tokenizer.save_pretrained(str(args.output / "adapter"))
    print(f"CPU LoRA adapter saved to {args.output / 'adapter'}")
    print("Evaluate on a held-out dataset before any production use.")


if __name__ == "__main__":
    main()
