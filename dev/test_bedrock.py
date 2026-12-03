"""Quick check that this machine can reach Amazon Bedrock with the hackathon AWS account.

Usage (PowerShell, after pasting the AWS CLI credentials from Workshop Studio):
    python test_bedrock.py --list            # show model / inference-profile IDs you can use
    python test_bedrock.py                   # send one short test prompt to BEDROCK_MODEL_ID

Settings come from environment variables or a local .env file (never commit .env):
    AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN  (from Workshop Studio)
    AWS_DEFAULT_REGION  = us-west-2 (or us-east-1; only these two are allowed)
    BEDROCK_MODEL_ID    = an ID printed by --list
"""
import os
import sys
from pathlib import Path

import boto3
from botocore.exceptions import BotoCoreError, ClientError


def load_dotenv(path: Path = Path(__file__).resolve().parent.parent / ".env") -> None:
    """Minimal .env reader so no extra package is needed. Existing env vars win."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def list_models(region: str) -> None:
    bedrock = boto3.client("bedrock", region_name=region)
    print(f"Inference profiles in {region} (use these IDs for cross-region models):")
    for p in bedrock.list_inference_profiles(maxResults=100).get("inferenceProfileSummaries", []):
        print(f"  {p['inferenceProfileId']:<60} {p.get('inferenceProfileName', '')}")
    print(f"\nOn-demand text models in {region}:")
    for m in bedrock.list_foundation_models(byOutputModality="TEXT")["modelSummaries"]:
        if "ON_DEMAND" in m.get("inferenceTypesSupported", []):
            print(f"  {m['modelId']:<60} {m.get('providerName', '')} {m.get('modelName', '')}")


def test_prompt(region: str, model_id: str) -> None:
    runtime = boto3.client("bedrock-runtime", region_name=region)
    resp = runtime.converse(
        modelId=model_id,
        messages=[{"role": "user", "content": [{"text": "Reply with exactly: Bedrock connection OK"}]}],
        inferenceConfig={"maxTokens": 50},  # newer Claude models reject `temperature`
    )
    print("Model reply:", resp["output"]["message"]["content"][0]["text"])
    print("Tokens:", resp.get("usage"))


def main() -> int:
    load_dotenv()
    region = os.environ.get("AWS_DEFAULT_REGION", "us-west-2")
    try:
        ident = boto3.client("sts", region_name=region).get_caller_identity()
        print(f"Connected to AWS account {ident['Account']} in {region}")
        if "--list" in sys.argv:
            list_models(region)
            return 0
        model_id = os.environ.get("BEDROCK_MODEL_ID")
        if not model_id:
            print("Set BEDROCK_MODEL_ID first (run with --list to see IDs).")
            return 1
        test_prompt(region, model_id)
        return 0
    except (ClientError, BotoCoreError) as e:
        print("AWS error:", e)
        print("Tip: ExpiredToken -> copy fresh credentials from Workshop Studio; "
              "AccessDenied -> check region is us-west-2 or us-east-1, or the model needs access enabled.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
