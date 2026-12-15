"""Thin wrapper around Neon Object Storage (S3-compatible) using boto3."""
from functools import lru_cache

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from .config import get_settings


@lru_cache
def _client():
    s = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=s.aws_endpoint_url_s3,
        region_name=s.aws_region,
        aws_access_key_id=s.aws_access_key_id,
        aws_secret_access_key=s.aws_secret_access_key,
        config=Config(
            s3={"addressing_style": "path"},
            # newer boto3 adds checksum headers by default, which S3-compatible stores may reject
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
        ),
    )


def put(key: str, data: bytes, content_type: str) -> None:
    _client().put_object(
        Bucket=get_settings().storage_bucket, Key=key, Body=data, ContentType=content_type
    )


def get(key: str) -> bytes | None:
    try:
        obj = _client().get_object(Bucket=get_settings().storage_bucket, Key=key)
    except ClientError as e:
        if e.response.get("Error", {}).get("Code") in ("NoSuchKey", "404"):
            return None
        raise
    return obj["Body"].read()


def delete(key: str) -> None:
    _client().delete_object(Bucket=get_settings().storage_bucket, Key=key)
