"""
SMS provider abstraction. Pick one via `SMS_PROVIDER` env:
  - console  : dev mode — prints the code to the backend log, never sends.
  - firebase : Firebase Phone Auth (pay-as-you-go on Blaze plan).
  - mitake   : 簡訊通 (mitake.com.tw) — best price/quality for TW numbers.
  - every8d  : EVERY8D — alternative TW provider.

Only `console` is implemented here. The others raise NotImplementedError
with pointers to the integration spec — plug them in when you have credentials.
"""

from __future__ import annotations

import logging
from typing import Protocol

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class SmsProvider(Protocol):
    async def send(self, phone: str, message: str) -> None: ...


class ConsoleProvider:
    async def send(self, phone: str, message: str) -> None:
        logger.info("[sms:console] %s ← %s", phone, message)


class MitakeProvider:
    """
    簡訊通 (mitake) HTTP API.
    Docs: https://sms.mitake.com.tw/api/api_doc.html
    """
    _ENDPOINT = "https://smsapi.mitake.com.tw/api/mtk/SmSend"

    async def send(self, phone: str, message: str) -> None:
        if not (settings.sms_api_key and settings.sms_api_secret):
            raise RuntimeError("MITAKE credentials not configured.")
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                self._ENDPOINT,
                params={
                    "username": settings.sms_api_key,
                    "password": settings.sms_api_secret,
                    "dstaddr": phone,
                    "smbody": message,
                    "CharsetURL": "UTF8",
                },
            )
            resp.raise_for_status()
            if "statuscode=0" in resp.text or "statuscode=1" in resp.text:
                # mitake success codes: 0 (queued), 1 (sent)
                return
            logger.error("[sms:mitake] unexpected response: %s", resp.text)
            raise RuntimeError(f"Mitake send failed: {resp.text}")


class FirebaseProvider:
    """
    Placeholder — use Firebase Phone Auth on the frontend directly; the backend
    only verifies the returned ID token. Throws here to make that explicit.
    """
    async def send(self, phone: str, message: str) -> None:
        raise NotImplementedError(
            "Firebase Phone Auth is client-driven — the frontend should call "
            "firebase.auth().signInWithPhoneNumber() directly and POST the "
            "resulting ID token to /api/v1/auth/phone/verify-firebase."
        )


def get_sms_provider() -> SmsProvider:
    provider = settings.sms_provider.lower()
    if provider == "console":
        return ConsoleProvider()
    if provider == "mitake":
        return MitakeProvider()
    if provider == "firebase":
        return FirebaseProvider()
    raise RuntimeError(f"Unknown SMS_PROVIDER: {provider}")
