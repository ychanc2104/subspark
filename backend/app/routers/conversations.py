from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user, get_db
from app.models.schemas import (
    ConversationDetail,
    ConversationSummary,
    MessageResponse,
    SendMessageRequest,
)

router = APIRouter(prefix="/api/v1/conversations", tags=["conversations"])


def _message_to_response(row, user_handle: str, creator_handle: str) -> MessageResponse:
    """Map DB sender_type to the frontend's `senderId` field ('me' or handle)."""
    sender_id = "me" if row["sender_type"] == "user" else creator_handle
    return MessageResponse(
        id=row["id"],
        conversation_id=row["conversation_id"],
        sender_type=row["sender_type"],
        sender_id=sender_id,
        body=row["body"],
        tip=row["tip_amount"],
        is_read=row["is_read"],
        sent_at=row["sent_at"],
    )


async def _conversation_summary(
    conn: asyncpg.Connection, conv_id: UUID
) -> ConversationSummary | None:
    row = await conn.fetchrow(
        """
        SELECT
            conv.id,
            conv.is_priority,
            conv.last_message_at,
            c.handle        AS creator_handle,
            c.display_name  AS creator_name,
            c.avatar_color  AS creator_avatar_color,
            (
                SELECT m.body FROM messages m
                WHERE m.conversation_id = conv.id
                ORDER BY m.sent_at DESC LIMIT 1
            ) AS last_message,
            (
                SELECT COUNT(*) FROM messages m
                WHERE m.conversation_id = conv.id
                  AND m.sender_type = 'creator'
                  AND m.is_read = false
            ) AS unread
        FROM conversations conv
        JOIN creators c ON c.id = conv.participant_creator_id
        WHERE conv.id = $1
        """,
        conv_id,
    )
    if row is None:
        return None
    return ConversationSummary(
        id=row["id"],
        participant_id=row["creator_handle"],
        participant_name=row["creator_name"],
        participant_handle=f"@{row['creator_handle']}",
        avatar_color=row["creator_avatar_color"],
        last_message=row["last_message"] or "",
        last_at=row["last_message_at"],
        unread=int(row["unread"] or 0),
        is_priority=row["is_priority"],
    )


@router.get("/", response_model=list[ConversationSummary])
async def list_conversations(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> list[ConversationSummary]:
    rows = await conn.fetch(
        """
        SELECT
            conv.id,
            conv.is_priority,
            conv.last_message_at,
            c.handle        AS creator_handle,
            c.display_name  AS creator_name,
            c.avatar_color  AS creator_avatar_color,
            (
                SELECT m.body FROM messages m
                WHERE m.conversation_id = conv.id
                ORDER BY m.sent_at DESC LIMIT 1
            ) AS last_message,
            (
                SELECT COUNT(*) FROM messages m
                WHERE m.conversation_id = conv.id
                  AND m.sender_type = 'creator'
                  AND m.is_read = false
            ) AS unread
        FROM conversations conv
        JOIN creators c ON c.id = conv.participant_creator_id
        WHERE conv.user_id = $1
        ORDER BY conv.last_message_at DESC
        """,
        user["id"],
    )
    return [
        ConversationSummary(
            id=r["id"],
            participant_id=r["creator_handle"],
            participant_name=r["creator_name"],
            participant_handle=f"@{r['creator_handle']}",
            avatar_color=r["creator_avatar_color"],
            last_message=r["last_message"] or "",
            last_at=r["last_message_at"],
            unread=int(r["unread"] or 0),
            is_priority=r["is_priority"],
        )
        for r in rows
    ]


@router.get("/{conv_id}", response_model=ConversationDetail)
async def get_conversation(
    conv_id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> ConversationDetail:
    # Ownership check
    owner = await conn.fetchval(
        "SELECT user_id FROM conversations WHERE id = $1",
        conv_id,
    )
    if owner is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    if owner != user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your conversation.")

    summary = await _conversation_summary(conn, conv_id)
    assert summary is not None  # existence already checked

    # Mark creator messages as read for this viewer (we are the "user" side).
    # Also simulate the creator having read the user's older messages — any
    # user message sent more than 3 seconds ago is presumed seen so read
    # receipts animate naturally during development.
    await conn.execute(
        """
        UPDATE messages SET is_read = true
        WHERE conversation_id = $1
          AND is_read = false
          AND (
            sender_type = 'creator'
            OR (sender_type = 'user' AND sent_at < NOW() - INTERVAL '3 seconds')
          )
        """,
        conv_id,
    )

    message_rows = await conn.fetch(
        """
        SELECT id, conversation_id, sender_type, body, tip_amount, is_read, sent_at
        FROM messages
        WHERE conversation_id = $1
        ORDER BY sent_at ASC
        """,
        conv_id,
    )

    messages = [
        _message_to_response(m, user_handle=user["handle"], creator_handle=summary.participant_id)
        for m in message_rows
    ]

    return ConversationDetail(**summary.model_dump(), messages=messages)


@router.post("/by-creator/{creator_handle}", response_model=ConversationDetail)
async def get_or_create_conversation_by_creator(
    creator_handle: str,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> ConversationDetail:
    creator = await conn.fetchrow(
        """
        SELECT id, handle
        FROM creators
        WHERE lower(handle) = lower($1)
        """,
        creator_handle,
    )
    if creator is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator not found.")

    conv_id = await conn.fetchval(
        """
        INSERT INTO conversations (user_id, participant_creator_id, is_priority, last_message_at)
        VALUES ($1, $2, false, NOW())
        ON CONFLICT (user_id, participant_creator_id)
        DO UPDATE SET last_message_at = conversations.last_message_at
        RETURNING id
        """,
        user["id"],
        creator["id"],
    )

    summary = await _conversation_summary(conn, conv_id)
    assert summary is not None

    message_rows = await conn.fetch(
        """
        SELECT id, conversation_id, sender_type, body, tip_amount, is_read, sent_at
        FROM messages
        WHERE conversation_id = $1
        ORDER BY sent_at ASC
        """,
        conv_id,
    )
    messages = [
        _message_to_response(m, user_handle=user["handle"], creator_handle=summary.participant_id)
        for m in message_rows
    ]
    return ConversationDetail(**summary.model_dump(), messages=messages)


@router.post(
    "/{conv_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    conv_id: UUID,
    body: SendMessageRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> MessageResponse:
    conv = await conn.fetchrow(
        """
        SELECT conv.user_id, c.handle AS creator_handle
        FROM conversations conv
        JOIN creators c ON c.id = conv.participant_creator_id
        WHERE conv.id = $1
        """,
        conv_id,
    )
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    if conv["user_id"] != user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your conversation.")

    # Mirror frontend's convention: a tip becomes the "打賞 NT$X 🎁" message body.
    final_body = body.body
    if body.tip:
        final_body = f"打賞 NT${body.tip} 🎁"
    if not final_body.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message body or tip required.",
        )

    async with conn.transaction():
        row = await conn.fetchrow(
            """
            INSERT INTO messages (conversation_id, sender_type, body, tip_amount, is_read)
            VALUES ($1, 'user', $2, $3, false)
            RETURNING id, conversation_id, sender_type, body, tip_amount, is_read, sent_at
            """,
            conv_id, final_body, body.tip,
        )
        await conn.execute(
            "UPDATE conversations SET last_message_at = $1 WHERE id = $2",
            row["sent_at"], conv_id,
        )

    return _message_to_response(row, user_handle=user["handle"], creator_handle=conv["creator_handle"])
