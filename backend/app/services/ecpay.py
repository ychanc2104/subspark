"""
ECPay (綠界) AIO checkout integration.

Docs reference: https://developers.ecpay.com.tw/?p=2509

The only cryptographic primitive is CheckMacValue, computed by:
  1. Drop any existing `CheckMacValue` field.
  2. Sort the remaining params by key, case-insensitive ascending.
  3. Join as `HashKey=<hash_key>&k1=v1&k2=v2&...&HashIV=<hash_iv>`.
  4. URL-encode using .NET style (`UrlEncode` → spaces = `+`, plus a handful of
     characters that `urllib.parse.quote` escapes but .NET does not).
  5. Lowercase the whole string.
  6. SHA256-hash and hex-upper it.

We also use this function to verify the webhook — same algorithm with the
params ECPay POSTs back to us.
"""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone, timedelta
from typing import Mapping
from urllib.parse import quote

from app.config import settings


# ---------------------------------------------------------------------------
# CheckMacValue
# ---------------------------------------------------------------------------

# .NET UrlEncode keeps these bytes unescaped (unlike Python's default quote).
_NET_SAFE = "-_.!*()"


def _net_url_encode(raw: str) -> str:
    # Python's quote() already keeps `-_.~`; we also need !, *, (, ), and it
    # should turn spaces into `+` (safe for `application/x-www-form-urlencoded`).
    return quote(raw, safe=_NET_SAFE).replace("%20", "+")


def compute_check_mac_value(params: Mapping[str, str | int]) -> str:
    items = sorted(
        ((k, v) for k, v in params.items() if k != "CheckMacValue"),
        key=lambda kv: kv[0].lower(),
    )
    query = "&".join(f"{k}={v}" for k, v in items)
    raw = f"HashKey={settings.ecpay_hash_key}&{query}&HashIV={settings.ecpay_hash_iv}"
    encoded = _net_url_encode(raw).lower()
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest().upper()


def verify_callback(params: Mapping[str, str]) -> bool:
    provided = params.get("CheckMacValue")
    if not provided:
        return False
    computed = compute_check_mac_value({k: v for k, v in params.items() if k != "CheckMacValue"})
    return computed == provided.upper()


# ---------------------------------------------------------------------------
# Checkout params
# ---------------------------------------------------------------------------

_TAIPEI = timezone(timedelta(hours=8))


def build_checkout_params(
    *,
    merchant_trade_no: str,
    amount: int,
    item_name: str,
    trade_desc: str,
    return_url: str,
    client_back_url: str,
    payment_type: str = "ALL",
) -> dict[str, str]:
    """
    Build the exact dict of fields to POST to ECPay's AioCheckOut endpoint.
    Returns params including CheckMacValue.
    """
    now_taipei = datetime.now(_TAIPEI).strftime("%Y/%m/%d %H:%M:%S")

    params: dict[str, str] = {
        "MerchantID": settings.ecpay_merchant_id,
        "MerchantTradeNo": merchant_trade_no,
        "MerchantTradeDate": now_taipei,
        "PaymentType": "aio",
        "TotalAmount": str(amount),
        "TradeDesc": trade_desc[:200],
        "ItemName": item_name[:200],
        "ReturnURL": return_url,
        "ClientBackURL": client_back_url,
        "ChoosePayment": payment_type,
        "EncryptType": "1",  # SHA256 — required.
    }
    params["CheckMacValue"] = compute_check_mac_value(params)
    return params


# ---------------------------------------------------------------------------
# Misc helpers
# ---------------------------------------------------------------------------

def generate_merchant_trade_no(prefix: str = "AQ") -> str:
    """
    ECPay's MerchantTradeNo must be ≤20 chars, alphanumeric.
    Format: <prefix><YYMMDDHHMMSS><6-random> — 20 chars total with prefix=2.
    """
    import secrets
    import string
    ts = datetime.now(_TAIPEI).strftime("%y%m%d%H%M%S")
    rnd = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
    return f"{prefix}{ts}{rnd}"[:20]
