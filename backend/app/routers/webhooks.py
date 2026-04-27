import json
import logging

import asyncpg
from fastapi import APIRouter, Depends, Request, Response

from app.dependencies import get_db
from app.services import ecpay

router = APIRouter(prefix="/api/v1/webhooks", tags=["webhooks"])

logger = logging.getLogger(__name__)


@router.post("/ecpay")
async def ecpay_callback(
    request: Request,
    conn: asyncpg.Connection = Depends(get_db),
) -> Response:
    """
    Receives the ECPay payment result server-to-server POST.

    Body is application/x-www-form-urlencoded. Expected fields include
    MerchantTradeNo, RtnCode (1 = success), TradeNo, PaymentType, CheckMacValue.

    Must respond with body `1|OK` within 5 seconds for ECPay to consider the
    callback acknowledged (otherwise they retry up to 5 times).
    """
    form = await request.form()
    params = {k: str(v) for k, v in form.items()}

    if not ecpay.verify_callback(params):
        logger.warning("ECPay callback MAC mismatch: %s", params.get("MerchantTradeNo"))
        return Response(content="0|MacFail", media_type="text/plain")

    trade_no = params.get("MerchantTradeNo")
    rtn_code = params.get("RtnCode")
    if not trade_no:
        return Response(content="0|NoTradeNo", media_type="text/plain")

    # Lookup payment. Rare: webhook arrives for unknown trade_no — just ack
    # so ECPay stops retrying.
    payment = await conn.fetchrow(
        """
        SELECT id, user_id, creator_id, plan_id, status
        FROM payment_requests WHERE merchant_trade_no = $1
        """,
        trade_no,
    )
    if payment is None:
        logger.warning("ECPay callback for unknown trade_no: %s", trade_no)
        return Response(content="1|OK", media_type="text/plain")

    # Idempotent: if already paid, just ack again.
    if payment["status"] == "paid":
        return Response(content="1|OK", media_type="text/plain")

    new_status = "paid" if rtn_code == "1" else "failed"

    async with conn.transaction():
        await conn.execute(
            """
            UPDATE payment_requests
               SET status = $1,
                   provider_payment_type = $2,
                   provider_trade_no = $3,
                   raw_callback = $4,
                   verified_at = NOW()
             WHERE id = $5
            """,
            new_status,
            params.get("PaymentType"),
            params.get("TradeNo"),
            json.dumps(params),
            payment["id"],
        )

        if new_status == "paid":
            # Activate the subscription created at checkout time.
            await conn.execute(
                """
                UPDATE subscriptions
                   SET status = 'active'
                 WHERE user_id = $1 AND creator_id = $2
                """,
                payment["user_id"], payment["creator_id"],
            )
            # Insert a payment notification so the user sees it.
            await conn.execute(
                """
                INSERT INTO notifications (user_id, type, actor_name, body)
                VALUES ($1, 'payment', '系統通知', '訂閱付款完成 ✅')
                """,
                payment["user_id"],
            )

    return Response(content="1|OK", media_type="text/plain")
